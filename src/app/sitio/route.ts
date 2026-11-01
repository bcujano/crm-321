// Sitio público de la empresa (doc 40, fase 1). Se ve en crm.321archlab.com/sitio y, cuando el dominio apunte a este proyecto,
// en 321archlab.com (rewrite por dominio en next.config.ts). Muestra lo PUBLICADO desde CRM → Marketing → Sitio web;
// con ?vp=<pase> (enlace firmado que da el panel, 24 h) muestra el borrador, sin indexar y sin Pixel.
import { NextRequest } from 'next/server'
import { EMPRESA_321 } from '@/lib/empresa-solicitud'
import { armarSitio, leerPaseVistaPrevia, leerSitio, sitioEnPreparacion } from '@/lib/sitio/pagina'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  // Una instalación, una empresa dueña del sitio (producto replicable: otra empresa cambia la variable, no el código).
  const empresa = process.env.SITIO_EMPRESA_ID || EMPRESA_321
  const fila = await leerSitio(empresa)
  const vp = request.nextUrl.searchParams.get('vp')
  const vistaPrevia = !!fila && leerPaseVistaPrevia(vp) === empresa
  const html = (h: string, estado = 200, cache = false) => new Response(h, { status: estado, headers: {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': cache ? 'public, s-maxage=300, stale-while-revalidate=3600' : 'private, no-store',
    ...(vistaPrevia ? { 'x-robots-tag': 'noindex' } : {}),
  } })
  if (!fila) return html(sitioEnPreparacion('Sitio en preparación'), 404)
  const contenido = vistaPrevia ? fila.borrador : fila.publicado ? fila.contenido : null
  if (!contenido) return html(sitioEnPreparacion(String(fila.borrador?.marca?.nombre || 'Sitio en preparación')))
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || ''
  const url = `https://${host}${host.startsWith('crm.') ? '/sitio' : ''}`
  return html(await armarSitio(contenido, { vistaPrevia, url, pixelId: process.env.LANDINGS_PIXEL_ID || process.env.META_PIXEL_ID || null, empresaId: empresa }), 200, !vistaPrevia)
}
