// Facilitadores: la fuente de quienes dictan los cursos (perfil con foto, cargo, credenciales, cifras y honorario habitual).
// Pueden tener usuario del sistema (entran y ven sus cursos y tarjetas) o ser solo un perfil (invitados).
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { limpiarFacilitador } from '@/lib/academy/facilitadores'

export async function GET(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  const db = getServiceClient()
  const { data, error } = await db.from('academy_facilitadores').select('*').order('nombre')
  if (error) return NextResponse.json({ facilitadores: [], error: error.message })
  // Quien no administra solo necesita saber quiénes son (para ver «quién dicta»): sin honorarios ni contacto.
  const filas = u.esAdmin ? data : (data || []).map((f) => ({ id: f.id, nombre: f.nombre, titulo: f.titulo, foto_url: f.foto_url, activo: f.activo }))
  return NextResponse.json({ facilitadores: filas })
}

export async function POST(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const b = await request.json().catch(() => ({}))
  try {
    const datos = limpiarFacilitador(b, false)
    const { data, error } = await getServiceClient().from('academy_facilitadores').insert(datos).select('*').single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ facilitador: data })
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'Datos inválidos' }, { status: 400 }) }
}
