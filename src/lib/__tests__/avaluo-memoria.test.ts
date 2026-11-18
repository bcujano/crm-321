// Memoria técnica (A8, A9, C11): completa, sin cortes arbitrarios y sin cifras que no salgan del cálculo.
import { describe, expect, it } from 'vitest'
import { SECCIONES_OBLIGATORIAS, aNumeroEs, armarPayloadMemoria, cifrasEnTexto, cifrasNoRespaldadas, seccionesFaltantes } from '@/lib/avaluo-memoria'

const completa = SECCIONES_OBLIGATORIAS.map((n) => `## ${n}. Sección\ntexto`).join('\n')

describe('secciones de la memoria', () => {
  it('una memoria completa no tiene faltantes', () => expect(seccionesFaltantes(completa)).toEqual([]))
  it('detecta las secciones que faltan, por número', () => expect(seccionesFaltantes('## 1. Objeto\ntexto\n## 4. Método\ntexto')).toEqual([2, 9, 10, 11]))
  it('una memoria vacía las tiene todas faltantes', () => expect(seccionesFaltantes('')).toEqual(SECCIONES_OBLIGATORIAS))
  it('tolera «## 4.» con o sin espacio', () => expect(seccionesFaltantes(`##1. a\n## 2. b\n##  4. c\n## 9. d\n## 10. e\n## 11. f`)).toEqual([]))
})

describe('payload sin cortes arbitrarios (A9)', () => {
  const esencial = { fecha: '2026-11-03', total: { valor: 100000 } }
  it('siempre es un JSON válido y trae lo esencial', () => {
    const { json } = armarPayloadMemoria(esencial, [['normativa', { x: 'a'.repeat(50000) }], ['config', { a: 1 }]], 2000)
    const o = JSON.parse(json)
    expect(o.fecha).toBe('2026-11-03')
    expect(o.config).toEqual({ a: 1 })
  })
  it('lo que no cabe se declara en vez de truncarse', () => {
    const r = armarPayloadMemoria(esencial, [['normativa', { x: 'a'.repeat(50000) }]], 2000)
    expect(r.omitidos).toEqual(['normativa'])
    expect(JSON.parse(r.json).omitido_por_tamano).toEqual(['normativa'])
    expect(r.json).not.toContain('aaaa')
  })
  it('lo opcional entra por orden mientras quepa', () => {
    const r = armarPayloadMemoria(esencial, [['a', { v: 1 }], ['b', { v: 2 }]], 28000)
    expect(r.omitidos).toEqual([])
    expect(Object.keys(r.payload)).toEqual(['fecha', 'total', 'a', 'b'])
  })
})

describe('cifras de un texto', () => {
  it.each([['150.000', 150000], ['$ 2.345', 2345], ['150.000,50', 150000.5], ['1500,5', 1500.5], ['12345', 12345]])('«%s» → %s', (t, n) => expect(aNumeroEs(t)).toBe(n))
  it('no cuenta años, porcentajes ni cantidades pequeñas', () => {
    expect(cifrasEnTexto('En 2026 el COS es 35 % y hay 3 comparables a 120 m².')).toEqual([])
  })
  it('encuentra cantidades de 1.000 o más', () => expect(cifrasEnTexto('El valor es $150.000 y el terreno 55.999,20.')).toEqual([150000, 55999.2]))
})

describe('cifras que no salen del cálculo (regla C)', () => {
  const entregado = { total: { valor_sugerido: 150000, valor_min: 138000.4, valor_max: 162000 }, catastro: { clave: '1234567' } }
  it('las cifras del cálculo se aceptan, con su redondeo', () => {
    expect(cifrasNoRespaldadas('El valor es $150.000, entre $138.000 y $162.000.', entregado)).toEqual([])
  })
  it('una cifra inventada se detecta', () => {
    expect(cifrasNoRespaldadas('El valor es $150.000 y el terreno vale $48.500.', entregado)).toEqual([48500])
  })
  it('una suma que hizo el modelo también se detecta (no sale del cálculo)', () => {
    expect(cifrasNoRespaldadas('La diferencia es de 24.000 dólares.', entregado)).toEqual([24000])
  })
  it('un texto sin cifras no tiene problema', () => expect(cifrasNoRespaldadas('Texto sin cantidades.', entregado)).toEqual([]))
})
