import { describe, expect, it } from 'vitest'
import { HORARIO_BASE, horarioDe, huecos, instanteDeLocal, localDeInstante, serie } from './agenda'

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

describe('serie de la mentoría', () => {
  it('agenda cada 2 semanas a la misma hora y busca el hueco más cercano si está ocupada', () => {
    const ahora = instanteDeLocal('2026-10-28T08:00:00')
    // La 3.ª sesión (martes 1-dic 10:30; las de 90 min empiezan 9:00, 10:30, 12:00…) choca con otra reunión: se mueve al hueco libre más cercano ese día.
    const ocupado = [{ inicio: instanteDeLocal('2026-12-01T10:30:00'), fin: instanteDeLocal('2026-12-01T11:30:00') }]
    const s = serie(HORARIO_BASE, 90, ocupado, ahora, '2026-11-03T10:30:00', 6, 14)
    expect(s).toHaveLength(6)
    expect(s[1]).toBe('2026-11-17T10:30:00')
    expect(s[2]).not.toBe('2026-12-01T10:30:00')
    expect(s[2].startsWith('2026-12-01')).toBe(true)
    expect(s[5]).toBe('2027-01-12T10:30:00')
  })
})
