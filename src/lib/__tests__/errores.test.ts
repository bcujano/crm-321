import { describe, expect, it } from 'vitest'
import { debeAvisar, resumirError } from '@/lib/errores'

describe('errores', () => {
  it('resume sin la query string y recorta el mensaje', () => {
    const r = resumirError(new Error('x'.repeat(500)), '/api/leads?token=secreto', 'GET')
    expect(r.ruta).toBe('/api/leads')
    expect(r.mensaje.length).toBe(300)
  })
  it('avisa una vez cada 10 minutos por el mismo error', () => {
    const r = resumirError(new Error('boom'), '/api/a', 'POST')
    expect(debeAvisar(r, 1_000)).toBe(true)
    expect(debeAvisar(r, 2_000)).toBe(false)
    expect(debeAvisar(r, 1_000 + 11 * 60_000)).toBe(true)
  })
})
