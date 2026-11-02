import { describe, expect, it } from 'vitest'
import { CIUDADES, calcular, categoriasDe, usoEfectivo } from './calculadora-proyecto'

const ciudad = CIUDADES.find((c) => c.id === 'montanita')!
const base = { acabado: 'lujo' as const, ciudad, extras: [], administra321: true }

describe('proyecto con tipos mezclados', () => {
  const mezcla = { 'm60-4x15': 1, 'c90-3d': 1, o30: 1 }
  it('reconoce los tipos y calcula con el de renta', () => {
    expect(categoriasDe(mezcla)).toEqual(['renta', 'casa', 'oficina'])
    expect(usoEfectivo(mezcla, 'oficina')).toBe('airbnb')
    expect(usoEfectivo({ o30: 1, 'c90-3d': 1 }, 'local')).toBe('casa')
  })
  it('suma todo en la inversión y la renta cuenta solo las suites', () => {
    const solo = calcular({ ...base, sel: { 'm60-4x15': 1 }, uso: 'airbnb' })!
    const r = calcular({ ...base, sel: mezcla, uso: 'airbnb' })!
    expect(r.modulos).toBe(3)
    expect(r.inversion).toBeGreaterThan(solo.inversion)
    expect(r.renta!.porTipo.reduce((t, x) => t + x.cant, 0)).toBe(4)
    expect(r.renta!.bruto).toBeCloseTo(solo.renta!.bruto, 5)
  })
  it('sin módulos de renta no hay cálculo de renta', () => {
    expect(calcular({ ...base, sel: { o30: 1, 'c90-3d': 1 }, uso: 'oficina' })!.renta).toBeNull()
  })
})
