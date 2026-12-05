import { describe, it, expect } from 'vitest'
import { opcionesPorHistorial } from '../secuencia-historial'
const ahora = new Date('2026-12-05T12:00:00Z')
describe('secuencia según historial', () => {
  it('envío reciente: espera', () => expect(opcionesPorHistorial({ ultimoEnvio: '2026-12-04T12:00:00Z' }, ahora)).toEqual({ corrimientoDias: 2 }))
  it('sin contacto hace meses: reactiva', () => expect(opcionesPorHistorial({ ultimoContacto: '2026-09-01T00:00:00Z' }, ahora)).toEqual({ reactivar: true }))
  it('sin historial: normal', () => expect(opcionesPorHistorial({}, ahora)).toEqual({}))
})
