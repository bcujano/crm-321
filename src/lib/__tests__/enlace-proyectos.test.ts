import { describe, expect, it } from 'vitest'
import { ajustarEnlacesProyectos, esCargotectura } from '@/lib/enlace-proyectos'

const DRIVE = 'https://drive.google.com/drive/folders/1dqVfB8-w1yVy4KpR_RI-T-eVvkb4icob'
const SITIO = 'https://crm.321archlab.com/cargotectura'

describe('esCargotectura', () => {
  it('lee el servicio guardado y, si falta, el detalle con la clasificación única', () => {
    expect(esCargotectura({ service_type: 'cargotectura' })).toBe(true)
    expect(esCargotectura({ service_type: null, servicio_detalle: 'Construcción de mini hotel con container' })).toBe(true)
    expect(esCargotectura({ service_type: 'construccion_convencional', servicio_detalle: 'vivienda' })).toBe(false)
    expect(esCargotectura({ service_type: null, servicio_detalle: null })).toBeNull()
    expect(esCargotectura(null)).toBeNull()
  })
})

describe('ajustarEnlacesProyectos', () => {
  it('cargotectura: Drive se cambia por la página', () => {
    const r = ajustarEnlacesProyectos(`Claro, aquí puedes ver nuestros proyectos: ${DRIVE} ¿Cuál te gusta más?`, true)
    expect(r.texto).toBe(`Claro, aquí puedes ver nuestros proyectos: ${SITIO} ¿Cuál te gusta más?`)
    expect(r.motivo).toBeTruthy()
  })
  it('cargotectura: la página sale tal cual', () => {
    const t = `Mira lo que hemos construido: ${SITIO} ¿Cuál se parece a lo tuyo?`
    expect(ajustarEnlacesProyectos(t, true)).toEqual({ texto: t, motivo: null })
  })
  it('otro servicio: se quita la página y Drive', () => {
    const r = ajustarEnlacesProyectos(`Te cuento que hacemos casas llave en mano. Mira nuestros proyectos: ${SITIO}`, false)
    expect(r.texto).toBe('Te cuento que hacemos casas llave en mano.')
    expect(ajustarEnlacesProyectos(`Fotos aquí: ${DRIVE}`, false).texto).not.toMatch(/drive|321archlab/)
  })
  it('sin saber el servicio: Drive se quita, la página se respeta', () => {
    expect(ajustarEnlacesProyectos(`Gracias por escribir. Fotos: ${DRIVE}`, null).texto).toBe('Gracias por escribir.')
    const t = `Mira: ${SITIO}`
    expect(ajustarEnlacesProyectos(t, null).motivo).toBeNull()
  })
  it('sin enlaces no toca nada', () => {
    expect(ajustarEnlacesProyectos('¿En qué zona sería tu proyecto?', false)).toEqual({ texto: '¿En qué zona sería tu proyecto?', motivo: null })
  })
})

describe('enlace viejo /proyectos', () => {
  it('se lleva a /cargotectura; a otro servicio se le quita', () => {
    const r = ajustarEnlacesProyectos('Mira: https://crm.321archlab.com/proyectos ¿Te gusta?', true)
    expect(r.texto).toBe(`Mira: ${SITIO} ¿Te gusta?`)
    expect(r.motivo).toBeTruthy()
    expect(ajustarEnlacesProyectos('Hacemos casas. Mira: https://crm.321archlab.com/proyectos', false).texto).toBe('Hacemos casas.')
  })
})
