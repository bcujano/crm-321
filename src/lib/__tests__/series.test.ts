import { describe, expect, it } from 'vitest'
import { motivoSerieCon, type ParteSerie } from '../marketing/series'

const s = (parte: number, total = 3) => ({ intencion: parte < total ? 'seguir' : 'captar', serie: { id: 'x', total, parte, nombre: 'La Tuerca' } })
const p = (parte: number, estado: string, dia: number | null): ParteSerie => ({ id: String(parte), estado, parte, fecha_programada: dia === null ? null : new Date(Date.UTC(2026, 10, dia, 23)).toISOString() })

describe('series completas (2026-11-21)', () => {
  it('pieza suelta que anuncia parte 1 no sale', () => {
    expect(motivoSerieCon({ intencion: 'captar' }, 'Parte 1 de la ferretería La Tuerca. Comenta DETALLE', [])).toMatch(/no es parte de una serie/)
    expect(motivoSerieCon({ intencion: 'captar' }, 'Formas poco obvias de ganar con un terreno, parte 1.', [])).toMatch(/parte 1/)
    expect(motivoSerieCon({ intencion: 'captar' }, 'Esto forma parte de tu presupuesto; en parte depende del banco.', [])).toBeNull()
  })
  it('Seguir solo en series y nunca en la final', () => {
    expect(motivoSerieCon({ intencion: 'seguir' }, 'Sígueme', [])).toMatch(/solo para partes/)
    const todas = [p(1, 'por_aprobar', 23), p(2, 'por_aprobar', 24), p(3, 'por_aprobar', 25)]
    expect(motivoSerieCon({ ...s(3), intencion: 'seguir' }, '', todas)).toMatch(/final/)
  })
  it('serie completa, hecha y con fechas ≤ 48 h: pasa', () => {
    expect(motivoSerieCon(s(1), 'Parte 1 de 3', [p(1, 'por_aprobar', 23), p(2, 'pendiente', 24), p(3, 'por_aprobar', 26)])).toBeNull()
  })
  it('falta una parte, no está hecha, sin fecha, fuera de orden o más de 48 h', () => {
    expect(motivoSerieCon(s(1), '', [p(1, 'por_aprobar', 23), p(2, 'por_aprobar', 24)])).toMatch(/Falta la parte 3/)
    expect(motivoSerieCon(s(1), '', [p(1, 'por_aprobar', 23), p(2, 'por_generar', 24), p(3, 'por_aprobar', 25)])).toMatch(/parte 2 de 3 .* no está hecha/)
    expect(motivoSerieCon(s(1), '', [p(1, 'por_aprobar', 23), p(2, 'por_aprobar', null), p(3, 'por_aprobar', 25)])).toMatch(/no tiene fecha/)
    expect(motivoSerieCon(s(1), '', [p(1, 'por_aprobar', 24), p(2, 'por_aprobar', 23), p(3, 'por_aprobar', 25)])).toMatch(/antes que la parte 1/)
    expect(motivoSerieCon(s(1), '', [p(1, 'por_aprobar', 23), p(2, 'por_aprobar', 26), p(3, 'por_aprobar', 27)])).toMatch(/72 h/)
  })
  it('una parte cancelada cuenta como faltante; la parte 1 ya publicada vale', () => {
    expect(motivoSerieCon(s(2), '', [p(1, 'publicado', 20), p(2, 'por_aprobar', 22), p(3, 'cancelado', 23)])).toMatch(/Falta la parte 3/)
    expect(motivoSerieCon(s(2), '', [p(1, 'publicado', 21), p(2, 'por_aprobar', 22), p(3, 'por_aprobar', 23)])).toBeNull()
  })
})
