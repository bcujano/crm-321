import { describe, expect, it } from 'vitest'
import { claveMarca, conEnlaceDeOferta, familiaDeLinea, leerSalidaMarca, ofertaEnTexto, sinMontosInventados, bloqueMatriz, instruccionesMarca } from '@/lib/setter-marca'
import type { LineaConOfertas } from '@/lib/marketing/lineas-ofertas'
import type { Recurso } from '@/lib/marketing/recursos'

const oferta = (palabra: string, tabla: Recurso['producto_tabla'], url: string | null = null): Recurso => ({
  id: palabra, palabra, nombre: `Oferta ${palabra}`, tipo: 'landing', entregable_id: null, url, marcas: ['m'], producto_tabla: tabla, producto_id: null,
  respuesta_publica: null, mensaje_privado: null, preguntas: [`¿Pregunta de ${palabra}?`], entrega_tras_preguntas: true, alias: [], estado: 'aprobado', nota: null, orden: 1,
})
const linea = (clave: string, activas: Recurso[], estado: LineaConOfertas['estado'] = 'activa'): LineaConOfertas => ({
  id: clave, marca_id: 'm', clave, nombre: `Línea ${clave}`, publico: null, peso: 0, encuesta: null, estado, nota: null, orden: 1, ofertas: activas, activas,
})
const LINEAS = [
  linea('kit', [oferta('KIT', 'catalogo_aiuda', '/byroncujano/kit-reels-inmo')]),
  linea('socios', [oferta('PREGUNTAS', 'catalogo_321', '/byroncujano/regalo-preguntas')]),
  linea('vieja', [oferta('VIEJA', 'catalogo_aiuda')], 'propuesta'),
]

describe('agente de privados de AiUDA y Byron (decisión #9)', () => {
  it('etiqueta de la marca sale del nombre de su ficha', () => {
    expect(claveMarca('AiUDA Academy')).toBe('aiuda-academy')
    expect(claveMarca('Byron Cujano')).toBe('byron-cujano')
  })
  it('reconoce la palabra de una oferta activa, nunca la de una línea propuesta ni en una conversación larga', () => {
    expect(ofertaEnTexto('Hola, quiero el KIT', LINEAS)?.linea.clave).toBe('kit')
    expect(ofertaEnTexto('VIEJA', LINEAS)).toBeNull()
    expect(ofertaEnTexto('Te cuento que tengo una inmobiliaria y quisiera saber si el kit sirve para mis agentes que publican mucho', LINEAS)).toBeNull()
  })
  it('línea del CRM: solo productos de 321 → 321; si no, AiUDA', () => {
    expect(familiaDeLinea(LINEAS[1])).toBe('servicios')
    expect(familiaDeLinea(LINEAS[0])).toBe('servicios_ia')
    expect(familiaDeLinea(null)).toBe('servicios_ia')
  })
  it('lee la salida y descarta líneas u ofertas que no son de la marca', () => {
    const s = leerSalidaMarca('```json\n{"respuesta":"¡Hola!","linea":"KIT","oferta":"kit","temperatura":"caliente","siguiente":"entregar","datos":{"nombre":"Ana","telefono":"099 123 4567"}}\n```', LINEAS)
    expect(s).toMatchObject({ linea: 'kit', oferta: 'KIT', temperatura: 'caliente', siguiente: 'entregar', datos: { nombre: 'Ana', telefono: '0991234567' } })
    const x = leerSalidaMarca('{"respuesta":"x","linea":"cargotectura","oferta":"CASA","temperatura":"hirviendo","siguiente":"vender"}', LINEAS)
    expect(x).toMatchObject({ linea: null, oferta: null, temperatura: 'tibio', siguiente: 'seguir' })
    expect(leerSalidaMarca('texto suelto', LINEAS).respuesta).toBe('')
  })
  it('control fijo: un monto que no está en los datos no sale', () => {
    expect(sinMontosInventados('El kit cuesta $25. ¿Lo quieres?', [25])).toEqual({ texto: 'El kit cuesta $25. ¿Lo quieres?', quitado: false })
    expect(sinMontosInventados('El sistema cuesta $1.500. ¿Te cuento más?', [25])).toEqual({ texto: '¿Te cuento más?', quitado: true })
  })
  it('el modelo solo ve líneas activas y ofertas aprobadas, y se presenta como asistente IA de la marca', () => {
    const b = bloqueMatriz(LINEAS, (o) => o.url)
    expect(b).toContain('KIT · línea kit')
    expect(b).not.toContain('VIEJA')
    expect(instruccionesMarca('Byron Cujano')).toContain('Eres el asistente IA de Byron Cujano')
  })
  it('control fijo: si promete o entrega la oferta sin su enlace, se agrega una vez', () => {
    const u = 'https://crm.321archlab.com/byroncujano/regalo-llamada'
    expect(conEnlaceDeOferta('Te comparto una guía para que la revises.', u, false)).toBe(`Te comparto una guía para que la revises.

👉 ${u}`)
    expect(conEnlaceDeOferta(`Aquí está: ${u}`, u, true)).toBe(`Aquí está: ${u}`)
    expect(conEnlaceDeOferta('¿Cuántos departamentos serían?', u, false)).toBe('¿Cuántos departamentos serían?')
  })
})
