import { describe, expect, it } from 'vitest'
import { aHoraQuito, fechaHoraQuito, sinUTC } from '@/lib/hora-quito'

describe('hora de Quito (control fijo)', () => {
  it('convierte fecha-hora ISO con zona', () => {
    expect(fechaHoraQuito('2026-11-20T14:00:00Z')).toBe('2026-11-20 09:00 (hora de Quito)')
    expect(fechaHoraQuito('2026-11-20T03:30:00.123+00:00')).toBe('2026-11-19 22:30 (hora de Quito)')
    expect(fechaHoraQuito('2026-11-20')).toBe('2026-11-20') // solo fecha: igual
    expect(fechaHoraQuito('hola')).toBe('hola')
  })
  it('recorre resultados de herramientas', () => {
    const r = aHoraQuito({ citas: [{ nombre: 'Ana', scheduled_at: '2026-11-20T18:17:09.586+00:00', monto: 5 }], total: 1 })
    expect(r.citas[0].scheduled_at).toBe('2026-11-20 13:17 (hora de Quito)')
    expect(r.citas[0].monto).toBe(5)
    expect(r.total).toBe(1)
  })
  it('quita UTC de la respuesta final', () => {
    expect(sinUTC('Los de hoy salen entre 14:00 y 15:05 UTC.')).toBe('Los de hoy salen entre 09:00 y 10:05 (hora de Quito).')
    expect(sinUTC('A las 03:00 UTC')).toBe('A las 22:00 (hora de Quito)')
    expect(sinUTC('Sin horas')).toBe('Sin horas')
  })
})
