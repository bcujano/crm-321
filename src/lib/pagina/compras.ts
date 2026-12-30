// Compras sueltas de la página personal (doc 35): crear, cobrar (PayPhone, PayPal, transferencia), confirmar y entregar.
// Nunca se da por pagado a ciegas: PayPhone y PayPal se verifican con la pasarela y el monto; la transferencia, con el aviso del banco
// (lib/pagina/aviso-banco.ts) o a mano en Mi página → Compras.
import { randomBytes } from 'crypto'
import { getServiceClient } from '@/lib/supabase'
import { crearLinkPago, payphoneConfigurado } from '@/lib/academy/payphone'
import { getTransferencia, textoTransferencia, transferenciaLista } from '@/lib/academy/plantillas'
import { createActivity } from '@/lib/leads-service'
import { notificar, enviarWhatsApp } from '@/lib/notificar'
import { landingsUrl } from '@/lib/empresa'
import { enviarEventoMeta } from '@/lib/academy/capi'
import { pixelDePagina } from './base'
import { capturarOrdenPaypal, crearOrdenPaypal, paypalConfigurado } from './paypal'
import { generarInformeLote, type DatosInforme } from './informe-lote'
import { leerCatalogo, leerPagina } from './servidor'
import { PRODUCTOS, SIN_FORMULARIO } from './pedidos'
import { KIT_REELS, VERSIONES_KIT, versionElegida, type VersionKit } from '@/lib/kit-reels/kit'
import { armarKit, invitacionFabrica } from '@/lib/kit-reels/servidor'
import { AGENDABLES } from './agenda'
import { codigoCompra } from './aviso-banco'
import { esReels, pixelReels } from './reels'
import { registrarVentaEnLead } from './venta-lead'
import { esPlanReels, PLANES_REELS, suscripcionReels } from './plan-reels'
import { PAQUETE, REVISION } from './diagnostico'
import { abrirEncargo, generarEntregable, prepararPedido } from './pedidos-servidor'
import type { VisitantePase } from './acceso'
import type { ItemCatalogo } from './tipos'

export type Forma = 'payphone' | 'paypal' | 'transferencia'
/** Lo que se puede comprar en línea: el informe, lo que se agenda solo (diagnóstico, visita, mentoría) y los productos con formulario. */
export const ENTREGABLES = new Set(['INFORME_LOTE', ...SIN_FORMULARIO, ...Object.keys(AGENDABLES), ...Object.keys(PRODUCTOS)])
const CARPETA = 'pagina/compras'
const BUCKET = 'academy-medios'
const db = () => getServiceClient()
/** Referencia corta y única que la persona escribe en la descripción de su transferencia: «PG7K4P2Q». Prefijo «PG» = página personal. */
export const nuevaReferenciaCompra = () => codigoCompra((n) => randomBytes(n))

export function precioPara(item: ItemCatalogo, califica: boolean): number {
  // Los servicios (la mentoría) tienen su precio como pago único de instalación; los sueltos, como precio por unidad.
  if (item.tipo !== 'suelto') return Number(item.precio_setup) || 0
  const normal = Number(item.precio_unitario) || 0
  const reg = item.precio_registrado == null ? normal : Number(item.precio_registrado)
  const base = califica ? Math.min(normal, reg) : normal
  // La promoción vale para todos, registrados o no (Byron, 2026-10-30: «tachar el actual y cambiar»).
  return item.precio_promo != null && item.precio_promo >= 0 ? Math.min(base, item.precio_promo) : base
}

export function formasDisponibles(): Forma[] {
  return [payphoneConfigurado() ? 'payphone' : null, paypalConfigurado() ? 'paypal' : null, 'transferencia'].filter(Boolean) as Forma[]
}

/** Revisa el pedido sin cobrar: si se puede entregar y cuánto cuesta (sin recargo de tarjeta). */
export async function revisarPedido(v: VisitantePase, codigo: string, detalle: Record<string, unknown>, usa = false) {
  // Lo que sale del diagnóstico (la sesión para revisarlo y el anticipo del paquete) no se muestra en la página: su precio es de cada persona.
  const delDiagnostico = codigo === REVISION || codigo === PAQUETE
  const item = (await leerCatalogo(!delDiagnostico)).find((x) => x.codigo === codigo && (x.tipo === 'suelto' || !!AGENDABLES[codigo]))
  if (!item || !ENTREGABLES.has(codigo)) throw new Error('Esto todavía no se puede comprar en línea.')
  if (delDiagnostico) {
    const { siguientePaso } = await import('./diagnostico-servidor')
    const s = await siguientePaso(v)
    if (s.estado !== 'listo') throw new Error('Primero haz tu diagnóstico gratis.')
    if (codigo === REVISION) {
      if (!s.revision) throw new Error('La sesión no está disponible por ahora.')
      return { item, detalle: { diagnostico: s.compra }, precio: s.revision, resumen: '' }
    }
    const p = s.paquetes.find((x) => x.nivel === String(detalle.nivel || ''))
    if (!p || p.anticipo <= 0) throw new Error('Elige uno de los paquetes de tu diagnóstico.')
    return { item, detalle: { diagnostico: s.compra, nivel: p.nivel, nombre: p.nombre, setup_total: p.setup_total, mensual_total: p.mensual_total, anticipo_pct: s.anticipo_pct }, precio: p.anticipo, resumen: '' }
  }
  const base = usa && item.precio_usa ? item.precio_usa : precioPara(item, v.califica)
  if (!PRODUCTOS[codigo]) return { item, detalle, precio: base, resumen: '' }
  const p = await prepararPedido(codigo, detalle, base)
  return { item, ...p }
}

/** `desdeReels`: la compra se hizo en /reels-inmobiliarios y PayPal devuelve allá; si no, a la página personal. */
export async function crearCompra(v: VisitantePase, codigo: string, detalleCrudo: Record<string, unknown>, forma: Forma, desdeReels = false, usa = false, meta?: { fbp: string; fbc: string; ip: string; ua: string; ic: string }) {
  if (!formasDisponibles().includes(forma)) throw new Error('Esa forma de pago no está disponible.')
  // El plan mensual de reels se cobra solo cada mes: únicamente con la suscripción de PayPal.
  if (esPlanReels(codigo) && forma !== 'paypal') throw new Error('El plan mensual se paga con PayPal: se cobra solo cada mes y lo cancelas cuando quieras.')
  // En EE. UU. y Canadá se cobra en dólares sin IVA: solo PayPal (PayPhone sumaría el IVA de Ecuador y la transferencia es local).
  if (usa && forma !== 'paypal' && paypalConfigurado()) throw new Error('Desde Estados Unidos y Canadá se paga con PayPal (cuenta o tarjeta).')
  const { item, detalle, precio: base } = await revisarPedido(v, codigo, detalleCrudo, usa)
  const { pagina } = await leerPagina(v.pagina_slug)
  if (base <= 0) throw new Error('Esto es gratis: agéndalo por WhatsApp.')
  // Recargo de tarjeta si se fijó en el panel. En los reels el precio publicado es el final: nunca se suma nada.
  const recargo = forma === 'transferencia' || esReels(codigo) ? 0 : Number(pagina?.ajustes.recargo_tarjeta_pct) || 0
  const monto = Math.round(base * (1 + recargo / 100) * 100) / 100
  const referencia = nuevaReferenciaCompra()
  const descripcion = `${item.nombre_es} · ${v.nombre}`.slice(0, 100)
  const { data: compra, error } = await db().from('pagina_compras').insert({ visitante_id: v.id, codigo, detalle: meta && esReels(codigo) ? { ...detalle, meta } : detalle, monto, forma, referencia }).select('*').single()
  if (error || !compra) throw new Error('No se pudo registrar la compra.')
  if (meta?.ic && esReels(codigo)) void enviarEventoMeta({ evento: 'InitiateCheckout', eventId: meta.ic, url: `${landingsUrl()}/reels-inmobiliarios`, nombre: v.nombre, telefono: v.telefono, email: v.email,
    fbp: meta.fbp || null, fbc: meta.fbc || null, ip: meta.ip || null, ua: meta.ua || null, valor: monto, contenido: codigo, contenidoId: codigo, categoria: 'reels', pixelId: pixelReels() }).catch(() => undefined)
  // Toda compra iniciada queda en la ficha, se pague o no.
  if (v.lead_id) await createActivity({ lead_id: v.lead_id, type: 'nota', description: `Inició la compra de «${item.nombre_es}» por $${monto.toFixed(2)} (${forma}, ref. ${referencia}). Falta el pago.` }).catch(() => undefined)

  const volver = desdeReels ? `${landingsUrl()}/reels-inmobiliarios?pago=cancelado` : `${landingsUrl()}/${v.pagina_slug}?compra=${compra.id}`
  if (forma === 'payphone') {
    const link = await crearLinkPago({ referencia, precio: monto, ivaPct: Number(pagina?.ajustes.iva_pct) || 0, descripcion, adicional: `pagina:${v.pagina_slug}` })
    await db().from('pagina_compras').update({ link }).eq('id', compra.id)
    return { compra: compra.id, monto, url: link }
  }
  if (forma === 'paypal' && esPlanReels(codigo)) {
    const sus = await suscripcionReels({ compraId: compra.id, nombre: v.nombre, email: v.email, precio: monto, reels: PLANES_REELS[codigo], retorno: `${landingsUrl()}/api/publico/pagina/paypal?compra=${compra.id}&plan=1`, cancelar: `${landingsUrl()}/reels-inmobiliarios?pago=cancelado` })
    await db().from('pagina_compras').update({ link: sus.aprobar, pasarela_id: sus.id }).eq('id', compra.id)
    return { compra: compra.id, monto, url: sus.aprobar }
  }
  if (forma === 'paypal') {
    const o = await crearOrdenPaypal({ referencia, monto, descripcion, retorno: `${landingsUrl()}/api/publico/pagina/paypal?compra=${compra.id}${desdeReels ? '&v=reels' : ''}`, cancelar: volver })
    await db().from('pagina_compras').update({ link: o.aprobar, pasarela_id: o.id }).eq('id', compra.id)
    return { compra: compra.id, monto, url: o.aprobar }
  }
  const tr = await getTransferencia()
  if (!transferenciaLista(tr)) throw new Error('La transferencia todavía no está configurada. Escríbenos por WhatsApp.')
  // Con correo de aviso, el pago se confirma solo cuando llega el aviso del banco; sin él, lo confirma Byron a mano.
  const correo = pagina?.ajustes.aviso_banco.correo || ''
  if (!correo) await notificar({ nivel: 'info', departamento: 'ventas', titulo: `Transferencia pendiente: ${item.nombre_es}`, detalle: `${v.nombre} · $${monto} · ref. ${referencia}`, enlace: '/marketing/mi-pagina' }).catch(() => undefined)
  return { compra: compra.id, monto, transferencia: { texto: textoTransferencia(tr), referencia, correo } }
}

/** Marca pagada una compra (verificada antes por quien llama) y la entrega. Idempotente. */
export async function confirmarCompra(id: string, p: { pasarelaId?: string; respuesta?: unknown; por?: string }) {
  const { data: c } = await db().from('pagina_compras').select('*').eq('id', id).maybeSingle()
  if (!c) throw new Error('Compra no encontrada')
  if (['pagado', 'entregado'].includes(c.estado)) return c
  await db().from('pagina_compras').update({ estado: 'pagado', pagado_at: new Date().toISOString(), pasarela_id: p.pasarelaId || c.pasarela_id, respuesta: p.respuesta ?? c.respuesta }).eq('id', id)
  const { data: comprador } = await db().from('pagina_visitantes').select('lead_id').eq('id', c.visitante_id).maybeSingle()
  await registrarVentaEnLead(comprador?.lead_id, c.codigo, Number(c.monto) || 0).catch((e) => console.error('[pagina] venta en lead', e))
  // Meta: la compra se cuenta desde el servidor (el navegador ya está en la pasarela). Mismo Pixel que la página.
  void (async () => {
    const { data: v } = await db().from('pagina_visitantes').select('nombre,telefono,email,pagina_slug').eq('id', c.visitante_id).maybeSingle()
    const reels = esReels(c.codigo)
    const m = ((c.detalle as { meta?: Record<string, string> })?.meta) || {}
    const pixelId = (reels && pixelReels()) || pixelDePagina(v?.pagina_slug ? (await leerPagina(v.pagina_slug)).pagina?.ajustes : null)
    const envio = await enviarEventoMeta({ evento: 'Purchase', eventId: `compra-${id}`, url: `${landingsUrl()}/${reels ? 'reels-inmobiliarios' : v?.pagina_slug || ''}`, fbp: m.fbp || null, fbc: m.fbc || null, ip: m.ip || null, ua: m.ua || null, nombre: v?.nombre, telefono: v?.telefono, email: v?.email,
      valor: Number(c.monto) || 0, contenido: c.codigo, contenidoId: c.codigo, categoria: 'pagina_personal', pixelId })
    if (!envio.ok) console.error('[meta] Purchase', id, envio.error)
  })().catch((e) => console.error('[meta] Purchase', id, e))
  return entregar(id)
}

/** Genera y guarda el entregable. Si falla, queda «error_entrega» y se avisa a dirección (el pago ya está hecho). */
export async function entregar(id: string) {
  const { data: c } = await db().from('pagina_compras').select('*, pagina_visitantes(nombre,telefono,lead_id,pagina_slug)').eq('id', id).maybeSingle()
  if (!c) throw new Error('Compra no encontrada')
  const v = c.pagina_visitantes as { nombre: string; telefono: string; lead_id: string | null; pagina_slug: string }
  try {
    const nombre = (await leerCatalogo(false)).find((x) => x.codigo === c.codigo)?.nombre_es || c.codigo
    const producto = PRODUCTOS[c.codigo]
    const enlace = `${landingsUrl()}/${v.pagina_slug}?compra=${c.id}`
    const avisar = (texto: string) => void enviarWhatsApp(v.telefono, texto, { phoneId: process.env.ACADEMY_WA_PHONE_ID, token: process.env.ACADEMY_WA_TOKEN, plantilla: false }).catch(() => undefined)
    const guardar = async (buffer: Buffer, ext: string, tipo: string) => {
      const ruta = `${CARPETA}/${c.id}.${ext}`
      const { error } = await db().storage.from(BUCKET).upload(ruta, buffer, { contentType: tipo, upsert: true })
      if (error) throw new Error(`No se pudo guardar el archivo: ${error.message}`)
      return ruta
    }

    // Revisión y encargo: se cobra, se prepara y queda esperando el «dale» de Byron en Mi página → Compras.
    if (producto && producto.entrega !== 'auto') {
      let nota = ''
      if (producto.entrega === 'revision') {
        const a = await generarEntregable(c.codigo, c.detalle, { nombre: v.nombre })
        await db().from('pagina_compras').update({ archivo: await guardar(a.buffer, a.ext, a.tipo), error: null }).eq('id', id)
        nota = 'El borrador está listo: revísalo y apruébalo para entregarlo.'
      } else {
        nota = await abrirEncargo(c.codigo, c.detalle)
        await db().from('pagina_compras').update({ error: null }).eq('id', id)
      }
      if (v.lead_id) await createActivity({ lead_id: v.lead_id, type: 'nota', description: `Compró «${nombre}» por $${c.monto} (${c.forma}, ref. ${c.referencia}). ${nota}` }).catch(() => undefined)
      await notificar({ nivel: 'importante', departamento: 'ventas', titulo: `Venta por entregar: ${nombre}`, detalle: `${v.nombre} · $${c.monto} · ${c.forma}\n${nota}\nEntrégalo desde Mi página → Compras (plazo prometido: ${producto.plazo_es || 'el acordado'}).`, enlace: '/marketing/mi-pagina' }).catch(() => undefined)
      avisar(`Recibimos tu pago de «${nombre}». Te lo entregamos en ${producto.plazo_es || 'los próximos días'}; lo verás en tus compras: ${enlace}`)
      const { data } = await db().from('pagina_compras').select('*').eq('id', id).maybeSingle()
      return data
    }

    let archivo: string | null = null
    // Kit Reels Inmo IA: se entrega solo la versión que la persona eligió (una sola vez). Sin elección, queda pagado y se le pide que elija.
    if (c.codigo === KIT_REELS) {
      const version = versionElegida(c.detalle)
      if (!version) {
        await db().from('pagina_compras').update({ error: null }).eq('id', id)
        if (v.lead_id) await createActivity({ lead_id: v.lead_id, type: 'nota', description: `Compró «${nombre}» por $${c.monto} (${c.forma}, ref. ${c.referencia}). Falta que elija la versión A o B.` }).catch(() => undefined)
        avisar(`Recibimos tu pago de «${nombre}». Elige tu versión aquí (es una sola vez y no se cambia): ${enlace}`)
        const { data } = await db().from('pagina_compras').select('*').eq('id', id).maybeSingle()
        return data
      }
      const kit = armarKit(version, { titular: v.nombre, referencia: c.referencia, fecha: new Date(c.pagado_at || Date.now()) }, await invitacionFabrica())
      const ruta = `${CARPETA}/${c.id}/${kit.nombre}`
      const { error } = await db().storage.from(BUCKET).upload(ruta, kit.buffer, { contentType: 'application/zip', upsert: true })
      if (error) throw new Error(`No se pudo guardar el kit: ${error.message}`)
      archivo = ruta
    } else if (c.codigo === 'INFORME_LOTE') {
      const { pdf } = await generarInformeLote(c.detalle as DatosInforme, { nombre: v.nombre })
      archivo = await guardar(pdf, 'pdf', 'application/pdf')
    } else if (producto) {
      const a = await generarEntregable(c.codigo, c.detalle, { nombre: v.nombre })
      archivo = await guardar(a.buffer, a.ext, a.tipo)
    }
    await db().from('pagina_compras').update({ estado: 'entregado', archivo, entregado_at: new Date().toISOString(), error: null }).eq('id', id)
    if (v.lead_id) await createActivity({ lead_id: v.lead_id, type: 'nota', description: `Compró «${nombre}» por $${c.monto} (${c.forma}, ref. ${c.referencia})${archivo ? '. Entregado.' : '.'}` }).catch(() => undefined)
    await notificar({ nivel: 'importante', departamento: 'ventas', titulo: `Venta desde tu página: ${nombre}`, detalle: `${v.nombre} · $${c.monto} · ${c.forma}${AGENDABLES[c.codigo] ? '\nLa persona elige su horario en la página; te llega el aviso cuando agende.' : ''}`, enlace: v.lead_id ? `/leads/${v.lead_id}` : '/marketing/mi-pagina' }).catch(() => undefined)
    // Aviso a quien compró por el número de AiUDA, solo si la conversación está abierta (sin plantilla).
    avisar(archivo ? `Tu «${nombre}» está listo: ${enlace}` : AGENDABLES[c.codigo] ? `Recibimos tu pago de «${nombre}». Elige tu horario aquí: ${enlace}` : `Recibimos tu pago de «${nombre}». Te escribimos para coordinar la fecha.`)
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    await db().from('pagina_compras').update({ estado: 'error_entrega', error: msg.slice(0, 500) }).eq('id', id)
    await notificar({ nivel: 'importante', departamento: 'ventas', titulo: 'Compra pagada sin entregar', detalle: `${v.nombre} · ${c.codigo} · ref. ${c.referencia}: ${msg}. Reintenta desde Mi página → Compras.`, enlace: '/marketing/mi-pagina' }).catch(() => undefined)
  }
  const { data } = await db().from('pagina_compras').select('*').eq('id', id).maybeSingle()
  return data
}

/**
 * Kit Reels Inmo IA: la persona elige su versión UNA sola vez (Byron, 19-nov: «no puede tener las dos»). La elección queda en la venta
 * (`detalle.version_kit`) y se entrega esa versión. Si dos clics llegan a la vez, gana el primero (escritura condicional).
 */
export async function elegirVersionKit(v: VisitantePase, compraId: string, version: VersionKit) {
  const { data: c } = await db().from('pagina_compras').select('id,codigo,estado,detalle,referencia').eq('id', compraId).eq('visitante_id', v.id).maybeSingle()
  if (!c || c.codigo !== KIT_REELS) throw new Error('Compra no encontrada.')
  const ya = versionElegida(c.detalle)
  if (ya && ya !== version) throw new Error(`Ya elegiste la versión ${VERSIONES_KIT[ya].letra}. No se puede cambiar.`)
  if (!ya) {
    if (!['pagado', 'error_entrega'].includes(c.estado)) throw new Error('Primero se tiene que confirmar el pago.')
    const detalle = { ...((c.detalle as object) || {}), version_kit: version, version_kit_at: new Date().toISOString() }
    const { data: hecho } = await db().from('pagina_compras').update({ detalle }).eq('id', c.id).is('detalle->>version_kit', null).select('id')
    if (!hecho?.length) {
      const { data: otra } = await db().from('pagina_compras').select('detalle').eq('id', c.id).maybeSingle()
      const quedo = versionElegida(otra?.detalle)
      if (quedo && quedo !== version) throw new Error(`Ya elegiste la versión ${VERSIONES_KIT[quedo].letra}. No se puede cambiar.`)
    }
    if (v.lead_id) await createActivity({ lead_id: v.lead_id, type: 'nota', description: `Kit Reels Inmo IA (ref. ${c.referencia}): eligió la versión ${VERSIONES_KIT[version].letra} · ${VERSIONES_KIT[version].nombre}.` }).catch(() => undefined)
  }
  const { data: actual } = await db().from('pagina_compras').select('estado').eq('id', c.id).maybeSingle()
  if (actual && ['pagado', 'error_entrega'].includes(actual.estado)) return entregar(c.id)
  return actual
}

/**
 * Entrega a mano (encargos y borradores revisados): Byron aprueba en Mi página → Compras.
 * `enlace` es el link del entregable (carpeta de reels, ebook); sin él se entrega el borrador ya guardado.
 */
export async function entregarAprobado(id: string, enlace?: string) {
  const { data: c } = await db().from('pagina_compras').select('*, pagina_visitantes(nombre,telefono,lead_id,pagina_slug)').eq('id', id).maybeSingle()
  if (!c) throw new Error('Compra no encontrada')
  if (c.estado !== 'pagado') throw new Error('Solo se entrega una compra pagada.')
  const url = (enlace || '').trim()
  if (url && !/^https:\/\/\S+$/.test(url)) throw new Error('El enlace debe empezar con https://')
  const archivo = url || c.archivo
  if (!archivo) throw new Error('Pega el enlace del entregable.')
  await db().from('pagina_compras').update({ estado: 'entregado', archivo, entregado_at: new Date().toISOString(), error: null }).eq('id', id)
  const v = c.pagina_visitantes as { nombre: string; telefono: string; lead_id: string | null; pagina_slug: string }
  const nombre = (await leerCatalogo(false)).find((x) => x.codigo === c.codigo)?.nombre_es || c.codigo
  if (v.lead_id) await createActivity({ lead_id: v.lead_id, type: 'nota', description: `Se entregó «${nombre}» (ref. ${c.referencia}).` }).catch(() => undefined)
  void enviarWhatsApp(v.telefono, `Tu «${nombre}» está listo: ${landingsUrl()}/${v.pagina_slug}?compra=${c.id}`, { phoneId: process.env.ACADEMY_WA_PHONE_ID, token: process.env.ACADEMY_WA_TOKEN, plantilla: false }).catch(() => undefined)
}

/** Enlace temporal (7 días) al archivo entregado; si se entregó con un enlace propio, ese mismo. */
export async function enlaceArchivo(archivo: string | null): Promise<string | null> {
  if (!archivo) return null
  if (/^https?:\/\//.test(archivo)) return archivo
  const { data } = await db().storage.from(BUCKET).createSignedUrl(archivo, 7 * 86400)
  return data?.signedUrl || null
}

/** PayPal: al volver de aprobar, se cobra la orden y se compara monto y referencia con la compra. */
export async function capturarPaypal(compraId: string) {
  const { data: c } = await db().from('pagina_compras').select('*').eq('id', compraId).maybeSingle()
  if (!c || c.forma !== 'paypal' || !c.pasarela_id) return null
  if (['pagado', 'entregado'].includes(c.estado)) return c
  const r = await capturarOrdenPaypal(c.pasarela_id)
  if (r.ok && r.referencia === c.referencia && Math.round(r.monto * 100) === Math.round(Number(c.monto) * 100)) return confirmarCompra(c.id, { pasarelaId: c.pasarela_id, respuesta: r.respuesta })
  await db().from('pagina_compras').update({ estado: r.ok ? 'por_verificar' : 'cancelado', respuesta: r.respuesta }).eq('id', c.id)
  const { data: quien } = await db().from('pagina_visitantes').select('lead_id').eq('id', c.visitante_id).maybeSingle()
  if (quien?.lead_id) await createActivity({ lead_id: quien.lead_id, type: 'nota', description: `PayPal ${r.ok ? 'no cuadra con la compra: por verificar' : 'no completó el pago'} (ref. ${c.referencia}).` }).catch(() => undefined)
  if (r.ok) await notificar({ nivel: 'importante', departamento: 'ventas', titulo: 'Pago de PayPal por verificar', detalle: `Ref. ${c.referencia}: el monto o la referencia no coinciden. Revísalo en PayPal.`, enlace: '/marketing/mi-pagina' }).catch(() => undefined)
  return null
}

/** Regalo de bienvenida (doc 35 §16): el informe del predio gratis, una sola vez por persona (por su WhatsApp, aunque se registre de nuevo). */
export async function bienvenidaUsada(v: VisitantePase): Promise<boolean> {
  const { data: mismos } = await db().from('pagina_visitantes').select('id').eq('telefono', v.telefono).limit(20)
  const ids = (mismos || []).map((x) => x.id)
  if (!ids.length) ids.push(v.id)
  const { count } = await db().from('pagina_compras').select('id', { count: 'exact', head: true }).in('visitante_id', ids).eq('detalle->>bienvenida', 'true')
  return (count || 0) > 0
}

export async function reclamarBienvenida(v: VisitantePase, detalle: Record<string, unknown>) {
  if (await bienvenidaUsada(v)) throw new Error('Tu regalo de bienvenida ya fue entregado. Lo ves en «Mis compras».')
  const { data: compra, error } = await db().from('pagina_compras').insert({
    visitante_id: v.id, codigo: 'INFORME_LOTE', detalle: { ...detalle, bienvenida: true }, monto: 0, forma: 'manual', estado: 'pagado',
    referencia: nuevaReferenciaCompra(), pagado_at: new Date().toISOString(),
  }).select('id').single()
  if (error || !compra) throw new Error('No se pudo preparar tu regalo.')
  if (v.lead_id) await createActivity({ lead_id: v.lead_id, type: 'nota', description: 'Recibió el regalo de bienvenida de la página: informe de su lote gratis.' }).catch(() => undefined)
  return entregar(compra.id)
}
