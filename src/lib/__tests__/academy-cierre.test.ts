import { describe, it, expect } from 'vitest'
import { cierraPorFecha, cursoTerminado, debeCerrarse } from '../academy/cierre'

const ahora = new Date('2026-12-11T12:00:00Z')
describe('cierre por fecha', () => {
  it('viene apagado', () => { expect(cierraPorFecha({})).toBe(false); expect(cierraPorFecha(null)).toBe(false); expect(cierraPorFecha({ cierre_por_fecha: true })).toBe(true) })
  it('sin fechas nunca termina', () => expect(cursoTerminado([], ahora)).toBe(false))
  it('una fecha solo con inicio dura hasta el final de ese día en Ecuador', () => {
    expect(cursoTerminado([{ inicio: '2026-12-11T15:00:00Z' }], ahora)).toBe(false)
    expect(cursoTerminado([{ inicio: '2026-12-10T15:00:00Z' }], ahora)).toBe(true)
  })
  it('basta una fecha futura para no terminar', () => expect(cursoTerminado([{ inicio: '2026-12-01T15:00:00Z', fin: '2026-12-02T15:00:00Z' }, { inicio: '2026-12-20T15:00:00Z' }], ahora)).toBe(false))
  it('solo cierra publicados con el cierre encendido', () => {
    const pasada = [{ inicio: '2026-12-01T15:00:00Z' }]
    expect(debeCerrarse({ estado: 'publicado', contenido: { cierre_por_fecha: true } }, pasada, ahora)).toBe(true)
    expect(debeCerrarse({ estado: 'publicado', contenido: {} }, pasada, ahora)).toBe(false)
    expect(debeCerrarse({ estado: 'borrador', contenido: { cierre_por_fecha: true } }, pasada, ahora)).toBe(false)
  })
})
