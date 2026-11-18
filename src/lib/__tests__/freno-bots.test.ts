import { describe, expect, it } from 'vitest'
import { evaluarFreno, type Respuesta } from '@/lib/freno-bots'

const T = Date.parse('2026-11-04T05:10:00Z')
const base = { replyId: 'P1', respuestas: [] as Respuesta[], frenos: [], sospechas: [] }

describe('freno de bots', () => {
  it('una persona que escribe normal no se frena', () => {
    const r = evaluarFreno({ ...base, texto: 'Hola, quiero una suite en Montañita, ¿cuánto sale?', ahora: T,
      respuestas: [{ at: T - 60e3, reply_id: 'P1', respuesta: '¡Hola! ¿En qué zona sería?' }] })
    expect(r).toEqual({ frenar: null, nuevo: false, sospecha: false })
  })
  it('eco: repite lo que una cuenta nuestra acaba de enviar (321 ↔ IG personal)', () => {
    const r = evaluarFreno({ ...base, texto: '¿Ya tienes el terreno definido para instalar tu cargotectura o aún lo estás buscando?', ahora: T,
      respuestas: [{ at: T - 3e3, reply_id: 'OTRA', respuesta: '¿Ya tienes el terreno definido para instalar tu cargotectura o aún lo estás buscando? Así puedo ayudarte.' }] })
    expect(r.frenar).toMatch(/dos agentes/)
  })
  it('bot ajeno: texto largo a los 2 s; la primera vez es sospecha, la segunda se frena', () => {
    const resp = [{ at: T - 2e3, reply_id: 'P1', respuesta: '¿En qué ciudad sería?' }]
    const uno = evaluarFreno({ ...base, texto: 'Gracias por escribirnos. En este momento no estamos disponibles, te respondemos pronto.', ahora: T, respuestas: resp })
    expect(uno).toMatchObject({ frenar: null, sospecha: true })
    const dos = evaluarFreno({ ...base, texto: 'Gracias por escribirnos. ¿En qué podemos ayudarte hoy? Déjanos tu consulta.', ahora: T + 6e3,
      respuestas: [...resp, { at: T + 4e3, reply_id: 'P1', respuesta: 'Cuéntame qué proyecto tienes.' }], sospechas: [{ at: T, reply_id: 'P1' }] })
    expect(dos.frenar).toMatch(/bot/)
    expect(dos.nuevo).toBe(true)
  })
  it('una respuesta corta y rápida («sí», «ok») no es sospecha', () => {
    expect(evaluarFreno({ ...base, texto: 'Sí', ahora: T, respuestas: [{ at: T - 2e3, reply_id: 'P1', respuesta: '¿Tienes terreno?' }] }).sospecha).toBe(false)
  })
  it('ráfaga: 10 respuestas a la misma persona en 15 minutos', () => {
    const respuestas = Array.from({ length: 10 }, (_, i) => ({ at: T - (i + 1) * 60e3, reply_id: 'P1', respuesta: `respuesta ${i}` }))
    expect(evaluarFreno({ ...base, texto: 'ok', ahora: T, respuestas }).frenar).toMatch(/15 minutos/)
  })
  it('ya frenado: pausa de 12 horas sin volver a avisar', () => {
    const r = evaluarFreno({ ...base, texto: 'Hola', ahora: T + 3 * 3600e3, frenos: [{ at: T, reply_id: 'P1' }] })
    expect(r).toMatchObject({ nuevo: false })
    expect(r.frenar).toMatch(/12 horas/)
    expect(evaluarFreno({ ...base, texto: 'Hola', ahora: T + 13 * 3600e3, frenos: [{ at: T, reply_id: 'P1' }] }).frenar).toBeNull()
  })
})
