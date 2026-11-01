import { describe, expect, it } from 'vitest'
import { contarVotos, ganadora, siguientesPartes, votoDe } from '../marketing/series-votacion'

const op = { A: 'firmar ya', B: 'pedir revisar' }

describe('votoDe', () => {
  it('entiende A y B escritos de muchas formas', () => {
    expect(votoDe('A')).toBe('A')
    expect(votoDe('  b!!')).toBe('B')
    expect(votoDe('La B obvio')).toBe('B')
    expect(votoDe('opción a')).toBe('A')
    expect(votoDe('Yo voto B')).toBe('B')
    expect(votoDe('🅱️')).toBe('B')
  })
  it('no confunde palabras que empiezan con a o b', () => {
    expect(votoDe('abre la puerta')).toBe(null)
    expect(votoDe('buenísimo')).toBe(null)
    expect(votoDe('a mí me pasó')).toBe('A')   // «a» suelta al inicio cuenta como voto (así comentan)
  })
  it('usa el texto de la opción y descarta si nombra las dos', () => {
    expect(votoDe('yo pediría revisar todo', op)).toBe(null)
    expect(votoDe('Pedir revisar, siempre', op)).toBe('B')
    expect(votoDe('firmar ya o pedir revisar?', op)).toBe(null)
  })
})

describe('contarVotos', () => {
  it('una persona = un voto (el último) y la cuenta propia no vota', () => {
    const c = contarVotos([
      { usuario: 'ana', texto: 'A', cuando: '2026-11-01T10:00:00Z' },
      { usuario: 'ana', texto: 'B', cuando: '2026-11-01T11:00:00Z' },
      { usuario: 'luis', texto: 'b', cuando: '2026-11-01T10:30:00Z' },
      { usuario: 'pepe', texto: 'a', cuando: '2026-11-01T10:40:00Z' },
      { usuario: 'tresdosuno.inmo', texto: 'A', cuando: '2026-11-01T12:00:00Z' },
      { usuario: 'mara', texto: 'qué bonito', cuando: '2026-11-01T12:00:00Z' },
    ], op, ['tresdosuno.inmo'])
    expect(c).toEqual({ A: 1, B: 2, votantes: 3, comentarios: 6 })
    expect(ganadora(c)).toBe('B')
    expect(ganadora({ A: 2, B: 2, votantes: 4, comentarios: 4 })).toBe(null)
  })
})

// Base de datos de mentira: solo lo que siguientesPartes consulta
function db(tablas: Record<string, unknown[]>, insertadas: unknown[]) {
  const q = (t: string) => {
    const b: Record<string, unknown> = {}
    for (const m of ['select', 'eq', 'neq', 'in', 'limit']) b[m] = () => b
    b.then = (ok: (x: unknown) => unknown) => ok({ data: tablas[t] || [] })
    b.insert = (f: unknown[]) => { insertadas.push(...f); const r = { select: () => Promise.resolve({ data: f.map((_, i) => ({ id: `nueva-${i}` })) }) }; return Object.assign(Promise.resolve({ error: null }), r) }
    return b
  }
  return { from: q }
}

describe('siguientesPartes', () => {
  const ahora = Date.parse('2026-11-02T12:00:00Z')
  const parte = (id: string, serie: Record<string, unknown>, publicada: string) => ({ id, tipo: 'reel', fecha_programada: publicada, linea: 'marca_personal', plataformas: ['instagram'],
    parametros: { tema: 'La firma', estilo: 'stickman-reloj-decision', palabra_clave: 'FIRMA', cuenta_ig: '1', serie }, resultado: [{ platform: 'instagram', media_id: 'm-' + id }],
    generacion: { estudio: { votacion: op } } })

  it('encarga la parte 2 con lo que votó el público y no hereda la palabra clave', async () => {
    const ins: Record<string, any>[] = []
    const r = await siguientesPartes(db({ publicaciones_programadas: [parte('p1', { id: 's1', nombre: 'La firma', total: 3, parte: 1, votacion: true }, '2026-11-01T20:00:00Z')],
      publicaciones_eventos: [{ pieza_id: 'p1', created_at: '2026-11-01T20:01:00Z' }], estudio_biblioteca: [] }, ins),
      { ahora, leerComentarios: async () => [{ usuario: 'x', texto: 'B' }, { usuario: 'y', texto: 'pedir revisar' }, { usuario: 'z', texto: 'A' }] })
    expect(r.creadas).toHaveLength(1)
    expect(ins[0].parametros.serie).toMatchObject({ parte: 2, votacion: true, voto: { ganadora: 'B', texto: 'pedir revisar', conteo: { A: 1, B: 2 } } })
    expect(ins[0].parametros.palabra_clave).toBeUndefined()
    expect(ins[0].estado).toBe('por_generar')
    expect(ins[0].fecha_programada).toBe('2026-11-02T20:00:00.000Z')
  })

  it('espera si no pasaron 12 h o si hay empate antes de las 48 h', async () => {
    const ins: unknown[] = []
    const temprano = await siguientesPartes(db({ publicaciones_programadas: [parte('p1', { id: 's1', total: 3, parte: 1, votacion: true }, '2026-11-02T06:00:00Z')],
      publicaciones_eventos: [{ pieza_id: 'p1', created_at: '2026-11-02T06:00:00Z' }] }, ins), { ahora, leerComentarios: async () => [] })
    expect(temprano.esperando[0]).toMatch(/votación abierta/)
    const empate = await siguientesPartes(db({ publicaciones_programadas: [parte('p1', { id: 's1', total: 3, parte: 1, votacion: true }, '2026-11-01T20:00:00Z')],
      publicaciones_eventos: [{ pieza_id: 'p1', created_at: '2026-11-01T20:00:00Z' }] }, ins), { ahora, leerComentarios: async () => [{ usuario: 'a', texto: 'A' }, { usuario: 'b', texto: 'B' }] })
    expect(empate.esperando[0]).toMatch(/empate 1–1/)
    expect(ins).toHaveLength(0)
  })

  it('no repite una parte que ya existe ni sigue después de la última', async () => {
    const ins: unknown[] = []
    const r = await siguientesPartes(db({ publicaciones_programadas: [parte('p3', { id: 's1', total: 3, parte: 3, votacion: true }, '2026-11-01T20:00:00Z')] }, ins), { ahora, leerComentarios: async () => [] })
    expect(r.creadas).toHaveLength(0)
    expect(ins).toHaveLength(0)
  })
})
