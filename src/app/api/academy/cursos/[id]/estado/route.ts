// Cambio de estado del curso con control de publicación: nada sale al aire sin pasar la lista de verificación.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { completar, verificarPublicacion } from '@/lib/academy/servidor'
import { payphoneConfigurado } from '@/lib/academy/payphone'
import { ESTADOS_CURSO, type Curso } from '@/lib/academy/tipos'

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const { id } = await params
  const { estado } = await request.json().catch(() => ({}))
  if (!ESTADOS_CURSO.includes(estado)) return NextResponse.json({ error: 'Estado inválido' }, { status: 400 })
  const db = getServiceClient()
  const { data: curso } = await db.from('academy_cursos').select('*').eq('id', id).single()
  if (!curso) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
  if (estado === 'publicado') {
    const v = verificarPublicacion(await completar(curso as Curso), payphoneConfigurado())
    if (!v.ok) return NextResponse.json({ error: 'Todavía no se puede publicar', faltan: v.faltan }, { status: 422 })
  }
  await db.from('academy_cursos').update({ estado, updated_at: new Date().toISOString(), ...(estado === 'publicado' && !curso.publicado_at ? { publicado_at: new Date().toISOString() } : {}) }).eq('id', id)
  return NextResponse.json({ ok: true, estado })
}
