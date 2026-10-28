import { describe, expect, it } from 'vitest'
import { cotizacionNueva, limpiarCotizacion, pendientesDe, totalesOpcion, type Cotizacion } from '../cotizacion'

const base = (p: Partial<Cotizacion> = {}): Cotizacion => ({
  ...cotizacionNueva('lead-1'),
  opciones: [{ id: 'a', nombre: 'Esencial', resumen: '', recomendada: true, items: [{ id: 'i', concepto: 'Cabaña', descripcion: '', cantidad: 1, precio_unitario: 20000, origen: 'Catálogo 321' }] }],
  hitos: [{ nombre: 'Anticipo', pct: 75 }, { nombre: 'Acabados', pct: 15 }, { nombre: 'Entrega', pct: 10 }],
  secciones: [], ...p,
})

describe('totalesOpcion', () => {
  it('IVA incluido: el precio es el total y el IVA se desglosa', () => {
    const c = base({ iva_modo: 'incluido' })
    const t = totalesOpcion(c.opciones[0], c)
    expect(t).toMatchObject({ subtotal: 17391.3, iva: 2608.7, total: 20000, tarjeta: null })
    expect(t.hitos.map((h) => h.monto)).toEqual([15000, 3000, 2000])
  })
  it('IVA adicional: se suma encima', () => {
    const c = base({ iva_modo: 'adicional' })
    expect(totalesOpcion(c.opciones[0], c)).toMatchObject({ subtotal: 20000, iva: 3000, total: 23000 })
  })
  it('tarjeta = total × (1 + costo %), con centavos; el efectivo es el descuento', () => {
    const c = base({ iva_modo: 'incluido', costo_tarjeta_pct: 6 })
    expect(totalesOpcion(c.opciones[0], c)).toMatchObject({ total: 20000, tarjeta: 21200 })
  })
})

describe('totalesOpcion en dólares enteros', () => {
  it('total sin centavos: tarjeta redondeada hacia arriba y pagos enteros que suman el total', () => {
    const c = base({ iva_modo: 'adicional', costo_tarjeta_pct: 6, hitos: [{ nombre: 'A', pct: 60 }, { nombre: 'B', pct: 20 }, { nombre: 'C', pct: 10 }, { nombre: 'D', pct: 10 }] })
    c.opciones[0].items = [{ id: 'i', concepto: 'Cabaña', descripcion: '', cantidad: 1, precio_unitario: 15580 }]
    const t = totalesOpcion(c.opciones[0], c)
    expect(t).toMatchObject({ subtotal: 15580, iva: 2337, total: 17917, tarjeta: 18993 })
    expect(t.hitos.map((h) => h.monto)).toEqual([10750, 3583, 1792, 1792])
  })
})

describe('pendientesDe', () => {
  it('lista marcas [A CONFIRMAR], precios por confirmar, hitos que no suman 100 y la tarjeta sin costo', () => {
    const c = base({ secciones: [{ titulo: 'Plazo', texto: '[A CONFIRMAR POR BYRON: días]' }], hitos: [{ nombre: 'Anticipo', pct: 70 }] })
    c.opciones[0].items[0].por_confirmar = 'Confirmar el precio'
    const p = pendientesDe(c).map((x) => x.donde)
    expect(p).toEqual(['Esencial · Cabaña', 'Plazo', 'Forma de pago', 'Pago con tarjeta'])
  })
  it('sin pendientes cuando todo está confirmado', () => {
    expect(pendientesDe(base({ costo_tarjeta_pct: 6 }))).toEqual([])
  })
})

describe('limpiarCotizacion', () => {
  it('descarta campos desconocidos, fuerza el lead y calcula el monto de la opción recomendada', () => {
    const c = limpiarCotizacion({ ...base({ iva_modo: 'incluido' }), lead_id: 'otro', estado: 'enviada', empresa_id: 'x' }, 'lead-1') as Record<string, unknown>
    expect(c.lead_id).toBe('lead-1')
    expect(c.empresa_id).toBeUndefined()
    expect(c.monto_referencia).toBe(20000)
  })
})
