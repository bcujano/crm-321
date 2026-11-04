import { describe, expect, it } from 'vitest'
import { paraPublico, cuentaOferta, bonoConPrecio, bonosMinimo, cuposQuedan, faltan, fraseCupos, leerPromo, marcaOferta, ultimoDia, ofertaAbierta, promoVigente, type OfertaPublica } from './oferta-reserva'

const promo = {
  id: 'black-friday-2026', nombre: 'Black Friday de cargotectura', empieza: '2026-11-03T00:00:00-05:00', termina: '2026-11-28T00:00:00-05:00',
  termina_texto: 'viernes 27 de noviembre de 2026 a las 23:59, hora de Ecuador', valor_reserva: 1200, descuento_pct: null as number | null, dias_firma: 10, texto_reserva: 'Tu reserva…',
  tanda: 8, cerrada: false, bonos: [], precio_siguiente: '', plazos: '', condiciones: ['La fecha de cierre no se extiende.'],
}
const publica = (x: Partial<OfertaPublica>): OfertaPublica => ({ ...promo, monto_reserva: 600, reservas_pagadas: 0, cupos_quedan: 8, bonos: [], bonos_minimo: 600, ...x })

describe('oferta de la reserva', () => {
  it('vale hasta el viernes 27 a las 23:59:59 de Ecuador y se apaga el 28 a las 00:00', () => {
    expect(promoVigente(promo, Date.parse('2026-11-27T23:59:59-05:00'))).toBe(true)
    expect(promoVigente(promo, Date.parse('2026-11-28T00:00:00-05:00'))).toBe(false)
    expect(promoVigente(promo, Date.parse('2026-11-28T04:59:59Z'))).toBe(true) // 23:59:59 en Ecuador
    expect(promoVigente(promo, Date.parse('2026-11-02T23:59:59-05:00'))).toBe(false)
    expect(promoVigente(null)).toBe(false)
  })
  it('sin un dato esencial no hay oferta (nada a medias)', () => {
    expect(leerPromo(promo)?.valor_reserva).toBe(1200)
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
    expect(bonosMinimo([informe, inspeccion, admin, suite], 1200, 600)).toBe(600 + 65 + 350)
    const credito = bonoConPrecio({ codigo: 'CREDITO_ACOMPANADO', texto: 'Crédito', condicion: 'si lo necesitas' }, { modalidad: 'pct_venta', valor: 1.5, minimo: 600, etiqueta: '1,5 %…' })
    expect(bonosMinimo([informe, credito], 1200, 600)).toBe(600 + 65) // lo condicional no suma
  })
  it('la cuenta nunca muestra un total menor a lo que paga de verdad', () => {
    const k = cuentaOferta(59419, 600, 1200)
    expect(k).toEqual({ precioTotal: 58819, ahorro: 600, reserva: 600, descuentoAlFirmar: 1200, saldo: 58219 })
    expect(k.reserva + k.saldo).toBe(k.precioTotal) // lo que paga = reserva + saldo
  })
  it('descuento en porcentaje del precio: el ahorro sale del total y la cuenta sigue cuadrando', () => {
    const k = cuentaOferta(59419, 600, 1200, 5)
    expect(k).toEqual({ precioTotal: 56448, ahorro: 2971, reserva: 600, descuentoAlFirmar: 3571, saldo: 55848 })
    expect(k.reserva + k.saldo).toBe(k.precioTotal)
    expect(cuentaOferta(59419, 600, 1200, null).ahorro).toBe(600) // sin porcentaje: el fijo de siempre
    expect(leerPromo({ ...promo, descuento_pct: 5 })?.descuento_pct).toBe(5)
    expect(leerPromo({ ...promo, descuento_pct: 150 })?.descuento_pct).toBeNull() // un porcentaje imposible no se acepta
    expect(leerPromo(promo)?.descuento_pct).toBeNull()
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
