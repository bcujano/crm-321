import { describe, expect, it } from 'vitest'
import { debePausar, ordenes } from '../pausa-por-tope'

const T = (s: string) => Date.parse(s)
const l = { campana: 'c1', nombre: 'A', tope_total: 14, desde: '2026-11-24T06:00:00-05:00', hasta: '2026-12-01T06:00:00-05:00' }

describe('pausa por tope', () => {
  it('no toca una campaña ya pausada', () => expect(debePausar(l, { id: 'c1', activa: false, gasto_total: 99 }, T('2026-12-09T00:00:00Z'))).toBeNull())
  it('pausa la que sigue encendida después de su cierre', () => expect(debePausar(l, { id: 'c1', activa: true, gasto_total: 5 }, T('2026-12-02T00:00:00Z'))).toMatch(/cierre/))
  it('pausa la que gasta antes de empezar', () => expect(debePausar(l, { id: 'c1', activa: true, gasto_total: 0 }, T('2026-11-20T00:00:00Z'))).toMatch(/empieza/))
  it('pausa la que pasa su tope dentro de fechas', () => expect(debePausar(l, { id: 'c1', activa: true, gasto_total: 14.01 }, T('2026-11-27T00:00:00Z'))).toMatch(/tope/))
  it('deja en paz la que está dentro de fechas y tope', () => expect(debePausar(l, { id: 'c1', activa: true, gasto_total: 14 }, T('2026-11-27T00:00:00Z'))).toBeNull())
  it('sin estado leído no manda pausar nada', () => expect(ordenes([l], [], T('2026-12-09T00:00:00Z'))).toEqual([]))
  it('arma la orden con nombre y motivo', () => {
    const o = ordenes([l], [{ id: 'c1', activa: true, gasto_total: 20 }], T('2026-11-27T00:00:00Z'))
    expect(o).toHaveLength(1); expect(o[0].nombre).toBe('A')
  })
})
