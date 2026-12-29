// Reglas para buscadores (doc 35 §38): todo se puede rastrear salvo la API y el CRM por dentro, que igual piden sesión.
// Por dominio: el de la portada personal tiene su propio mapa y, hasta el «dale» de Byron (HUB_INDEXAR=1), no se indexa.
import type { MetadataRoute } from 'next'
import { headers } from 'next/headers'
import { appUrl } from '@/lib/empresa'
import { HUB } from '@/lib/hub/lineas'

export const dynamic = 'force-dynamic'

export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = ((await headers()).get('host') || '').toLowerCase().replace(/^www\./, '')
  if (host === HUB.dominio) {
    if (process.env.HUB_INDEXAR !== '1') return { rules: [{ userAgent: '*', disallow: '/' }] }
    return { rules: [{ userAgent: '*', allow: '/', disallow: ['/api/'] }], sitemap: `https://${HUB.dominio}/sitemap.xml`, host: `https://${HUB.dominio}` }
  }
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/api/'] }], sitemap: `${appUrl()}/sitemap.xml` }
}
