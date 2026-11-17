import { describe, expect, it } from 'vitest'
import { armarOferta, controlarOferta, guiaSeguimientoOferta, textoSeguimientoOferta, type EstadoOferta } from '@/lib/oferta-agente'

const ENLACE = 'https://crm.321archlab.com/cargotectura'
const PROMO = { nombre: 'Black Friday de cargotectura', empieza: '2026-11-03T00:00:00-05:00', termina: '2026-11-28T00:00:00-05:00', descuentos: [{ desde_m2: 60, porcentaje: 10 }, { desde_m2: 30, porcentaje: 5 }], dias_firma: 10 }
const e = armarOferta({ monto: 600, dias: 10, reembolso: null, promo: PROMO }, ENLACE, new Date('2026-11-07T15:00:00Z')) as EstadoOferta
if (e.estado !== 'vigente') throw new Error('oferta de prueba no vigente')
const o = e.oferta

describe('seguimientos con la oferta', () => {
  it('el texto lleva reserva, precio 2026, descuento, cierre y enlace, sin saltos de línea', () => {
    for (const paso of [1, 2, 3]) {
      const t = textoSeguimientoOferta(o, { nombre: 'Ana', proyecto: 'tu cabaña con contenedores', paso, ahora: new Date('2026-11-07T15:00:00Z') })
      expect(t).toMatch(/^Ana, /)
      expect(t).toContain('$600'); expect(t).toMatch(/precio 2026/); expect(t).toContain('10 %'); expect(t).toContain('27 de noviembre'); expect(t).toContain(ENLACE)
      expect(t).not.toMatch(/\n/)
    }
    expect(textoSeguimientoOferta(o, { nombre: '', proyecto: 'tu proyecto', paso: 1 })).toMatch(/^Hasta el/)
  })
  it('los pasos cambian el texto y la última semana dice cuántos días quedan', () => {
    const a = (paso: number, ahora = new Date('2026-11-07T15:00:00Z')) => textoSeguimientoOferta(o, { nombre: 'Ana', proyecto: 'tu proyecto', paso, ahora })
    expect(new Set([a(1), a(2), a(3)]).size).toBe(3)
    expect(a(3, new Date('2026-11-24T15:00:00Z'))).toMatch(/quedan \d días/)
  })
  it('guía del paso libre', () => { expect(guiaSeguimientoOferta(o)).toContain(ENLACE) })
  it('supervisor: en un seguimiento de cargotectura la oferta se agrega aunque ya se haya mencionado', () => {
    const c = controlarOferta({ texto: 'Hola Ana, ¿cómo vas con tu proyecto?', mensajeCliente: '', estado: e, lead: { cargotectura: true }, yaMencionada: true, seguimiento: true })
    expect(c.texto).toContain(ENLACE)
    const d = controlarOferta({ texto: textoSeguimientoOferta(o, { nombre: 'Ana', proyecto: 'tu proyecto', paso: 1 }), mensajeCliente: '', estado: e, lead: { cargotectura: true }, yaMencionada: true, seguimiento: true })
    expect(d.texto).toContain('$600')
  })
  it('supervisor: a otro servicio no se le menciona', () => {
    const c = controlarOferta({ texto: 'Vanesa, te comparto la propuesta. Por cierto, tenemos Black Friday con hasta 10 % de descuento.', mensajeCliente: '', estado: e, lead: { cargotectura: false }, yaMencionada: false, seguimiento: true })
    expect(c.texto).not.toMatch(/black friday|10 %/i)
  })
})
