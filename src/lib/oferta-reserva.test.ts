import { describe, expect, it } from 'vitest'
import { paraPublico, ahorroOferta, ahorroDeConfig, cuentaDeCotizacion, etiquetaPct, fraseDescuento, pctModulo, textoTramos, cuentaOferta, bonoConPrecio, bonosMinimo, cuposQuedan, faltan, fraseCupos, leerPromo, marcaOferta, ultimoDia, ofertaAbierta, promoVigente, type OfertaPublica } from './oferta-reserva'

const promo = {
  id: 'black-friday-2026', nombre: 'Black Friday de cargotectura', empieza: '2026-11-03T00:00:00-05:00', termina: '2026-11-28T00:00:00-05:00',
  termina_texto: 'viernes 27 de noviembre de 2026 a las 23:59, hora de Ecuador', descuentos: [{ desde_m2: 60, pct: 10 }, { desde_m2: 30, pct: 5 }], dias_firma: 10, texto_reserva: 'Tu reserva…',
  tanda: 8, cerrada: false, bonos: [], precio_siguiente: '', plazos: '', condiciones: ['La fecha de cierre no se extiende.'],
}
const publica = (x: Partial<OfertaPublica>): OfertaPublica => ({ ...promo, monto_reserva: 600, reservas_pagadas: 0, cupos_quedan: 8, bonos: [], bonos_minimo: 0, ...x })

describe('oferta de la reserva', () => {
  it('vale hasta el viernes 27 a las 23:59:59 de Ecuador y se apaga el 28 a las 00:00', () => {
    expect(promoVigente(promo, Date.parse('2026-11-27T23:59:59-05:00'))).toBe(true)
    expect(promoVigente(promo, Date.parse('2026-11-28T00:00:00-05:00'))).toBe(false)
    expect(promoVigente(promo, Date.parse('2026-11-28T04:59:59Z'))).toBe(true) // 23:59:59 en Ecuador
    expect(promoVigente(promo, Date.parse('2026-11-02T23:59:59-05:00'))).toBe(false)
    expect(promoVigente(null)).toBe(false)
  })
  it('sin un dato esencial no hay oferta (nada a medias)', () => {
    expect(leerPromo(promo)?.descuentos).toEqual([{ desde_m2: 30, pct: 5 }, { desde_m2: 60, pct: 10 }]) // ordenados
    expect(leerPromo({ ...promo, descuentos: [] })).toBeNull()
    expect(leerPromo({ ...promo, descuentos: [{ desde_m2: 30, pct: 150 }] })).toBeNull() // un porcentaje imposible no se acepta
    expect(leerPromo({ ...promo, texto_reserva: '' })).toBeNull()
    expect(leerPromo({ ...promo, termina: 'mañana' })).toBeNull()
    expect(leerPromo(undefined)).toBeNull()
  })
  it('un cupo es un cliente; tandas de 8 sin anunciar las siguientes', () => {
    expect([0, 3, 7, 8, 11, 16].map((n) => cuposQuedan(8, n))).toEqual([8, 5, 1, 8, 5, 8])
    expect(cuposQuedan(8, null)).toBeNull()
    // Al público nunca sale el número ni la tanda: solo «Cupos limitados».
    expect(fraseCupos(publica({ cupos_quedan: 5 }))).toBe('Cupos limitados')
    expect(fraseCupos(publica({ cupos_quedan: null }))).toBe('Cupos limitados')
    const pub = paraPublico(publica({ tanda: 8, cupos_quedan: 5, reservas_pagadas: 3 }))
    expect(JSON.stringify(pub)).not.toMatch(/tanda|cupos_quedan|reservas_pagadas/)
    expect(ofertaAbierta(publica({ cerrada: true }), Date.parse('2026-11-10T12:00:00-05:00'))).toBe(false)
    expect(ofertaAbierta(publica({ cupos_quedan: 8, reservas_pagadas: 8 }), Date.parse('2026-11-10T12:00:00-05:00'))).toBe(true)
  })
  it('bonos con el precio del catálogo; el total es un piso, nunca inflado', () => {
    const informe = bonoConPrecio({ codigo: 'INFORME_LOTE', texto: 'Informe del predio' }, { modalidad: 'fijo', valor: 65, minimo: null, etiqueta: '$65 + IVA' })
    const inspeccion = bonoConPrecio({ codigo: 'INSPECCION_PREENTREGA', texto: 'Inspección' }, { modalidad: 'm2', valor: 3, minimo: 350, etiqueta: '$3 por m², mínimo $350 + IVA' })
    const admin = bonoConPrecio({ codigo: 'ADMIN_AIRBNB', texto: 'Administración' }, { modalidad: 'pct_renta', valor: 30, minimo: null, etiqueta: '30 % de los ingresos por reservas + IVA' })
    const suite = bonoConPrecio({ codigo: null, texto: 'Tu suite publicada' }, null)
    const perdido = bonoConPrecio({ codigo: 'NO_EXISTE', texto: 'X' }, undefined)
    expect([informe.minimo, inspeccion.minimo, admin.minimo, suite.minimo, perdido.minimo]).toEqual([65, 350, null, null, null])
    expect(admin.precio).toBe('30 % de los ingresos por reservas + IVA')
    const estudio = bonoConPrecio({ codigo: 'ESTUDIO_MERCADO', texto: 'Estudio de mercado', nivel: 'básico' }, { modalidad: 'rango', valor: 1500, minimo: null, etiqueta: '$1.500 básico · $3.500 medio', mas_iva: true })
    expect(estudio).toMatchObject({ precio: '$1.500 (básico) + IVA', minimo: 1500 })
    expect(suite.precio).toBeNull()
    expect(bonosMinimo([informe, inspeccion, admin, suite])).toBe(65 + 350)
    const credito = bonoConPrecio({ codigo: 'CREDITO_ACOMPANADO', texto: 'Crédito', condicion: 'si lo necesitas' }, { modalidad: 'pct_venta', valor: 1.5, minimo: 600, etiqueta: '1,5 %…' })
    expect(bonosMinimo([informe, credito])).toBe(65) // lo condicional no suma
  })
  it('descuento por tamaño de módulo: 5 % en 30 m², 10 % desde 60 m², sobre el precio con flete y más su IVA', () => {
    const t = leerPromo(promo)!.descuentos
    expect([20, 30, 59, 60, 90, 120].map((m) => pctModulo(t, m))).toEqual([0, 5, 5, 10, 10, 10])
    // Un 60 m² de $36.470 sin IVA (flete dentro) y dos 30 m² de $20.000: 3.647 + 2 × 1.000 = 5.647 sin IVA (lo que se dice al cliente);
    // al total con IVA le baja 5.647 × 1,15 = 6.494
    const a = ahorroOferta(t, [{ m2: 60, monto: 36470 }, { m2: 30, monto: 40000 }], 0.15)
    expect(a).toEqual({ ahorro: 5647, conIva: 6494, pcts: [5, 10] })
    // El módulo de 60 m² de 4 suites en Montañita: $49.679 → ahorras $4.968 + IVA (igual que los privados y el agente)
    expect(ahorroOferta(t, [{ m2: 60, monto: 49679 }], 0.15)).toEqual({ ahorro: 4968, conIva: 5713, pcts: [10] })
    expect(etiquetaPct(a.pcts)).toBe('−5 % y −10 %')
    expect(etiquetaPct([10])).toBe('−10 %')
    expect(fraseDescuento(promo)).toBe('Hasta 10 % de descuento')
    expect(textoTramos(leerPromo(promo)!)).toBe('10 % en módulos de 60 m² o más y 5 % en los de 30 a 59 m²')
  })
  it('la cuenta nunca muestra un total menor a lo que paga de verdad; la reserva se descuenta completa', () => {
    const k = cuentaOferta(41940, 600, 4194)
    expect(k).toEqual({ precioTotal: 37746, ahorro: 4194, reserva: 600, saldo: 37146 })
    expect(k.reserva + k.saldo).toBe(k.precioTotal)
    expect(cuentaOferta(1000, 600, 5000).precioTotal).toBe(0) // nunca negativo
    const d = cuentaDeCotizacion(publica({}), { lineas: [{ m2: 60, monto: 36470 }], subtotal: 36470, iva: 5470.5, total: 41940.5 })
    expect(d?.etiqueta).toBe('−10 %')
    expect(d?.ahorro).toBe(3647) // sin IVA: lo que se le dice al cliente
    expect(d?.k.precioTotal).toBe(41940.5 - 4194) // el total con IVA baja también el IVA
    expect(cuentaDeCotizacion(publica({}), { lineas: [{ monto: 36470 }], subtotal: 36470, iva: 5470, total: 41940 })).toBeNull() // sin m², sin monto
  })
  it('el cobro guarda los módulos: sin ellos no se dice ningún monto', () => {
    const t = leerPromo(promo)!.descuentos
    expect(ahorroDeConfig(t, { modulos: [{ m2: 60, monto: 36470 }], subtotal: 36470, iva: 5470.5 })).toMatchObject({ ahorro: 3647, conIva: 4194 })
    expect(ahorroDeConfig(t, { total: 41940 })).toBeNull()
    expect(ahorroDeConfig(t, null)).toBeNull()
  })
  it('rótulo de la portada: nombre corto y último día en hora de Ecuador', () => {
    expect(ultimoDia('2026-11-28T00:00:00-05:00')).toBe('27 de noviembre de 2026')
    expect(marcaOferta('Black Friday de cargotectura')).toBe('Black Friday')
    expect(marcaOferta('Black Friday')).toBe('Black Friday')
  })
  it('cuenta regresiva', () => {
    expect(faltan(promo.termina, Date.parse('2026-11-26T22:58:30-05:00'))).toMatchObject({ dias: 1, horas: 1, minutos: 1, segundos: 30 })
    expect(faltan(promo.termina, Date.parse('2026-12-01T00:00:00-05:00')).ms).toBe(0)
  })
})
