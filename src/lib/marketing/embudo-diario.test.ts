import { describe, expect, it } from 'vitest'
import { calcularEmbudoDiario, diaQuito } from './embudo-diario'

const ahora = Date.parse('2026-11-20T23:00:00Z') // 18:00 de Quito
const iso = (diasAtras: number, h = 15) => new Date(ahora - diasAtras * 86400e3 - (23 - h) * 3600e3).toISOString()
const pieza = (id: string, codigo: string, marca: string, estilo: string, diasAtras: number) => ({ id, codigo, marca, estilo, publicado: iso(diasAtras) })

describe('calcularEmbudoDiario', () => {
  const piezas = [pieza('p1', 'R-AAAA', '321', 'plantas', 0), pieza('p2', 'R-BBBB', 'AiUDA', 'ia', 3), pieza('p3', 'R-CCCC', '321', 'plantas', 12)]
  const e = calcularEmbudoDiario({
    piezas,
    comentarios: [{ lead_id: 'a', pieza: 'R-AAAA', fecha: iso(0) }, { lead_id: 'b', pieza: 'R-BBBB', fecha: iso(2) }, { lead_id: 'c', pieza: null, fecha: iso(1) }],
    refs: [{ lead_id: 'a', pieza: 'R-AAAA', fecha: iso(0, 10) }, { lead_id: 'a', pieza: 'R-AAAA', fecha: iso(0, 12) }],
    leads: [{ id: 'a', pieza_codigo: 'R-AAAA', created_at: iso(0) }, { id: 'z', pieza_codigo: null, created_at: iso(0) }],
    alcance: [],
  }, ahora)
  it('usa el día de Quito', () => { expect(e.dia).toBe(diaQuito(ahora)); expect(e.dia).toBe('2026-11-20') })
  it('cuenta cada paso del día y de la semana; la pieza de hace 12 días queda fuera', () => {
    expect(e.hoy).toEqual({ piezas: 1, comentarios: 1, conversaciones: 1, leads: 1 })
    expect(e.semana).toEqual({ piezas: 2, comentarios: 3, conversaciones: 1, leads: 1 })
  })
  it('una persona que manda dos veces el mismo código el mismo día es una conversación', () => { expect(e.hoy.conversaciones).toBe(1) })
  it('separa por cuenta y por estilo, y lo que no se sabe va a «sin dato»', () => {
    expect(e.porCuenta.find((f) => f.clave === '321')!.semana.comentarios).toBe(1)
    expect(e.porCuenta.find((f) => f.clave === 'sin dato')!.semana.comentarios).toBe(1)
    expect(e.porEstilo.find((f) => f.clave === 'ia')!.semana.piezas).toBe(1)
  })
  it('sin base no hay alerta', () => { expect(e.alertas).toEqual([]); expect(e.comparacion.alcance).toBeNull() })

  it('alerta cuando las conversaciones caen 30 % o más contra la semana anterior (con base)', () => {
    const previos = Array.from({ length: 10 }, (_, i) => ({ lead_id: `x${i}`, pieza: 'R-AAAA', fecha: iso(9) }))
    const actuales = Array.from({ length: 6 }, (_, i) => ({ lead_id: `y${i}`, pieza: 'R-AAAA', fecha: iso(1) }))
    const r = calcularEmbudoDiario({ piezas, comentarios: [...previos, ...actuales], refs: [], leads: [], alcance: [] }, ahora)
    const a = r.alertas.find((x) => x.tipo === 'conversaciones' && x.cuenta === '321')!
    expect(a.previo).toBe(10); expect(a.actual).toBe(6); expect(a.caida).toBeCloseTo(0.4)
  })
  it('alerta de alcance con piezas maduras y no cuenta las de menos de 48 h', () => {
    const ps = [pieza('m1', 'R-MMMM', '321', 'plantas', 12), pieza('m2', 'R-NNNN', '321', 'plantas', 5), pieza('m3', 'R-OOOO', '321', 'plantas', 0)]
    const r = calcularEmbudoDiario({ piezas: ps, comentarios: [], refs: [], leads: [], alcance: [
      { pieza_id: 'm1', alcance: 5000, publicado_at: ps[0].publicado }, { pieza_id: 'm2', alcance: 2000, publicado_at: ps[1].publicado }, { pieza_id: 'm3', alcance: 9, publicado_at: ps[2].publicado },
    ] }, ahora)
    expect(r.comparacion.alcance).toEqual({ actual: 2000, previo: 5000 })
    expect(r.alertas.find((x) => x.tipo === 'alcance')!.caida).toBeCloseTo(0.6)
  })
})
