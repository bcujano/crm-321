// Página personal del fundador: crm.321archlab.com/<slug> (se reescribe a /p/<slug> en next.config.ts). Doc 34.
// Sin publicar solo se ve con ?vp=<token> (vista previa privada que no guarda nada). ?lang=en abre en inglés.
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { datosPublicos } from '@/lib/pagina/servidor'
import PaginaPublica from '@/components/pagina/PaginaPublica'

export const dynamic = 'force-dynamic'
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ [k: string]: string | string[] | undefined }> }
const texto = (v: unknown) => (typeof v === 'string' ? v : null)

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params
  const sp = await searchParams
  const d = await datosPublicos(slug.toLowerCase(), texto(sp.vp), sp.borrador === '1')
  if (!d) return { title: 'No disponible', robots: { index: false, follow: false } }
  const t = d.textos[sp.lang === 'en' ? 'en' : 'es']
  const imagen = d.fotos.compartir || d.fotos.retrato
  return {
    title: `${t.nombre} · ${t.cargo.split('·')[0].trim()}`,
    description: t.subtitulo.slice(0, 160),
    robots: d.vistaPrevia || sp.borrador ? { index: false, follow: false } : undefined,
    alternates: { languages: { es: `/${d.slug}`, en: `/${d.slug}?lang=en` } },
    openGraph: { title: t.nombre, description: t.titular, images: imagen ? [imagen] : undefined, type: 'profile' },
  }
}

export default async function Pagina({ params, searchParams }: Props) {
  const { slug } = await params
  const sp = await searchParams
  const vp = texto(sp.vp)
  const d = await datosPublicos(slug.toLowerCase(), vp, sp.borrador === '1')
  if (!d) notFound()
  // ?borrador=1: la versión nueva del recorrido, para compararla con la actual antes de cambiarla (doc 35 §26).
  return <PaginaPublica d={d} vp={d.vistaPrevia ? vp : null} idiomaInicial={sp.lang === 'en' ? 'en' : 'es'} borrador={sp.borrador === '1'} />
}
