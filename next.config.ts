import type { NextConfig } from 'next'

const ACADEMY_HOST = [{ type: 'host' as const, value: 'academy.321archlab.com' }]
// Dominio del sitio público de la empresa (variable de entorno; otra empresa pone el suyo).
const SITIO_DOMINIO = (process.env.SITIO_DOMINIO || '321archlab.com').toLowerCase().replace(/^www\./, '')
const SITIO_HOST = [{ type: 'host' as const, value: SITIO_DOMINIO }]
const SITIO_HOST_WWW = [{ type: 'host' as const, value: `www.${SITIO_DOMINIO}` }]
// Página personal del fundador (doc 35): crm.321archlab.com/<slug> se sirve desde /p/<slug>. El slug sale de la variable de entorno.
const PAGINA_PERSONAL = (process.env.NEXT_PUBLIC_PAGINA_PERSONAL || 'byroncujano').toLowerCase().replace(/[^a-z0-9-]/g, '')

// Portada del dominio personal (byroncujano.company): «/» abre el recorrido (/hub). «/byron» es la página personal con otro nombre.
const HUB_DOMINIO = (process.env.NEXT_PUBLIC_HUB_DOMINIO || 'byroncujano.company').toLowerCase().replace(/^www\./, '')
const HUB_HOST = [{ type: 'host' as const, value: HUB_DOMINIO }]

const nextConfig: NextConfig = {
  serverExternalPackages: ['ffmpeg-static', '@resvg/resvg-js', 'pdfkit'],
  // El generador vectorial lee sus tipografías y los logos de la marca en tiempo de ejecución: deben viajar con la función.
  outputFileTracingIncludes: {
    '/api/marketing/vectorial': ['./src/lib/vectorial/fuentes/**', './public/academy/marca/**'],
    '/api/post-pro/schedule': ['./node_modules/ffmpeg-static/**'],
    // Los ebooks incrustan las tipografías y usan los datos internos de pdfkit.
    '/api/academy/cursos/[id]/ebook': ['./src/lib/vectorial/fuentes/**', './public/academy/marca/**', './node_modules/pdfkit/js/data/**'],
    // Informe del lote (compras de la página personal): se genera al confirmar el pago.
    '/api/academy/payphone': ['./src/lib/vectorial/fuentes/**', './node_modules/pdfkit/js/data/**'],
    '/api/publico/pagina/paypal': ['./src/lib/vectorial/fuentes/**', './node_modules/pdfkit/js/data/**'],
    '/api/pagina': ['./src/lib/vectorial/fuentes/**', './node_modules/pdfkit/js/data/**'],
    // Sitio público: la plantilla HTML se lee en tiempo de ejecución.
    '/sitio': ['./src/lib/sitio/plantilla.html'],
  },
  // Academy vive en su propio dominio: cada curso es academy.321archlab.com/<curso> y se sirve desde /a/<curso>.
  async rewrites() {
    return {
      beforeFiles: [
        // Sitio de la empresa (doc 40): su dominio abre /sitio. Las fotos y el modelo 3D se sirven con rutas absolutas del mismo proyecto.
        { source: '/', has: SITIO_HOST, destination: '/sitio' },
        { source: '/', has: SITIO_HOST_WWW, destination: '/sitio' },
        { source: '/', has: HUB_HOST, destination: '/hub' },
        { source: '/byron', missing: ACADEMY_HOST, destination: `/p/${PAGINA_PERSONAL}` },
        { source: '/byron/:sub', missing: ACADEMY_HOST, destination: `/p/${PAGINA_PERSONAL}/:sub` },
        { source: '/', has: ACADEMY_HOST, destination: '/a' },
        { source: '/pagar/:id', has: ACADEMY_HOST, destination: '/api/academy/pagar/:id' },
        { source: '/verificar/:codigo', has: ACADEMY_HOST, destination: '/a/verificar/:codigo' },
        { source: '/:slug((?!api|_next|a|academy|favicon\.ico|pagar|verificar|robots\.txt)[^/]+)', has: ACADEMY_HOST, destination: '/a/:slug' },
        { source: `/${PAGINA_PERSONAL}`, missing: ACADEMY_HOST, destination: `/p/${PAGINA_PERSONAL}` },
        // Link tree (crm.321archlab.com/<slug>/links) y la landing de cada producto (crm.321archlab.com/<slug>/crm-operativo).
        { source: `/${PAGINA_PERSONAL}/:sub`, missing: ACADEMY_HOST, destination: `/p/${PAGINA_PERSONAL}/:sub` },
      ],
      afterFiles: [],
      fallback: [],
    }
  },
  // Mercado se dividió en tres pantallas propias. Los enlaces viejos siguen funcionando.
  async redirects() {
    return [
      { source: '/:resto*', has: [{ type: 'host', value: `www.${HUB_DOMINIO}` }], destination: `https://${HUB_DOMINIO}/:resto*`, permanent: true },
      // Sitio viejo de la empresa (hosting suspendido; Byron, 2026-11-02: «redirígelo»): todo va al sitio, Le Paysage a su obra real.
      { source: '/le-paysage/:resto*', has: [{ type: 'host', value: `arq.${SITIO_DOMINIO}` }], destination: `https://www.${SITIO_DOMINIO}/#real`, permanent: true },
      { source: '/:resto*', has: [{ type: 'host', value: `arq.${SITIO_DOMINIO}` }], destination: `https://www.${SITIO_DOMINIO}/`, permanent: true },
      // «/byroncujano/borrador» o «/byroncujano/borrador=1» (sin el «?») también abren el borrador (Byron lo escribió así).
      { source: `/${PAGINA_PERSONAL}/:b(borrador|borrador=1)`, missing: ACADEMY_HOST, destination: `/${PAGINA_PERSONAL}?borrador=1`, permanent: false },
      { source: '/inteligencia', has: [{ type: 'query', key: 'h', value: 'estudio' }], destination: '/mercado/acm', permanent: false },
      { source: '/inteligencia', has: [{ type: 'query', key: 'h', value: 'avaluos' }], destination: '/mercado/avaluo', permanent: false },
      { source: '/inteligencia', has: [{ type: 'query', key: 'h', value: 'index' }], destination: '/mercado/index', permanent: false },
      { source: '/inteligencia', destination: '/mercado/avaluo', permanent: false },
      { source: '/marketing-ia', has: [{ type: 'query', key: 'seccion', value: '(?<sec>.*)' }], destination: '/marketing/:sec', permanent: false },
      { source: '/marketing-ia', destination: '/marketing/contenido', permanent: false },
      { source: '/marketing', destination: '/marketing/contenido', permanent: false },
      { source: '/valoracion', destination: '/mercado/avaluo', permanent: false },
      // La landing de contenedores se llama /cargotectura (Byron, 2026-10-30). Solo las páginas: /proyectos/<carpeta> son fotos.
      { source: '/proyectos', destination: '/cargotectura', permanent: true },
      { source: '/proyectos/costos', destination: '/cargotectura/costos', permanent: true },
    ]
  },
}

export default nextConfig
