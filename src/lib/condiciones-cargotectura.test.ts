import { describe, expect, it } from 'vitest'
import { condicionesNormales } from './condiciones-cargotectura'
import datos from '@/data/calculadora-proyecto.json'

describe('condición normal de cargotectura (sin promoción)', () => {
  it('sale de la forma de pago única 50-30-10-10 y de la validez del catálogo', () => {
    const c = condicionesNormales(datos.pago, { validez_cotizacion_dias: 30, descuentos: false })
    expect(c?.texto).toBe('Arrancamos con el 50 % al firmar el contrato e iniciar y el resto por avance de obra: 30 % y 10 % al avance de obra y 10 % a la entrega. Sin descuentos. Tu cotización vale 30 días.')
    expect(c?.detalle).toMatchObject({ anticipo_pct: 50, resto: 'por avance de obra', descuentos: false, validez_cotizacion_dias: 30 })
    expect(c?.detalle.pagos.map((p) => p.pct)).toEqual([50, 30, 10, 10])
  })
  it('si la forma de pago no suma 100 % no se dice nada; sin validez, no se inventa', () => {
    expect(condicionesNormales({ desembolsos: [50, 30], hitos: ['Al firmar', 'Avance'] }, null)).toBeNull()
    expect(condicionesNormales(datos.pago, null)?.texto).not.toMatch(/vale/)
  })
})
