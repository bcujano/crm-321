// «Cierre» con base de datos: carga lo que necesita lib/cierre.ts, envía el mensaje que Byron aprobó, pospone y avisa una vez al día.
// Regla de dirección (19-nov): si WhatsApp no puede entregar (ventana cerrada y Meta rechazando plantillas), la fila dice «llamar» con
// el teléfono y nunca se da por enviada. Lo enviado queda «sin confirmar entrega» y vuelve a la lista si no responde en 2 días.
import type { SupabaseClient } from '@supabase/supabase-js'
import { armarCierre, armarLlamadas, resumenCierre, type LlamadaLead, type PrecioCatalogo, type ResultadoLlamada, type CitaCierre, type CotizacionCierre, type EnvioCierre, type FilaCierre, type LeadCierre, type PedidoPersona } from '@/lib/cierre'
import { totalesOpcion, opcionRecomendada, type Cotizacion } from '@/lib/cotizacion'

type Db = SupabaseClient
const DIA = 864e5
const PEDIDO_PERSONA = /le aviso a byron|quiero hablar con (alguien|una persona)|hablar con una persona|CALIENTE:/i

/** Meta rechaza plantillas por un problema de la cuenta (pago): en las últimas 24 h, 3 o más fallas de pago y la mayoría de las
 *  plantillas sin entregar. A veces Meta deja pasar alguna suelta (19-nov: 9 fallidas y 2 entregadas): eso no es «desbloqueado». */
export async function whatsappBloqueado(db: Db): Promise<{ bloqueado: boolean; motivo: string | null; desde: string | null }> {
  // Pausa decidida por Byron (interruptor «plantillas_seguimiento_321»): mientras esté apagado, fuera de la ventana se llama.
  const { activa, config } = await import('@/lib/automatizaciones')
  if (!(await activa('plantillas_seguimiento_321', true))) { const c = await config('plantillas_seguimiento_321'); return { bloqueado: true, motivo: c?.motivo || 'Plantillas de WhatsApp en pausa', desde: c?.desde || null } }
  const desde = new Date(Date.now() - DIA).toISOString()
  const { data } = await db.from('seguimiento_envios').select('enviado_at,estado,error_detalle').eq('modo', 'plantilla').in('estado', ['fallido', 'entregado', 'leido']).gte('enviado_at', desde).order('enviado_at').limit(500)
  const pago = (data || []).filter((e) => e.estado === 'fallido' && /payment/i.test(String(e.error_detalle || '')))
  const ok = (data || []).filter((e) => e.estado !== 'fallido').length
  if (pago.length >= 3 && pago.length >= ok) return { bloqueado: true, motivo: `Meta no está entregando plantillas: problema de pago en la cuenta de WhatsApp Business (${pago.length} rechazadas y ${ok} entregadas en 24 h)`, desde: pago[0].enviado_at }
  return { bloqueado: false, motivo: null, desde: null }
}

export async function cargarCierre(db: Db, ahora = Date.now()): Promise<{ filas: FilaCierre[]; resumen: ReturnType<typeof resumenCierre>; whatsapp: Awaited<ReturnType<typeof whatsappBloqueado>> }> {
  const { data: leads } = await db.from('leads')
    .select('id,nombre,telefono,stage,temperature,familia,servicio_detalle,service_type,cotizacion_monto,cotizacion_numero,presupuesto_estimado,presupuesto_origen,proximo_seguimiento,ultimo_contacto,ultimo_inbound_at,no_contactar,es_prueba')
    .not('stage', 'in', '(cerrado_ganado,cerrado_perdido,nuevo)').or('no_contactar.is.null,no_contactar.eq.false').limit(1000)
  const ids = (leads || []).map((l) => l.id as string)
  const trozos = <T,>(xs: T[], n = 150) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n))
  const cotizaciones: CotizacionCierre[] = [], citas: CitaCierre[] = [], pedidos: PedidoPersona[] = [], envios: EnvioCierre[] = []
  const hace45 = new Date(ahora - 45 * DIA).toISOString()
  for (const t of trozos(ids)) {
    const [c, ci, a] = await Promise.all([
      db.from('cotizaciones').select('lead_id,numero,estado,opciones,iva_modo,costo_tarjeta_pct,hitos,monto_referencia,created_at,updated_at').in('lead_id', t).in('estado', ['borrador', 'enviada']),
      db.from('citas').select('lead_id,fecha_hora,estado').in('lead_id', t).gte('fecha_hora', new Date(ahora - 30 * DIA).toISOString()),
      db.from('lead_activities').select('lead_id,created_at,description,metadata,type').in('lead_id', t).gte('created_at', hace45).or('type.eq.mensaje,type.eq.nota,type.eq.seguimiento_auto'),
    ])
    for (const x of c.data || []) {
      let total: number | null = null
      try { total = totalesOpcion(opcionRecomendada(x as unknown as Cotizacion), x as unknown as Cotizacion).total || null } catch { total = null }
      cotizaciones.push({ lead_id: x.lead_id, numero: x.numero, estado: x.estado, total: total || (Number(x.monto_referencia) || null), created_at: x.created_at, updated_at: x.updated_at })
    }
    citas.push(...((ci.data || []) as CitaCierre[]))
    for (const x of a.data || []) {
      const meta = (x.metadata || {}) as { origen?: string; estado?: 'enviado' | 'fallido'; error?: string }
      if (meta.origen === 'cierre') envios.push({ lead_id: x.lead_id, at: x.created_at, estado: meta.estado || 'enviado', error: meta.error || null })
      else if ((x.type === 'mensaje' || x.type === 'nota') && PEDIDO_PERSONA.test(String(x.description || ''))) pedidos.push({ lead_id: x.lead_id, at: x.created_at })
    }
  }
  const whatsapp = await whatsappBloqueado(db)
  const filas = armarCierre({ leads: (leads || []) as LeadCierre[], cotizaciones, citas, pedidos, envios, whatsappBloqueado: whatsapp.bloqueado, ahora })
  return { filas, resumen: resumenCierre(filas), whatsapp }
}

/** Envía el mensaje que Byron aprobó. Dentro de la ventana, texto; fuera, la plantilla abierta. Nunca se marca «entregado»:
 *  queda «enviado sin confirmar entrega» y el siguiente paso pasa a 2 días; si Meta lo rechaza, queda «falló: llamar». */
export async function enviarCierre(db: Db, leadId: string, texto: string): Promise<{ ok: boolean; error?: string; llamar?: string | null }> {
  const { data: l } = await db.from('leads').select('id,nombre,telefono,ultimo_inbound_at,no_contactar,familia').eq('id', leadId).maybeSingle()
  if (!l || !l.telefono) return { ok: false, error: 'El lead no tiene teléfono' }
  if (l.no_contactar) return { ok: false, error: 'Pidió no ser contactado' }
  if (l.familia === 'servicios_ia') return { ok: false, error: 'Es de AiUDA: no se le escribe desde el número de 321' }
  const limpio = String(texto || '').trim().slice(0, 1000)
  if (limpio.length < 10) return { ok: false, error: 'Mensaje vacío' }
  const ventana = l.ultimo_inbound_at && Date.now() - new Date(l.ultimo_inbound_at).getTime() < DIA
  if (!ventana && (await whatsappBloqueado(db)).bloqueado) return { ok: false, error: 'WhatsApp bloqueado: llamar', llamar: l.telefono }
  const { enviarNativo } = await import('@/lib/whatsapp-nativo')
  const { enviarWhatsApp } = await import('@/lib/notificar')
  const r = ventana ? await enviarNativo({ telefono: l.telefono, tipo: 'texto', texto: limpio }) : await enviarWhatsApp(l.telefono, limpio)
  const { createActivity } = await import('@/lib/leads-service')
  if (!r.ok) {
    await createActivity({ lead_id: leadId, type: 'seguimiento_auto', description: `Cierre: el mensaje no salió (${r.error || 'WhatsApp lo rechazó'}). Hay que llamarlo.`, metadata: { origen: 'cierre', estado: 'fallido', error: r.error || null } })
    return { ok: false, error: r.error || 'WhatsApp lo rechazó', llamar: l.telefono }
  }
  await createActivity({ lead_id: leadId, type: 'seguimiento_auto', description: `Cierre: Byron envió «${limpio}» (${ventana ? 'texto' : 'plantilla abierta'}). WhatsApp lo aceptó; la entrega no se confirma: si no responde en 2 días, vuelve a la lista.`, metadata: { origen: 'cierre', estado: 'enviado', modo: ventana ? 'libre' : 'plantilla' } })
  await db.from('leads').update({ proximo_seguimiento: new Date(Date.now() + 2 * DIA).toISOString(), ultimo_contacto: new Date().toISOString() }).eq('id', leadId)
  try {
    const { conversacionDe } = await import('@/lib/acciones-lead')
    const { enviarPorChatwoot } = await import('@/lib/chatwoot-envio')
    const conv = await conversacionDe(l.telefono)
    if (conv) await enviarPorChatwoot({ cuenta: Number(process.env.CHATWOOT_ACCOUNT_ID || 1), conversacion: conv, private: true, texto: `✉️ Cierre (enviado por Byron): «${limpio}»` })
  } catch { /* la nota en Chatwoot es solo para contexto */ }
  return { ok: true }
}

/** Pospone: el siguiente paso queda con la fecha que Byron eligió (sale de la lista hasta ese día). */
export async function posponerCierre(db: Db, leadId: string, fecha: string, nota?: string) {
  const t = new Date(fecha)
  if (isNaN(t.getTime()) || t.getTime() < Date.now() - DIA) return { ok: false, error: 'Fecha inválida' }
  await db.from('leads').update({ proximo_seguimiento: t.toISOString() }).eq('id', leadId)
  const { createActivity } = await import('@/lib/leads-service')
  await createActivity({ lead_id: leadId, type: 'nota', description: `Siguiente paso: ${t.toISOString().slice(0, 10)}${nota ? ` · ${nota.slice(0, 200)}` : ''} (desde Cierre).`, metadata: { origen: 'cierre_posponer' } })
  return { ok: true }
}

/** Cobros que hay que pedir: cuotas pendientes vencidas o que vencen en los próximos 7 días (Byron, 19-nov: en el dashboard, no en la campana). */
export async function cobrosPorVencer(db: Db, ahora = Date.now()) {
  const hasta = new Date(ahora + 7 * DIA - 5 * 3600e3).toISOString().slice(0, 10)
  const hoy = new Date(ahora - 5 * 3600e3).toISOString().slice(0, 10)
  const { data } = await db.from('cobros').select('id,lead_id,concepto,monto,vence_el,cuota_n,cuotas_total,linea,forma,leads(nombre,telefono)').eq('estado', 'pendiente').not('vence_el', 'is', null).lte('vence_el', hasta).order('vence_el').limit(100)
  return (data || []).map((c) => {
    const l = (c as unknown as { leads: { nombre: string | null; telefono: string | null } | null }).leads
    return { id: c.id as string, leadId: c.lead_id as string | null, nombre: l?.nombre || 'Sin lead', telefono: l?.telefono || null, concepto: c.concepto as string, monto: Number(c.monto), venceEl: c.vence_el as string, vencida: (c.vence_el as string) < hoy, cuota: c.cuota_n ? `${c.cuota_n} de ${c.cuotas_total}` : null, linea: c.linea as string, forma: c.forma as string }
  })
}

/** Estado de la pausa de plantillas y cuántos leads esperan en su paso (lo que saldría como plantilla y ya venció). */
export async function estadoPausa(db: Db) {
  const { activa, config } = await import('@/lib/automatizaciones')
  const pausada = !(await activa('plantillas_seguimiento_321', true))
  if (!pausada) return { pausada: false, motivo: null as string | null, desde: null as string | null, leadsEsperando: 0 }
  const c = await config('plantillas_seguimiento_321')
  const { data } = await db.from('scheduled_follow_ups').select('lead_id').eq('status', 'pending').lte('scheduled_at', new Date().toISOString()).limit(2000)
  return { pausada: true, motivo: (c?.motivo as string) || 'Plantillas en pausa', desde: (c?.desde as string) || null, leadsEsperando: new Set((data || []).map((x) => x.lead_id)).size }
}

/** Reanudar (Byron pagó Meta): el interruptor vuelve a encenderse y lo que esperaba sale en orden en el siguiente pulso. */
export async function reanudarPlantillas(db: Db, quien: string) {
  const { error } = await db.from('automatizaciones').update({ activa: true, actualizado_por: quien, config: { reanudado: new Date().toISOString() } }).eq('clave', 'plantillas_seguimiento_321')
  const { limpiarCache } = await import('@/lib/automatizaciones')
  limpiarCache()
  return error ? { ok: false, error: error.message } : { ok: true }
}

/** Leads grandes de abril a octubre para que Byron llame (las plantillas están en pausa). */
export async function cargarLlamadas(db: Db, ahora = Date.now()) {
  const { data: leads } = await db.from('leads')
    .select('id,nombre,telefono,stage,temperature,familia,servicio_detalle,service_type,tipo_proyecto,cotizacion_monto,cotizacion_numero,presupuesto_estimado,presupuesto_origen,proximo_seguimiento,ultimo_contacto,ultimo_inbound_at,no_contactar,es_prueba,created_at,metros_cuadrados,ubicacion_proyecto')
    .gte('created_at', '2026-04-01').lt('created_at', '2026-11-01').not('stage', 'in', '(cerrado_ganado,cerrado_perdido)').or('no_contactar.is.null,no_contactar.eq.false').limit(1000)
  const ids = (leads || []).map((l) => l.id as string)
  const cotizaciones: CotizacionCierre[] = [], resultados: ResultadoLlamada[] = []
  for (let i = 0; i < ids.length; i += 150) {
    const t = ids.slice(i, i + 150)
    const [c, a] = await Promise.all([
      db.from('cotizaciones').select('lead_id,numero,estado,opciones,iva_modo,costo_tarjeta_pct,hitos,monto_referencia,created_at,updated_at').in('lead_id', t).in('estado', ['borrador', 'enviada']),
      db.from('lead_activities').select('lead_id,created_at,metadata').in('lead_id', t).eq('type', 'nota').contains('metadata', { origen: 'llamada_reactivacion' }),
    ])
    for (const x of c.data || []) {
      let total: number | null = null
      try { total = totalesOpcion(opcionRecomendada(x as unknown as Cotizacion), x as unknown as Cotizacion).total || null } catch { total = null }
      cotizaciones.push({ lead_id: x.lead_id, numero: x.numero, estado: x.estado, total: total || (Number(x.monto_referencia) || null), created_at: x.created_at, updated_at: x.updated_at })
    }
    for (const x of a.data || []) {
      const m = x.metadata as { resultado: ResultadoLlamada['resultado']; volver?: string | null }
      resultados.push({ lead_id: x.lead_id, at: x.created_at, resultado: m.resultado, volver: m.volver || null })
    }
  }
  const { listaDePrecios } = await import('@/lib/precios/servidor')
  const catalogo = (await listaDePrecios().catch(() => [])).filter((f) => f.marca === '321') as unknown as PrecioCatalogo[]
  let oferta: string | null = null
  try {
    const { leerOferta } = await import('@/lib/oferta-agente-servidor')
    const o = await leerOferta(db as never) as { estado: string; oferta?: { nombre: string; hastaPct: number; hasta: Date } | null }
    if (o.estado === 'vigente' && o.oferta) oferta = `con ${o.oferta.nombre} tienes hasta ${o.oferta.hastaPct} % de descuento hasta el ${new Date(o.oferta.hasta).toLocaleDateString('es-EC', { day: 'numeric', month: 'long', timeZone: 'America/Guayaquil' })}`
  } catch { oferta = null }
  return armarLlamadas({ leads: (leads || []) as LlamadaLead[], cotizaciones, catalogo, resultados, oferta, ahora })
}

/** Resultado de una llamada de reactivación: queda en la ficha y define si el lead vuelve a la lista. */
export async function anotarLlamada(db: Db, leadId: string, resultado: ResultadoLlamada['resultado'], volver?: string | null, nota?: string) {
  if (!['contesto', 'interesado', 'no', 'volver'].includes(resultado)) return { ok: false, error: 'Resultado inválido' }
  if (resultado === 'volver' && (!volver || isNaN(Date.parse(volver)))) return { ok: false, error: 'Falta la fecha para volver a llamar' }
  const TXT = { contesto: 'Contestó, sin decidir todavía', interesado: 'Interesado: siguiente paso mañana', no: 'Dijo que no por ahora', volver: `Volver a llamar el ${String(volver).slice(0, 10)}` }
  const { createActivity } = await import('@/lib/leads-service')
  await createActivity({ lead_id: leadId, type: 'nota', description: `📞 Llamada de reactivación: ${TXT[resultado]}${nota ? ` · ${nota.slice(0, 300)}` : ''}.`, metadata: { origen: 'llamada_reactivacion', resultado, volver: volver || null } })
  const cambios: Record<string, unknown> = { ultimo_contacto: new Date().toISOString() }
  if (resultado === 'volver') cambios.proximo_seguimiento = new Date(volver!).toISOString()
  if (resultado === 'interesado') { cambios.proximo_seguimiento = new Date(Date.now() + DIA).toISOString(); cambios.temperature = 'caliente' }
  await db.from('leads').update(cambios).eq('id', leadId)
  return { ok: true }
}
