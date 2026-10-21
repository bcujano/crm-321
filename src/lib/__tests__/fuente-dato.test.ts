import { describe, expect, it } from 'vitest'
import { elegirFuente, urlDe } from '@/lib/fuente-dato'

const propio = (valor: number | null, n: number) => ({ valor, n, minimo: 5, que: 'ventas' })
const publico = { valor: 900, etiqueta: 'BCE', detalle: 'Dato oficial.', url: 'https://bce.ec' }

describe('elegirFuente (regla F)', () => {
  it('usa el dato propio si pasa el mínimo', () => {
    const d = elegirFuente(propio(1000, 5), publico)
    expect(d.valor).toBe(1000)
    expect(d.fuente.tipo).toBe('321')
  })
  it('cae al dato público con enlace si no llega al mínimo', () => {
    const d = elegirFuente(propio(1000, 2), publico)
    expect(d.valor).toBe(900)
    expect(d.fuente.tipo).toBe('mercado')
  })
  it('nunca usa un dato público sin enlace: devuelve sin dato', () => {
    const d = elegirFuente(propio(1000, 2), { ...publico, url: undefined })
    expect(d.valor).toBeNull()
    expect(d.fuente.tipo).toBe('sin_dato')
  })
})

describe('urlDe', () => {
  it('saca el primer enlace del texto', () => {
    expect(urlDe('Fuente: https://bce.ec/x y más')).toBe('https://bce.ec/x')
    expect(urlDe(null)).toBeUndefined()
  })
})
