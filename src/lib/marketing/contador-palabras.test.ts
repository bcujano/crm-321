import { describe, expect, it } from 'vitest'
import { calcularContador, lunesDe } from './contador-palabras'

const ahora = Date.parse('2026-11-19T12:00:00Z') // jueves
const c = (lead_id: string, palabra: string, pieza: string | null, fecha: string) => ({ lead_id, palabra, pieza, fecha })

describe('calcularContador', () => {
  const marcas = new Map<string, string | null>([['R-AAAA', '321'], ['R-BBBB', 'Byron Cujano']])
  const r = calcularContador([
    c('1', 'casa', 'R-AAAA', '2026-11-18T10:00:00Z'), c('1', 'CASA', 'R-AAAA', '2026-11-19T10:00:00Z'), c('2', 'Guía', 'R-BBBB', '2026-11-10T10:00:00Z'),
    c('3', 'regalo', null, '2026-11-17T10:00:00Z'),
  ], marcas, ahora)
  it('el lunes de la semana', () => { expect(lunesDe(ahora)).toBe('2026-11-16') })
  it('cuenta comentarios y personas distintas por palabra, ignorando tildes y mayúsculas', () => {
    const casa = r.filas.find((f) => f.palabra === 'CASA')!
    expect(casa.comentarios).toBe(2); expect(casa.personas).toBe(1)
    expect(r.filas.find((f) => f.palabra === 'GUIA')!.comentarios).toBe(1)
  })
  it('separa por marca y por semana', () => {
    expect(r.filas.find((f) => f.palabra === 'CASA')!.porMarca).toEqual({ '321': 2 })
    expect(r.filas.find((f) => f.palabra === 'GUIA')!.porMarca).toEqual({ 'Byron Cujano': 1 })
    expect(r.filas.find((f) => f.palabra === 'CASA')!.porSemana.at(-1)).toBe(2)
    expect(r.filas.find((f) => f.palabra === 'GUIA')!.porSemana.at(-2)).toBe(1)
  })
  it('las palabras fuera de la lista van a OTRAS y los comentarios sin pieza se cuentan aparte', () => {
    expect(r.filas.find((f) => f.palabra === 'OTRAS')!.comentarios).toBe(1)
    expect(r.sinPieza).toBe(1)
  })
  it('sin comentarios deja las ocho palabras fijas en cero', () => {
    const v = calcularContador([], marcas, ahora)
    expect(v.filas).toHaveLength(8); expect(v.comentarios).toBe(0)
  })
})
