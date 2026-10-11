// Landing pública de 321: crm.321archlab.com/l/<slug>. Con ?vp=<token> se ve aunque no esté publicada (vista previa privada, sin guardar nada).
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cookies } from 'next/headers'
import { datosPublicos, landingPorSlug } from '@/lib/landings321/servidor'
import { fichaDe } from '@/lib/landings321/fuentes'
import { esDiseno321 } from '@/lib/landings321/disenos'
import LandingPublica from '@/components/landings321/LandingPublica'

export const dynamic = 'force-dynamic'
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ [k: string]: string | string[] | undefined }> }

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params
  const vp = (await searchParams).vp
  const l = await landingPorSlug(slug, typeof vp === 'string' ? vp : null)
  if (!l) return { title: 'No disponible' }
  const f = await fichaDe(l)
  const t = l.landing || {}
  const foto = t.fotos?.hero || f.fotos[0]
  return {
    title: t.hero_titulo || l.titulo, description: t.promesa || t.hero_subtitulo || f.descripcion.slice(0, 160) || undefined,
    robots: l.estado === 'publicado' ? undefined : { index: false, follow: false },
    openGraph: { title: t.hero_titulo || l.titulo, description: t.promesa || undefined, images: foto ? [foto] : undefined },
  }
}

export default async function Pagina({ params, searchParams }: Props) {
  const { slug } = await params
  const sp = await searchParams
  const vp = typeof sp.vp === 'string' ? sp.vp : null
  const l = await landingPorSlug(slug, vp)
  if (!l) notFound()
  const cookieIdx = Number((await cookies()).get(`l321_hv_${slug}`)?.value)
  const preview = !!vp && vp === l.token_vista_previa
  const d = await datosPublicos(l, {
    vp: preview ? vp : null,
    cookieIdx: Number.isInteger(cookieIdx) ? cookieIdx : undefined,
    forzada: preview && typeof sp.titular === 'string' ? Number(sp.titular) : undefined,
    estilo: preview && typeof sp.estilo === 'string' && esDiseno321(sp.estilo) ? sp.estilo : undefined,
  })
  return <LandingPublica d={d} />
}
