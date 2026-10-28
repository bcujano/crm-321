// Landing de un producto de la página personal: crm.321archlab.com/<slug>/<producto> (se reescribe a /p/<slug>/<producto>).
// Una por cada nivel del CRM, módulo, servicio y producto suelto del catálogo visible. Mismo registro, pedido y cobro que la página.
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { datosPublicos } from '@/lib/pagina/servidor'
import { codigoDeRuta } from '@/lib/pagina/producto'
import PaginaPublica from '@/components/pagina/PaginaPublica'

export const dynamic = 'force-dynamic'
type Props = { params: Promise<{ slug: string; producto: string }>; searchParams: Promise<{ [k: string]: string | string[] | undefined }> }
const texto = (v: unknown) => (typeof v === 'string' ? v : null)

async function cargar({ params, searchParams }: Props) {
  const { slug, producto } = await params
  const sp = await searchParams
  const vp = texto(sp.vp)
  const d = await datosPublicos(slug.toLowerCase(), vp)
  const codigo = codigoDeRuta(producto)
  const x = d ? [...d.sistemas, ...d.sueltos].find((y) => y.codigo === codigo) : undefined
  return { d, x, vp, idioma: sp.lang === 'en' ? ('en' as const) : ('es' as const) }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { d, x, idioma } = await cargar(props)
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
  const { d, x, vp, idioma } = await cargar(props)
  if (!d || !x) notFound()
  return <PaginaPublica d={d} vp={d.vistaPrevia ? vp : null} idiomaInicial={idioma} producto={x} />
}
