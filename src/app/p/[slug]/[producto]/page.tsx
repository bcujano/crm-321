// Landing de un producto de la página personal: crm.321archlab.com/<slug>/<producto> (se reescribe a /p/<slug>/<producto>).
// Una por cada nivel del CRM, módulo, servicio y producto suelto del catálogo visible. Mismo registro, pedido y cobro que la página.
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { datosPublicos } from '@/lib/pagina/servidor'
import { codigoDeRuta } from '@/lib/pagina/producto'
import { regaloDeRuta } from '@/lib/pagina/regalos-propios'
import PaginaPublica from '@/components/pagina/PaginaPublica'

export const dynamic = 'force-dynamic'
type Props = { params: Promise<{ slug: string; producto: string }>; searchParams: Promise<{ [k: string]: string | string[] | undefined }> }
const texto = (v: unknown) => (typeof v === 'string' ? v : null)

async function cargar({ params, searchParams }: Props) {
  const { slug, producto } = await params
  const sp = await searchParams
  const vp = texto(sp.vp)
  const d = await datosPublicos(slug.toLowerCase(), vp)
  // regalo-<id>: un regalo propio (mini app); lo demás es un producto del catálogo.
  const regalo = regaloDeRuta(producto)
  const codigo = codigoDeRuta(producto)
  const x = d && !regalo ? [...d.sistemas, ...d.sueltos].find((y) => y.codigo === codigo) : undefined
  return { d, x, regalo, vp, idioma: sp.lang === 'en' ? ('en' as const) : ('es' as const) }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { d, x, regalo, idioma } = await cargar(props)
  if (d && regalo) return { title: `${regalo.titulo[idioma]} · ${d.textos[idioma].nombre}`, description: regalo.bajada[idioma], robots: d.vistaPrevia ? { index: false, follow: false } : undefined, openGraph: { title: regalo.titulo[idioma], description: regalo.bajada[idioma], images: d.fotos.compartir ? [d.fotos.compartir] : undefined } }
  if (!d || !x) return { title: 'No disponible', robots: { index: false, follow: false } }
  const t = d.textos[idioma]
  const nombre = idioma === 'es' ? x.nombre_es : x.nombre_en
  const desc = idioma === 'es' ? x.descripcion_es : x.descripcion_en
  return {
    title: `${nombre} · ${t.nombre}`,
    description: desc.slice(0, 160),
    robots: d.vistaPrevia ? { index: false, follow: false } : undefined,
    openGraph: { title: nombre, description: desc.slice(0, 200), images: d.fotos.compartir || d.fotos.retrato ? [(d.fotos.compartir || d.fotos.retrato)!] : undefined, type: 'website' },
  }
}

export default async function Pagina(props: Props) {
  const { d, x, regalo, vp, idioma } = await cargar(props)
  if (d && regalo) return <PaginaPublica d={d} vp={d.vistaPrevia ? vp : null} idiomaInicial={idioma} regalo={regalo.id} />
  if (!d || !x) notFound()
  return <PaginaPublica d={d} vp={d.vistaPrevia ? vp : null} idiomaInicial={idioma} producto={x} />
}
