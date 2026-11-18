import { describe, expect, it } from 'vitest'
import { CIUDADES, PRODUCTOS, calcular, categoriasDe, precioModulo, usoEfectivo } from './calculadora-proyecto'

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

describe('el flete va dentro del precio de cada módulo (Byron, 2026-11-03)', () => {
  it('Módulo 30 · 1 suite de lujo en Montañita: $22.810 + $1.200 = $24.010, y las tarjetas suman el subtotal', () => {
    const p = PRODUCTOS.find((x) => x.id === 'm30-suite')!
    expect(precioModulo(p, 'lujo', ciudad)).toBe(24010)
    const r = calcular({ ...base, sel: { 'm30-suite': 1 }, uso: 'airbnb' })!
    expect(r.inversion).toBe(24010)
    expect(r.iva).toBe(3602)
  })
  it('una mezcla suma al centavo y en Quito no hay flete', () => {
    const sel = { 'm60-4x15': 1, 'c90-3d': 1, o30: 2 }
    const r = calcular({ ...base, sel, uso: 'airbnb' })!
    const tarjetas = Object.entries(sel).reduce((t, [id, n]) => t + precioModulo(PRODUCTOS.find((x) => x.id === id)!, 'lujo', ciudad) * n, 0)
    expect(r.inversion).toBe(tarjetas)
    const quito = CIUDADES.find((c) => c.id === 'quito')!
    expect(precioModulo(PRODUCTOS.find((x) => x.id === 'm30-suite')!, 'lujo', quito)).toBe(22451)
  })
})
