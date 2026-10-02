// Un material: leerlo y guardarlo editado. El facilitador del curso puede editar SUS tarjetas; lo demás lo edita un administrador.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { puedeVerMateriales, sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'

const TIPOS = ['presentacion', 'manual_instructor', 'manual_alumno', 'tarjetas']
type Ctx = { params: Promise<{ id: string; tipo: string }> }

export async function GET(request: NextRequest, { params }: Ctx) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  const { id, tipo } = await params
  if (!TIPOS.includes(tipo)) return NextResponse.json({ error: 'Tipo inválido' }, { status: 400 })
  if (!(await puedeVerMateriales(u, id))) return sinAcceso(403)
  const { data } = await getServiceClient().from('academy_materiales').select('tipo,contenido,generado_con_ia,modelo,updated_at').eq('curso_id', id).eq('tipo', tipo).maybeSingle()
  return NextResponse.json({ material: data || null })
}

export async function PUT(request: NextRequest, { params }: Ctx) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  const { id, tipo } = await params
  if (!TIPOS.includes(tipo)) return NextResponse.json({ error: 'Tipo inválido' }, { status: 400 })
  if (!(await puedeVerMateriales(u, id))) return sinAcceso(403)
  if (!u.esAdmin && tipo !== 'tarjetas') return sinAcceso(403)
  const b = await request.json().catch(() => null)
  if (!b || typeof b.contenido !== 'object' || b.contenido === null) return NextResponse.json({ error: 'Contenido inválido' }, { status: 400 })
  // Validación mínima de forma, para que un guardado roto no deje el material inservible.
  const c = b.contenido as Record<string, unknown>
  if (tipo === 'presentacion' && !Array.isArray(c.diapositivas)) return NextResponse.json({ error: 'Faltan las diapositivas' }, { status: 400 })
  if (tipo === 'tarjetas' && !Array.isArray(c.tarjetas)) return NextResponse.json({ error: 'Faltan las tarjetas' }, { status: 400 })
  if ((tipo === 'manual_instructor' || tipo === 'manual_alumno') && typeof c.markdown !== 'string') return NextResponse.json({ error: 'Falta el texto del manual' }, { status: 400 })
  const { error } = await getServiceClient().from('academy_materiales').upsert({ curso_id: id, tipo, contenido: c, updated_by: u.id, updated_at: new Date().toISOString() }, { onConflict: 'curso_id,tipo' })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
