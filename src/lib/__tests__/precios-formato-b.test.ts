import { describe, expect, it } from 'vitest'
import { desde321, montoValido, montosValidos } from '@/lib/precios/lista'

const fila = (especificaciones: Record<string, unknown>, extra: Record<string, unknown> = {}) =>
  desde321({ id: 'x', nombre: 'x', precio_fuente: 'Byron', especificaciones, ...extra })!

describe('formato de los servicios de 321 (2026-11-02)', () => {
  it('construcción de lujo: «desde» por m²', () => {
    expect(fila({ modalidad: 'm2', desde: true }, { precio_desde: 1100 }).etiqueta).toBe('desde $1.100 por m² + IVA')
  })
  it('inspección: por m² con mínimo, sin «desde»', () => {
    expect(fila({ modalidad: 'm2', minimo: 350 }, { precio: 3 }).etiqueta).toBe('$3 por m², mínimo $350 + IVA')
  })
  it('porcentaje con su base y su mínimo', () => {
    expect(fila({ modalidad: 'pct_obra', porcentaje: 34.4, base: 'sobre el costo directo (× 1,12 × 1,20)' }).etiqueta).toBe('34,4 % sobre el costo directo (× 1,12 × 1,20) + IVA')
    expect(fila({ modalidad: 'pct_renta', porcentaje: 10, base: 'del presupuesto mensual del condominio', minimo: 350 }).etiqueta).toBe('10 % del presupuesto mensual del condominio, mínimo $350 + IVA')
  })
  it('un precio que no cabe en una cifra va tal cual, y sus montos son válidos para el vigía', () => {
    const e = fila({ modalidad: 'rango', texto_precio: '$1.500 básico · $3.500 medio · $7.500 completo' }, { precio_desde: 1500, precio_hasta: 7500 })
    expect(e.etiqueta).toBe('$1.500 básico · $3.500 medio · $7.500 completo + IVA')
    expect(montoValido(3500, false, montosValidos([e]))).toBe(true)
    expect(fila({ modalidad: 'pct_venta', porcentaje: 50, mas_iva: false, texto_precio: 'capital + 10 %, luego 50/50' }).etiqueta).toBe('capital + 10 %, luego 50/50')
  })
})
