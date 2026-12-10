import { NextRequest, NextResponse } from 'next/server'
import { getAllCitas, getUpcomingCitas, createCita, createActivity } from '@/lib/leads-service'
import { createCalendarEvent } from '@/lib/google-calendar'
import { clienteDe } from '@/lib/cliente-empresa'
import { verifyAuth } from '@/lib/auth-helpers'

// GET - Fetch citas (with optional filters)
export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { searchParams } = new URL(request.url)
    const lead_id = searchParams.get('lead_id') || undefined
    const estado = searchParams.get('estado') || undefined
    const upcoming = searchParams.get('upcoming')

    if (upcoming === 'true') {
      const agentId = auth.isAdmin ? undefined : auth.agent.id
      const citas = await getUpcomingCitas(agentId, await clienteDe(auth))
      return NextResponse.json({ citas })
    }

    const citas = await getAllCitas({ lead_id, estado }, await clienteDe(auth))
    return NextResponse.json({ citas })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST - Create cita manually from CRM
export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const body = await request.json()
    const { lead_id, fecha_hora, duracion_minutos, tipo, notas, ubicacion, lead_name, lead_phone } = body

    if (!fecha_hora || !tipo) {
      return NextResponse.json({ error: 'fecha_hora y tipo son requeridos' }, { status: 400 })
    }

    // Normalizar timezone: si el frontend envía "YYYY-MM-DDTHH:MM:SS" sin TZ,
    // interpretarla como hora local Ecuador (UTC-5) agregando el offset.
    // Esto evita que PostgreSQL/Node la interprete como UTC.
    const hasTimezone = /Z$|[+-]\d{2}:?\d{2}$/.test(fecha_hora)
    const fechaHoraEcuador = hasTimezone ? fecha_hora : `${fecha_hora}-05:00`

    // Create in Supabase
    const cita = await createCita({
      lead_id,
      agent_id: auth.agent.id,
      fecha_hora: fechaHoraEcuador,
      duracion_minutos: duracion_minutos || 30,
      tipo,
      estado: 'programada',
      notas,
      ubicacion,
    }, await clienteDe(auth))

    // Create Google Calendar event
    try {
      const calResult = await createCalendarEvent({
        summary: `321 INMO - ${lead_name || 'Lead'} - ${tipo === 'presencial' ? 'Reunión' : tipo === 'videollamada' ? 'Videollamada' : 'Llamada'}`,
        description: `Lead: ${lead_name || 'N/A'}\nTeléfono: ${lead_phone || 'N/A'}\nTipo: ${tipo}\nNotas: ${notas || ''}\nAgente: ${auth.agent.nombre}\n\nCreado desde CRM 321`,
        startTime: fechaHoraEcuador,
        durationMinutes: duracion_minutos || 30,
        type: tipo,
        location: ubicacion,
      })

      const { updateCita } = await import('@/lib/leads-service')
      await updateCita(cita.id, {
        google_event_id: calResult.eventId,
        google_calendar_link: calResult.htmlLink,
      }, await clienteDe(auth))

      cita.google_event_id = calResult.eventId
      cita.google_calendar_link = calResult.htmlLink
    } catch (calErr) {
      console.error('Google Calendar error (non-blocking):', calErr)
    }

    // Log activity
    if (lead_id) {
      await createActivity({
        lead_id,
        type: 'cita',
        description: `Cita agendada manualmente: ${tipo}`,
        metadata: { cita_id: cita.id, agent_name: auth.agent.nombre },
      }, await clienteDe(auth))
    }

    return NextResponse.json({ cita })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
