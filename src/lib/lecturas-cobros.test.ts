import { describe, expect, it } from 'vitest'
import { lecturasCobros, lecturasDocumentos } from './lecturas-cobros'
import type { Cobro, DocumentoCliente } from './cobros/reglas'

const AHORA = new Date('2026-11-10T12:00:00Z').getTime()
const cobro = (o: Partial<Cobro>): Cobro => ({
  id: 'c', lead_id: 'l', cotizacion_id: null, linea: '321', tipo: 'pago', concepto: 'X', codigo_catalogo: null, monto: 100, monto_base: null,
  motivo_ajuste: null, forma: 'payphone', estado: 'pendiente', token: 't', referencia: 'CB1', link: null, link_creado_at: null, intentos: [],
  acuerdo_ref: null, cuota_n: null, cuotas_total: null, vence_el: null, fuente: 'crm', detalle: {}, pasarela_id: null, creado_por: null,
  created_at: '2026-11-09T12:00:00Z', pagado_at: null, reembolsado_at: null, motivo_reembolso: null, ...o,
})
const titulos = (l: { titulo: string }[]) => l.map((x) => x.titulo).join(' | ')

describe('lecturas de cobros', () => {
  it('sin cobros no dice nada', () => expect(lecturasCobros([], { id: 'l' }, AHORA)).toEqual([]))
  it('avisa del enlace sin pagar por más de 2 días', () => {
    expect(titulos(lecturasCobros([cobro({ created_at: '2026-11-07T00:00:00Z' })], { id: 'l' }, AHORA))).toMatch(/más de 2 días/)
    expect(titulos(lecturasCobros([cobro({})], { id: 'l' }, AHORA))).not.toMatch(/más de 2 días/)
  })
  it('avisa de un pago por verificar', () => expect(titulos(lecturasCobros([cobro({ estado: 'por_verificar' })], { id: 'l' }, AHORA))).toMatch(/no cuadra/))
  it('suma las cuotas vencidas', () => {
    const l = lecturasCobros([cobro({ tipo: 'cuota', vence_el: '2026-11-01', monto: 600 }), cobro({ tipo: 'cuota', vence_el: '2026-11-05', monto: 600 })], { id: 'l' }, AHORA)
    expect(l.find((x) => /vencidas/.test(x.titulo))?.texto).toMatch(/\$1\.200|\$1,200|1200/)
  })
  it('dice cuánto falta cobrar de la cotización', () => {
    const l = lecturasCobros([cobro({ estado: 'pagado', monto: 600 })], { id: 'l', cotizacion_monto: 20000, monto_cerrado: 600 }, AHORA)
    expect(titulos(l)).toMatch(/Falta cobrar/)
    expect(titulos(l)).not.toMatch(/no coincide/)
  })
  it('detecta una venta de la ficha que no está en los cobros', () => expect(titulos(lecturasCobros([cobro({ estado: 'pagado', monto: 600 })], { id: 'l', monto_cerrado: 5000 }, AHORA))).toMatch(/no coincide/))
})

describe('lecturas de documentos', () => {
  const doc = (o: Partial<DocumentoCliente>): DocumentoCliente => ({ id: 'd', lead_id: 'l', tipo: 'acta', titulo: '', ruta: 'r', nombre_archivo: null, tipo_mime: null, tamano: null, datos: {}, subido_por: null, created_at: '', ...o })
  it('sin documentos no dice nada', () => expect(lecturasDocumentos([], { publicable: false, faltan: ['x'] }, { id: 'l' })).toEqual([]))
  it('dice qué falta para publicar y pide el RUC', () => {
    const l = lecturasDocumentos([doc({})], { publicable: false, faltan: ['la autorización', 'las métricas'] }, { id: 'l' })
    expect(titulos(l)).toMatch(/falta.*2/); expect(titulos(l)).toMatch(/RUC/)
  })
  it('publicable: dice solo lo autorizado', () => {
    const l = lecturasDocumentos([doc({ tipo: 'autorizacion', datos: { alcance: ['nombre', 'logo'] } }), doc({ tipo: 'razon_social', ruta: null })], { publicable: true, faltan: [] }, { id: 'l' })
    expect(l[0].texto).toMatch(/nombre, logo/); expect(titulos(l)).not.toMatch(/RUC/)
  })
})
