import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { limpiarFacilitador } from '@/lib/academy/facilitadores'

type Ctx = { params: Promise<{ id: string }> }

export async function PATCH(request: NextRequest, { params }: Ctx) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const { id } = await params
  const b = await request.json().catch(() => ({}))
  try {
    const datos = limpiarFacilitador(b, true)
    if (datos.nombre === '') return NextResponse.json({ error: 'El nombre no puede estar vacío' }, { status: 400 })
    const { error } = await getServiceClient().from('academy_facilitadores').update(datos).eq('id', id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'Datos inválidos' }, { status: 400 }) }
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const { id } = await params
  const db = getServiceClient()
  const { data: usado } = await db.from('academy_cursos').select('titulo').contains('facilitador_ids', [id])
  if (usado?.length) return NextResponse.json({ error: `Está en ${usado.length} curso(s): ${usado.map((c) => c.titulo).join(', ')}. Quítalo de ahí primero o desactívalo.` }, { status: 409 })
  await db.from('academy_facilitadores').delete().eq('id', id)
  return NextResponse.json({ ok: true })
}
