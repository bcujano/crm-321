// Landing pública de un curso de Academy. Se sirve en academy.321archlab.com/<curso> (rewrite en next.config.ts).
// Con ?vp=<token> se ve aunque el curso no esté publicado: es la vista previa para supervisar antes de lanzar.
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getServiceClient } from '@/lib/supabase'
import { cursoPorSlug, getMarca, precioVigenteDe } from '@/lib/academy/servidor'
import { WIZARD_BASE } from '@/lib/academy/wizard'
import LandingCurso, { type DatosLanding } from '@/components/academy/LandingCurso'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ [k: string]: string | string[] | undefined }> }

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params
  const vp = (await searchParams).vp
  const c = await cursoPorSlug(slug, typeof vp === 'string' ? vp : null)
  if (!c) return { title: 'Curso no disponible' }
  const l = c.curso.landing || {}
  return {
    title: `${l.hero_titulo || c.curso.titulo}`,
    description: l.promesa || l.hero_subtitulo || c.curso.tema || undefined,
    robots: c.curso.estado === 'publicado' ? undefined : { index: false, follow: false },
    openGraph: { title: l.hero_titulo || c.curso.titulo, description: l.promesa || undefined, images: l.imagen_portada ? [l.imagen_portada] : undefined },
  }
}

export default async function Pagina({ params, searchParams }: Props) {
  const { slug } = await params
  const sp = await searchParams
  const vp = typeof sp.vp === 'string' ? sp.vp : null
  const c = await cursoPorSlug(slug, vp)
  if (!c) notFound()
  const marca = await getMarca()
  const { vigente, siguiente, precio_lista } = precioVigenteDe(c)
  const vistaPrevia = c.curso.estado !== 'publicado' && c.curso.estado !== 'cerrado'

  let facilitadores: { nombre: string; bio: string | null; avatar_url: string | null }[] = []
  if (c.curso.facilitador_ids?.length) {
    const { data } = await getServiceClient().from('agents').select('nombre,bio,avatar_url').in('id', c.curso.facilitador_ids)
    facilitadores = data || []
  }
  const f = c.fechas.find((x) => new Date(x.inicio) >= new Date()) || null

  const datos: DatosLanding = {
    slug: c.curso.slug, titulo: c.curso.titulo, estilo: c.curso.estilo, landing: c.curso.landing || {}, malla: c.curso.malla || [],
    duracion_horas: c.curso.duracion_horas, sesiones: c.curso.sesiones, modalidad: c.curso.modalidad, lugar: f?.lugar || c.curso.lugar, nivel: c.curso.nivel,
    dicta: c.curso.dicta_nombre || (c.curso.dicta_marca === '321' ? '321 Soluciones Inmobiliarias' : marca.nombre),
    auspiciantes: c.curso.auspiciantes || [], facilitadores,
    fecha_inicio: f?.inicio || null, fecha_fin: f?.fin || null, wa_mensaje: c.curso.wa_mensaje,
    etapa: vigente ? { nombre: vigente.nombre, precio: Number(vigente.precio), hasta: vigente.hasta } : null,
    precio_lista: precio_lista != null ? Number(precio_lista) : null,
    proxima_etapa: siguiente ? { nombre: siguiente.nombre, desde: siguiente.desde } : null,
    marca: { nombre: marca.nombre, whatsapp: marca.whatsapp, logo_url: marca.logo_url, logo_blanco_url: marca.logo_blanco_url, color_primario: marca.color_primario, color_acento: marca.color_acento, privacidad_url: marca.privacidad_url, terminos_url: marca.terminos_url },
    preguntas: Array.isArray(c.curso.wizard) && c.curso.wizard.length ? c.curso.wizard : WIZARD_BASE,
    // En la vista previa no se dispara el Pixel: no se ensucian las audiencias de Meta con pruebas.
    pixel_id: vistaPrevia ? null : (process.env.ACADEMY_PIXEL_ID || null),
    vista_previa: vistaPrevia, vp,
    cerrado: c.curso.estado === 'cerrado',
    aviso: sp.pagado ? 'pagado' : sp.registrada ? 'registrada' : null,
    etapas: c.precios.filter((p) => p.activo).sort((a, b) => a.orden - b.orden).map((p) => ({
      nombre: p.nombre, precio: Number(p.precio), desde: p.desde, hasta: p.hasta,
      estado: vigente?.id === p.id ? 'vigente' as const : (vigente ? p.orden < vigente.orden : !!p.hasta && new Date(p.hasta) <= new Date()) ? 'pasada' as const : 'proxima' as const,
    })),
    speaker: facilitadores[0]
      ? { nombre: facilitadores[0].nombre, bio: facilitadores[0].bio, foto: c.curso.landing?.speaker_foto || facilitadores[0].avatar_url || null }
      : null,
  }
  return <LandingCurso d={datos} />
}
