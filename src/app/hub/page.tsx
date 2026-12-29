// Portada de byroncujano.company (la raíz «/» de ese dominio se reescribe a /hub en next.config.ts). Recorrido con scroll:
// cada pantalla presenta una línea de negocio y lleva a su destino. Mientras Byron no diga «dale» (HUB_INDEXAR=1) va con noindex.
import type { Metadata } from 'next'
import Hub from '@/components/hub/Hub'
import { whatsappRedes } from '@/lib/empresa'
import { HUB, LINEAS_BASE } from '@/lib/hub/lineas'
import type { Idioma } from '@/lib/pagina/tipos'

export const dynamic = 'force-dynamic'
type Props = { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }

const base = () => `https://${HUB.dominio}`
const indexable = () => process.env.HUB_INDEXAR === '1'

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams
  const en = sp.lang === 'en'
  const t = HUB[en ? 'en' : 'es']
  const u = base()
  const img = `${u}${HUB.compartir}`
  return {
    metadataBase: new URL(u),
    title: { absolute: t.titulo_seo },
    description: t.descripcion,
    robots: indexable() ? { index: true, follow: true, 'max-image-preview': 'large' } : { index: false, follow: false },
    alternates: { canonical: en ? '/?lang=en' : '/', languages: { es: '/', en: '/?lang=en', 'x-default': '/' } },
    openGraph: { title: t.titulo_seo, description: t.descripcion, url: en ? '/?lang=en' : '/', siteName: HUB.nombre, locale: en ? 'en_US' : 'es_EC', type: 'website', images: [{ url: img, width: 1200, height: 630, alt: HUB.nombre }] },
    twitter: { card: 'summary_large_image', title: t.titulo_seo, description: t.descripcion, images: [img] },
  }
}

export default async function Pagina({ searchParams }: Props) {
  const sp = await searchParams
  const idioma: Idioma = sp.lang === 'en' ? 'en' : 'es'
  const u = base()
  const t = HUB[idioma]
  // schema.org solo con datos reales: la persona, su sitio y las líneas con su enlace.
  const json = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Person', '@id': `${u}/#persona`, name: HUB.nombre, url: `${u}/byron`, image: `${u}${HUB.compartir}`, description: t.descripcion,
        sameAs: ['https://www.instagram.com/soybyroncujano/'] },
      { '@type': 'WebSite', '@id': `${u}/#sitio`, url: u, name: HUB.nombre, inLanguage: idioma, publisher: { '@id': `${u}/#persona` } },
      { '@type': 'ItemList', '@id': `${u}/#lineas`, itemListElement: LINEAS_BASE.map((l, i) => ({ '@type': 'ListItem', position: i + 1, name: l[idioma].nombre, description: l[idioma].frase, url: l.url })) },
    ],
  }).replace(/</g, '\\u003c')
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
    <Hub lineas={LINEAS_BASE} idioma={idioma} whatsapp={whatsappRedes()} />
  </>
}
