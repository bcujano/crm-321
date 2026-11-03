// Black Friday por fecha (Byron, 2026-11-03: «se borra, y nada de promos ni nada»): antes del 28-nov 00:00 de Ecuador la reserva
// sale con la oferta; desde ese minuto, con sus condiciones normales y sin `promo`. Quien reservó dentro del plazo conserva lo suyo.
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/supabase', () => ({ getServiceClient: () => null }))
vi.mock('@/lib/academy/payphone', () => ({ consultaVenta: vi.fn(), crearLinkPago: vi.fn(), payphoneConfigurado: () => true }))
vi.mock('@/lib/academy/plantillas', () => ({ getTransferencia: vi.fn(), textoTransferencia: vi.fn(), transferenciaLista: () => false }))
vi.mock('@/lib/academy/capi', () => ({ enviarEventoMeta: vi.fn() }))
vi.mock('@/lib/notificar', () => ({ notificar: vi.fn() }))

const { leerReserva } = await import('./servidor')
const { condicionesDe, condicionesDeCobro, leerPromo } = await import('@/lib/oferta-reserva')

const PROMO = {
  id: 'black-friday-2026', nombre: 'Black Friday de cargotectura', empieza: '2026-11-03T00:00:00-05:00', termina: '2026-11-28T00:00:00-05:00',
  termina_texto: 'viernes 27 de noviembre de 2026 a las 23:59, hora de Ecuador', valor_reserva: 1200, dias_firma: 10,
  texto_reserva: 'Tu reserva de $600 te guarda el cupo y congela el precio.', cupos: 4, cupos_mes: 'diciembre', lleno: 'Diciembre lleno', bono: '', precio_siguiente: '', plazos: '', condiciones: [],
}

// Cliente de base falso: el ítem de reserva y los cobros pagados (2 módulos).
function db(cobros: { detalle: unknown }[] = [{ detalle: { config: { modulos: 2 } } }]) {
  const consulta = (filas: unknown[]) => { const q: Record<string, unknown> = {}; for (const m of ['select', 'eq', 'gte']) q[m] = () => q; q.limit = async () => ({ data: filas, error: null }); return q }
  return { from: (t: string) => consulta(t === 'catalogo_321' ? [{ id: 'r', nombre: 'Reserva de cargotectura', precio: 600, especificaciones: { codigo: 'RESERVA_CARGOTECTURA', promo: PROMO } }] : cobros) } as never
}
const t = (iso: string) => Date.parse(iso)

describe('la oferta se borra sola por fecha', () => {
  it('el viernes 27 a las 23:59:59 de Ecuador: oferta, 10 días, texto aprobado y cupos reales', async () => {
    const r = await leerReserva(db(), t('2026-11-27T23:59:59-05:00'))
    expect(r?.promo?.valor_reserva).toBe(1200)
    expect(r?.dias).toBe(10)
    expect(r?.reembolso).toBe(PROMO.texto_reserva)
    expect(r?.promo?.cupos_quedan).toBe(2)
  })
  it('el sábado 28 a las 00:00 de Ecuador (05:00 UTC): sin promo, condiciones normales', async () => {
    for (const iso of ['2026-11-28T00:00:00-05:00', '2026-11-28T05:00:00Z', '2026-12-15T12:00:00-05:00']) {
      const r = await leerReserva(db(), t(iso))
      expect(r?.promo).toBeNull()
      expect(r?.dias).toBe(30)
      expect(r?.reembolso).toBeNull()
      expect(r?.monto).toBe(600)
    }
  })
  it('si un cobro pagado no dice sus módulos, el contador no se muestra', async () => {
    const r = await leerReserva(db([{ detalle: { config: { unidades: '4 suites' } } }]), t('2026-11-10T12:00:00-05:00'))
    expect(r?.promo?.cupos_quedan).toBeNull()
  })
})

describe('quien reservó dentro del plazo conserva sus condiciones', () => {
  const guardado = { promo: condicionesDe(leerPromo(PROMO)!) }
  it('pagado antes del cierre: conserva los $1.200 y los 10 días aunque ya sea diciembre', () => {
    const c = condicionesDeCobro({ detalle: guardado, estado: 'pagado', pagado_at: '2026-11-27T23:00:00-05:00' }, t('2026-12-20T10:00:00-05:00'))
    expect(c).toMatchObject({ valor_reserva: 1200, dias_firma: 10 })
  })
  it('pagado después del cierre o pendiente pasado el cierre: condiciones normales', () => {
    expect(condicionesDeCobro({ detalle: guardado, estado: 'pagado', pagado_at: '2026-11-28T00:00:01-05:00' })).toBeNull()
    expect(condicionesDeCobro({ detalle: guardado, estado: 'pendiente' }, t('2026-11-28T00:00:00-05:00'))).toBeNull()
    expect(condicionesDeCobro({ detalle: guardado, estado: 'pendiente' }, t('2026-11-27T20:00:00-05:00'))?.valor_reserva).toBe(1200)
    expect(condicionesDeCobro({ detalle: {}, estado: 'pagado', pagado_at: '2026-11-10T10:00:00-05:00' })).toBeNull()
  })
})
