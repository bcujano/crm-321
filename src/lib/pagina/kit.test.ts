import { describe, expect, it } from 'vitest'
import { arriendo, credito, terreno } from './kit'

describe('kit de IA inmobiliaria', () => {
  it('crédito con cuota fija', () => {
    const c = credito(100000, 9, 20)!
    expect(c.cuota).toBeCloseTo(899.73, 1)
    expect(c.meses).toBe(240)
    expect(c.intereses).toBeCloseTo(c.total - 100000, 1)
    expect(c.ingresoMinimo).toBeCloseTo(c.cuota / 0.3, 1)
    expect(credito(12000, 0, 1)?.cuota).toBe(1000)
    expect(credito(0, 9, 20)).toBeNull()
  })
  it('rentabilidad de arriendo', () => {
    const a = arriendo(120000, 600, 1200, 1)!
    expect(a.brutaPct).toBe(6)
    expect(a.netoAnio).toBe(5400)
    expect(a.netaPct).toBe(4.5)
    expect(a.aniosRecuperar).toBeCloseTo(22.22, 2)
  })
  it('terreno por método residual', () => {
    const t = terreno(1000, 1500, 1300, 600, 15, 20)!
    expect(t.ventas).toBe(1500000)
    expect(t.obra).toBe(780000)
    expect(t.otros).toBe(117000)
    expect(t.ganancia).toBe(300000)
    expect(t.maximo).toBe(303000)
    expect(t.sale).toBe(true)
  })
})
