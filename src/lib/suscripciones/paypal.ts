// PayPal Subscriptions (API de facturación v1): el cobro automático de cada período. Mismas credenciales que las compras sueltas
// (PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_MODE=sandbox para pruebas). Para recibir los avisos de PayPal hace falta además
// PAYPAL_WEBHOOK_ID (el id del webhook creado en el panel de PayPal que apunta a /api/publico/saas/paypal-aviso).
// Sin credenciales no se ofrece «PayPal automático».
import { paypalBase, paypalConfigurado, paypalToken } from '@/lib/pagina/paypal'
import type { Periodo } from './reglas'

export { paypalConfigurado }
export const webhookPaypalConfigurado = () => !!process.env.PAYPAL_WEBHOOK_ID

async function llamar(ruta: string, o: { metodo?: 'GET' | 'POST'; cuerpo?: unknown; idPeticion?: string } = {}) {
  const r = await fetch(`${paypalBase()}${ruta}`, {
    method: o.metodo || 'GET',
    headers: { Authorization: `Bearer ${await paypalToken()}`, 'Content-Type': 'application/json', ...(o.idPeticion ? { 'PayPal-Request-Id': o.idPeticion } : {}), Prefer: 'return=representation' },
    body: o.cuerpo === undefined ? undefined : JSON.stringify(o.cuerpo),
    signal: AbortSignal.timeout(20000),
  })
  const texto = await r.text()
  let json: Record<string, unknown> = {}
  try { json = texto ? JSON.parse(texto) : {} } catch { /* respuesta vacía (204) */ }
  return { ok: r.ok, http: r.status, json }
}

const mensajeError = (j: Record<string, unknown>) => String((j.message as string) || (j.name as string) || 'sin detalle')

/** Producto de PayPal al que cuelgan los planes (uno por plan del sistema; se crea la primera vez). */
export async function crearProductoPaypal(nombre: string, idPeticion: string): Promise<string> {
  const r = await llamar('/v1/catalogs/products', { metodo: 'POST', idPeticion, cuerpo: { name: nombre.slice(0, 127), type: 'SERVICE', category: 'SOFTWARE' } })
  if (!r.ok || !r.json.id) throw new Error(`PayPal: no se pudo crear el producto (${r.http}: ${mensajeError(r.json)})`)
  return String(r.json.id)
}

/** Plan de cobro recurrente (mensual o anual) con su precio. Si el precio cambia en el sistema, se crea otro plan en PayPal. */
export async function crearPlanPaypal(p: { productoId: string; nombre: string; periodo: Periodo; precio: number; cuotaInicial: number; idPeticion: string }): Promise<string> {
  const dinero = (v: number) => ({ value: v.toFixed(2), currency_code: 'USD' })
  const r = await llamar('/v1/billing/plans', {
    metodo: 'POST', idPeticion: p.idPeticion,
    cuerpo: {
      product_id: p.productoId, name: `${p.nombre} · ${p.periodo}`.slice(0, 127), status: 'ACTIVE',
      billing_cycles: [{ frequency: { interval_unit: p.periodo === 'anual' ? 'YEAR' : 'MONTH', interval_count: 1 }, tenure_type: 'REGULAR', sequence: 1, total_cycles: 0, pricing_scheme: { fixed_price: dinero(p.precio) } }],
      payment_preferences: { auto_bill_outstanding: true, ...(p.cuotaInicial > 0 ? { setup_fee: dinero(p.cuotaInicial), setup_fee_failure_action: 'CANCEL' } : {}), payment_failure_threshold: 3 },
    },
  })
  if (!r.ok || !r.json.id) throw new Error(`PayPal: no se pudo crear el plan (${r.http}: ${mensajeError(r.json)})`)
  return String(r.json.id)
}

/** Crea la suscripción y devuelve el enlace donde la persona la aprueba en PayPal. `custom_id` = id de la suscripción del sistema. */
export async function crearSuscripcionPaypal(p: { planId: string; suscripcionId: string; nombre: string; email: string; marca: string; retorno: string; cancelar: string }): Promise<{ id: string; aprobar: string }> {
  const [dado, ...resto] = p.nombre.trim().split(/\s+/)
  const r = await llamar('/v1/billing/subscriptions', {
    metodo: 'POST', idPeticion: `sus-${p.suscripcionId}`,
    cuerpo: {
      plan_id: p.planId, custom_id: p.suscripcionId,
      subscriber: { name: { given_name: dado || 'Cliente', surname: resto.join(' ') || '-' }, email_address: p.email },
      application_context: { brand_name: p.marca.slice(0, 127), locale: 'es-EC', shipping_preference: 'NO_SHIPPING', user_action: 'SUBSCRIBE_NOW', payment_method: { payer_selected: 'PAYPAL', payee_preferred: 'IMMEDIATE_PAYMENT_REQUIRED' }, return_url: p.retorno, cancel_url: p.cancelar },
    },
  })
  const aprobar = ((r.json.links as { rel: string; href: string }[]) || []).find((l) => l.rel === 'approve')?.href
  if (!r.ok || !r.json.id || !aprobar) throw new Error(`PayPal: no se pudo crear la suscripción (${r.http}: ${mensajeError(r.json)})`)
  return { id: String(r.json.id), aprobar }
}

export interface EstadoPaypal { estado: string; proximoCobro: string | null; ultimoPago: { monto: number; fecha: string } | null; suscripcionId: string | null }

/** Estado real de la suscripción en PayPal (ACTIVE, APPROVAL_PENDING, SUSPENDED, CANCELLED, EXPIRED). */
export async function consultarSuscripcionPaypal(id: string): Promise<EstadoPaypal | null> {
  const r = await llamar(`/v1/billing/subscriptions/${encodeURIComponent(id)}`)
  if (!r.ok) return null
  const info = (r.json.billing_info || {}) as { next_billing_time?: string; last_payment?: { amount?: { value?: string }; time?: string } }
  return {
    estado: String(r.json.status || ''), suscripcionId: (r.json.custom_id as string) || null,
    proximoCobro: info.next_billing_time ? info.next_billing_time.slice(0, 10) : null,
    ultimoPago: info.last_payment?.amount?.value ? { monto: Number(info.last_payment.amount.value), fecha: String(info.last_payment.time || '').slice(0, 10) } : null,
  }
}

export async function cancelarSuscripcionPaypal(id: string, motivo: string): Promise<boolean> {
  const r = await llamar(`/v1/billing/subscriptions/${encodeURIComponent(id)}/cancel`, { metodo: 'POST', cuerpo: { reason: motivo.slice(0, 120) || 'Baja pedida por la empresa' } })
  return r.ok || r.http === 422 // 422: ya estaba cancelada
}

/** Comprueba que el aviso lo mandó PayPal de verdad (firma). Sin PAYPAL_WEBHOOK_ID se rechaza todo: nunca se confía a ciegas. */
export async function avisoPaypalValido(cabeceras: Headers, evento: unknown): Promise<boolean> {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID
  if (!webhookId || !paypalConfigurado()) return false
  const h = (k: string) => cabeceras.get(k) || ''
  const r = await llamar('/v1/notifications/verify-webhook-signature', {
    metodo: 'POST',
    cuerpo: { auth_algo: h('paypal-auth-algo'), cert_url: h('paypal-cert-url'), transmission_id: h('paypal-transmission-id'), transmission_sig: h('paypal-transmission-sig'), transmission_time: h('paypal-transmission-time'), webhook_id: webhookId, webhook_event: evento },
  })
  return r.ok && r.json.verification_status === 'SUCCESS'
}
