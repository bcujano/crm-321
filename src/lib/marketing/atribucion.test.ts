import { describe, expect, it } from 'vitest'
import { enlaceConCodigo, esCodigoPieza, extraerCodigo, generarCodigo, normalizarPieza, tipoDeParametros } from './atribucion'

describe('atribución de piezas', () => {
  it('genera códigos válidos y no repite los usados', () => {
    const c = generarCodigo('reel')
    expect(esCodigoPieza(c)).toBe(true)
    expect(c.startsWith('R-')).toBe(true)
    let n = 0
    const fijo = () => (n++ % 2 ? 0.5 : 0.1)
    const primero = generarCodigo('carrusel', [], fijo)
    n = 0
    expect(generarCodigo('carrusel', [primero], () => (n++ < 4 ? 0.1 : 0.9))).not.toBe(primero)
  })
  it('extrae el código del mensaje de WhatsApp', () => {
    expect(extraerCodigo('Hola, vi tu reel (Ref: R-4F7K)')).toBe('R-4F7K')
    expect(extraerCodigo('hola (ref: c-4f7k)')).toBe('C-4F7K')
  })
  it('no confunde las referencias de páginas ni de cursos', () => {
    expect(extraerCodigo('(Ref: P-byroncujano-registro)')).toBeNull()
    expect(extraerCodigo('(Ref: ACA-curso-abcd1234)')).toBeNull()
    expect(extraerCodigo('(Ref: L321-casa)')).toBeNull()
    expect(extraerCodigo('(Ref: R-4F7K-extra)')).toBeNull()
    expect(extraerCodigo('')).toBeNull()
    expect(extraerCodigo(null)).toBeNull()
  })
  it('arma el enlace de WhatsApp y el de web con el código', () => {
    const wa = enlaceConCodigo('https://wa.me/593999?text=Hola%20vi%20tu%20reel%20(Ref%3A%20R-2222)', 'R-4F7K')
    expect(decodeURIComponent(wa)).toContain('Hola vi tu reel (Ref: R-4F7K)')
    expect(decodeURIComponent(wa)).not.toContain('R-2222')
    const web = enlaceConCodigo('https://crm.321archlab.com/cargotectura', 'C-4F7K', { marca: '321' })
    expect(web).toContain('utm_content=C-4F7K')
    expect(web).toContain('utm_campaign=321')
    expect(enlaceConCodigo('https://x.com', 'malo')).toBe('https://x.com')
  })
  it('normaliza la pieza del lead', () => {
    expect(normalizarPieza('R-4F7K', 'enlace', new Date('2026-11-03T00:00:00Z'))).toEqual({ pieza_codigo: 'R-4F7K', pieza_via: 'enlace', pieza_at: '2026-11-03T00:00:00.000Z' })
    expect(normalizarPieza('123456789', 'enlace')).toBeNull()
  })
  it('tipo de pieza', () => {
    expect(tipoDeParametros({ motor_imagen: 'carrusel' })).toBe('carrusel')
    expect(tipoDeParametros({ motor_imagen: 'hyperframes' })).toBe('reel')
  })
})
