import { esGratis, totalTarjeta } from '@/lib/academy/precios'
import { madurezMaximaDe, madurezMinimaDe } from '@/lib/academy/diagnostico'
// Landing pública de un curso de Academy. Se sirve en academy.321archlab.com/<curso> (rewrite en next.config.ts).
// Con ?vp=<token> se ve aunque el curso no esté publicado: es la vista previa para supervisar antes de lanzar.
// En vista previa también se puede probar un estilo sin guardarlo (?estilo=kraft&acento=%23e8501c).
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cookies } from 'next/headers'
import { getServiceClient } from '@/lib/supabase'
import { cursoPorSlug, getMarca, precioVigenteDe } from '@/lib/academy/servidor'
import { WIZARD_BASE } from '@/lib/academy/wizard'
import { ESTILOS_LANDING, type Auspiciante, type Facilitador, type LandingCurso as Landing, type Organizacion } from '@/lib/academy/tipos'
import LandingCurso, { type DatosLanding } from '@/components/academy/LandingCurso'
import { EMPRESA } from '@/lib/empresa'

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
    openGraph: { title: l.hero_titulo || c.curso.titulo, description: l.promesa || undefined, images: l.hero_imagen || l.imagen_portada ? [l.hero_imagen || (l.imagen_portada as string)] : undefined },
  }
}

export default async function Pagina({ params, searchParams }: Props) {
  const { slug } = await params
  const sp = await searchParams
  const vp = typeof sp.vp === 'string' ? sp.vp : null
  const c = await cursoPorSlug(slug, vp)
  if (!c) notFound()
  const marca = await getMarca()
  const db = getServiceClient()
  const { vigente, siguiente, precio_lista } = precioVigenteDe(c)
  const vistaPrevia = c.curso.estado !== 'publicado' && c.curso.estado !== 'cerrado'

  // Estilo y color de acento: los del curso; en vista previa se puede probar otro sin guardar.
  // ACADEMY_PROBAR_ESTILOS=1 solo lo pone el servidor local de pruebas (scripts/academy-pruebas/dev-seguro.mjs): nunca en producción.
  const pruebaEstilo = (vistaPrevia || process.env.ACADEMY_PROBAR_ESTILOS === '1') && typeof sp.estilo === 'string' && ESTILOS_LANDING.some((e) => e.id === sp.estilo) ? sp.estilo : null
  const pruebaAcento = vistaPrevia && typeof sp.acento === 'string' && /^#[0-9a-fA-F]{6}$/.test(sp.acento) ? sp.acento : null

  // Facilitadores: perfiles de Academy → Facilitadores (si todavía no existen, los usuarios con ese id, formato antiguo).
  let facs: Facilitador[] = []
  if (c.curso.facilitador_ids?.length) {
    const { data } = await db.from('academy_facilitadores').select('*').in('id', c.curso.facilitador_ids)
    if (data?.length) facs = c.curso.facilitador_ids.map((id) => (data as Facilitador[]).find((f) => f.id === id)).filter(Boolean) as Facilitador[]
    else {
      const { data: ags } = await db.from('agents').select('id,nombre,bio,avatar_url').in('id', c.curso.facilitador_ids)
      facs = (ags || []).map((a) => ({ id: a.id, agent_id: a.id, organizacion_id: null, nombre: a.nombre, titulo: null, bio: a.bio, foto_url: a.avatar_url, credenciales: [], stats: [], contacto: null, honorario_tipo: null, honorario_valor: null, activo: true }))
    }
  }
  const p = facs[0] || null
  const base = c.curso.landing || {}
  // Lo escrito en la landing del curso manda; si está vacío se usa el perfil del facilitador.
  const landing: Landing = {
    ...base,
    color_acento: pruebaAcento || base.color_acento,
    speaker_titulo: base.speaker_titulo || p?.titulo || undefined,
    speaker_credenciales: base.speaker_credenciales?.length ? base.speaker_credenciales : p?.credenciales || [],
    speaker_stats: base.speaker_stats?.length ? base.speaker_stats : p?.stats || [],
  }

  // Prueba suave de titulares: si hay alternativas, cada visitante recibe UNA y la conserva (cookie de 30 días). La primera vez se elige al azar;
  // la landing guarda la cookie en el navegador y manda la variante a Meta y a la inscripción. En vista previa se fuerza con ?titular=<n>.
  const titulares = [...new Set([base.hero_titulo, ...(base.hero_titulos || [])].map((x) => (x || '').trim()).filter(Boolean))].slice(0, 4)
  let titularIdx = 0
  if (titulares.length > 1) {
    const guardada = Number((await cookies()).get(`aca_hv_${slug}`)?.value)
    const forzada = vistaPrevia && typeof sp.titular === 'string' ? Number(sp.titular) : NaN
    titularIdx = Number.isInteger(forzada) && forzada >= 0 && forzada < titulares.length ? forzada
      : Number.isInteger(guardada) && guardada >= 0 && guardada < titulares.length ? guardada : Math.floor(Math.random() * titulares.length)
    landing.hero_titulo = titulares[titularIdx]
  }

  // Fotos por sección: lo elegido en la landing manda; lo que quede vacío toma una foto DISTINTA de la biblioteca del speaker
  // (portada → speaker → cierre), para que la misma imagen no se repita en toda la página.
  const { data: mediosSpeaker } = p ? await db.from('academy_medios').select('url,uso,created_at').eq('facilitador_id', p.id).eq('tipo', 'imagen').order('created_at', { ascending: true }) : { data: null }
  const elegidas = new Set([landing.hero_imagen, landing.speaker_foto, landing.cierre_imagen, ...(landing.galeria || [])].filter(Boolean) as string[])
  const pool = [...(mediosSpeaker || [])].sort((a, b) => Number(b.uso === 'speaker') - Number(a.uso === 'speaker')).map((m) => m.url as string).filter((u) => !elegidas.has(u))
  if (p?.foto_url && !elegidas.has(p.foto_url) && !pool.includes(p.foto_url)) pool.push(p.foto_url)
  const siguiente_foto = () => pool.shift() || ''
  const fotoHero = landing.hero_video ? '' : (landing.hero_imagen || siguiente_foto())
  const fotoSpeaker = landing.speaker_foto || siguiente_foto()
  const fotoCierre = landing.cierre_imagen || siguiente_foto()

  // Organización: si es un aliado (no una marca propia) su logo sale entre quienes respaldan el curso.
  let auspiciantes: Auspiciante[] = c.curso.auspiciantes || []
  if (c.curso.organizacion_id) {
    const { data: o } = await db.from('academy_organizaciones').select('*').eq('id', c.curso.organizacion_id).maybeSingle()
    const org = o as Organizacion | null
    if (org && !org.es_propia && org.logo_url && !auspiciantes.some((a) => a.logo_url === org.logo_url)) auspiciantes = [{ nombre: org.nombre, logo_url: org.logo_url }, ...auspiciantes]
  }
  const f = c.fechas.find((x) => new Date(x.inicio) >= new Date()) || null

  const datos: DatosLanding = {
    titular_idx: titularIdx, titular_n: titulares.length,
    slug: c.curso.slug, titulo: c.curso.titulo, estilo: pruebaEstilo || c.curso.estilo, landing, malla: c.curso.malla || [],
    duracion_horas: c.curso.duracion_horas, sesiones: c.curso.sesiones, modalidad: c.curso.modalidad, lugar: f?.lugar || c.curso.lugar, nivel: c.curso.nivel,
    dicta: c.curso.dicta_nombre || (c.curso.dicta_marca === '321' ? EMPRESA.nombre : marca.nombre),
    auspiciantes, facilitadores: facs.map((x) => ({ nombre: x.nombre, bio: x.bio, avatar_url: x.foto_url })),
    fecha_inicio: f?.inicio || null, fecha_fin: f?.fin || null, wa_mensaje: c.curso.wa_mensaje,
    gratis: esGratis(vigente?.precio),
    etapa: vigente && esGratis(vigente.precio) ? { nombre: 'Entrada libre', precio: 0, hasta: vigente.hasta, total_tarjeta: 0 } : vigente ? { nombre: vigente.nombre, precio: Number(vigente.precio), hasta: vigente.hasta, total_tarjeta: totalTarjeta(Number(vigente.precio), Number(c.curso.recargo_tarjeta_pct) || 0) } : null,
    precio_lista: precio_lista != null && !esGratis(vigente?.precio) ? Number(precio_lista) : null,
    proxima_etapa: siguiente && !esGratis(vigente?.precio) ? { nombre: siguiente.nombre, desde: siguiente.desde } : null,
    marca: { nombre: marca.nombre, whatsapp: marca.whatsapp, logo_url: marca.logo_url, logo_blanco_url: marca.logo_blanco_url, color_primario: marca.color_primario, color_acento: marca.color_acento, privacidad_url: marca.privacidad_url, terminos_url: marca.terminos_url },
    preguntas: Array.isArray(c.curso.wizard) && c.curso.wizard.length ? c.curso.wizard : WIZARD_BASE,
    // En la vista previa no se dispara el Pixel: no se ensucian las audiencias de Meta con pruebas.
    pixel_id: vistaPrevia ? null : (process.env.ACADEMY_PIXEL_ID || null),
    vista_previa: vistaPrevia, vp,
    cerrado: c.curso.estado === 'cerrado',
    aviso: sp.pagado ? 'pagado' : sp.registrada ? 'registrada' : sp.diagnostico ? 'diagnostico' : sp.fuera_perfil ? 'fuera_perfil' : sp.escribe ? 'escribe' : sp.gratis ? 'gratis' : null,
    etapas: esGratis(vigente?.precio) ? [] : c.precios.filter((x) => x.activo).sort((a, b) => a.orden - b.orden).map((x) => ({
      nombre: x.nombre, precio: Number(x.precio), total_tarjeta: totalTarjeta(Number(x.precio), Number(c.curso.recargo_tarjeta_pct) || 0), desde: x.desde, hasta: x.hasta,
      estado: vigente?.id === x.id ? 'vigente' as const : (vigente ? x.orden < vigente.orden : !!x.hasta && new Date(x.hasta) <= new Date()) ? 'pasada' as const : 'proxima' as const,
    })),
    speaker: p ? { nombre: p.nombre, bio: p.bio, foto: fotoSpeaker || null } : null,
    recargo_pct: Number(c.curso.recargo_tarjeta_pct) || 0,
    madurez_maxima: madurezMaximaDe(c.curso.contenido),
    madurez_minima: madurezMinimaDe(c.curso.contenido),
    fotos: { hero: fotoHero, speaker: fotoSpeaker, cierre: fotoCierre },
  }
  return <LandingCurso d={datos} />
}
