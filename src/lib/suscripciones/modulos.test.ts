import { describe, expect, it } from 'vitest'
import { demoCorta, demoPermite, herramientaDemo, TOPE_DEMO, moduloDeRuta, planQueIncluye, precioDelPeriodo, puedeUsarRuta } from './reglas'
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
    for (const r of ['/panel', '/direccion/planes', '/saas-inmo', '/academy', '/precios', '/api/academy/leads', '/api/meta/responder', '/api/follow-ups/plantillas', '/api/aprendizaje']) expect(puedeUsarRuta(['ventas', 'mercado', 'operacion', 'marketing', 'municipio', 'agente'], r), r).toBe(false)
  })
  it('321 y las instalaciones propias no tienen límites (módulos null)', () => {
    expect(puedeUsarRuta(null, '/panel')).toBe(true)
    expect(puedeUsarRuta(undefined, '/municipio/predio')).toBe(true)
  })
  it('no confunde rutas con el mismo comienzo', () => {
    expect(moduloDeRuta('/marketing-ia')).toBe('empresas')
    expect(moduloDeRuta('/marketing/publicidad')).toBe('marketing')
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
  it('modo demo: se leen las herramientas reales, pero no se ejecuta nada que genere resultados', () => {
    expect(demoPermite('GET', '/api/properties')).toBe(true)
    expect(demoPermite('GET', '/api/municipio/predio')).toBe(true)
    expect(demoPermite('GET', '/api/mercado')).toBe(true)
    for (const m of ['POST', 'PUT', 'PATCH', 'DELETE']) for (const r of ['/api/mercado', '/api/municipio/predio', '/api/obras/1/ia', '/api/marketing/contenido']) expect(demoPermite(m, r), `${m} ${r}`).toBe(false)
  })
  it('modo demo: nunca sirve lecturas que usan cuentas o servicios de la plataforma', () => {
    for (const r of ['/api/adsboom/metricas', '/api/ads-manager', '/api/post-pro/schedule', '/api/marketing/estudio', '/api/marketing/radar', '/api/marketing/redes', '/api/landings/abc', '/api/marketing/vectorial', '/api/pagina', '/api/municipio/ubicar', '/api/retell/status']) expect(demoPermite('GET', r), r).toBe(false)
  })
  it('modo demo: no aplica a lo común ni a lo interno de la plataforma', () => {
    expect(demoPermite('GET', '/api/leads')).toBe(false)
    expect(demoPermite('GET', '/api/academy/cursos')).toBe(false)
    expect(demoPermite('GET', '/api/direccion/planes')).toBe(false)
    expect(demoCorta('POST', '/api/mercado')).toBe(true)
  })
  it('demo: solo se cuentan las consultas de datos oficiales o de la plataforma, con tope de 5 por herramienta', () => {
    expect(TOPE_DEMO).toBe(5)
    expect(herramientaDemo('/api/municipio/predio')).toBe('municipio/predio')
    expect(herramientaDemo('/api/index-mercado')).toBe('index-mercado')
    expect(herramientaDemo('/api/factibilidad')).toBe('factibilidad')
    for (const r of ['/api/properties', '/api/obras', '/api/mercado', '/api/municipio/marcados', '/api/leads']) expect(herramientaDemo(r), r).toBeNull()
  })
})
