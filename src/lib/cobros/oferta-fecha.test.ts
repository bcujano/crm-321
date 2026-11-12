// Black Friday por fecha (Byron, 2026-11-03: «se borra, y nada de promos ni nada»): antes del 28-nov 00:00 de Ecuador la reserva
// sale con la oferta; desde ese minuto, con sus condiciones normales y sin `promo`. Quien reservó dentro del plazo conserva lo suyo.
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/supabase', () => ({ getServiceClient: () => null }))
vi.mock('@/lib/academy/payphone', () => ({ consultaVenta: vi.fn(), crearLinkPago: vi.fn(), payphoneConfigurado: () => true }))
vi.mock('@/lib/academy/plantillas', () => ({ getTransferencia: vi.fn(), textoTransferencia: vi.fn(), transferenciaLista: () => false }))
vi.mock('@/lib/academy/capi', () => ({ enviarEventoMeta: vi.fn() }))
vi.mock('@/lib/notificar', () => ({ notificar: vi.fn() }))
vi.mock('@/lib/precios/servidor', () => ({ listaDePrecios: async () => [
  { codigo: 'INFORME_LOTE', modalidad: 'fijo', valor: 65, minimo: null, etiqueta: '$65 + IVA' },
  { codigo: 'INSPECCION_PREENTREGA', modalidad: 'm2', valor: 3, minimo: 350, etiqueta: '$3 por m², mínimo $350 + IVA' },
] }))

const { leerReserva } = await import('./servidor')
const { condicionesDe, condicionesDeCobro, leerPromo } = await import('@/lib/oferta-reserva')

const PROMO = {
  id: 'black-friday-2026', nombre: 'Black Friday de cargotectura', empieza: '2026-11-03T00:00:00-05:00', termina: '2026-11-28T00:00:00-05:00',
  termina_texto: 'viernes 27 de noviembre de 2026 a las 23:59, hora de Ecuador', descuentos: [{ desde_m2: 30, pct: 5 }, { desde_m2: 60, pct: 10 }], dias_firma: 10,
  texto_reserva: 'Tu reserva de $600 te guarda el cupo y congela el precio.', tanda: 8,
  bonos: [{ codigo: 'INFORME_LOTE', texto: 'Informe del predio' }, { codigo: 'INSPECCION_PREENTREGA', texto: 'Inspección técnica preentrega' }, { codigo: null, texto: 'Tu suite publicada en las cuentas de 321' }], precio_siguiente: '', plazos: '', condiciones: [],
}

// Cliente de base falso: el ítem de reserva y los cobros pagados (2 reservas = 2 cupos).
function db(cobros: unknown[] = [{ lead_id: 'a' }, { lead_id: 'b' }], error: unknown = null, extra: Record<string, unknown> = {}) {
  const consulta = (filas: unknown[], e: unknown = null) => { const q: Record<string, unknown> = {}; for (const m of ['select', 'eq', 'gte']) q[m] = () => q; q.limit = async () => ({ data: e ? null : filas, error: e }); return q }
  return { from: (t: string) => consulta(t === 'catalogo_321' ? [{ id: 'r', nombre: 'Reserva de cargotectura', precio: 600, especificaciones: { codigo: 'RESERVA_CARGOTECTURA', promo: PROMO, ...extra } }] : cobros, t === 'catalogo_321' ? null : error) } as never
}
const t = (iso: string) => Date.parse(iso)

describe('la oferta se borra sola por fecha', () => {
  it('el viernes 27 a las 23:59:59 de Ecuador: oferta, 10 días, texto aprobado y cupos reales', async () => {
    const r = await leerReserva(db(), t('2026-11-27T23:59:59-05:00'))
    expect(r?.promo?.descuentos).toEqual([{ desde_m2: 30, pct: 5 }, { desde_m2: 60, pct: 10 }])
    expect(r?.dias).toBe(10)
    expect(r?.reembolso).toBe(PROMO.texto_reserva)
    expect(r?.promo?.cupos_quedan).toBe(6)
    expect(r?.abierta).toBe(true)
    expect(r?.promo?.bonos.map((b) => b.precio)).toEqual(['$65 + IVA', '$3 por m², mínimo $350 + IVA', null])
    expect(r?.promo?.bonos_minimo).toBe(65 + 350) // sin el «+$600» de antes
  })
  it('con 8 reservas pagadas se abre otra tanda: quedan 8, la oferta sigue abierta', async () => {
    const r = await leerReserva(db(Array.from({ length: 8 }, (_, i) => ({ lead_id: String(i) }))), t('2026-11-15T12:00:00-05:00'))
    expect(r?.promo?.cupos_quedan).toBe(8)
    expect(r?.abierta).toBe(true)
    expect(r?.dias).toBe(10)
  })
  it('el sábado 28 a las 00:00 de Ecuador (05:00 UTC): sin promo, condiciones normales', async () => {
    for (const iso of ['2026-11-28T00:00:00-05:00', '2026-11-28T05:00:00Z', '2026-12-15T12:00:00-05:00']) {
      const r = await leerReserva(db(), t(iso))
      expect(r?.promo).toBeNull()
      expect(r?.abierta).toBe(false)
      expect(r?.dias).toBe(30)
      expect(r?.reembolso).toBeNull()
      expect(r?.monto).toBe(600)
    }
  })
  it('si no se pueden leer las reservas, el contador no se muestra', async () => {
    const r = await leerReserva(db([], { message: 'caída' }), t('2026-11-10T12:00:00-05:00'))
    expect(r?.promo?.cupos_quedan).toBeNull()
  })
})

describe('quien reservó dentro del plazo conserva sus condiciones', () => {
  const guardado = { promo: condicionesDe(leerPromo(PROMO)!) }
  it('pagado antes del cierre: conserva su descuento y los 10 días aunque ya sea diciembre', () => {
    const c = condicionesDeCobro({ detalle: guardado, estado: 'pagado', pagado_at: '2026-11-27T23:00:00-05:00' }, t('2026-12-20T10:00:00-05:00'))
    expect(c).toMatchObject({ descuentos: [{ desde_m2: 30, pct: 5 }, { desde_m2: 60, pct: 10 }], dias_firma: 10 })
  })
  it('pagado después del cierre o pendiente pasado el cierre: condiciones normales', () => {
    expect(condicionesDeCobro({ detalle: guardado, estado: 'pagado', pagado_at: '2026-11-28T00:00:01-05:00' })).toBeNull()
    expect(condicionesDeCobro({ detalle: guardado, estado: 'pendiente' }, t('2026-11-28T00:00:00-05:00'))).toBeNull()
    expect(condicionesDeCobro({ detalle: guardado, estado: 'pendiente' }, t('2026-11-27T20:00:00-05:00'))?.descuentos).toHaveLength(2)
    expect(condicionesDeCobro({ detalle: {}, estado: 'pagado', pagado_at: '2026-11-10T10:00:00-05:00' })).toBeNull()
  })
})

describe('fuera de la promo no hay reserva (Byron, 2026-11-11: «esta metodología solo por Black Friday»)', () => {
  const normal = 'Arrancamos con el 60 % de anticipo al firmar y el resto por avance de obra, sin descuentos. Tu cotización vale 30 días.'
  it('con la promo vigente se reserva; desde el 28 a las 00:00 ya no, y vale la condición normal', async () => {
    const extra = { solo_en_promo: true, condiciones_normales: normal, condiciones_detalle: { anticipo_pct: 60, resto: 'por avance de obra', descuentos: false, validez_cotizacion_dias: 30 } }
    const hoy = await leerReserva(db(undefined, null, extra), t('2026-11-27T23:59:59-05:00'))
    expect(hoy).toMatchObject({ reservable: true, abierta: true })
    const despues = await leerReserva(db(undefined, null, extra), t('2026-11-28T00:00:00-05:00'))
    expect(despues).toMatchObject({ reservable: false, abierta: false, condiciones: normal, promo: null })
    expect(despues?.condiciones_detalle).toEqual({ anticipo_pct: 60, resto: 'por avance de obra', descuentos: false, validez_cotizacion_dias: 30 })
    // Sin la marca, la reserva sigue como siempre (otra empresa que sí reserva fuera de promociones)
    expect((await leerReserva(db(), t('2026-11-28T00:00:00-05:00')))?.reservable).toBe(true)
  })
})
