import { describe, expect, it } from 'vitest'
import { formasEnMercado, mercadoDe, planEnMercado, precioDeExtra } from './mercado'

const plan = { precio_mensual: 19.9, precio_anual: 199, cuota_inicial: 0, caracteristicas: ['2 usuarios', 'Consulta de predio (Quito): x'], precio_usa_mensual: '32.90', precio_usa_anual: '329' }

describe('precios por país', () => {
  it('lee el país de la cabecera de Vercel', () => {
    expect(mercadoDe(new Headers({ 'x-vercel-ip-country': 'CA' }))).toBe('usa')
    expect(mercadoDe(new Headers({ 'x-vercel-ip-country': 'EC' }))).toBe('local')
    expect(mercadoDe(new Headers())).toBe('local')
  })
  it('cambia precios y quita lo que solo sirve en Ecuador', () => {
    const p = planEnMercado(plan, 'usa')
    expect([p.precio_mensual, p.precio_anual, p.caracteristicas]).toEqual([32.9, 329, ['2 usuarios']])
    expect(planEnMercado(plan, 'local')).toBe(plan)
  })
  it('sin la migración vale el precio de siempre', () => {
    expect(planEnMercado({ ...plan, precio_usa_mensual: undefined }, 'usa').precio_mensual).toBe(19.9)
    expect(precioDeExtra({ precio_mensual: 5 }, 'usa')).toBe(5)
  })
  it('las herramientas sin precio de EE. UU. no se ofrecen allá y solo hay PayPal', () => {
    expect(precioDeExtra({ precio_mensual: 15, precio_usa: null }, 'usa')).toBeNull()
    expect(formasEnMercado(['paypal', 'payphone', 'transferencia'], 'usa')).toEqual(['paypal'])
  })
})
