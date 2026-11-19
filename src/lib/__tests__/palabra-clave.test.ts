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
    expect(d).toBe('¡Hola! Gracias por comentar EDIFICIO. ¿Cómo te llamas y qué proyecto tienes en mente?')
    expect(d).not.toMatch(/por aqu[ií]|te atiendo|whatsapp/i)
    expect(textoInterno(tema)).toBe(true)
    expect(textoInterno('Hola, gracias por comentar AIRBNB. En Olón el 25 % que más factura gana $1.420 al mes.')).toBe(false)
  })
})

describe('en 321 el privado no manda a WhatsApp (caso EDIFICIO, 2026-11-19)', () => {
  it('reconoce el privado que manda a WhatsApp o anuncia que atiende', async () => {
    const { mandaAWhatsapp } = await import('../palabra-clave')
    expect(mandaAWhatsapp('Hola, soy del equipo de 321. Escríbenos aquí https://wa.me/593963970078 y un asesor revisa contigo tu predio.')).toBe(true)
    expect(mandaAWhatsapp('Te escribimos para conectarte con un asesor de 321 por WhatsApp')).toBe(true)
    expect(mandaAWhatsapp('¡Hola! Te atiendo por aquí mismo')).toBe(true)
    expect(mandaAWhatsapp('¡Hola! Gracias por comentar EDIFICIO. ¿Cómo te llamas y qué proyecto tienes en mente?')).toBe(false)
    expect(mandaAWhatsapp('¿Tu terreno está en Quito o en la costa? Con eso te digo qué permite la normativa.')).toBe(false)
  })
})
