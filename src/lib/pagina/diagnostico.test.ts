import { describe, expect, it } from 'vitest'
import { DIAGNOSTICO_BASE, anticipo, diagnosticoDe, precioRevision } from './diagnostico'

describe('diagnóstico gratis', () => {
  it('cobra la sesión según el perfil: el mayor entre equipo e inversión', () => {
    expect(precioRevision({ equipo: 'Solo yo', inversion: '' }, DIAGNOSTICO_BASE)).toEqual({ precio: 60, por: 'equipo: Solo yo' })
    expect(precioRevision({ equipo: 'Más de 50', inversion: 'Menos de $3.000' }, DIAGNOSTICO_BASE).precio).toBe(450)
    expect(precioRevision({ equipo: '2 to 5', inversion: 'Over $12,000' }, DIAGNOSTICO_BASE)).toEqual({ precio: 300, por: 'inversión: Más de $12.000' })
    expect(precioRevision(null, DIAGNOSTICO_BASE).precio).toBe(60)
  })
  it('anticipo al centavo', () => {
    expect(anticipo({ nivel: 'b', nombre: 'B', setup_total: 4830, mensual_total: 437, semanas: 6 }, 50)).toBe(2415)
    expect(anticipo({ nivel: 'b', nombre: 'B', setup_total: 1000.01, mensual_total: 0, semanas: 1 }, 50)).toBe(500.01)
  })
  it('limpia los ajustes del panel', () => {
    expect(diagnosticoDe({ creator_url: 'http://malo', precio_equipo: [70, 'x'] })).toMatchObject({ creator_url: DIAGNOSTICO_BASE.creator_url, precio_equipo: [70, 120, 200, 300, 450] })
  })
})
