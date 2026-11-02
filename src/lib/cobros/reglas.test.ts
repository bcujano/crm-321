import { describe, expect, it } from 'vitest'
import { casoPublicable, errorDelDocumento, errorDelPedido, linkVigente, nuevaReferenciaCobro, nuevaVenta, nuevoToken, textoWhatsApp, ventaCoincide } from './reglas'

const base = { linea: '321' as const, concepto: 'Visita técnica', monto: 250, forma: 'payphone' as const }

describe('pedido de cobro', () => {
  it('acepta un cobro normal', () => expect(errorDelPedido(base, ['payphone'])).toBeNull())
  it('rechaza monto cero o negativo', () => expect(errorDelPedido({ ...base, monto: 0 }, ['payphone'])).toMatch(/mayor que cero/))
  it('rechaza una forma de pago no activa (Stripe sin cuenta)', () => expect(errorDelPedido({ ...base, forma: 'stripe' }, ['payphone'])).toMatch(/no está disponible/))
  it('exige motivo si el monto cambia del catálogo', () => {
    expect(errorDelPedido({ ...base, monto: 200, montoBase: 250 }, ['payphone'])).toMatch(/motivo del ajuste/)
    expect(errorDelPedido({ ...base, monto: 200, montoBase: 250, motivoAjuste: 'Segunda visita' }, ['payphone'])).toBeNull()
    expect(errorDelPedido({ ...base, monto: 250, montoBase: 250 }, ['payphone'])).toBeNull()
  })
  it('una cuota necesita número y total', () => expect(errorDelPedido({ ...base, tipo: 'cuota' }, ['payphone'])).toMatch(/cuota/))
})

describe('venta del lead', () => {
  it('suma al monto cerrado', () => expect(nuevaVenta(600, 19400.5)).toBe(20000.5))
  it('empieza de cero si no había venta', () => expect(nuevaVenta(null, 1)).toBe(1))
  it('un reembolso resta y nunca queda negativo', () => { expect(nuevaVenta(600, 600, -1)).toBe(0); expect(nuevaVenta(100, 600, -1)).toBe(0) })
})

describe('verificación con PayPhone', () => {
  it('solo cuadra aprobado (3) y el monto exacto en centavos', () => {
    expect(ventaCoincide({ statusCode: 3, amount: 100 }, 1)).toBe(true)
    expect(ventaCoincide({ statusCode: 3, amount: 99 }, 1)).toBe(false)
    expect(ventaCoincide({ statusCode: 2, amount: 100 }, 1)).toBe(false)
    expect(ventaCoincide(null, 1)).toBe(false)
    expect(ventaCoincide({ statusCode: 3, amount: 60000 }, 600)).toBe(true)
  })
  it('el link se reutiliza solo 12 h', () => {
    const ahora = Date.now()
    expect(linkVigente({ link: 'https://x', link_creado_at: new Date(ahora - 3600e3).toISOString() }, ahora)).toBe(true)
    expect(linkVigente({ link: 'https://x', link_creado_at: new Date(ahora - 13 * 3600e3).toISOString() }, ahora)).toBe(false)
    expect(linkVigente({ link: null, link_creado_at: null }, ahora)).toBe(false)
  })
  it('referencia de 15 caracteres con prefijo CB', () => { const r = nuevaReferenciaCobro(); expect(r).toMatch(/^CB[0-9A-F]{13}$/); expect(r.length).toBe(15) })
  it('token corto y distinto cada vez', () => { expect(nuevoToken()).toHaveLength(12); expect(nuevoToken()).not.toBe(nuevoToken()) })
})

describe('texto de WhatsApp', () => {
  it('lleva nombre, monto y enlace', () => {
    const t = textoWhatsApp({ concepto: 'Revisión de tu diagnóstico', monto: 60, tipo: 'pago', forma: 'payphone', cuota_n: null, cuotas_total: null }, { nombre: 'María José Pérez', enlace: 'https://crm/cobro/abc' })
    expect(t).toContain('Hola María,'); expect(t).toContain('$60'); expect(t).toContain('https://crm/cobro/abc')
  })
  it('la reserva explica qué compra y solo promete reembolso si el catálogo lo dice', () => {
    const c = { concepto: 'Reserva de cargotectura', monto: 600, tipo: 'reserva' as const, forma: 'payphone' as const, cuota_n: null, cuotas_total: null }
    expect(textoWhatsApp(c, { enlace: 'x', diasReserva: 30 })).toMatch(/congela el precio de tu cotización 30 días/)
    expect(textoWhatsApp(c, { enlace: 'x' })).not.toMatch(/reembols/i)
    expect(textoWhatsApp(c, { enlace: 'x', reembolso: 'Si no firmas en 30 días, te devolvemos los $600.' })).toMatch(/devolvemos/)
  })
  it('una cuota dice cuál es', () => expect(textoWhatsApp({ concepto: 'Paquete AiUDA', monto: 600, tipo: 'cuota', forma: 'payphone', cuota_n: 2, cuotas_total: 7 }, { enlace: 'x' })).toMatch(/cuota 2 de 7/))
})

describe('documentos y caso publicable', () => {
  it('el acta necesita archivo', () => expect(errorDelDocumento('acta', {}, false)).toMatch(/sube el archivo/))
  it('RUC de 13 dígitos', () => { expect(errorDelDocumento('razon_social', { razon_social: 'X', ruc: '123' }, false)).toMatch(/13 dígitos/); expect(errorDelDocumento('razon_social', { razon_social: 'X', ruc: '1790000000001' }, false)).toBeNull() })
  it('la autorización necesita su alcance', () => expect(errorDelDocumento('autorizacion', { alcance: [] }, true)).toMatch(/autorizó/))
  it('las métricas necesitan fuente', () => expect(errorDelDocumento('metricas', { antes: '6 h', despues: '2 min' }, false)).toMatch(/fuente/))
  it('publicable solo con acta, autorización con alcance y métricas con fuente', () => {
    const acta = { tipo: 'acta' as const, ruta: 'a', datos: {} }
    const aut = { tipo: 'autorizacion' as const, ruta: 'b', datos: { alcance: ['nombre'] } }
    const met = { tipo: 'metricas' as const, ruta: null, datos: { antes: '6 h', despues: '2 min', fuente: 'Chatwoot' } }
    expect(casoPublicable([acta, aut]).publicable).toBe(false)
    expect(casoPublicable([acta, aut]).faltan).toEqual(['las métricas de antes y después con su fuente'])
    expect(casoPublicable([acta, { ...aut, datos: { alcance: [] } }, met]).publicable).toBe(false)
    expect(casoPublicable([acta, aut, met]).publicable).toBe(true)
  })
})
