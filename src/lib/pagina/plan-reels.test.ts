import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/supabase', () => ({ getServiceClient: () => ({}) }))
vi.mock('@/lib/notificar', () => ({ notificar: vi.fn() }))
vi.mock('@/lib/leads-service', () => ({ createActivity: vi.fn() }))

import { planReels } from './plan-reels'

type Llamada = { url: string; metodo: string; cuerpo?: Record<string, unknown> }
let llamadas: Llamada[] = []

function simular(productos: unknown[], planes: unknown[]) {
  llamadas = []
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    const u = String(url), metodo = init?.method || 'GET'
    let cuerpo: Record<string, unknown> | undefined
    try { cuerpo = init?.body ? JSON.parse(String(init.body)) : undefined } catch { cuerpo = undefined }   // el pedido del token no es JSON
    llamadas.push({ url: u, metodo, cuerpo })
    const json = (x: unknown) => new Response(JSON.stringify(x), { status: 200 })
    if (u.includes('/oauth2/token')) return json({ access_token: 't' })
    if (u.includes('/catalogs/products') && metodo === 'GET') return json({ products: productos })
    if (u.includes('/catalogs/products')) return json({ id: 'PROD-NUEVO' })
    if (u.includes('/billing/plans') && metodo === 'GET') return json({ plans: planes })
    if (u.includes('/billing/plans')) return json({ id: 'P-NUEVO' })
    return json({})
  }))
}

describe('plan mensual de reels (PayPal)', () => {
  beforeEach(() => { process.env.PAYPAL_CLIENT_ID = 'a'; process.env.PAYPAL_CLIENT_SECRET = 'b' })
  afterEach(() => vi.unstubAllGlobals())

  it('reutiliza el plan que ya existe con ese precio', async () => {
    simular([{ id: 'PROD-1', name: 'aiuda. INMO · Plan mensual de reels' }], [{ id: 'P-1', name: 'aiuda. INMO · 10 reels al mes · $297.00', status: 'ACTIVE' }])
    expect(await planReels(297)).toBe('P-1')
    expect(llamadas.some((l) => l.metodo === 'POST' && l.url.includes('/billing/plans'))).toBe(false)
  })

  it('crea producto y plan mensual (cobro automático, sin fin) cuando no existen, con el precio del catálogo', async () => {
    simular([], [])
    expect(await planReels(297)).toBe('P-NUEVO')
    const plan = llamadas.find((l) => l.metodo === 'POST' && l.url.includes('/billing/plans'))!.cuerpo as { product_id: string; billing_cycles: { frequency: { interval_unit: string }; total_cycles: number; pricing_scheme: { fixed_price: { value: string } } }[] }
    expect(plan.product_id).toBe('PROD-NUEVO')
    expect(plan.billing_cycles[0].frequency.interval_unit).toBe('MONTH')
    expect(plan.billing_cycles[0].total_cycles).toBe(0)
    expect(plan.billing_cycles[0].pricing_scheme.fixed_price.value).toBe('297.00')
  })

  it('si el precio cambia, nace otro plan (el viejo no se toca)', async () => {
    simular([{ id: 'PROD-1', name: 'aiuda. INMO · Plan mensual de reels' }], [{ id: 'P-1', name: 'aiuda. INMO · 10 reels al mes · $297.00', status: 'ACTIVE' }])
    expect(await planReels(250)).toBe('P-NUEVO')
  })
})
