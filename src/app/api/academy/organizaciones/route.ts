// Organizaciones: quién dicta o respalda el curso (AiUDA, 321, aliados). Su logo sale en la landing y en el certificado.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'

const limpiar = (b: Record<string, unknown>, parcial: boolean) => {
  const o: Record<string, unknown> = {}
  const t = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max) || null
  if (b.nombre !== undefined) o.nombre = String(b.nombre || '').trim().slice(0, 120)
  if (b.descripcion !== undefined) o.descripcion = t(b.descripcion, 600)
  if (b.logo_url !== undefined) o.logo_url = t(b.logo_url, 500)
  if (b.sitio_web !== undefined) o.sitio_web = t(b.sitio_web, 300)
  if (b.es_propia !== undefined) o.es_propia = !!b.es_propia
  if (!parcial && !o.nombre) throw new Error('Falta el nombre')
  return o
}

export async function GET(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  const { data, error } = await getServiceClient().from('academy_organizaciones').select('*').order('es_propia', { ascending: false }).order('nombre')
  if (error) return NextResponse.json({ organizaciones: [], error: error.message })
  return NextResponse.json({ organizaciones: data })
}

export async function POST(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const b = await request.json().catch(() => ({}))
  try {
    const { data, error } = await getServiceClient().from('academy_organizaciones').insert(limpiar(b, false)).select('*').single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ organizacion: data })
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'Datos inválidos' }, { status: 400 }) }
}

export async function PATCH(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const b = await request.json().catch(() => ({}))
  if (!b.id) return NextResponse.json({ error: 'Falta la organización' }, { status: 400 })
  try {
    const datos = limpiar(b, true)
    if (datos.nombre === '') return NextResponse.json({ error: 'El nombre no puede estar vacío' }, { status: 400 })
    const { error } = await getServiceClient().from('academy_organizaciones').update(datos).eq('id', b.id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'Datos inválidos' }, { status: 400 }) }
}

export async function DELETE(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Falta la organización' }, { status: 400 })
  const db = getServiceClient()
  const { data: usado } = await db.from('academy_cursos').select('titulo').eq('organizacion_id', id)
  if (usado?.length) return NextResponse.json({ error: `La usan ${usado.length} curso(s). Cámbialos primero.` }, { status: 409 })
  await db.from('academy_organizaciones').delete().eq('id', id)
  return NextResponse.json({ ok: true })
}
