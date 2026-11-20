import { describe, expect, it } from 'vitest'
import { resumirSeguidores } from './seguidores-cuenta'

const dias = (n: number, f: (i: number) => number) => Array.from({ length: n }, (_, i) => ({ end_time: `2026-11-${String(i + 1).padStart(2, '0')}T08:00:00+0000`, value: f(i) }))

describe('resumirSeguidores', () => {
  it('suma los últimos 7 días y los 7 anteriores, y da el último día', () => {
    const r = resumirSeguidores('321', dias(14, (i) => (i < 7 ? 1 : 3)))
    expect(r.semana).toBe(21); expect(r.previa).toBe(7); expect(r.ultimo).toBe(3); expect(r.ultimoDia).toBe('2026-11-14')
  })
  it('con menos de 14 días no inventa la semana anterior', () => {
    const r = resumirSeguidores('AiUDA', dias(9, () => 0))
    expect(r.semana).toBe(0); expect(r.previa).toBeNull()
  })
  it('sin valores todo queda vacío', () => {
    const r = resumirSeguidores('Byron', [])
    expect(r).toMatchObject({ ultimo: null, semana: null, previa: null, dias: 0 })
  })
  it('ordena por fecha aunque lleguen desordenados', () => {
    const r = resumirSeguidores('x', [...dias(7, (i) => i)].reverse())
    expect(r.ultimo).toBe(6)
  })
})
