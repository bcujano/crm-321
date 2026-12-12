import { describe, expect, it } from 'vitest'
import { decidirCupo, inicioDeMes } from './cupo-reels'

describe('cupo mensual de reels en la nube', () => {
  it('sin tope (Empresas) siempre puede', () => expect(decidirCupo(null, 999)).toEqual({ ok: true }))
  it('cupo 0: ninguno en la nube', () => { const r = decidirCupo(0, 0); expect(r.ok).toBe(false) })
  it('deja hasta llegar al tope y luego dice cuándo se renueva', () => {
    expect(decidirCupo(8, 7)).toEqual({ ok: true })
    const r = decidirCupo(8, 8)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error).toMatch(/día 1/)
  })
  it('el mes empieza el día 1 en UTC', () => expect(inicioDeMes(new Date(Date.UTC(2026, 11, 13, 5)))).toBe('2026-12-01T00:00:00.000Z'))
})
