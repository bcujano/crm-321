import { describe, expect, it } from 'vitest'
import { permitir } from '@/lib/limite-peticiones'

describe('permitir', () => {
  it('deja pasar hasta el máximo y luego corta', () => {
    expect([1, 2, 3].map(() => permitir('t1', 3, 60_000))).toEqual([true, true, true])
    expect(permitir('t1', 3, 60_000)).toBe(false)
  })
  it('cada clave lleva su propia cuenta', () => {
    permitir('a', 1, 60_000)
    expect(permitir('b', 1, 60_000)).toBe(true)
  })
})
