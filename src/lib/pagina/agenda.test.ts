import { describe, expect, it } from 'vitest'
import { HORARIO_BASE, horarioDe, huecos, instanteDeLocal, localDeInstante } from './agenda'

describe('agenda', () => {
  it('convierte hora de Ecuador', () => {
    expect(instanteDeLocal('2026-11-03T10:00:00').toISOString()).toBe('2026-11-03T15:00:00.000Z')
    expect(localDeInstante(new Date('2026-11-03T15:00:00Z'))).toBe('2026-11-03T10:00:00')
  })
  it('ofrece huecos en días hábiles, con anticipación y sin cruzar lo ocupado', () => {
    // Miércoles 28-oct-2026 08:00 en Quito; 24 h de anticipación → desde el jueves 08:00.
    const ahora = instanteDeLocal('2026-10-28T08:00:00')
    const ocupado = [{ inicio: instanteDeLocal('2026-10-29T10:30:00'), fin: instanteDeLocal('2026-10-29T11:30:00') }]
    const h = huecos({ ...HORARIO_BASE, dias_adelante: 4 }, 60, ocupado, ahora)
    expect(h[0]).toBe('2026-10-29T09:00:00')
    expect(h).not.toContain('2026-10-29T10:00:00')
    expect(h).not.toContain('2026-10-29T11:00:00')
    expect(h).toContain('2026-10-29T12:00:00')
    expect(h.some((x) => x.startsWith('2026-10-31') || x.startsWith('2026-11-01'))).toBe(false) // sábado y domingo
    expect(h).not.toContain('2026-10-29T17:30:00')
    expect(h).toContain('2026-10-29T17:00:00')
  })
  it('limpia el horario del panel', () => {
    expect(horarioDe({ dias: [9, 2, 2], desde: 'x', enlace_reunion: 'http://no' })).toMatchObject({ dias: [2], desde: '09:00', enlace_reunion: '' })
  })
})
