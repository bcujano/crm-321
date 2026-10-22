// Noticias para el CRM (cualquier usuario con sesión) y marcado de "usada en contenido".
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const cat = new URL(request.url).searchParams.get('categoria')
  let q = (await clienteDe(auth)).from('noticias').select('*').order('fecha', { ascending: false }).order('relevancia', { ascending: false }).limit(60)
  if (cat) q = q.eq('categoria', cat)
  const { data, error } = await q
  if (error) return NextResponse.json({ noticias: [], falta_sql: true })
  return NextResponse.json({ noticias: data || [] })
}

export async function PATCH(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json()
  const { error } = await (await clienteDe(auth)).from('noticias').update({ usada_en_contenido: !!b.usada }).eq('id', b.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ ok: true })
}
