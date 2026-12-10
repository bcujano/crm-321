// PayPal (API de órdenes v2) para las compras sueltas de la página personal. Sin PAYPAL_CLIENT_ID y PAYPAL_CLIENT_SECRET
// no se ofrece: el botón de PayPal no aparece. PAYPAL_MODE=sandbox para pruebas; por defecto, en vivo.
export const paypalBase = () => (process.env.PAYPAL_MODE === 'sandbox' ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com')
export const paypalConfigurado = () => !!(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET)

export async function paypalToken(): Promise<string> {
  const cred = Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString('base64')
  const r = await fetch(`${paypalBase()}/v1/oauth2/token`, { method: 'POST', headers: { Authorization: `Basic ${cred}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials', signal: AbortSignal.timeout(15000) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || !j.access_token) throw new Error(`PayPal: no se pudo autenticar (${r.status})`)
  return j.access_token as string
}

/** Crea la orden y devuelve el enlace donde la persona aprueba el pago. */
export async function crearOrdenPaypal(p: { referencia: string; monto: number; descripcion: string; retorno: string; cancelar: string }): Promise<{ id: string; aprobar: string }> {
  const r = await fetch(`${paypalBase()}/v2/checkout/orders`, {
    method: 'POST', headers: { Authorization: `Bearer ${await paypalToken()}`, 'Content-Type': 'application/json', 'PayPal-Request-Id': p.referencia },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [{ reference_id: p.referencia, custom_id: p.referencia, description: p.descripcion.slice(0, 127), amount: { currency_code: 'USD', value: p.monto.toFixed(2) } }],
      payment_source: { paypal: { experience_context: { return_url: p.retorno, cancel_url: p.cancelar, user_action: 'PAY_NOW', shipping_preference: 'NO_SHIPPING' } } },
    }),
    signal: AbortSignal.timeout(20000),
  })
  const j = await r.json().catch(() => ({}))
  const aprobar = (j.links || []).find((l: { rel: string; href: string }) => l.rel === 'payer-action' || l.rel === 'approve')?.href
  if (!r.ok || !j.id || !aprobar) throw new Error(`PayPal: no se pudo crear la orden (${r.status})`)
  return { id: j.id, aprobar }
}

/** Cobra la orden aprobada. Devuelve el monto cobrado y la referencia para comparar con la compra. */
export async function capturarOrdenPaypal(id: string): Promise<{ ok: boolean; monto: number; referencia: string; respuesta: unknown }> {
  const r = await fetch(`${paypalBase()}/v2/checkout/orders/${encodeURIComponent(id)}/capture`, { method: 'POST', headers: { Authorization: `Bearer ${await paypalToken()}`, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(20000) })
  const j = await r.json().catch(() => ({}))
  const cap = j?.purchase_units?.[0]?.payments?.captures?.[0]
  return { ok: r.ok && j.status === 'COMPLETED' && cap?.status === 'COMPLETED', monto: Number(cap?.amount?.value) || 0, referencia: String(j?.purchase_units?.[0]?.reference_id || cap?.custom_id || ''), respuesta: j }
}
