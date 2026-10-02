// Asistente de diseño de curso: propone la malla y luego el contenido, la landing y los textos del anuncio.
// No guarda nada solo: devuelve la propuesta y el editor la acepta o la corrige (supervisión humana).
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { generarContenido, generarMalla, type ParametrosCurso } from '@/lib/academy/ia'
import type { Modulo } from '@/lib/academy/tipos'

export const maxDuration = 120

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const { id } = await params
  const b = await request.json().catch(() => ({}))
  const { data: c } = await getServiceClient().from('academy_cursos').select('*').eq('id', id).single()
  if (!c) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
  const p: ParametrosCurso = {
    tema: b.tema || c.tema || c.titulo, duracion_horas: Number(b.duracion_horas ?? c.duracion_horas) || 0, sesiones: Number(b.sesiones ?? c.sesiones) || 1,
    modalidad: b.modalidad || c.modalidad, asistentes: Number(b.asistentes ?? c.cupo) || null, nivel: b.nivel ?? c.nivel, perfil: b.perfil ?? c.perfil_asistente,
    objetivo: b.objetivo ?? c.objetivo, enfoque: b.enfoque || null, dicta: c.dicta_nombre || (c.dicta_marca === '321' ? '321' : 'AiUDA'), lugar: c.lugar,
  }
  if (!p.duracion_horas) return NextResponse.json({ error: 'Define primero la duración en horas del curso.' }, { status: 400 })
  try {
    if (b.accion === 'malla') return NextResponse.json({ malla: await generarMalla(p, u.id) })
    if (b.accion === 'contenido') {
      const malla: Modulo[] = Array.isArray(b.malla) && b.malla.length ? b.malla : c.malla
      if (!malla?.length) return NextResponse.json({ error: 'Genera o escribe primero la malla.' }, { status: 400 })
      return NextResponse.json(await generarContenido(p, malla, u.id))
    }
    return NextResponse.json({ error: 'Acción inválida' }, { status: 400 })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo generar' }, { status: 502 })
  }
}
