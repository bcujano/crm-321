// Plan mensual de reels de aiuda. INMO (REELS_PLAN_10): se paga con una SUSCRIPCIÓN de PayPal (cobro automático cada mes), igual que
// el SaaS (lib/suscripciones/paypal.ts), pero para quien compra desde /reels-inmobiliarios (no es una empresa del CRM).
//  · El producto y el plan de PayPal se buscan por nombre y, si no existen, se crean (no hace falta guardar ids: el nombre lleva el precio,
//    así que si el precio cambia en el catálogo nace otro plan).
//  · La compra queda en pagina_compras (forma 'paypal', pasarela_id = id de la suscripción, custom_id = «reels:<id de la compra>»).
//  · Se confirma al volver de PayPal (se consulta el estado real) o con el aviso ACTIVATED / PAYMENT.SALE.COMPLETED del webhook.
//  · Cada renovación avisa a ventas y queda en el detalle de la compra; si PayPal suspende o cancela, también.
import { getServiceClient } from '@/lib/supabase'
import { notificar } from '@/lib/notificar'
import { createActivity } from '@/lib/leads-service'
import { registrarVentaEnLead } from './venta-lead'
import { paypalBase, paypalToken } from './paypal'
import { consultarSuscripcionPaypal, crearSuscripcionPaypal } from '@/lib/suscripciones/paypal'

export const PLAN_REELS = 'REELS_PLAN_10'
/** Los planes mensuales y cuántos reels trae cada uno. */
export const PLANES_REELS: Record<string, number> = { [PLAN_REELS]: 20, REELS_PLAN_60: 60 }
export const esPlanReels = (codigo: string) => codigo in PLANES_REELS
const MARCA = 'aiuda. INMO'
const NOMBRE_PRODUCTO = `${MARCA} · Plan mensual de reels`
const db = () => getServiceClient()

async function paypal(ruta: string, o: { metodo?: 'GET' | 'POST'; cuerpo?: unknown; idPeticion?: string } = {}) {
  const r = await fetch(`${paypalBase()}${ruta}`, {
    method: o.metodo || 'GET',
    headers: { Authorization: `Bearer ${await paypalToken()}`, 'Content-Type': 'application/json', ...(o.idPeticion ? { 'PayPal-Request-Id': o.idPeticion } : {}), Prefer: 'return=representation' },
    body: o.cuerpo === undefined ? undefined : JSON.stringify(o.cuerpo), signal: AbortSignal.timeout(20000),
  })
  const t = await r.text()
  let json: Record<string, unknown> = {}
  try { json = t ? JSON.parse(t) : {} } catch { /* vacío */ }
  return { ok: r.ok, http: r.status, json }
}

/** Producto de PayPal del plan (se busca por nombre; si no está, se crea). */
async function productoReels(): Promise<string> {
  for (let pagina = 1; pagina <= 10; pagina++) {
    const r = await paypal(`/v1/catalogs/products?page_size=20&page=${pagina}`)
    const lista = (r.json.products as { id: string; name: string }[]) || []
    const hay = lista.find((p) => p.name === NOMBRE_PRODUCTO)
    if (hay) return hay.id
    if (lista.length < 20) break
  }
  const c = await paypal('/v1/catalogs/products', { metodo: 'POST', idPeticion: 'prod-reels-aiuda-inmo', cuerpo: { name: NOMBRE_PRODUCTO, type: 'SERVICE', category: 'SOFTWARE' } })
  if (!c.ok || !c.json.id) throw new Error(`PayPal: no se pudo crear el producto (${c.http})`)
  return String(c.json.id)
}

/** Plan mensual de PayPal con este precio (se busca por nombre; si no está, se crea). */
export async function planReels(precio: number, reels = 20): Promise<string> {
  const productoId = await productoReels()
  const nombre = `${MARCA} · ${reels} reels al mes · $${precio.toFixed(2)}`
  for (let pagina = 1; pagina <= 10; pagina++) {
    const r = await paypal(`/v1/billing/plans?product_id=${encodeURIComponent(productoId)}&page_size=20&page=${pagina}&total_required=false`)
    const lista = (r.json.plans as { id: string; name: string; status: string }[]) || []
    const hay = lista.find((p) => p.name === nombre && p.status === 'ACTIVE')
    if (hay) return hay.id
    if (lista.length < 20) break
  }
  const c = await paypal('/v1/billing/plans', {
    metodo: 'POST', idPeticion: `plan-reels-${reels}-${precio.toFixed(2)}`,
    cuerpo: {
      product_id: productoId, name: nombre, status: 'ACTIVE',
      billing_cycles: [{ frequency: { interval_unit: 'MONTH', interval_count: 1 }, tenure_type: 'REGULAR', sequence: 1, total_cycles: 0, pricing_scheme: { fixed_price: { value: precio.toFixed(2), currency_code: 'USD' } } }],
      payment_preferences: { auto_bill_outstanding: true, payment_failure_threshold: 3 },
    },
  })
  if (!c.ok || !c.json.id) throw new Error(`PayPal: no se pudo crear el plan (${c.http})`)
  return String(c.json.id)
}

/** Crea la suscripción de esta compra y devuelve el enlace donde la persona la aprueba en PayPal. */
export async function suscripcionReels(p: { compraId: string; nombre: string; email: string | null; precio: number; reels?: number; retorno: string; cancelar: string }) {
  const planId = await planReels(p.precio, p.reels)
  return crearSuscripcionPaypal({ planId, suscripcionId: `reels:${p.compraId}`, nombre: p.nombre, email: p.email || 'sin-correo@example.com', marca: MARCA, retorno: p.retorno, cancelar: p.cancelar })
}

/** Al volver de PayPal: se consulta la suscripción de verdad (no se confía en la dirección) y, si está activa, se confirma la compra. */
export async function confirmarPlanReels(compraId: string): Promise<'ok' | 'pendiente'> {
  const { data: c } = await db().from('pagina_compras').select('id,estado,codigo,pasarela_id,forma').eq('id', compraId).maybeSingle()
  if (!c || !esPlanReels(c.codigo) || c.forma !== 'paypal' || !c.pasarela_id) return 'pendiente'
  if (['pagado', 'entregado'].includes(c.estado)) return 'ok'
  const e = await consultarSuscripcionPaypal(String(c.pasarela_id))
  if (!e || !['ACTIVE'].includes(e.estado)) return 'pendiente'
  const { confirmarCompra } = await import('./compras')
  await confirmarCompra(c.id, { pasarelaId: String(c.pasarela_id), respuesta: e, por: 'paypal-suscripcion' })
  return 'ok'
}

interface Evento { id?: string; event_type?: string; resource?: Record<string, unknown> }

async function compraDeSuscripcion(subId: string) {
  const { data } = await db().from('pagina_compras').select('id,codigo,estado,monto,referencia,detalle,visitante_id,pagina_visitantes(nombre,lead_id)').in('codigo', Object.keys(PLANES_REELS)).eq('pasarela_id', subId).maybeSingle()
  return data
}

/** Aviso (webhook) de PayPal. Devuelve true si era de un plan de reels (y ya se atendió); false si no es nuestro. */
export async function avisoReels(evento: Evento): Promise<boolean> {
  const r = evento.resource || {}
  const tipo = String(evento.event_type || '')
  const custom = String(r.custom_id || '')
  // 1 · activación: la compra queda pagada aunque la persona no haya vuelto a la página
  if (tipo === 'BILLING.SUBSCRIPTION.ACTIVATED' && custom.startsWith('reels:')) { await confirmarPlanReels(custom.slice(6)); return true }
  const subId = String(r.billing_agreement_id || r.id || '')
  if (!subId.startsWith('I-')) return false
  const compra = await compraDeSuscripcion(subId)
  if (!compra) return false
  const v = compra.pagina_visitantes as unknown as { nombre?: string; lead_id?: string | null } | null
  const quien = `${v?.nombre || 'Cliente'} · ref. ${compra.referencia}`
  if (tipo === 'PAYMENT.SALE.COMPLETED') {
    const monto = Number((r.amount as { total?: string } | undefined)?.total) || 0
    if (['creado', 'por_verificar'].includes(String(compra.estado))) { await confirmarPlanReels(compra.id); return true }   // primer cobro
    const det = (compra.detalle as Record<string, unknown>) || {}
    const ren = ((det.renovaciones as unknown[]) || []).concat([{ fecha: new Date().toISOString().slice(0, 10), monto, venta: String(r.id || '') }])
    await db().from('pagina_compras').update({ detalle: { ...det, renovaciones: ren, plan_estado: 'activo' } }).eq('id', compra.id)
    await registrarVentaEnLead(v?.lead_id, compra.codigo, monto).catch(() => undefined)
    await notificar({ nivel: 'importante', departamento: 'ventas', titulo: 'Plan mensual de reels: nuevo mes cobrado', detalle: `${quien} · $${monto}. Toca la tanda del mes ${ren.length + 1} (${PLANES_REELS[compra.codigo]} reels).`, enlace: '/marketing/mi-pagina' }).catch(() => undefined)
    if (v?.lead_id) await createActivity({ lead_id: v.lead_id, type: 'nota', description: `Se cobró un nuevo mes del plan de ${PLANES_REELS[compra.codigo]} reels ($${monto}, PayPal automático).` }).catch(() => undefined)
    return true
  }
  const baja: Record<string, string> = { 'BILLING.SUBSCRIPTION.CANCELLED': 'cancelado', 'BILLING.SUBSCRIPTION.EXPIRED': 'vencido', 'BILLING.SUBSCRIPTION.SUSPENDED': 'suspendido', 'BILLING.SUBSCRIPTION.PAYMENT.FAILED': 'cobro fallido' }
  if (baja[tipo]) {
    const det = (compra.detalle as Record<string, unknown>) || {}
    await db().from('pagina_compras').update({ detalle: { ...det, plan_estado: baja[tipo] } }).eq('id', compra.id)
    await notificar({ nivel: 'importante', departamento: 'ventas', titulo: `Plan mensual de reels: ${baja[tipo]}`, detalle: `${quien}. PayPal avisó «${tipo}». No hay más tandas hasta que renueve.`, enlace: '/marketing/mi-pagina' }).catch(() => undefined)
    if (v?.lead_id) await createActivity({ lead_id: v.lead_id, type: 'nota', description: `Plan de ${PLANES_REELS[compra.codigo]} reels: ${baja[tipo]} (PayPal).` }).catch(() => undefined)
    return true
  }
  return false
}
