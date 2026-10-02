// Materiales de un curso (presentación, manuales, tarjetas). Solo administradores y facilitadores del curso.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { puedeVerMateriales, sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  const { id } = await params
  if (!(await puedeVerMateriales(u, id))) return sinAcceso(403)
  const { data, error } = await getServiceClient().from('academy_materiales').select('tipo,contenido,generado_con_ia,modelo,updated_at').eq('curso_id', id)
  if (error) return NextResponse.json({ materiales: [], error: error.message })
  return NextResponse.json({ materiales: data || [] })
}
