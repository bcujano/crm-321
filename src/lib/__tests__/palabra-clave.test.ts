import { describe, expect, it } from 'vitest'
import { trae } from '../palabra-clave'

describe('trae', () => {
  it('reconoce la palabra exacta, sin importar mayúsculas ni signos', () => {
    expect(trae('Suite!!', 'SUITE')).toBe(true)
    expect(trae('quiero la suite por favor', 'SUITE')).toBe(true)
  })
  it('reconoce la palabra escrita como suena', () => {
    expect(trae('Siwet', 'SUITE')).toBe(true)
    expect(trae('Suit 🙌', 'SUITE')).toBe(true)
  })
  it('no confunde otras palabras con la clave', () => {
    expect(trae('Súper', 'SUITE')).toBe(false)
    expect(trae('Hermoso', 'SUITE')).toBe(false)
    expect(trae('siwet hermoso', 'SUITE')).toBe(false)
    expect(trae('Cumbayá', 'CASA')).toBe(false)
  })
})
