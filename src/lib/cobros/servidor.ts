// Motor de cobro único (docs/47 §4), lado servidor. Reutiliza lo que ya existía: el link de un uso y la consulta de venta de
// PayPhone (lib/academy/payphone.ts) y los datos de transferencia (lib/academy/plantillas.ts). PayPal (lib/pagina/paypal.ts) y
// Stripe quedan fuera hasta que Byron los active. Al confirmarse un pago, la venta se registra sola en el lead: monto sumado,
// fecha de cierre, etapa, actividad y aviso. Quien llama pasa el cliente de base: `clienteDe(auth)` con sesión, el de servicio
// en webhooks y páginas públicas.
import { getServiceClient } from '@/lib/supabase'
import { consultaVenta, crearLinkPago, payphoneConfigurado } from '@/lib/academy/payphone'
import { getTransferencia, textoTransferencia, transferenciaLista } from '@/lib/academy/plantillas'
import { enviarEventoMeta } from '@/lib/academy/capi'
import { sincronizarEventosWhatsapp } from '@/lib/meta-eventos-whatsapp'
import { notificar } from '@/lib/notificar'
import { esTelefonoDemo } from '@/lib/demo'
import { appUrl } from '@/lib/empresa'
import { listaDePrecios } from '@/lib/precios/servidor'
import { leerBonosPermanentes } from '@/lib/bonos-cargotectura'
import { condicionesNormales, type CondicionesCatalogo } from '@/lib/condiciones-cargotectura'
import datosCalculadora from '@/data/calculadora-proyecto.json'
import { ahorroDeConfig, bonoConPrecio, type Bono, type BonoConfig, bonosMinimo, etiquetaPct, fraseDescuento, condicionesDe, condicionesDeCobro, cuposQuedan, leerPromo, promoVigente, type OfertaPublica, type PromoReserva } from '@/lib/oferta-reserva'
import {
  CODIGO_RESERVA, DIAS_RESERVA, errorDelPedido, linkVigente, nuevaReferenciaCobro, nuevaVenta, nuevoToken, redondear, textoWhatsApp,
  usd, ventaCoincide, TIPOS_COBRO, FORMAS_COBRO, type Cobro, type FormaCobro, type PedidoCobro,
} from './reglas'

type Cliente = ReturnType<typeof getServiceClient>
type LeadVenta = { id: string; nombre: string; telefono: string | null; email: string | null; stage: string; monto_cerrado: number | null; es_prueba?: boolean | null }

export async function formasActivas(): Promise<FormaCobro[]> {
  const tr = await getTransferencia().catch(() => null)
  return [payphoneConfigurado() ? 'payphone' : null, tr && transferenciaLista(tr) ? 'transferencia' : null].filter(Boolean) as FormaCobro[]
}

export const enlaceCobro = (c: Pick<Cobro, 'token'>) => `${appUrl()}/cobro/${c.token}`

/** Hora del servidor. Solo fuera de producción, `FECHA_SIMULADA` (ISO) la fija para ver la página en otra fecha (p. ej. después de
 *  una promoción) sin tocar producción. En producción se ignora siempre. */
export const ahoraServidor = () => {
  const f = process.env.NODE_ENV !== 'production' ? Date.parse(process.env.FECHA_SIMULADA || '') : NaN
  return Number.isNaN(f) ? Date.now() : f
}

/** La reserva de cargotectura sale del Catálogo 321 (ítem con `especificaciones.codigo = RESERVA_CARGOTECTURA`). Sin ese ítem
 *  activo no hay botón de reserva: el monto nunca se escribe en el código. Con `solo_en_promo` (Byron, 2026-11-11: «esta metodología
 *  solo por Black Friday»), fuera de una promoción tampoco: `reservable` es false y vale la condición normal (`condiciones`). */
export async function leerReserva(db: Cliente = getServiceClient(), ahora = ahoraServidor()) {
  const { data } = await db.from('catalogo_321').select('id,nombre,precio,especificaciones,activo').eq('especificaciones->>codigo', CODIGO_RESERVA).eq('activo', true).limit(1)
  const r = data?.[0] as { id: string; nombre: string; precio: number | null; especificaciones: Record<string, unknown> } | undefined
  if (!r || !(Number(r.precio) > 0)) return null
  const e = r.especificaciones || {}
  const monto = redondear(Number(r.precio))
  const normal = {
    dias: Number(e.dias_congelado) > 0 ? Number(e.dias_congelado) : DIAS_RESERVA,
    // La regla de reembolso la fija Byron en el catálogo; mientras no la fije, no se promete ninguna.
    reembolso: typeof e.reembolso === 'string' && e.reembolso.trim() ? e.reembolso.trim() : null,
  }
  // Oferta temporal (lib/oferta-reserva.ts): en fecha manda sobre los días y el reembolso. Al vencer, `promo` es null y vuelve lo normal.
  const p = leerPromo(e.promo)
  const vigente = !!p && promoVigente(p, ahora)
  // Una sola lectura de la lista de precios para los bonos de las dos capas (la misma de /api/publico/precios).
  const lista = await listaDePrecios().catch(() => [] as Awaited<ReturnType<typeof listaDePrecios>>)
  const conPrecio = <T extends BonoConfig>(b: T) => bonoConPrecio(b, b.codigo ? lista.find((f) => f.codigo === b.codigo) : null) as T & Bono
  const promo: OfertaPublica | null = p && vigente ? await (async () => {
    const pagadas = await cuposOferta(db, p)
    // Cada bono con su precio real de la misma lista que publica /api/publico/precios (nunca escrito a mano).
    const bonos = p.bonos.map((b) => conPrecio({ ...b, texto: b.texto.replace(/\{dias\}/g, String(p.dias_firma)) }))
    return { ...p, monto_reserva: monto, reservas_pagadas: pagadas, cupos_quedan: cuposQuedan(p.tanda, pagadas), bonos, bonos_minimo: bonosMinimo(bonos) }
  })() : null
  const abierta = !!promo
  const dias = abierta ? promo!.dias_firma : normal.dias
  // Condición normal: la forma de pago única (calculadora-proyecto.json → pago) + validez y descuentos del catálogo.
  const normalArranque = condicionesNormales(datosCalculadora.pago, e.condiciones_detalle as CondicionesCatalogo)
  return {
    id: r.id, nombre: r.nombre, monto, dias,
    /** Se puede reservar: siempre, o solo con una promo vigente si el catálogo dice `solo_en_promo`. */
    reservable: abierta || e.solo_en_promo !== true,
    /** Cómo se arranca sin promoción (lib/condiciones-cargotectura.ts): texto para el cliente y los mismos datos sueltos para el agente. */
    condiciones: normalArranque?.texto ?? null,
    condiciones_detalle: normalArranque?.detalle ?? null,
    reembolso: abierta ? promo!.texto_reserva : normal.reembolso,
    promo, abierta,
    /** Capa permanente de bonos (lib/bonos-cargotectura.ts), con su precio del catálogo. La promo trae los suyos en `promo.bonos`. */
    bonos: leerBonosPermanentes(e.bonos_permanentes, dias).map(conPrecio),
  }
}

/** Cupos tomados en la oferta: un cupo es un cliente, es decir, una reserva de cargotectura PAGADA desde que empezó la oferta
 *  (una reembolsada o cancelada libera su cupo). Si no se puede leer, null: el contador no se muestra. */
export async function cuposOferta(db: Cliente, p: Pick<PromoReserva, 'empieza'>): Promise<number | null> {
  const { data, error } = await db.from('cobros').select('lead_id').eq('tipo', 'reserva').eq('codigo_catalogo', CODIGO_RESERVA).eq('estado', 'pagado').gte('pagado_at', new Date(Date.parse(p.empieza)).toISOString()).limit(500)
  if (error) return null
  return (data || []).length
}

async function leerLead(db: Cliente, id: string) {
  const { data } = await db.from('leads').select('id,nombre,telefono,email,stage,monto_cerrado,es_prueba').eq('id', id).maybeSingle()
  return (data as LeadVenta | null) ?? null
}

/** Crea el cobro y, si es con tarjeta, su primer link de PayPhone. `sinLink`: las cuotas futuras lo crean al abrir su enlace. */
export async function crearCobro(db: Cliente, p: PedidoCobro, o: { creadoPor?: string; sinLink?: boolean } = {}) {
  const error = errorDelPedido(p, await formasActivas())
  if (error) throw new Error(error)
  if (p.leadId && !(await leerLead(db, p.leadId))) throw new Error('Lead no encontrado.')
  const fila = {
    lead_id: p.leadId || null, cotizacion_id: p.cotizacionId || null, linea: p.linea, tipo: p.tipo || 'pago',
    concepto: p.concepto.trim().slice(0, 200), codigo_catalogo: p.codigoCatalogo || null, monto: redondear(p.monto),
    monto_base: p.montoBase == null ? null : redondear(p.montoBase), motivo_ajuste: (p.motivoAjuste || '').trim().slice(0, 300) || null,
    forma: p.forma, token: nuevoToken(), referencia: nuevaReferenciaCobro(), acuerdo_ref: p.acuerdoRef || null,
    cuota_n: p.cuotaN || null, cuotas_total: p.cuotasTotal || null, vence_el: p.venceEl || null,
    fuente: (p.fuente || 'crm').slice(0, 60), detalle: p.detalle || {}, creado_por: o.creadoPor || null,
    suscripcion_id: p.suscripcionId || null,
  }
  const { data, error: e } = await db.from('cobros').insert(fila).select('*').single()
  if (e || !data) throw new Error(/cobros/.test(e?.message || '') ? 'Falta pegar la migración 097 en Supabase.' : 'No se pudo registrar el cobro.')
  let cobro = data as Cobro
  if (cobro.forma === 'payphone' && !o.sinLink) cobro = await renovarLink(db, cobro)
  if (cobro.lead_id) await actividad(db, cobro.lead_id, 'nota', `Cobro creado: ${cobro.concepto} · ${usd(cobro.monto)} (${FORMAS_COBRO[cobro.forma]}${cobro.monto_base != null && cobro.monto_base !== cobro.monto ? `; ajustado de ${usd(cobro.monto_base)}: ${cobro.motivo_ajuste}` : ''}). Enlace: ${enlaceCobro(cobro)}`, { cobro_id: cobro.id })
  return cobro
}

/** Reutiliza el link de PayPhone si tiene menos de 12 h; si no, crea uno nuevo con otra referencia y guarda la anterior para verificarla. */
export async function renovarLink(db: Cliente, c: Cobro): Promise<Cobro> {
  if (c.forma !== 'payphone' || c.estado !== 'pendiente') return c
  if (linkVigente(c)) return c
  if (!payphoneConfigurado()) throw new Error('PayPhone no está configurado.')
  const referencia = c.link ? nuevaReferenciaCobro() : c.referencia
  const descripcion = `${c.concepto}${c.cuota_n ? ` · cuota ${c.cuota_n}/${c.cuotas_total}` : ''}`.slice(0, 100)
  const link = await crearLinkPago({ referencia, precio: Number(c.monto), ivaPct: 0, descripcion, adicional: `cobro:${c.id}` })
  const ahora = new Date().toISOString()
  const intentos = [...(c.intentos || []), { referencia, link, creado: ahora }]
  const { data } = await db.from('cobros').update({ referencia, link, link_creado_at: ahora, intentos }).eq('id', c.id).select('*').single()
  return (data as Cobro) || { ...c, referencia, link, link_creado_at: ahora, intentos }
}

export async function cobroPorReferencia(db: Cliente, referencia: string) {
  const { data } = await db.from('cobros').select('*').eq('referencia', referencia).maybeSingle()
  if (data) return data as Cobro
  const { data: previo } = await db.from('cobros').select('*').contains('intentos', [{ referencia }]).limit(1)
  return (previo?.[0] as Cobro | undefined) ?? null
}

/** Pregunta a PayPhone por cada link que se creó para este cobro. Si uno está aprobado por el monto exacto, lo confirma. */
export async function verificarCobro(db: Cliente, c: Cobro, alConsultar?: (referencia: string, http: number | null) => void) {
  if (c.forma !== 'payphone' || !['pendiente', 'por_verificar'].includes(c.estado)) return c
  const refs = [...new Set([c.referencia, ...(c.intentos || []).map((i) => i.referencia)])]
  for (const ref of refs) {
    const { http, venta } = await consultaVenta(ref)
    alConsultar?.(ref, http)
    if (ventaCoincide(venta, Number(c.monto))) return (await confirmarCobro(db, c.id, { pasarelaId: String(venta?.transactionId ?? ''), respuesta: venta, por: 'PayPhone' })) || c
  }
  return c
}

/** Marca pagado y registra la venta en el lead. Idempotente: solo el primero que cambia el estado suma el monto. */
export async function confirmarCobro(db: Cliente, id: string, p: { pasarelaId?: string; respuesta?: unknown; por?: string }) {
  const ahora = new Date().toISOString()
  const { data: filas } = await db.from('cobros').update({ estado: 'pagado', pagado_at: ahora, pasarela_id: p.pasarelaId || null, respuesta: p.respuesta ?? null })
    .eq('id', id).in('estado', ['pendiente', 'por_verificar']).select('*')
  const c = filas?.[0] as Cobro | undefined
  if (!c) { const { data } = await db.from('cobros').select('*').eq('id', id).maybeSingle(); return data as Cobro | null }
  // Cobro de una suscripción del sistema: extiende el período de la empresa (lib/suscripciones/servidor.ts) y no toca ningún lead.
  if (c.tipo === 'suscripcion' && c.suscripcion_id) {
    const { registrarPagoSuscripcion, registrarPagoExtra, registrarPagoWhatsapp } = await import('@/lib/suscripciones/servidor')
    // La instalación del agente de WhatsApp (pago único) no mueve ningún período.
    if (await registrarPagoWhatsapp(db, c).catch(() => false)) return c
    // Una herramienta suelta (detalle.empresa_extra_id) activa ESA herramienta; no mueve el período del plan.
    if (await registrarPagoExtra(db, c).catch(() => false)) return c
    await registrarPagoSuscripcion(db, c).catch((e) => console.error('[suscripciones] pago', e))
    return c
  }
  const lead = c.lead_id ? await leerLead(db, c.lead_id) : null
  if (lead) {
    const cambios: Record<string, unknown> = { monto_cerrado: nuevaVenta(lead.monto_cerrado, c.monto), fecha_cierre: ahora, updated_at: ahora }
    if (lead.stage !== 'cerrado_ganado') cambios.stage = 'cerrado_ganado'
    await db.from('leads').update(cambios).eq('id', lead.id)
    await actividad(db, lead.id, 'pago', `Pago confirmado: ${TIPOS_COBRO[c.tipo].toLowerCase()} «${c.concepto}» · ${usd(c.monto)} (${FORMAS_COBRO[c.forma]}${p.por ? `, verificado por ${p.por}` : ''}). Venta total del cliente: ${usd(Number(cambios.monto_cerrado))}.`, { cobro_id: c.id, monto: c.monto, referencia: c.referencia })
    // El cambio de etapa lo anota el trigger de leads; aquí no se repite.
  }
  const demo = esTelefonoDemo(lead?.telefono)
  await notificar({
    nivel: demo ? 'info' : 'importante', departamento: 'ventas', clave: `cobro-${c.id}`,
    titulo: `${demo ? '[Demo] ' : ''}Pago recibido: ${usd(c.monto)} · ${c.concepto}`,
    detalle: `${lead?.nombre || 'Sin lead'} · ${TIPOS_COBRO[c.tipo]} · ${FORMAS_COBRO[c.forma]} · fuente ${c.fuente}`, enlace: lead ? `/leads/${lead.id}` : undefined,
  }).catch(() => undefined)
  // Si el lead llegó desde un anuncio a WhatsApp, Meta recibe también la compra ligada a ese clic (lib/meta-eventos-whatsapp.ts).
  if (lead && !demo && !lead.es_prueba) void sincronizarEventosWhatsapp({ leadId: lead.id }).catch(() => undefined)
  // Meta cuenta la compra desde el servidor; nunca la de una demo ni la de un contacto de prueba (ensuciaría la medición).
  if (lead && !demo && !lead.es_prueba) void enviarEventoMeta({
    evento: 'Purchase', eventId: `cobro-${c.id}`, url: enlaceCobro(c), nombre: lead.nombre, telefono: lead.telefono, email: lead.email,
    valor: Number(c.monto), contenido: c.concepto, contenidoId: c.codigo_catalogo || c.tipo, categoria: c.linea === 'aiuda' ? 'aiuda' : 'cargotectura',
    pixelId: process.env.LANDINGS_PIXEL_ID || process.env.META_PIXEL_ID,
  }).catch(() => undefined)
  return c
}

/** Registra un reembolso que Byron ya hizo en la pasarela: resta la venta y lo deja escrito. */
export async function reembolsarCobro(db: Cliente, id: string, motivo: string, por: string) {
  if (!motivo.trim()) throw new Error('Escribe el motivo del reembolso.')
  const ahora = new Date().toISOString()
  const { data: filas } = await db.from('cobros').update({ estado: 'reembolsado', reembolsado_at: ahora, motivo_reembolso: motivo.trim().slice(0, 300) }).eq('id', id).eq('estado', 'pagado').select('*')
  const c = filas?.[0] as Cobro | undefined
  if (!c) throw new Error('Solo se reembolsa un cobro pagado.')
  const lead = c.lead_id ? await leerLead(db, c.lead_id) : null
  if (lead) {
    const venta = nuevaVenta(lead.monto_cerrado, c.monto, -1)
    const cambios: Record<string, unknown> = { monto_cerrado: venta || null, updated_at: ahora }
    if (!venta && lead.stage === 'cerrado_ganado') cambios.stage = 'negociacion'
    await db.from('leads').update(cambios).eq('id', lead.id)
    await actividad(db, lead.id, 'pago', `Reembolso de ${usd(c.monto)} («${c.concepto}»), registrado por ${por}: ${motivo}.`, { cobro_id: c.id, monto: -c.monto })
  }
  await notificar({ nivel: 'info', departamento: 'ventas', titulo: `Reembolso registrado: ${usd(c.monto)}`, detalle: `${lead?.nombre || ''} · ${c.concepto} · ${motivo}`, enlace: lead ? `/leads/${lead.id}` : undefined }).catch(() => undefined)
  return c
}

export async function cancelarCobro(db: Cliente, id: string, por: string) {
  const { data: filas } = await db.from('cobros').update({ estado: 'cancelado' }).eq('id', id).in('estado', ['pendiente', 'por_verificar']).select('*')
  const c = filas?.[0] as Cobro | undefined
  if (!c) throw new Error('Solo se cancela un cobro sin pagar.')
  if (c.lead_id) await actividad(db, c.lead_id, 'nota', `Cobro cancelado por ${por}: ${c.concepto} · ${usd(c.monto)}.`, { cobro_id: c.id })
  return c
}

/** Texto de WhatsApp listo para que Byron lo revise y lo mande él. */
export async function textoParaEnviar(db: Cliente, c: Cobro) {
  const lead = c.lead_id ? await leerLead(db, c.lead_id) : null
  const tr = c.forma === 'transferencia' ? await getTransferencia() : null
  const reserva = c.tipo === 'reserva' ? await leerReserva(db) : null
  return textoWhatsApp(c, {
    nombre: lead?.nombre, enlace: enlaceCobro(c), transferencia: tr ? `${textoTransferencia(tr)} · Referencia: ${c.referencia}` : null,
    // Quien reservó dentro del plazo conserva sus condiciones (guardadas en el cobro), aunque la oferta pública ya no exista.
    ...(() => { const p = condicionesDeCobro(c) ?? (reserva?.abierta && reserva.promo ? condicionesDe(reserva.promo) : null)
      const a = p ? ahorroDeConfig(p.descuentos, (c.detalle as { config?: unknown } | null)?.config) : null
      return p ? { diasReserva: p.dias_firma, reembolso: p.texto_reserva, promo: { nombre: p.nombre, frase: fraseDescuento(p), ahorro: a?.ahorro ?? null, etiqueta: a ? etiquetaPct(a.pcts) : null } } : { diasReserva: reserva?.dias, reembolso: reserva?.reembolso, promo: null } })(),
  })
}

/** Acuerdo con anticipo y cuotas (AiUDA, creator): el anticipo sale con link; cada cuota tiene su enlace y crea su link al abrirse. */
export async function crearPlanAcuerdo(db: Cliente, p: {
  leadId: string; linea: PedidoCobro['linea']; concepto: string; acuerdoRef: string; anticipo: number; cuotas: { monto: number; vence_el?: string | null }[]
  forma: FormaCobro; fuente?: string; creadoPor?: string; codigoCatalogo?: string | null
}) {
  if (!p.acuerdoRef.trim()) throw new Error('Falta la referencia del acuerdo.')
  const { data: previo } = await db.from('cobros').select('*').eq('acuerdo_ref', p.acuerdoRef).neq('estado', 'cancelado')
  if (previo?.length) return { anticipo: (previo as Cobro[]).find((c) => c.tipo === 'anticipo') || null, cuotas: (previo as Cobro[]).filter((c) => c.tipo === 'cuota'), existia: true }
  const base = { leadId: p.leadId, linea: p.linea, concepto: p.concepto, forma: p.forma, acuerdoRef: p.acuerdoRef, fuente: p.fuente, codigoCatalogo: p.codigoCatalogo }
  const anticipo = p.anticipo > 0 ? await crearCobro(db, { ...base, tipo: 'anticipo', monto: p.anticipo }, { creadoPor: p.creadoPor }) : null
  const total = p.cuotas.length
  const cuotas: Cobro[] = []
  for (const [i, q] of p.cuotas.entries()) cuotas.push(await crearCobro(db, { ...base, tipo: 'cuota', monto: q.monto, cuotaN: i + 1, cuotasTotal: total, venceEl: q.vence_el || null }, { creadoPor: p.creadoPor, sinLink: true }))
  return { anticipo, cuotas, existia: false }
}

/** Medición de la reserva por canal (docs/47 §4, punto 4): clics en «Reservar» y en la videollamada (rastreo de /cargotectura),
 *  reservas pedidas, pagadas y reembolsadas. Un botón con 0 reservas en 60 días con tráfico real se quita o se cambia. */
export async function medicionReserva(db: Cliente, dias = 60) {
  const desde = new Date(Date.now() - dias * 86400e3).toISOString()
  const [s, c] = await Promise.all([
    db.from('pagina_sesiones').select('red,eventos').eq('pagina_slug', 'cargotectura').gte('inicio', desde).limit(5000),
    db.from('cobros').select('fuente,estado,monto').eq('tipo', 'reserva').gte('created_at', desde),
  ])
  const filas: Record<string, { visitas: number; clic_reservar: number; clic_videollamada: number; pedidas: number; pagadas: number; reembolsadas: number; cobrado: number }> = {}
  const fila = (k: string) => (filas[k] ||= { visitas: 0, clic_reservar: 0, clic_videollamada: 0, pedidas: 0, pagadas: 0, reembolsadas: 0, cobrado: 0 })
  for (const v of (s.data || []) as { red: string; eventos: { e: string }[] }[]) {
    const f = fila(v.red || 'directo'); f.visitas++
    if (v.eventos?.some((e) => e.e === 'reserva_clic')) f.clic_reservar++
    if (v.eventos?.some((e) => e.e === 'reserva_videollamada')) f.clic_videollamada++
  }
  for (const r of (c.data || []) as { fuente: string; estado: string; monto: number }[]) {
    const f = fila(r.fuente || 'directo'); f.pedidas++
    if (r.estado === 'pagado') { f.pagadas++; f.cobrado += Number(r.monto) }
    if (r.estado === 'reembolsado') { f.pagadas++; f.reembolsadas++ }
  }
  return { dias, por_fuente: filas, falta_migracion: !!c.error }
}

async function actividad(db: Cliente, leadId: string, type: string, description: string, metadata: Record<string, unknown>) {
  await db.from('lead_activities').insert({ lead_id: leadId, type, description, metadata }).then(() => undefined, () => undefined)
}
