// Lectura de fotos con IA (A8): lo que devuelve son SUGERENCIAS, nunca valores por defecto ni datos que entren solos al cálculo.
import { NextRequest } from 'next/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/auth-helpers', () => ({ verifyAuth: vi.fn(async () => ({ agent: { id: 'a1', nombre: 'Byron', role: 'superadmin' }, isAdmin: true })) }))
vi.mock('@/lib/cliente-empresa', () => ({ clienteDe: vi.fn(async () => ({ from: () => ({ insert: async () => ({ error: null }) }) })) }))
import { POST } from '@/app/api/avaluo/fotos/route'

const gemini = (ficha: unknown) => vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(ficha) }] } }] }) })))
const llamar = () => POST(new NextRequest('http://x/api/avaluo/fotos', { method: 'POST', body: JSON.stringify({ fotos: [{ base64: 'AAAA', mime: 'image/jpeg' }], sujeto: { tipologia: 'casa' } }) }))
afterEach(() => { vi.unstubAllGlobals() })

describe('fotos → sugerencias', () => {
  it('devuelve «sugerencias», no un formulario prellenado, y dice que no están aplicadas', async () => {
    gemini({ estado_conservacion: 2, edad_aparente_anios: 6, mantenimiento_pct: 90, avance_obra_pct: null, descripcion_tecnica: 'Casa en buen estado.' })
    const j = await (await llamar()).json()
    expect(j.prellenado).toBeUndefined()
    expect(j.sugerencias.sujeto).toEqual({ estado: 2, edad: 6 })
    expect(j.sugerencias.costo.mantenimiento_pct).toBe(90)
    expect(j.aviso).toMatch(/sugerencias/i)
  })
  it('un estado ilegible NO se convierte en «bueno»: queda sin sugerencia (null)', async () => {
    gemini({ estado_conservacion: 'quizá regular', edad_aparente_anios: null })
    const j = await (await llamar()).json()
    expect(j.sugerencias.sujeto.estado).toBeNull()
    expect(j.sugerencias.sujeto.edad).toBeNull()
  })
  it('sin fotos se rechaza (400)', async () => {
    const r = await POST(new NextRequest('http://x/api/avaluo/fotos', { method: 'POST', body: JSON.stringify({ fotos: [] }) }))
    expect(r.status).toBe(400)
  })
})
