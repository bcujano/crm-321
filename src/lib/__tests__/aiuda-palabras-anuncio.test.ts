import { describe, expect, it } from 'vitest'
import lista from '../../../scripts/aiuda-anuncios/palabras-anuncio.json'
import { detectarPalabra, dinero, etiquetaPalabra, etiquetasDePalabra, lineaPrecio, palabrasDelLead, respuestaPalabra, type PalabraAnuncio } from '../aiuda/palabras-anuncio'

const P = lista.palabras as PalabraAnuncio[]
const de = (t: string) => detectarPalabra(t, P)?.palabra ?? null

describe('palabras de los anuncios de AiUDA', () => {
  it('reconoce la palabra con o sin tildes, espacios o mayúsculas', () => {
    expect(de('DIAGNOSTICO')).toBe('DIAGNOSTICO')
    expect(de('diagnóstico')).toBe('DIAGNOSTICO')
    expect(de('2 am')).toBe('2AM')
    expect(de('Sin Excel')).toBe('SINEXCEL')
    expect(de('Hola, quiero el KIT')).toBe('KIT')
    expect(de('iAgente')).toBe('IAGENTE')
  })
  it('no confunde un mensaje largo ni una palabra parecida', () => {
    expect(de('Hola, tengo una inmobiliaria con 3 asesores y quiero ver un plano de cómo automatizar las respuestas de WhatsApp')).toBeNull()
    expect(de('Hola, buenas tardes')).toBeNull()
    expect(de('planos')).toBeNull()
  })
  it('deja la etiqueta para medir por anuncio, y «academy» si es un curso', () => {
    expect(etiquetaPalabra({ palabra: '2AM' })).toBe('palabra:2AM')
    const curso = P.find((x) => x.palabra === 'ASISTENTE')!
    expect(etiquetasDePalabra(curso, ['aiuda'])).toEqual(['aiuda', 'palabra:ASISTENTE', 'academy'])
    const plano = P.find((x) => x.palabra === 'PLANO')!
    expect(etiquetasDePalabra(plano, null)).toEqual(['aiuda', 'palabra:PLANO', 'colegas_inmobiliarios'])
    expect(palabrasDelLead(['aiuda', 'palabra:KIT'], P).map((x) => x.palabra)).toEqual(['KIT'])
  })
  it('responde con el regalo y su enlace, y la primera pregunta del setter', () => {
    const r = respuestaPalabra(P.find((x) => x.palabra === 'MENSAJES')!, { nombre: 'Ana' })
    expect(r).toContain('https://crm.321archlab.com/byroncujano/regalo-whatsapp')
    expect(r).toMatch(/^¡Hola, Ana!/)
    expect(r).toMatch(/\?$/)
  })
  it('el producto lleva el precio del catálogo y, sin precio publicado, ninguno', () => {
    const ia = P.find((x) => x.palabra === 'IAGENTE')!
    const con = respuestaPalabra(ia, { precio: { nombre: 'iAgente WhatsApp + Chatwoot', setup: 2500, mensual: 190 } })
    expect(con).toContain('implementación $2.500 + $190 al mes')
    expect(con).toContain('diagnostico-online')
    expect(respuestaPalabra(ia, { precio: null })).not.toMatch(/\$/)
    expect(dinero(379.99)).toBe('$379,99')
  })
  it('venta directa: enlace de pago y precio de promoción del catálogo', () => {
    const reels = P.find((x) => x.palabra === 'REELS')!
    const r = respuestaPalabra(reels, { nombre: 'Ana', precio: { nombre: 'Pack de 5 reels', setup: 0, mensual: 0, unitario: 50, promo: 9.99 } })
    expect(r).toContain('Aquí pides y pagas el Kit Reels Inmo IA en línea: https://crm.321archlab.com/byroncujano/kit-reels-inmo')
    expect(r).toContain('Precio publicado: $9,99 de promoción (normal $50).')
    expect(r).not.toMatch(/noviembre/)
    expect(lineaPrecio({ nombre: 'x', setup: 0, mensual: 0, unitario: 9, promo: null })).toBe('Precio publicado: $9.')
    expect(lineaPrecio({ nombre: 'x', setup: 0, mensual: 0 })).toBe('')
  })
  it('a mitad de una conversación, la palabra dentro de una frase no cuenta (sola sí)', () => {
    expect(detectarPalabra('me interesa el ebook', P, { enFrase: false })).toBeNull()
    expect(detectarPalabra('Ebook', P, { enFrase: false })?.palabra).toBe('EBOOK')
    expect(detectarPalabra('Hola, quiero el EBOOK', P)?.palabra).toBe('EBOOK')
  })
  it('cada palabra trae lo que necesita', () => {
    for (const x of P) expect(x.tipo === 'curso' ? x.curso_slug : x.url).toBeTruthy()
    expect(new Set(P.map((x) => x.palabra)).size).toBe(P.length)
  })
})
