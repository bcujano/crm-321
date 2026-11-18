// Tasa del Banco Central para el castigo del valor de realización: siempre con su fuente; si no se puede leer, lo dice (no inventa una tasa).
import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const est: { auth: unknown; tasas: unknown } = { auth: { agent: { id: 'a1' }, isAdmin: true }, tasas: null }
vi.mock('@/lib/auth-helpers', () => ({ verifyAuth: vi.fn(async () => est.auth) }))
vi.mock('@/lib/bce', () => ({ tasasBCE: vi.fn(async () => est.tasas) }))
import { GET } from '@/app/api/avaluo/tasa-bce/route'

const pedir = () => GET(new NextRequest('http://x/api/avaluo/tasa-bce'))
beforeEach(() => { est.auth = { agent: { id: 'a1' }, isAdmin: true }; est.tasas = null })

describe('GET /api/avaluo/tasa-bce', () => {
  it('devuelve la tasa con el periodo y el enlace de donde sale', async () => {
    est.tasas = { periodo: 'noviembre 2026', url: 'https://contenido.bce.fin.ec/x.htm', inmobiliario_referencial: 10.4, inmobiliario_maxima: 11.3, vivienda_interes_publico: 4.9 }
    const j = await (await pedir()).json()
    expect(j.tasa_pct).toBe(10.4)
    expect(j.fuente).toMatch(/Banco Central del Ecuador/)
    expect(j.fuente).toContain('https://contenido.bce.fin.ec/x.htm')
  })
  it('si no se puede leer, responde 502 y pide escribirla con su fuente', async () => {
    const r = await pedir()
    expect(r.status).toBe(502)
    expect((await r.json()).error).toMatch(/fuente/)
  })
  it('una tasa sin dato (null) tampoco se inventa', async () => {
    est.tasas = { periodo: 'x', url: 'y', inmobiliario_referencial: null, inmobiliario_maxima: null, vivienda_interes_publico: null }
    expect((await pedir()).status).toBe(502)
  })
  it('sin sesión se rechaza (401)', async () => {
    est.auth = null
    expect((await pedir()).status).toBe(401)
  })
})
