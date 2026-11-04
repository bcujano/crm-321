import { describe, expect, it } from 'vitest'
import { cuentaOferta, bonoConPrecio, bonosMinimo, contenedoresDeCobro, cuposQuedan, faltan, fraseCupos, leerPromo, ofertaAbierta, promoVigente, type OfertaPublica } from './oferta-reserva'

const promo = {
  id: 'black-friday-2026', nombre: 'Black Friday de cargotectura', empieza: '2026-11-03T00:00:00-05:00', termina: '2026-11-28T00:00:00-05:00',
  termina_texto: 'viernes 27 de noviembre de 2026 a las 23:59, hora de Ecuador', valor_reserva: 1200, dias_firma: 10, texto_reserva: 'Tu reserva…',
  cupos: 8, cupos_unidad: 'contenedor', cupos_mes: 'diciembre', agotado: 'Cupos agotados', bonos: [], precio_siguiente: '', plazos: '', condiciones: ['La fecha de cierre no se extiende.'],
}
const publica = (x: Partial<OfertaPublica>): OfertaPublica => ({ ...promo, monto_reserva: 600, cupos_usados: 0, cupos_quedan: 8, cupos_llenos: false, bonos: [], bonos_minimo: 600, ...x })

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
  it('los cupos se cuentan por contenedor; sin el dato no hay contador', () => {
    expect(contenedoresDeCobro({ config: { contenedores: 2 } })).toBe(2)
    expect(contenedoresDeCobro({ contenedores: 1 })).toBe(1)
    expect(contenedoresDeCobro({ config: { unidades: '4 suites' } })).toBeNull()
    expect(cuposQuedan(8, 2)).toEqual({ quedan: 6, llenos: false })
    expect(cuposQuedan(8, 9)).toEqual({ quedan: 0, llenos: true })
    expect(cuposQuedan(8, null)).toEqual({ quedan: null, llenos: false })
  })
  it('con los cupos agotados la oferta se cierra antes de la fecha', () => {
    const ahora = Date.parse('2026-11-10T12:00:00-05:00')
    expect(ofertaAbierta(publica({}), ahora)).toBe(true)
    expect(ofertaAbierta(publica({ cupos_quedan: 0, cupos_llenos: true }), ahora)).toBe(false)
    expect(fraseCupos(publica({ cupos_quedan: 6 }))).toBe('Quedan 6 de 8 cupos de fabricación en diciembre')
    expect(fraseCupos(publica({ cupos_quedan: 0, cupos_llenos: true }))).toBe('Cupos agotados')
    expect(fraseCupos(publica({ cupos_quedan: null }))).toBeNull()
  })
  it('bonos con el precio del catálogo; el total es un piso, nunca inflado', () => {
    const informe = bonoConPrecio({ codigo: 'INFORME_LOTE', texto: 'Informe del predio' }, { modalidad: 'fijo', valor: 65, minimo: null, etiqueta: '$65 + IVA' })
    const inspeccion = bonoConPrecio({ codigo: 'INSPECCION_PREENTREGA', texto: 'Inspección' }, { modalidad: 'm2', valor: 3, minimo: 350, etiqueta: '$3 por m², mínimo $350 + IVA' })
    const admin = bonoConPrecio({ codigo: 'ADMIN_AIRBNB', texto: 'Administración' }, { modalidad: 'pct_renta', valor: 30, minimo: null, etiqueta: '30 % de los ingresos por reservas + IVA' })
    const suite = bonoConPrecio({ codigo: null, texto: 'Tu suite publicada' }, null)
    const perdido = bonoConPrecio({ codigo: 'NO_EXISTE', texto: 'X' }, undefined)
    expect([informe.minimo, inspeccion.minimo, admin.minimo, suite.minimo, perdido.minimo]).toEqual([65, 350, null, null, null])
    expect(admin.precio).toBe('30 % de los ingresos por reservas + IVA')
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
  it('cuenta regresiva', () => {
    expect(faltan(promo.termina, Date.parse('2026-11-26T22:58:30-05:00'))).toMatchObject({ dias: 1, horas: 1, minutos: 1, segundos: 30 })
    expect(faltan(promo.termina, Date.parse('2026-12-01T00:00:00-05:00')).ms).toBe(0)
  })
})
