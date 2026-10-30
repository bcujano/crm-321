// Mapa del sitio para buscadores (doc 35 §38): la página personal (es/en) y la landing de cada producto visible del catálogo.
// Solo lo público y publicado; el CRM y la vista previa no entran. En el dominio de Academy no se publica (tiene el suyo).
import type { MetadataRoute } from 'next'
import { headers } from 'next/headers'
import { appUrl } from '@/lib/empresa'
import { leerCatalogo, leerPagina, slugPagina } from '@/lib/pagina/servidor'
import { rutaProducto } from '@/lib/pagina/producto'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const host = (await headers()).get('host') || ''
  if (host.startsWith('academy.')) return []
  const ahora = new Date()
  // La landing de cargotectura y su informe de costos son públicos siempre.
  const cargotectura: MetadataRoute.Sitemap = [
    { url: `${appUrl()}/cargotectura`, lastModified: ahora, changeFrequency: 'weekly', priority: 1 },
    { url: `${appUrl()}/cargotectura/costos`, lastModified: ahora, changeFrequency: 'monthly', priority: 0.8 },
  ]
  const slug = slugPagina()
  const { pagina } = await leerPagina(slug).catch(() => ({ pagina: null }))
  if (!pagina?.publicada) return cargotectura
  const base = `${appUrl()}/${slug}`
  const catalogo = await leerCatalogo(true).catch(() => [])
  return [
    ...cargotectura,
    { url: base, lastModified: ahora, changeFrequency: 'weekly', priority: 1, alternates: { languages: { es: base, en: `${base}?lang=en` } } },
    ...catalogo.map((x) => ({ url: `${base}/${rutaProducto(x.codigo)}`, lastModified: ahora, changeFrequency: 'monthly' as const, priority: 0.7 })),
  ]
}
