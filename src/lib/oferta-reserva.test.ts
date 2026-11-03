import { describe, expect, it } from 'vitest'
import { cuposQuedan, descuentoAlFirmar, faltan, fraseCupos, leerPromo, modulosDeCobro, promoVigente } from './oferta-reserva'

const promo = {
  id: 'black-friday-2026', nombre: 'Black Friday de cargotectura', empieza: '2026-11-03T00:00:00-05:00', termina: '2026-11-28T00:00:00-05:00',
  termina_texto: 'viernes 27 de noviembre de 2026 a las 23:59, hora de Ecuador', valor_reserva: 1200, dias_firma: 10, texto_reserva: 'Tu reserva…',
  cupos: 4, cupos_mes: 'diciembre', lleno: 'Diciembre lleno · segunda tanda: fabricación desde enero', bono: '', precio_siguiente: '', plazos: '', condiciones: ['La fecha de cierre no se extiende.'],
}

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
  it('los cupos se cuentan por módulo; sin el dato no hay contador', () => {
    expect(modulosDeCobro({ config: { modulos: 2 } })).toBe(2)
    expect(modulosDeCobro({ modulos: 3 })).toBe(3)
    expect(modulosDeCobro({ config: { unidades: '4 suites' } })).toBeNull()
    expect(cuposQuedan(4, 2)).toEqual({ quedan: 2, llenos: false })
    expect(cuposQuedan(4, 6)).toEqual({ quedan: 0, llenos: true })
    expect(cuposQuedan(4, null)).toEqual({ quedan: null, llenos: false })
  })
  it('frase de cupos: quedan, lleno o nada', () => {
    expect(fraseCupos({ ...promo, cupos_quedan: 3, cupos_llenos: false })).toBe('Quedan 3 de 4 cupos de fabricación en diciembre')
    expect(fraseCupos({ ...promo, cupos_quedan: 0, cupos_llenos: true })).toBe('Diciembre lleno · segunda tanda: fabricación desde enero')
    expect(fraseCupos({ ...promo, cupos_quedan: null, cupos_llenos: false })).toBeNull()
  })
  it('descuento al firmar y cuenta regresiva', () => {
    expect(descuentoAlFirmar(600, { valor_reserva: 1200 })).toBe(1200)
    expect(descuentoAlFirmar(600, null)).toBe(600)
    expect(faltan(promo.termina, Date.parse('2026-11-26T22:58:30-05:00'))).toMatchObject({ dias: 1, horas: 1, minutos: 1, segundos: 30 })
    expect(faltan(promo.termina, Date.parse('2026-12-01T00:00:00-05:00')).ms).toBe(0)
  })
})
