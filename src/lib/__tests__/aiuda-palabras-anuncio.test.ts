import { describe, expect, it } from 'vitest'
import lista from '../../../scripts/aiuda-anuncios/palabras-anuncio.json'
import { detectarPalabra, dinero, etiquetaPalabra, etiquetasDePalabra, palabrasDelLead, respuestaPalabra, type PalabraAnuncio } from '../aiuda/palabras-anuncio'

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
    const kit = P.find((x) => x.palabra === 'KIT')!
    expect(etiquetasDePalabra(kit, null)).toEqual(['aiuda', 'palabra:KIT', 'colegas_inmobiliarios'])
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
  it('cada palabra trae lo que necesita', () => {
    for (const x of P) expect(x.tipo === 'curso' ? x.curso_slug : x.url).toBeTruthy()
    expect(new Set(P.map((x) => x.palabra)).size).toBe(P.length)
  })
})
