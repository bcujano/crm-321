import { describe, expect, it } from 'vitest'
import { moduloDeRuta, planQueIncluye, puedeUsarRuta, usaLlaveDePlataforma, ahorroAnual, diasEntre, errorDelRegistro, estadoDeCuenta, precioDelPeriodo, puedeEntrar, slugDeEmpresa, sumarPeriodo, tocaCrearCobro } from './reglas'

const plan = { precio_mensual: 150, precio_anual: 1500 }

describe('precios', () => {
  it('mensual y anual', () => { expect(precioDelPeriodo(plan, 'mensual')).toBe(150); expect(precioDelPeriodo(plan, 'anual')).toBe(1500) })
  it('sin anual no se ofrece', () => expect(precioDelPeriodo({ precio_mensual: 150, precio_anual: null }, 'anual')).toBeNull())
  it('ahorro del año', () => { expect(ahorroAnual(plan)).toBe(300); expect(ahorroAnual({ precio_mensual: 150, precio_anual: null })).toBe(0) })
})

describe('fechas', () => {
  it('suma un mes sin pasarse', () => { expect(sumarPeriodo('2026-01-31', 'mensual')).toBe('2026-02-28'); expect(sumarPeriodo('2026-03-15', 'mensual')).toBe('2026-04-15') })
  it('suma un año (bisiesto)', () => { expect(sumarPeriodo('2028-02-29', 'anual')).toBe('2029-02-28'); expect(sumarPeriodo('2026-12-10', 'anual')).toBe('2027-12-10') })
  it('diasEntre', () => expect(diasEntre('2026-12-10', '2026-12-17')).toBe(7))
})

describe('estado de la cuenta', () => {
  const s = (o = {}) => ({ estado: 'activa' as const, proximo_cobro: '2026-12-10', cancelar_al_final: false, ...o })
  it('al día hasta el día del cobro', () => expect(estadoDeCuenta(s(), '2026-12-10')).toBe('activa'))
  it('gracia de 5 días', () => { expect(estadoDeCuenta(s(), '2026-12-15')).toBe('por_pagar'); expect(estadoDeCuenta(s(), '2026-12-16')).toBe('suspendida') })
  it('baja pedida: al vencer se cierra', () => expect(estadoDeCuenta(s({ cancelar_al_final: true }), '2026-12-11')).toBe('cancelada'))
  it('pendiente = por pagar', () => expect(estadoDeCuenta(s({ estado: 'pendiente', proximo_cobro: null }), '2026-12-10')).toBe('por_pagar'))
  it('quién entra', () => { expect(puedeEntrar('activa')).toBe(true); expect(puedeEntrar('por_pagar')).toBe(true); expect(puedeEntrar('suspendida')).toBe(false); expect(puedeEntrar('cancelada')).toBe(false) })
})

describe('cuándo crear el enlace de pago', () => {
  const s = (o = {}) => ({ estado: 'activa' as const, forma: 'payphone' as const, proximo_cobro: '2026-12-17', cancelar_al_final: false, ...o })
  it('7 días antes', () => { expect(tocaCrearCobro(s(), '2026-12-10')).toBe(true); expect(tocaCrearCobro(s(), '2026-12-09')).toBe(false) })
  it('PayPal cobra solo', () => expect(tocaCrearCobro(s({ forma: 'paypal' }), '2026-12-15')).toBe(false))
  it('con baja pedida no se cobra', () => expect(tocaCrearCobro(s({ cancelar_al_final: true }), '2026-12-15')).toBe(false))
})

describe('registro', () => {
  const ok = { empresa: 'Inmobiliaria Sol', nombre: 'Ana', email: 'ana@sol.ec', password: '12345678', telefono: '0991234567', plan: 'BASICO', periodo: 'mensual' as const, forma: 'paypal' as const, consentimiento: true }
  it('válido', () => expect(errorDelRegistro(ok)).toBeNull())
  it('errores', () => {
    expect(errorDelRegistro({ ...ok, email: 'x' })).toMatch(/correo/)
    expect(errorDelRegistro({ ...ok, password: '123' })).toMatch(/8 caracteres/)
    expect(errorDelRegistro({ ...ok, consentimiento: false })).toMatch(/términos/)
  })
  it('slug', () => expect(slugDeEmpresa('Inmobiliaria Sol & Ñandú S.A.')).toBe('inmobiliaria-sol-nandu-s-a'))
})

describe('herramientas con llave de la plataforma', () => {
  it('cierra lo que genera con IA y deja abiertas las lecturas', () => {
    expect(usaLlaveDePlataforma('GET', '/api/anuncios')).toBe(true)
    expect(usaLlaveDePlataforma('POST', '/api/pagina')).toBe(true)
    for (const r of ['/api/comandante', '/api/chatwoot-estado', '/api/supervisor/mensaje', '/api/seguimiento/control']) expect(usaLlaveDePlataforma('POST', r), r).toBe(true)
    expect(usaLlaveDePlataforma('POST', '/api/agente')).toBe(false)
    expect(usaLlaveDePlataforma('POST', '/api/marketing/vectorial')).toBe(false)
    expect(usaLlaveDePlataforma('POST', '/api/ads-manager')).toBe(false)
    expect(usaLlaveDePlataforma('POST', '/api/contenido-ia')).toBe(true)
    expect(usaLlaveDePlataforma('GET', '/api/contenido-ia')).toBe(false)
    expect(usaLlaveDePlataforma('POST', '/api/leads')).toBe(false)
  })
})

describe('herramientas sueltas (extras) y módulo solo Empresas', () => {
  it('una herramienta activada abre solo sus rutas dentro de un módulo cerrado', () => {
    const modulos = ['ventas', 'ruta:/mercado/acm', 'ruta:/api/mercado']
    expect(puedeUsarRuta(modulos, '/mercado/acm')).toBe(true)
    expect(puedeUsarRuta(modulos, '/api/mercado')).toBe(true)
    expect(puedeUsarRuta(modulos, '/mercado/avaluo')).toBe(false)
    expect(puedeUsarRuta(['ventas'], '/mercado/acm')).toBe(false)
  })
  it('fábricas, radar, viralidad, clipping y yapping son solo del plan Empresas; ADN de Marca es de Leyenda', () => {
    expect(moduloDeRuta('/marketing/clipping')).toBe('empresas')
    expect(moduloDeRuta('/marketing/recursos')).toBe('marketing')
    expect(moduloDeRuta('/marketing/carruseles')).toBe('empresas')
    expect(moduloDeRuta('/marketing/radar')).toBe('empresas')
    expect(moduloDeRuta('/marketing/respuestas')).toBe('empresas')
    expect(puedeUsarRuta(['ventas', 'marketing'], '/marketing/yapping')).toBe(false)
    expect(puedeUsarRuta(['ventas', 'marketing'], '/marketing/carruseles')).toBe(false)
    expect(puedeUsarRuta(['ventas', 'marketing'], '/marketing/recursos')).toBe(true)
    expect(planQueIncluye('empresas')).toBe('Empresas')
  })
})
