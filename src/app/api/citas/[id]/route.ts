import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { deleteCalendarEvent, moverEvento } from '@/lib/google-calendar'

interface RouteContext {
  params: Promise<{ id: string }>
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { id } = await context.params

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Body inválido' }, { status: 400 })
  }

  const allowed = ['fecha_hora', 'duracion_minutos', 'tipo', 'estado', 'notas', 'ubicacion', 'lead_id']
  const updates: Record<string, unknown> = {}
  for (const key of allowed) {
    if (body[key] !== undefined) updates[key] = body[key]
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'No hay campos para actualizar' }, { status: 400 })
  }

  const db = await clienteDe(auth)
  const { data: cita, error } = await db
    .from('citas')
    .update(updates)
    .eq('id', id)
    .select('*, leads(nombre, telefono, service_type, servicio_detalle)')
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!cita) return NextResponse.json({ error: 'Cita no encontrada' }, { status: 404 })

  // El calendario sigue a la cita: si se cancela, el evento se borra; si se mueve, el evento se mueve (antes quedaba el viejo).
  if (cita.google_event_id) {
    try {
      if (updates.estado === 'cancelada') await deleteCalendarEvent(cita.google_event_id)
      else if (updates.fecha_hora) await moverEvento(cita.google_event_id, String(cita.fecha_hora), Number(cita.duracion_minutos) || 30)
    } catch (e) { console.error('Google Calendar (cita ' + id + '):', e) }
  }

  return NextResponse.json({ cita })
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { id } = await context.params
  const db = await clienteDe(auth)
  const { data: previa } = await db.from('citas').select('google_event_id').eq('id', id).maybeSingle()
  const { error } = await db.from('citas').delete().eq('id', id)
  if (!error && previa?.google_event_id) await deleteCalendarEvent(previa.google_event_id).catch((e) => console.error('Google Calendar (borrar cita ' + id + '):', e))

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
