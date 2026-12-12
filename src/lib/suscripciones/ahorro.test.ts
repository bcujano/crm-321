import { describe, expect, it } from 'vitest'
import { ahorroPorNivel, costoMensualDePuesto, SBU } from './ahorro'

describe('ahorro de sueldos', () => {
  it('un puesto al sueldo básico cuesta sueldo + IESS patronal 11,15 % + décimos + vacaciones', () => {
    expect(SBU).toBe(482)
    expect(costoMensualDePuesto(482)).toBe(636.16)
    expect(costoMensualDePuesto(0)).toBe(0)
  })
  it('los niveles son acumulativos y el costo es puestos × costo de un puesto', () => {
    const n = ahorroPorNivel(482)
    expect(n.map((x) => x.puestos)).toEqual([2, 6, 12, 15])
    expect(n[0].sueldosMes).toBe(1272.32)
    expect(n[2].sueldosMes).toBe(7633.92)
    expect(n[3].lista).toContain('Community manager')
    expect(new Set(n[3].lista).size).toBe(15)
  })
})
