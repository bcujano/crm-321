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

describe('privado por defecto sin texto de trabajo (caso EDIFICIO, 2026-11-19)', () => {
  it('nunca pega el encargo interno de la pieza', async () => {
    const { textosPorDefecto, textoInterno } = await import('../palabra-clave')
    const tema = 'Recrea la referencia: Un terreno te puede hacer dueño de un edificio\nGancho: ¿Qué pasa si…'
    const d = textosPorDefecto('EDIFICIO', tema).dm
    expect(d).not.toMatch(/Recrea|Gancho/)
    expect(d).toMatch(/^¡Hola! Gracias por comentar EDIFICIO\. Te atiendo por aquí mismo/)
    expect(textoInterno(tema)).toBe(true)
    expect(textoInterno('Hola, gracias por comentar AIRBNB. En Olón el 25 % que más factura gana $1.420 al mes.')).toBe(false)
  })
})
