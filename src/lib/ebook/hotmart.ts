// Conexión con Hotmart (solo lectura): productos y ventas. Las credenciales viven en variables de entorno de Vercel (nunca en el código ni en pantalla):
//   HOTMART_CLIENT_ID · HOTMART_CLIENT_SECRET · HOTMART_HOTTOK (la firma que Hotmart manda en cada webhook) · HOTMART_SANDBOX=1 (para probar con credenciales de prueba).
// Aviso: Hotmart no publica un endpoint para CREAR productos; el producto se crea una vez en Hotmart y aquí se vincula. Los nombres de campos de las respuestas se leen con cuidado
// (si un campo no viene, el neto queda vacío y el sistema usa la regla de la plataforma en vez de inventar un número).
const sandbox = () => process.env.HOTMART_SANDBOX === '1'
export const hotmartConfigurado = () => !!(process.env.HOTMART_CLIENT_ID && process.env.HOTMART_CLIENT_SECRET)
const API = () => (sandbox() ? 'https://sandbox.hotmart.com' : 'https://developers.hotmart.com')
const SEC = () => (sandbox() ? 'https://sandbox.hotmart.com' : 'https://api-sec-vlc.hotmart.com')

/** Limpia una credencial pegada en Vercel: quita espacios y saltos de línea, y si quedó duplicada (el mismo valor pegado dos veces seguidas) deja una sola. */
const limpio = (v?: string) => {
  const t = (v || '').replace(/\s+/g, '')
  return t.length % 2 === 0 && t.length > 0 && t.slice(0, t.length / 2) === t.slice(t.length / 2) ? t.slice(0, t.length / 2) : t
}
const credId = () => limpio(process.env.HOTMART_CLIENT_ID), credSecreto = () => limpio(process.env.HOTMART_CLIENT_SECRET)

let cache: { token: string; hasta: number } | null = null
async function token(): Promise<string> {
  if (cache && cache.hasta > Date.now() + 30_000) return cache.token
  const id = credId(), sec = credSecreto()
  if (!id || !sec) throw new Error('Faltan HOTMART_CLIENT_ID y HOTMART_CLIENT_SECRET en las variables de entorno.')
  const basic = Buffer.from(`${id}:${sec}`).toString('base64')
  const r = await fetch(`${SEC()}/security/oauth/token?grant_type=client_credentials&client_id=${encodeURIComponent(id)}&client_secret=${encodeURIComponent(sec)}`, { method: 'POST', headers: { Authorization: `Basic ${basic}`, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(20000) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || !j.access_token) throw new Error(`Hotmart rechazó las credenciales (${r.status}). ${j.error_description || j.error || ''}`.trim())
  cache = { token: j.access_token, hasta: Date.now() + (Number(j.expires_in) || 3600) * 1000 }
  return cache.token
}

async function hm<T>(ruta: string, params: Record<string, string | number | string[] | undefined> = {}): Promise<T> {
  const u = new URL(`${API()}${ruta}`)
  for (const [k, v] of Object.entries(params)) { if (v === undefined) continue; for (const x of Array.isArray(v) ? v : [v]) u.searchParams.append(k, String(x)) }
  const r = await fetch(u, { headers: { Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(30000) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(`Hotmart ${r.status}: ${j.error_description || j.error || j.message || 'sin detalle'}`)
  return j as T
}

/** Diagnóstico de la conexión: prueba el token contra cada servidor de Hotmart y dice cuál acepta las credenciales (sin mostrar ningún secreto). */
export async function diagnostico(): Promise<{ intento: string; status: number; mensaje: string }[]> {
  const id = credId(), sec = credSecreto()
  if (!id || !sec) return [{ intento: 'variables', status: 0, mensaje: 'Faltan HOTMART_CLIENT_ID o HOTMART_CLIENT_SECRET.' }]
  const basic = Buffer.from(`${id}:${sec}`).toString('base64')
  const out: { intento: string; status: number; mensaje: string }[] = []
  out.push({ intento: 'variables', status: 0, mensaje: `ID de ${id.length} caracteres, secreto de ${sec.length} caracteres (se limpian espacios y valores duplicados; un ID normal tiene 36)` })
  for (const [nombre, host] of [['servidor real', 'https://api-sec-vlc.hotmart.com'], ['servidor de pruebas (sandbox)', 'https://sandbox.hotmart.com']] as const) {
    try {
      const r = await fetch(`${host}/security/oauth/token?grant_type=client_credentials&client_id=${encodeURIComponent(id)}&client_secret=${encodeURIComponent(sec)}`, { method: 'POST', headers: { Authorization: `Basic ${basic}`, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(20000) })
      const j = await r.json().catch(() => ({}))
      out.push({ intento: nombre, status: r.status, mensaje: r.ok && j.access_token ? 'ACEPTA las credenciales' : String(j.error_description || j.error || 'rechazada').slice(0, 160) })
    } catch (e) { out.push({ intento: nombre, status: 0, mensaje: e instanceof Error ? e.message.slice(0, 120) : 'sin respuesta' }) }
  }
  return out
}

export interface ProductoHotmart { id: number; name: string; status: string; format: string; ucode: string }
interface Pagina<T> { items?: T[]; page_info?: { next_page_token?: string } }

export async function listarProductos(): Promise<ProductoHotmart[]> {
  const out: ProductoHotmart[] = []
  let page_token: string | undefined
  for (let i = 0; i < 10; i++) {
    const r = await hm<Pagina<Record<string, unknown>>>('/products/api/v1/products', { max_results: 50, page_token })
    for (const x of r.items || []) out.push({ id: Number(x.id), name: String(x.name || ''), status: String(x.status || ''), format: String(x.format || ''), ucode: String(x.ucode || '') })
    page_token = r.page_info?.next_page_token
    if (!page_token) break
  }
  return out
}

/** Precio de la oferta principal de un producto (USD). Si Hotmart no lo devuelve o está en otra moneda, 0: el precio se ajusta a mano en Negocio. */
export async function precioPrincipal(ucode: string): Promise<number> {
  if (!ucode) return 0
  const r = await hm<Pagina<Record<string, unknown>>>(`/products/api/v1/products/${encodeURIComponent(ucode)}/offers`, { max_results: 20 })
  const items = r.items || []
  const of = items.find((x) => x.is_main_offer === true) || items[0]
  const pr = (of?.price || {}) as { value?: number; currency_code?: string }
  return Number.isFinite(Number(pr.value)) && (!pr.currency_code || pr.currency_code === 'USD') ? Math.round(Number(pr.value) * 100) / 100 : 0
}

export interface VentasMes { unidades: number; devoluciones: number; bruto_usd: number | null; neto_usd: number | null; moneda_distinta: boolean; transacciones: number }
const APROBADAS = ['APPROVED', 'COMPLETE'], DEVUELTAS = ['REFUNDED', 'CHARGEBACK']

/** Ventas de un producto en un mes (hora de Ecuador, UTC-5), contadas desde el historial de ventas de Hotmart. */
export async function ventasDelMes(productId: number, periodo: string): Promise<VentasMes> {
  const [a, m] = periodo.split('-').map(Number)
  const ini = Date.UTC(a, m - 1, 1, 5), fin = Date.UTC(a, m, 1, 5) - 1
  let unidades = 0, devoluciones = 0, bruto = 0, neto = 0, netoCompleto = true, otraMoneda = false, n = 0
  let page_token: string | undefined
  for (let i = 0; i < 20; i++) {
    const r = await hm<Pagina<Record<string, unknown>>>('/payments/api/v1/sales/history', { product_id: productId, start_date: ini, end_date: fin, transaction_status: [...APROBADAS, ...DEVUELTAS], max_results: 100, page_token })
    for (const x of r.items || []) {
      const p = (x.purchase || {}) as Record<string, unknown>
      const estado = String(p.status || '').toUpperCase(), precio = (p.price || {}) as { value?: number; currency_code?: string }
      n++
      if (precio.currency_code && precio.currency_code !== 'USD') otraMoneda = true
      if (DEVUELTAS.includes(estado)) { devoluciones++; continue }
      if (!APROBADAS.includes(estado)) continue
      unidades++
      const v = Number(precio.value); if (Number.isFinite(v)) bruto += v
      // Neto: la comisión del productor si viene; si no, precio menos la tarifa de Hotmart; si tampoco, queda sin dato.
      const com = (Array.isArray(x.commissions) ? x.commissions : (x.commissions && typeof x.commissions === 'object' ? Object.values(x.commissions as object) : [])) as Record<string, unknown>[]
      const prod = com.find((c) => String(c?.source || '').toUpperCase() === 'PRODUCER')
      const fee = ((p.hotmart_fee || {}) as { total?: number }).total
      if (prod && Number.isFinite(Number(prod.value))) neto += Number(prod.value)
      else if (Number.isFinite(v) && Number.isFinite(Number(fee))) neto += v - Number(fee)
      else netoCompleto = false
    }
    page_token = r.page_info?.next_page_token
    if (!page_token) break
  }
  const r2 = (x: number) => Math.round(x * 100) / 100
  return { unidades, devoluciones, bruto_usd: unidades && !otraMoneda ? r2(bruto) : null, neto_usd: unidades && netoCompleto && !otraMoneda ? r2(neto) : null, moneda_distinta: otraMoneda, transacciones: n }
}
