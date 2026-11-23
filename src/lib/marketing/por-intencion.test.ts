import { describe, expect, it } from 'vitest'
import { calcularPorIntencion, calcularPorIntencionConLineas, normalizarIntencion } from './por-intencion'

const ahora = Date.parse('2026-11-23T15:00:00Z')
const hace = (dias: number) => new Date(ahora - dias * 86400e3).toISOString()
const pieza = (id: string, intencion: string | null, dias: number, cuenta = '321') => ({ id, codigo: `R-${id}`, cuenta, tema: `tema ${id}`, intencion, publicado: hace(dias) })
const met = (id: string, alcance: number, comentarios = 0, guardados = 0, compartidos = 0) => ({ pieza_id: id, alcance, comentarios, guardados, compartidos })

describe('calcularPorIntencion', () => {
  it('normaliza la intención sin tildes ni mayúsculas', () => {
    expect(normalizarIntencion('Captar')).toBe('captar'); expect(normalizarIntencion(' GUARDAR ')).toBe('guardar'); expect(normalizarIntencion('otra')).toBe('sin_intencion'); expect(normalizarIntencion(null)).toBe('sin_intencion')
  })
  const piezas = [pieza('a', 'guardar', 3), pieza('b', 'guardar', 4), pieza('c', 'guardar', 5), pieza('d', 'guardar', 10), pieza('e', null, 3), pieza('n', 'guardar', 0.5)]
  const r = calcularPorIntencion({
    piezas, metricas: [met('a', 1000, 0, 10), met('b', 2000, 0, 80), met('c', 1000, 0, 30), met('d', 1000, 0, 5), met('e', 1000), met('n', 1000, 0, 99)],
    actividades: [], leads: [], cobros: [], seguidores: {},
  }, ahora)
  const g = r.filas.find((f) => f.intencion === 'guardar')!
  it('mediana, mejor y peor por 1.000 de alcance, solo con 3 o más piezas medidas', () => {
    expect(g.actual.piezas).toBe(4); expect(g.actual.medidas).toBe(3) // la de hace 12 h no tiene 48 h
    expect(g.actual.mediana).toBeCloseTo(30) // 10, 40, 30 por 1.000 → mediana 30
    expect(g.actual.mejor!.codigo).toBe('R-b'); expect(g.actual.mejor!.valor).toBeCloseTo(40); expect(g.actual.peor!.codigo).toBe('R-a')
  })
  it('la semana anterior va aparte y con una sola pieza no da mediana', () => {
    expect(g.anterior.piezas).toBe(1); expect(g.anterior.mediana).toBeNull(); expect(g.anterior.mejor).toBeNull()
  })
  it('cuenta las piezas sin intención', () => { expect(r.sinIntencion).toBe(1) })

  it('Captar usa comentarios con palabra y suma leads y cobros del CRM', () => {
    const ps = [pieza('x', 'captar', 3), pieza('y', 'captar', 4), pieza('z', 'captar', 5)]
    const c = calcularPorIntencion({
      piezas: ps, metricas: [met('x', 1000), met('y', 1000), met('z', 2000)],
      actividades: [{ pieza: 'R-x', dm: true }, { pieza: 'R-x', dm: false }, { pieza: 'R-y', dm: true }], leads: [{ pieza_codigo: 'R-x', id: 'l1' }, { pieza_codigo: 'R-x', id: 'l1' }], cobros: [{ pieza_codigo: 'R-x', monto: 25 }], seguidores: {},
    }, ahora).filas[0].actual
    expect(c.comentariosConPalabra).toBe(3); expect(c.dms).toBe(2); expect(c.leads).toBe(1); expect(c.cobrado).toBe(25)
    expect(c.mediana).toBeCloseTo(1) // x 2, y 1, z 0 por 1.000 → mediana 1
  })
  it('Seguir usa los seguidores nuevos de la cuenta el día de la pieza', () => {
    const ps = [pieza('s1', 'seguir', 3), pieza('s2', 'seguir', 4), pieza('s3', 'seguir', 5)]
    const dia = (d: number) => new Date(ahora - d * 86400e3).toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
    const f = calcularPorIntencion({ piezas: ps, metricas: ps.map((p) => met(p.id, 1000)), actividades: [], leads: [], cobros: [], seguidores: { '321': { [dia(3)]: 4, [dia(4)]: 2, [dia(5)]: 6 } } }, ahora).filas[0].actual
    expect(f.mediana).toBeCloseTo(4)
  })
  it('una pieza sin intención queda en su propio grupo', () => { expect(r.filas.some((f) => f.intencion === 'sin_intencion')).toBe(true) })
})

describe('calcularPorIntencionConLineas', () => {
  it('calcula aparte cada línea y el total', () => {
    const ps = [{ ...pieza('a', 'guardar', 3), linea: 'Aportantes' }, { ...pieza('b', 'guardar', 4), linea: 'Aportantes' }, { ...pieza('c', 'guardar', 5), linea: 'Aportantes' }, { ...pieza('d', 'guardar', 3), linea: 'Inversionistas' }]
    const r = calcularPorIntencionConLineas({ piezas: ps, metricas: ps.map((p) => met(p.id, 1000, 0, 10)), actividades: [], leads: [], cobros: [], seguidores: {} }, ahora)
    expect(r.nombres).toEqual(['Aportantes', 'Inversionistas'])
    expect(r.filas[0].actual.piezas).toBe(4)
    expect(r.lineas['Aportantes'].filas[0].actual.piezas).toBe(3); expect(r.lineas['Aportantes'].filas[0].actual.mediana).toBeCloseTo(10)
    expect(r.lineas['Inversionistas'].filas[0].actual.mediana).toBeNull() // 1 pieza: muestra insuficiente
  })
})

describe('calcularPorIntencionConLineas (ofertas)', () => {
  it('calcula aparte cada oferta (palabra) sin importar mayúsculas ni tildes', () => {
    const ps = [{ ...pieza('a', 'captar', 3), oferta: 'casa' }, { ...pieza('b', 'captar', 4), oferta: 'CASA' }, { ...pieza('c', 'captar', 5), oferta: 'Casa' }, { ...pieza('d', 'captar', 3), oferta: 'PRECIO' }]
    const r = calcularPorIntencionConLineas({ piezas: ps, metricas: ps.map((p) => met(p.id, 1000)), actividades: [], leads: [], cobros: [], seguidores: {} }, ahora)
    expect(r.nombresOfertas).toEqual(['CASA', 'PRECIO']); expect(r.ofertas['CASA'].filas[0].actual.piezas).toBe(3); expect(r.ofertas['PRECIO'].filas[0].actual.piezas).toBe(1)
  })
})
