// Estudio de ebooks: lista y alta de libros. Solo administradores de Academy.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import type { Brief } from '@/lib/ebook/estudio/tipos'
import { limpiarBrief } from '@/lib/ebook/estudio/brief'
import { estimarLibroCompleto } from '@/lib/ebook/estudio/ia'

const SIN_TABLA = (e: { code?: string; message?: string } | null) => !!e && (e.code === '42P01' || /does not exist|schema cache/i.test(e.message || ''))

export async function GET(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const { data, error } = await getServiceClient().from('ebook_libros').select('id,titulo,estado,updated_at,costo_ia_usd,paginas,brief').order('updated_at', { ascending: false })
  if (SIN_TABLA(error)) return NextResponse.json({ sin_tabla: true })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ libros: (data || []).map((l) => ({ ...l, nivel: (l.brief as Brief)?.nivel, brief: undefined })) })
}

export async function POST(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const b = await request.json().catch(() => ({}))
  const brief = limpiarBrief(b.brief || {})
  if (b.accion === 'estimar') return NextResponse.json({ estimacion: estimarLibroCompleto(brief, true) })
  if (brief.tema.length < 8) return NextResponse.json({ error: 'Cuéntame de qué trata el libro (al menos una frase).' }, { status: 400 })
  const { data, error } = await getServiceClient().from('ebook_libros').insert({ titulo: brief.tema.slice(0, 80), brief, estado: 'idea', created_by: u.id }).select('id').single()
  if (SIN_TABLA(error)) return NextResponse.json({ error: 'Falta aplicar la migración 049 en Supabase.' }, { status: 400 })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ id: data.id })
}
