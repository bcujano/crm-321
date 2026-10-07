// Contenido del ebook: sale de los datos del curso (malla, landing, speaker). Nada de esto lo inventa un modelo.
import { getServiceClient } from '@/lib/supabase'
import { getMarca } from '@/lib/academy/servidor'
import type { Curso, Modulo } from '@/lib/academy/tipos'
import type { ContenidoEbook, CursoBaseEbook } from './tipos'

export async function cargarBase(cursoId: string): Promise<CursoBaseEbook | null> {
  const db = getServiceClient()
  const { data: c } = await db.from('academy_cursos').select('*').eq('id', cursoId).maybeSingle()
  if (!c) return null
  const curso = c as Curso
  const ids = (curso.facilitador_ids || []) as string[]
  const { data: facs } = ids.length ? await db.from('academy_facilitadores').select('nombre,titulo,bio,foto_url').in('id', ids) : { data: [] }
  const f = (facs || [])[0]
  const m = await getMarca()
  const l = (curso.landing || {}) as { hero_imagen?: string; speaker_foto?: string; aprenderas?: string[]; hero_subtitulo?: string; promesa?: string }
  const modulos = (Array.isArray(curso.malla) ? curso.malla : []) as Modulo[]
  return {
    id: curso.id, slug: curso.slug, titulo: curso.titulo.split(':')[0].trim() || curso.titulo,
    subtitulo: (curso.titulo.includes(':') ? curso.titulo.split(':').slice(1).join(':').trim() : '') || l.hero_subtitulo || l.promesa || '',
    tema: curso.tema || '', perfil: curso.perfil_asistente || '',
    autor: { nombre: f?.nombre || curso.dicta_nombre || m.nombre, titulo: f?.titulo || '', bio: f?.bio || '', foto: f?.foto_url || undefined },
    organizacion: m.nombre, url: `${process.env.ACADEMY_URL || 'https://academy.321archlab.com'}/${curso.slug}`, whatsapp: m.whatsapp,
    modulos, aprenderas: Array.isArray(l.aprenderas) ? l.aprenderas : [],
    foto: l.hero_imagen || l.speaker_foto || undefined,
  }
}

/** Nivel 1: el contenido tal cual lo tiene el curso (sin IA). */
export function armarBasico(base: CursoBaseEbook): ContenidoEbook {
  return {
    base,
    capitulos: base.modulos.map((m) => ({ titulo: m.titulo, horas: Number(m.horas) || 0, objetivos: m.objetivos || [], temas: m.temas || [], practica: m.practica || '' })),
  }
}
