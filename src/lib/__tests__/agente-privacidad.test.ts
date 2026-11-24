// Traído de montestechec (2026-11): enmascarado, baja, identidad y montos.
import { describe, expect, it } from 'vitest'
import { historialSeguro, avisoAsistente, conAviso, enmascarar, esPedidoDeBaja, fichaSegura, fingePersona, preguntaSiEsPersona, respuestaIdentidad, sinDatosPersonales } from '@/lib/agente/privacidad'
import { quitarMontosSinLista } from '@/lib/precios/lista'

describe('aviso de asistente virtual automático (primer mensaje)', () => {
  it('se agrega en el primer mensaje y quita el saludo repetido', () => {
    const r = conAviso('Hola Ana. El curso empieza el lunes.', 'Instituto Ejemplo', true)
    expect(r.agregado).toBe(true)
    expect(r.texto.startsWith(avisoAsistente('Instituto Ejemplo'))).toBe(true)
    expect(r.texto).toContain('El curso empieza el lunes.')
    expect(r.texto).toContain('persona del equipo')
  })
  it('no se repite si ya lo dice o si la conversación sigue', () => {
    expect(conAviso('Soy el asistente virtual de Instituto Ejemplo. ¿Qué te gustaría aprender?', 'Instituto Ejemplo', true).agregado).toBe(false)
    expect(conAviso('El curso empieza el lunes.', 'Instituto Ejemplo', false).agregado).toBe(false)
  })
  it('nunca dice IA ni robot por su cuenta', () => {
    expect(avisoAsistente('X')).not.toMatch(/\bIA\b|robot|inteligencia artificial/i)
  })
})

describe('identidad: nunca finge ser persona', () => {
  it('detecta la pregunta directa y responde la verdad', () => {
    expect(preguntaSiEsPersona('¿Eres un robot?')).toBe(true)
    expect(preguntaSiEsPersona('¿hablo con una persona?')).toBe(true)
    expect(preguntaSiEsPersona('¿Cuánto cuesta el curso?')).toBe(false)
    expect(respuestaIdentidad('¿eres IA?', 'X')).toMatch(/inteligencia artificial, no una persona/)
    expect(respuestaIdentidad('¿eres un robot?', 'X')).toMatch(/asistente virtual automático de X, no una persona/)
  })
  it('detecta frases que fingen ser persona', () => {
    expect(fingePersona('No soy un bot, soy Carla.')).toBe(true)
    expect(fingePersona('Soy tu asesora del instituto.')).toBe(true)
    expect(fingePersona('Te paso con una persona del equipo.')).toBe(false)
  })
})

describe('pedido de baja', () => {
  it('palabras sueltas y frases claras', () => {
    for (const t of ['STOP', 'Baja', 'baja.', 'No me escriban más', 'no quiero recibir mensajes', 'Dejen de escribirme por favor', 'sáquenme de la lista', 'borren mis datos', 'no me contacten'])
      expect(esPedidoDeBaja(t), t).toBe(true)
  })
  it('no confunde preguntas normales', () => {
    for (const t of ['¿Hay baja de precio?', '¿El curso es de baja tensión?', 'Quiero inscribirme', '', null])
      expect(esPedidoDeBaja(t as string), String(t)).toBe(false)
  })
})

describe('enmascarar antes de la IA', () => {
  it('oculta cédula, correo y teléfono', () => {
    const r = enmascarar('Soy Ana, cédula 1712345678, correo ana.perez@mail.com, mi cel +593 99 123 4567')
    expect(r.texto).not.toMatch(/1712345678|ana\.perez|99 123 4567/)
    expect(r.cedulas).toBe(1); expect(r.correos).toBe(1); expect(r.telefonos).toBe(1)
  })
  it('un 09… suelto es teléfono', () => {
    expect(sinDatosPersonales('llámame al 0991234567')).toBe('llámame al [teléfono]')
  })
  it('no toca montos, fechas ni horas', () => {
    expect(sinDatosPersonales('Cuesta $120, empieza el 15/12 a las 18:00')).toBe('Cuesta $120, empieza el 15/12 a las 18:00')
  })
  it('la ficha segura quita contacto y documentos', () => {
    expect(fichaSegura({ nombre: 'Ana', telefono: '0991234567', email: 'a@b.co', cedula_ruc: '1712345678', notas: 'escribir a a@b.co' }))
      .toEqual({ nombre: 'Ana', notas: 'escribir a [correo]' })
  })
})

describe('montos: solo precios vigentes', () => {
  it('quita la oración con un monto inventado', () => {
    const r = quitarMontosSinLista('El módulo cuesta $120. Con descuento queda en $190. ¿Te lo reservo?', { exactos: [120], rangos: [], m2: [] })
    expect(r.quitados).toEqual(['$190'])
    expect(r.texto).not.toContain('$190')
    expect(r.texto).toContain('$120')
    expect(r.texto).toContain('persona del equipo')
  })
  it('deja el texto si todos los montos son válidos', () => {
    expect(quitarMontosSinLista('Vale $120.', { exactos: [120], rangos: [], m2: [] }).quitados).toEqual([])
  })
})
describe('historial para el modelo (n8n → contexto)', () => {
  it('enmascara, deja solo persona y asistente, y corta a los últimos', async () => {
    const { historialSeguro } = await import('@/lib/agente/privacidad')
    const h = historialSeguro([
      { rol: 'persona', texto: 'Mi correo es ana@correo.com y mi celular 0991234567' },
      { rol: 'nota', texto: 'nota interna del equipo' },
      { rol: 'asistente', texto: 'Gracias, el curso cuesta $120.' },
      { rol: 'persona', texto: '   ' },
      null,
    ])
    expect(h).toEqual([
      { role: 'user', content: 'Mi correo es [correo] y mi celular [teléfono]' },
      { role: 'assistant', content: 'Gracias, el curso cuesta $120.' },
    ])
    expect(historialSeguro('no es lista')).toEqual([])
    expect(historialSeguro(Array.from({ length: 30 }, (_, i) => ({ rol: 'persona', texto: `m${i}` })), 20)).toHaveLength(20)
  })
})
