// Link tree de la página personal: crm.321archlab.com/<slug>/links (se reescribe a /p/<slug>/links en next.config.ts).
// Es la URL que va en la bio de las redes. Sin publicar, solo se ve con ?vp=<token>, igual que la página.
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { datosPublicos } from '@/lib/pagina/servidor'
import LinkTree from '@/components/pagina/LinkTree'

export const dynamic = 'force-dynamic'
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ [k: string]: string | string[] | undefined }> }
const texto = (v: unknown) => (typeof v === 'string' ? v : null)

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params
  const sp = await searchParams
  const d = await datosPublicos(slug.toLowerCase(), texto(sp.vp))
  if (!d) return { title: 'No disponible', robots: { index: false, follow: false } }
  const t = d.textos[sp.lang === 'en' ? 'en' : 'es']
  return {
    title: `${t.nombre} · Links`,
    description: t.cargo,
    robots: d.vistaPrevia ? { index: false, follow: false } : undefined,
    openGraph: { title: t.nombre, description: t.cargo, images: d.fotos.compartir || d.fotos.retrato ? [(d.fotos.compartir || d.fotos.retrato)!] : undefined, type: 'profile' },
  }
}

export default async function Pagina({ params, searchParams }: Props) {
  const { slug } = await params
  const sp = await searchParams
  const vp = texto(sp.vp)
  const d = await datosPublicos(slug.toLowerCase(), vp)
  if (!d) notFound()
  return <LinkTree d={d} vp={d.vistaPrevia ? vp : null} idioma={sp.lang === 'en' ? 'en' : 'es'} />
}
