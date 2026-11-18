import { describe, expect, it } from 'vitest'
import { fraseComponentes, limpiarComponente, limpiarComponentes, rellenarBienvenida, siguienteEnvio, tocaEnviar } from '../aiuda/bienvenida-reglas'

describe('bienvenida de AiUDA', () => {
  it('limpia los entregables en mayúsculas de CREATOR', () => {
    expect(limpiarComponente('FABRICA DE REELS')).toBe('fábrica de reels')
    expect(limpiarComponente('RESPUESTAS EN REDES')).toBe('respuestas en redes')
    expect(limpiarComponente('iAgente WA')).toBe('iAgente WhatsApp')
    expect(limpiarComponente('Sistema de marketing y ventas')).toBe('sistema de marketing y ventas')
    expect(limpiarComponente('CRM de ventas')).toBe('CRM de ventas')
    expect(limpiarComponente('PLATAFORMA DE CONTENIDO CON IA')).toBe('plataforma de contenido con IA')
  })
  it('quita vacíos y repetidos', () => {
    expect(limpiarComponentes(['EBOOK', 'ebook', '', ' Cursos ', null])).toEqual(['ebook', 'cursos'])
    expect(limpiarComponentes('no es lista')).toEqual([])
  })
  it('arma la frase en español (y → e antes de i)', () => {
    expect(fraseComponentes(['a'])).toBe('a')
    expect(fraseComponentes(['a', 'b', 'c'])).toBe('a, b y c')
    expect(fraseComponentes(['fábrica de reels', 'iAgente de WhatsApp'])).toBe('fábrica de reels e iAgente de WhatsApp')
  })
  it('sale a las 7:00 de Ecuador del día siguiente', () => {
    // Domingo 8-nov 21:00 en Ecuador (lunes 02:00 UTC) → lunes 9-nov 7:00 Ecuador = 12:00 UTC.
    expect(siguienteEnvio(new Date('2026-11-09T02:00:00Z')).toISOString()).toBe('2026-11-09T12:00:00.000Z')
    expect(siguienteEnvio(new Date('2026-11-07T09:48:00Z')).toISOString()).toBe('2026-11-08T12:00:00.000Z')
  })
  it('no sale sin aprobación, sin componentes ni antes de su hora', () => {
    const b = { estado: 'pendiente' as const, componentes: ['x'], enviar_en: '2026-11-09T12:00:00Z', aprobada: false }
    const t = new Date('2026-11-09T12:05:00Z').getTime()
    expect(tocaEnviar(b, t, false).toca).toBe(false)
    expect(tocaEnviar({ ...b, aprobada: true }, t, false).toca).toBe(true)
    expect(tocaEnviar(b, t, true).toca).toBe(true)
    expect(tocaEnviar({ ...b, aprobada: true }, new Date('2026-11-09T11:00:00Z').getTime(), false).toca).toBe(false)
    expect(tocaEnviar({ ...b, aprobada: true, componentes: [] }, t, false).toca).toBe(false)
    expect(tocaEnviar({ ...b, aprobada: true, estado: 'enviada' }, t, true).toca).toBe(false)
  })
  it('rellena la plantilla', () => {
    expect(rellenarBienvenida('Hola {nombre}: {componentes}.', { nombre: 'Juan', componentes: 'a y b' })).toBe('Hola Juan: a y b.')
  })
})
