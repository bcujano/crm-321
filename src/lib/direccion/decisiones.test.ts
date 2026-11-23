import { describe, expect, it } from 'vitest'
import { anotarConversacion, conteo, listarDecisiones, ordenar, ordenCarrusel, registrarDecision, responderDecision, validarNueva, type Decision } from './decisiones'
import { lecturasDecisiones } from '../lecturas-decisiones'

// Base falsa: una tabla clave → valor como estudio_estado
function base() {
  const filas = new Map<string, { clave: string; valor: unknown; updated_at: string }>()
  const db = {
    filas,
    from: () => ({
      select: () => {
        let pref = '', eq = ''
        const q: any = {
          like: (_c: string, p: string) => { pref = p.replace('%', ''); return q },
          eq: (_c: string, v: string) => { eq = v; return q },
          limit: async () => ({ data: [...filas.values()].filter((f) => f.clave.startsWith(pref)), error: null }),
          maybeSingle: async () => ({ data: filas.get(eq) || null, error: null }),
        }
        return q
      },
      upsert: async (f: { clave: string; valor: unknown; updated_at: string }) => { filas.set(f.clave, f); return { error: null } },
      update: (c: { valor: unknown; updated_at: string }) => ({ eq: async (_c: string, v: string) => { filas.set(v, { clave: v, ...c }); return { error: null } } }),
    }),
  }
  return db
}
const d = (x: Partial<Decision>): Decision => ({ numero: 1, titulo: 'x', contexto: null, urgencia: 'decidir', recomendacion: null, sesion: null, handoff: null, estado: 'pendiente',
  respuesta: null, nota: null, respondio: null, creada: '2026-11-22T00:00:00Z', actualizada: '2026-11-22T00:00:00Z', respondida: null, ...x })

describe('decisiones', () => {
  it('el título va corto: máximo 6 palabras', () => {
    expect(validarNueva({ titulo: 'Pagar Meta y reanudar seguimientos hoy mismo' })).toMatchObject({ error: expect.stringMatching(/7 palabras/) })
    expect(validarNueva({ titulo: 'Pegar sql/116', urgencia: 'mañana' })).toMatchObject({ error: expect.stringMatching(/urgencia/) })
    expect(validarNueva({ titulo: 'Pegar sql/116' })).toMatchObject({ titulo: 'Pegar sql/116', urgencia: 'decidir', estado: 'pendiente' })
  })
  it('lo pendiente arriba por urgencia y lo nuevo primero; «Después» debajo; lo resuelto al final', () => {
    const o = ordenar([d({ numero: 1, estado: 'si', respondida: '2026-11-23T00:00:00Z' }), d({ numero: 2, urgencia: 'sin_apuro' }), d({ numero: 3, estado: 'despues' }), d({ numero: 4, urgencia: 'hoy' }), d({ numero: 5, urgencia: 'hoy' })])
    expect(o.map((x) => x.numero)).toEqual([5, 4, 2, 3, 1])
    expect(conteo(o)).toEqual({ hoy: 2, decidir: 0, sin_apuro: 1 })
  })
  it('registra con el número siguiente, no duplica un título pendiente y conserva la respuesta al reemplazar', async () => {
    const db = base()
    expect(await registrarDecision(db, { titulo: 'Pegar sql/116', urgencia: 'decidir' })).toEqual({ numero: 1, nueva: true })
    expect(await registrarDecision(db, { titulo: 'Pagar Meta', urgencia: 'hoy' })).toEqual({ numero: 2, nueva: true })
    expect(await registrarDecision(db, { titulo: 'pegar SQL/116', contexto: 'otra vez' })).toEqual({ numero: 1, nueva: false })
    expect(await responderDecision(db, 2, 'si', 'pagado', 'Byron')).toEqual({ ok: true })
    expect(await registrarDecision(db, { numero: 2, titulo: 'Pagar Meta', urgencia: 'hoy', contexto: 'nuevo' })).toEqual({ numero: 2, nueva: false })
    const { decisiones } = await listarDecisiones(db)
    expect(decisiones.map((x) => [x.numero, x.estado, x.respuesta, x.nota])).toEqual([[1, 'pendiente', null, null], [2, 'si', 'Sí', 'pagado']])
    expect(await responderDecision(db, 2, 'pendiente', undefined, 'Byron')).toEqual({ ok: true })
    expect((await listarDecisiones(db)).decisiones.find((x) => x.numero === 2)).toMatchObject({ estado: 'pendiente', respuesta: null })
  })
  it('carrusel: por urgencia y después por número', () => {
    const o = [d({ numero: 9, urgencia: 'sin_apuro' }), d({ numero: 7 }), d({ numero: 5 }), d({ numero: 8, urgencia: 'hoy' })].sort(ordenCarrusel)
    expect(o.map((x) => x.numero)).toEqual([8, 5, 7, 9])
  })
  it('chat: guarda la conversación con su detalle; la respuesta libre la marca «con nota» y fuera del conteo; sin respuesta, «para dirección»', async () => {
    const db = base()
    await registrarDecision(db, { titulo: 'Anuncio de prueba', urgencia: 'hoy', detalle: 'Qué es: algo.\nCosto: $5 al día.' })
    const m = (rol: 'byron' | 'agente', texto: string) => ({ rol, texto, en: '2026-11-23T00:00:00Z' })
    let r = await anotarConversacion(db, 1, [m('byron', '¿qué es?'), m('agente', 'Un anuncio.')], {}, 'Byron')
    expect(r).toMatchObject({ decision: { estado: 'pendiente', detalle: 'Qué es: algo.\nCosto: $5 al día.' } })
    r = await anotarConversacion(db, 1, [m('byron', 'no sé'), m('agente', 'No tengo el dato.')], { paraDireccion: true }, 'Byron')
    expect(r).toMatchObject({ decision: { estado: 'pendiente', para_direccion: true } })
    r = await anotarConversacion(db, 1, [m('byron', 'sí, pero con $3'), m('agente', 'Anotado.')], { conNota: 'sí, pero con $3' }, 'Byron')
    expect(r).toMatchObject({ decision: { estado: 'con_nota', nota: 'sí, pero con $3', respuesta: 'Respondida con nota', para_direccion: false } })
    const { decisiones } = await listarDecisiones(db)
    expect(decisiones[0].conversacion).toHaveLength(6)
    expect(conteo(decisiones)).toEqual({ hoy: 0, decidir: 0, sin_apuro: 0 })
    // Registrar de nuevo (la sesión actualiza su «Para dirección») no borra la conversación ni la respuesta
    await registrarDecision(db, { numero: 1, titulo: 'Anuncio de prueba', urgencia: 'hoy' })
    expect((await listarDecisiones(db)).decisiones[0]).toMatchObject({ estado: 'con_nota', detalle: 'Qué es: algo.\nCosto: $5 al día.' })
  })
  it('lecturas: «Hoy» que espera más de un día', () => {
    const l = lecturasDecisiones([d({ numero: 4, urgencia: 'hoy', creada: '2026-11-20T00:00:00Z' })], Date.parse('2026-11-23T00:00:00Z'))
    expect(l[0].titulo).toMatch(/1 de «Hoy» llevan más de un día/)
  })
})
