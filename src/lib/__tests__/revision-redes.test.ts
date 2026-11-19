import { describe, expect, it } from 'vitest'
import { erroresFijos, type EventoRedes } from '../revision-redes'
import type { MarcaRedes } from '../redes-respuestas'

const marca: MarcaRedes = { id: 'm1', nombre: '321', empresa_id: null, redes: { activo: true, pagina_id: 'p', quien_habla: '', que_hace: 'Casas desde $45.000', tono: '', cierre: 'wa.me/593963970078',
  enlaces: ['wa.me/593963970078'], prohibido: [], ejemplos: [] } }
const ev = (x: Partial<EventoRedes>): EventoRedes => ({ id: Math.random().toString(36), created_at: '2026-11-15T12:00:00Z', evento: 'respuesta', marca_id: 'm1', marca: '321',
  canal: 'IG_DM', texto: '', publicacion: '', respuesta: '', quitado: [], error: null, setter: false, ...x })

describe('revisión de redes: errores por reglas fijas', () => {
  it('frase prohibida (caso real 321, 16-nov: «¡Gracias por tu interés!»)', () => {
    const e = ev({ texto: 'cuentame para ver como te puedo ayudar', respuesta: '¡Gracias por tu interés! Soy el asistente de 321.' })
    expect(erroresFijos(e, marca, [e]).join(' ')).toContain('gracias por tu interés')
  })

  it('un precio que no está en la publicación ni en la ficha es error; el de la ficha no; «3 lofts» del cliente no', () => {
    expect(erroresFijos(ev({ respuesta: 'Te sale en $38.000 llave en mano.' }), marca, [])).toHaveLength(1)
    expect(erroresFijos(ev({ respuesta: 'Hay casas desde $45.000.' }), marca, [])).toHaveLength(0)
    expect(erroresFijos(ev({ texto: 'Si a mi nombre', respuesta: 'Para cotizar tus 3 lofts necesito el área.' }), marca, [])).toHaveLength(0)
  })

  it('comentario público: más de 2 frases, o venta en una cortesía', () => {
    expect(erroresFijos(ev({ canal: 'IG_CMT', texto: '¿Cuánto cuesta?', respuesta: 'Uno. Dos. Tres.' }), marca, [])[0]).toContain('3 frases')
    expect(erroresFijos(ev({ canal: 'IG_CMT', texto: '🔥🔥', respuesta: '¡Gracias! Escríbenos por WhatsApp.' }), marca, [])[0]).toContain('cortesía')
  })

  it('WhatsApp de otra marca y respuesta repetida', () => {
    const a = ev({ respuesta: 'Escríbeme a wa.me/593985663057' })
    expect(erroresFijos(a, marca, [a])[0]).toContain('otra marca')
    const b = ev({ respuesta: 'Te escribo por mensaje directo.' }), c = ev({ respuesta: 'Te escribo por mensaje directo.' })
    expect(erroresFijos(b, marca, [b, c]).join(' ')).toContain('igual a otra')
  })

  it('la palabra clave que pide la publicación la tiene que tomar la palabra clave, no la IA (caso real 321: «PRECIOS»)', () => {
    const e = ev({ canal: 'FB_CMT', texto: 'PRECIOS', publicacion: 'Comenta PRECIOS y te mando la lista', respuesta: 'Te paso toda la info por WhatsApp.' })
    expect(erroresFijos(e, marca, [e]).join(' ')).toContain('palabra clave')
  })
})
