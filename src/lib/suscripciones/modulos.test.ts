import { describe, expect, it } from 'vitest'
import { moduloDeRuta, planQueIncluye, precioDelPeriodo, puedeUsarRuta } from './reglas'
import { pantallaDe, PANTALLAS } from './catalogo-modulos'

describe('módulos por plan', () => {
  const free = ['ventas']
  const pro = ['ventas', 'mercado', 'operacion']
  it('ventas y lo común están en todos los planes', () => {
    for (const r of ['/', '/pipeline', '/leads', '/citas', '/api/leads', '/reportes', '/settings', '/suscripcion', '/api/agente']) expect(puedeUsarRuta(free, r), r).toBe(true)
  })
  it('mercado y operación abren con Pro, no antes', () => {
    expect(puedeUsarRuta(free, '/mercado/acm')).toBe(false)
    expect(puedeUsarRuta(free, '/api/obras/123/ia')).toBe(false)
    expect(puedeUsarRuta(pro, '/mercado/acm')).toBe(true)
    expect(puedeUsarRuta(pro, '/obras')).toBe(true)
    expect(puedeUsarRuta(pro, '/api/avaluo/fotos')).toBe(true)
  })
  it('marketing, municipio y agente son de Leyenda', () => {
    for (const r of ['/marketing/contenido', '/api/marketing/estudio', '/municipio/predio', '/super-agente', '/prospeccion']) expect(puedeUsarRuta(pro, r), r).toBe(false)
    expect(puedeUsarRuta([...pro, 'marketing', 'municipio', 'agente'], '/municipio/suelo')).toBe(true)
  })
  it('lo interno de la plataforma nunca se abre a una empresa cliente', () => {
    for (const r of ['/panel', '/direccion/planes', '/academy', '/precios', '/api/academy/leads']) expect(puedeUsarRuta(['ventas', 'mercado', 'operacion', 'marketing', 'municipio', 'agente'], r), r).toBe(false)
  })
  it('321 y las instalaciones propias no tienen límites (módulos null)', () => {
    expect(puedeUsarRuta(null, '/panel')).toBe(true)
    expect(puedeUsarRuta(undefined, '/municipio/predio')).toBe(true)
  })
  it('no confunde rutas con el mismo comienzo', () => {
    expect(moduloDeRuta('/marketing-ia')).toBe('marketing')
    expect(moduloDeRuta('/mercadolibre')).toBeNull()
  })
  it('dice qué plan abre cada módulo', () => {
    expect(planQueIncluye('mercado')).toBe('Pro')
    expect(planQueIncluye('agente')).toBe('Leyenda')
    expect(planQueIncluye(null)).toBe('Básico')
  })
  it('el plan gratis cuesta cero y se puede contratar', () => {
    expect(precioDelPeriodo({ precio_mensual: 0, precio_anual: null }, 'mensual')).toBe(0)
    expect(precioDelPeriodo({ precio_mensual: 0, precio_anual: null }, 'anual')).toBeNull()
  })
  it('toda pantalla con vista previa pertenece al módulo que el plan cierra (y se puede explorar)', () => {
    for (const p of PANTALLAS) {
      expect(moduloDeRuta(p.ruta), p.ruta).toBe(p.modulo)
      expect(puedeUsarRuta(['ventas'], p.ruta), p.ruta).toBe(false)
      expect(pantallaDe(p.ruta + '/algo')?.ruta).toBe(p.ruta)
      expect(p.hace.length).toBeGreaterThanOrEqual(3)
    }
  })
  it('las pantallas del menú de cada módulo cerrado tienen su vista previa', () => {
    for (const r of ['/mercado/acm', '/mercado/avaluo', '/mercado/index', '/cruce', '/mercado/simulador', '/mercado/inversion', '/noticias', '/properties', '/catalogo-321', '/admin-airbnb', '/obras', '/municipio/predio', '/municipio/lotes', '/municipio/suelo', '/municipio/factibilidad', '/marketing/contenido', '/marketing/publicidad', '/marketing/vectorial', '/marketing/animaciones', '/marketing/clipping', '/marketing/yapping', '/marketing/viralidad', '/marketing/carruseles', '/marketing/landings', '/marketing/radar', '/marketing/recursos', '/marketing/respuestas', '/marketing/sitio-web', '/marketing/resultados', '/super-agente', '/prospeccion']) expect(pantallaDe(r), r).not.toBeNull()
  })
})
