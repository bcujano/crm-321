// Reglas para buscadores (doc 35 §38): todo se puede rastrear salvo la API y el CRM por dentro, que igual piden sesión.
import type { MetadataRoute } from 'next'
import { appUrl } from '@/lib/empresa'

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/api/'] }], sitemap: `${appUrl()}/sitemap.xml` }
}
