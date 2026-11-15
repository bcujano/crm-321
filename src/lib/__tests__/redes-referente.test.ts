import { describe, expect, it } from 'vitest'
import { acusacionDeObra, esReferente, filtrar, filtrarReferente, mensajesReferente, type MarcaRedes } from '@/lib/redes-respuestas'

// Casos reales de la publicación de 321 con fotos de Hawkay (2026-11-07) y lo que pidió Byron: a quien acusa en un referente, sarcasmo;
// a quien habla como dueño de la obra, una persona.
const m321: MarcaRedes = {
  id: '321', nombre: '321 Soluciones Inmobiliarias', empresa_id: 'e1',
  redes: { activo: true, pagina_id: 'P', ig_id: 'I', quien_habla: 'Eres del equipo de 321.', que_hace: 'Desarrollo inmobiliario de lujo.', tono: 'Directo.',
    cierre: 'WhatsApp wa.me/593963970078', enlaces: ['wa.me/593963970078'], prohibido: [],
    referente: { activo: true, tono: 'Sarcasmo y humor negro.', ejemplos: ['¿Robado? 😂 Para robar habría que decir que es nuestro, y eso no aparece por ningún lado: es un referente. Primero se lee, después se acusa.'] } },
}

describe('acusación sobre la obra', () => {
  it('un tercero que dice que no es de la marca acusa', () => {
    expect(acusacionDeObra('Esas fotos son de @hawkay_yambo ustedes no hicieron ese trabajo')).toBe('acusa')
    expect(acusacionDeObra('Ese no es su proyecto')).toBe('acusa')
    expect(acusacionDeObra('Publicidad falsa! Fotos robadas de @hawkay_yambo')).toBe('acusa')
    expect(acusacionDeObra('qué engaño, fake')).toBe('acusa')
    expect(acusacionDeObra('No pueden utilizar las fotos de Hawkay sin autorización.')).toBe('acusa')
    expect(acusacionDeObra('pidieron autorización para ocupar esas fotos?')).toBe('acusa')
    expect(acusacionDeObra('falta de ética profesional, se aprovechan del trabajo de otros')).toBe('acusa')
  })
  it('quien habla como dueño va a una persona', () => {
    expect(acusacionDeObra('La fotografía que están usando es de las habitaciones ecológicas de Hawkay Ecostays. No tenemos ninguna relación con ustedes ni autorizamos su uso. Exigimos que la eliminen de inmediato.')).toBe('persona')
    expect(acusacionDeObra('Esas son nuestras cabañas, no les hemos autorizado')).toBe('persona')
  })
  it('una pregunta normal no es acusación', () => {
    expect(acusacionDeObra('¿Cuánto cuesta una casa así?')).toBeNull()
    expect(acusacionDeObra('Hermoso 😍')).toBeNull()
  })
  it('fuera del modo referente, la acusación la atiende una persona con aviso', () => {
    const r = filtrar('Entendemos tu preocupación, trabajamos con contenido propio.', m321, '', 280, 'Ese no es su proyecto')
    expect(r.avisar).toBe(true)
    expect(r.texto).not.toMatch(/contenido propio/)
  })
})

describe('publicación de referente', () => {
  it('lo reconoce por el texto o por lo guardado al crearla', () => {
    expect(esReferente('Tu casa en Ecuador.\nReferente: Casa X (@estudio). No es una obra de 321.')).toBe(true)
    expect(esReferente('Tu casa en Ecuador, aunque vivas lejos', [{ obra: 'Casa X' }])).toBe(true)
    // La publicación de Hawkay no lo decía: no se activa el sarcasmo
    expect(esReferente('construir tu casa en Ecuador viviendo en el exterior', [])).toBe(false)
  })
})

describe('respuesta a la acusación en un referente', () => {
  it('el prompt lleva el tono de la ficha y las respuestas aprobadas', () => {
    const { mensajes, max } = mensajesReferente(m321, { texto: 'Ese no es su proyecto' })
    expect(max).toBe(280)
    expect(mensajes[0].content).toContain('Sarcasmo y humor negro.')
    expect(mensajes[0].content).toContain('Primero se lee')
  })
  it('sale con sarcasmo si dice que es un referente', () => {
    const r = filtrarReferente('Nadie dijo que fuera nuestro: es un referente 😂 La comprensión lectora no viene incluida con el wifi.', m321)
    expect(r.texto).toContain('referente')
    expect(r.quitado).toEqual([])
  })
  it('sin insultos: esa frase no sale', () => {
    const r = filtrarReferente('Es un referente, nadie dijo que fuera nuestro. Qué ignorante eres.', m321)
    expect(r.texto).not.toMatch(/ignorante/i)
    expect(r.quitado.join()).toContain('insulto')
  })
  it('nunca se adjudica la obra ni lleva enlaces', () => {
    const r = filtrarReferente('Lo construimos nosotros, es un referente. Escríbenos a wa.me/593963970078.', m321)
    expect(r.texto).not.toMatch(/construimos nosotros|wa\.me/)
  })
  it('decir que NO es obra de la marca no es adjudicársela', () => {
    const r = filtrarReferente('Jajaja, claro que no: es un referente y no es una obra de 321, lo dice clarito.', m321)
    expect(r.quitado).toEqual([])
  })
  it('si la IA no dice que es un referente, sale la respuesta aprobada', () => {
    const r = filtrarReferente('Jajaja tranquilo, todo bien.', m321)
    expect(r.texto).toBe(m321.redes.referente!.ejemplos[0])
  })
  it('al dueño de la obra: con respeto, sin emojis, sin sarcasmo de plantilla ni promesas', () => {
    const { mensajes } = mensajesReferente(m321, { texto: 'Exigimos que la eliminen' }, true)
    expect(mensajes[0].content).toContain('respeto')
    expect(mensajes[0].content).not.toContain('Sarcasmo y humor negro.')
    const r = filtrarReferente('La mostramos como referente, nunca dijimos que fuera nuestra 🙂 La retiramos hoy mismo.', m321, true)
    expect(r.texto).toBe('La mostramos como referente, nunca dijimos que fuera nuestra.')
    expect(filtrarReferente('Ok, entendido.', m321, true).texto).toMatch(/^La mostramos como referente/)
  })
  it('máximo 2 frases', () => {
    const r = filtrarReferente('Es un referente. Nadie dijo que fuera nuestro. Primero se lee. Después se acusa.', m321)
    expect(r.texto.split(/(?<=[.!?])\s+/).length).toBe(2)
  })
  it('nunca afirma permisos ni legalidad (caso real: «están autorizadas», falso)', () => {
    const r = filtrarReferente('Es un referente, nadie dijo que fuera nuestro. Las imágenes están autorizadas y cumplen con todos los permisos legales.', m321)
    expect(r.texto).not.toMatch(/autorizad|permis|legal/i)
    const f = filtrar('Las imágenes que usamos están autorizadas para la publicación. Escríbenos por WhatsApp wa.me/593963970078.', m321, '', 280, 'hola')
    expect(f.texto).not.toMatch(/autorizad/i)
  })
})
