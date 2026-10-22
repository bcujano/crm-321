import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

// Registro de reuniones con dirección (llamadas de los gerentes IA, WhatsApp y decisiones). Solo administradores.
export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const id = new URL(request.url).searchParams.get('id')
  const s = await clienteDe(auth)
  if (id) {
    const { data, error } = await s.from('reuniones_direccion').select('*').eq('id', id).single()
    if (error) return NextResponse.json({ error: error.message }, { status: 404 })
    return NextResponse.json({ reunion: data })
  }
  const { data, error } = await s.from('reuniones_direccion')
    .select('id,canal,departamento,cargo,asunto,estado,duracion_seg,resumen,decisiones,tareas,created_at')
    .order('created_at', { ascending: false }).limit(100)
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ reuniones: data })
}

// Marcar una tarea de la reunión como hecha / pendiente: { id, indice, hecha }.
export async function PATCH(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json()
  const s = await clienteDe(auth)
  const { data } = await s.from('reuniones_direccion').select('tareas').eq('id', b.id).single()
  const tareas = Array.isArray(data?.tareas) ? data!.tareas : []
  if (!tareas[b.indice]) return NextResponse.json({ error: 'Tarea no encontrada' }, { status: 404 })
  tareas[b.indice] = { ...tareas[b.indice], hecha: !!b.hecha, hecha_por: auth.agent.nombre, hecha_at: new Date().toISOString() }
  const { error } = await s.from('reuniones_direccion').update({ tareas, updated_at: new Date().toISOString() }).eq('id', b.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ ok: true })
}
