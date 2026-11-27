import { describe, expect, it } from 'vitest'
import { calcularReferido, resumirAliados } from './aliados-comision'

const lead = { id: 'L1', nombre: 'Prueba', stage: 'cerrado_ganado', aliado_id: 'A1', aliado_at: '2026-11-26', created_at: '2026-11-26' }
const contrato = (total: number, fecha = '2026-11-27', numero = 'COT-1') => ({ lead_id: 'L1', numero, total, fecha })

describe('comisión de aliados', () => {
  it('sin cotización aceptada: sin dato, nunca se estima', () => {
    const r = calcularReferido(lead, [], [{ lead_id: 'L1', monto: 5000 }])
    expect(r.contrato).toBeNull(); expect(r.comision).toBeNull(); expect(r.estado).toBe('sin_contrato')
    expect(r.contratoOrigen).toMatch(/^Sin dato/)
  })
  it('firmado sin inicio: no hay comisión lista', () => {
    const r = calcularReferido(lead, [contrato(20000)], [{ lead_id: 'L1', monto: 5000 }])
    expect(r.comision).toBe(600); expect(r.mitades.map((m) => m.monto)).toEqual([300, 300])
    expect(r.estado).toBe('esperando_inicio'); expect(r.pagadoPct).toBe(25)
  })
  it('con el 50 % pagado: 1.ª mitad; con el 80 %: las dos', () => {
    expect(calcularReferido(lead, [contrato(20000)], [{ lead_id: 'L1', monto: 10000 }]).estado).toBe('primera')
    expect(calcularReferido(lead, [contrato(20000)], [{ lead_id: 'L1', monto: 10000 }, { lead_id: 'L1', monto: 6000 }]).estado).toBe('completa')
  })
  it('usa la cotización aceptada más reciente y no cuenta pagos de otros clientes', () => {
    const r = calcularReferido(lead, [contrato(10000, '2026-11-01', 'COT-viejo'), contrato(30000, '2026-11-20', 'COT-nuevo')], [{ lead_id: 'L2', monto: 30000 }])
    expect(r.contrato).toBe(30000); expect(r.contratoOrigen).toContain('COT-nuevo'); expect(r.pagado).toBe(0)
  })
  it('resumen por aliado: suma lo listo y lo pendiente, y no cuenta leads de prueba', () => {
    const [a] = resumirAliados(
      [{ id: 'A1', nombre: 'Aliada', empresa: null, tipo: 'corredor', telefono: '593', email: null, estado: 'nuevo', created_at: '' }],
      [lead, { ...lead, id: 'L9', es_prueba: true }],
      [contrato(20000)], [{ lead_id: 'L1', monto: 10000 }, { lead_id: 'L9', monto: 99999 }],
    )
    expect(a.referidos).toHaveLength(1); expect(a.habilitada).toBe(300); expect(a.porHabilitar).toBe(300); expect(a.firmados).toBe(1)
  })
})
