import { igualSeguro } from '@/lib/auth-sistema'
import { NextRequest, NextResponse } from 'next/server'
import { findLeadByPhone, upsertLeadByPhone, createCita, updateCita, createActivity } from '@/lib/leads-service'
import { createCalendarEvent, checkAvailability } from '@/lib/google-calendar'

// POST - Called by Retell Function node during live call
export async function POST(request: NextRequest) {
  try {
    // Verify shared secret
    const secret = request.headers.get('x-retell-schedule-secret')
    if (!igualSeguro(secret, process.env.RETELL_SCHEDULE_SECRET)) {
      return NextResponse.json({ success: false, message: 'No autorizado' }, { status: 401 })
    }

    const rawBody = await request.json()
    console.log('[Retell Schedule] Raw body:', JSON.stringify(rawBody))

    // Retell Function node may wrap args in body.args or body.arguments
    const body = rawBody.args || rawBody.arguments || rawBody

    const call_id = body.call_id || rawBody.call_id || ''
    const lead_phone = body.lead_phone || rawBody.lead_phone || ''
    const lead_name = body.lead_name || rawBody.lead_name || ''
    const appointment_date = body.appointment_date || rawBody.appointment_date || ''
    const appointment_time = body.appointment_time || rawBody.appointment_time || ''
    const appointment_type = body.appointment_type || rawBody.appointment_type || ''
    const notes = body.notes || rawBody.notes || ''
    const location = body.location || rawBody.location || ''

    console.log('[Retell Schedule] Parsed:', { appointment_date, appointment_time, appointment_type, lead_name, lead_phone })

    // Validate required fields
    if (!appointment_date || !appointment_time || !appointment_type) {
      console.error('[Retell Schedule] Missing fields:', { appointment_date, appointment_time, appointment_type })
      return NextResponse.json({
        success: false,
        message: 'Necesito la fecha, hora y tipo de reunión para agendar la cita.',
      })
    }

    // Parse date and time in Ecuador timezone (UTC-5)
    const dateTimeStr = `${appointment_date}T${appointment_time}:00`
    const ecuadorOffset = -5
    const localDate = new Date(dateTimeStr)
    // Convert from Ecuador local to UTC
    const utcDate = new Date(localDate.getTime() - ecuadorOffset * 60 * 60 * 1000)

    if (isNaN(utcDate.getTime())) {
      return NextResponse.json({
        success: false,
        message: 'La fecha u hora indicada no es válida. Por favor indique otra.',
      })
    }

    // Una cita en el pasado es un error de la IA (año o fecha equivocados): se rechaza y se le dice qué día es hoy
    // para que confirme la fecha con el cliente. Antes se agendaba igual (ej. 2024-06-17).
    if (utcDate < new Date()) {
      const hoy = new Date().toLocaleDateString('es-EC', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Guayaquil' })
      console.warn('[Retell Schedule] Fecha en el pasado rechazada:', dateTimeStr)
      return NextResponse.json({
        success: false,
        message: `Esa fecha ya pasó. Hoy es ${hoy}. Confirma con el cliente una fecha futura y vuelve a intentar.`,
      })
    }

    // Map appointment type
    const tipoMap: Record<string, string> = {
      presencial: 'presencial',
      'en persona': 'presencial',
      oficina: 'presencial',
      videollamada: 'videollamada',
      video: 'videollamada',
      virtual: 'videollamada',
      telefono: 'telefono',
      llamada: 'telefono',
    }
    const tipo = tipoMap[appointment_type.toLowerCase()] || 'presencial'

    // Check calendar availability
    try {
      const { available, conflicts } = await checkAvailability(utcDate.toISOString(), 30)
      if (!available) {
        console.log('[Retell Schedule] Time slot conflict:', conflicts)
        return NextResponse.json({
          success: false,
          message: `Disculpe, ese horario ya está ocupado con otra cita: "${conflicts[0]}". ¿Podría indicar otro día u hora?`,
        })
      }
    } catch (availErr: any) {
      console.warn('[Retell Schedule] Could not check availability:', availErr?.message)
      // Continue anyway if calendar check fails
    }

    // Find or create lead
    let leadId: string | undefined
    if (lead_phone) {
      const cleanPhone = lead_phone.replace(/[^\d]/g, '')
      const existing = await findLeadByPhone(cleanPhone)
      if (existing) {
        leadId = existing.id
      } else {
        const { lead } = await upsertLeadByPhone({
          nombre: lead_name || `Lead ${lead_phone}`,
          telefono: cleanPhone,
          source: 'otro',
          notas: 'Lead creado por llamada entrante Retell AI',
          stage: 'nuevo',
          temperature: 'tibio',
        })
        leadId = lead.id
      }
    }

    // Create cita in Supabase
    const cita = await createCita({
      lead_id: leadId,
      fecha_hora: utcDate.toISOString(),
      duracion_minutos: 30,
      tipo,
      estado: 'programada',
      retell_call_id: call_id,
      notas: notes || `Agendado durante llamada IA`,
      ubicacion: location || (tipo === 'presencial' ? 'Oficina 321 - Quito' : undefined),
    })

    // Create Google Calendar event (non-blocking graceful)
    let calendarLink = ''
    try {
      const calendarResult = await createCalendarEvent({
        summary: `321 INMO - ${lead_name || 'Lead'} - ${tipo === 'presencial' ? 'Reunión presencial' : tipo === 'videollamada' ? 'Videollamada' : 'Llamada telefónica'}`,
        description: `Lead: ${lead_name || 'N/A'}\nTeléfono: ${lead_phone || 'N/A'}\nTipo: ${tipo}\nNotas: ${notes || 'Agendado por IA'}\n\nCreado automáticamente por 321 CRM + Retell AI`,
        startTime: utcDate.toISOString(),
        durationMinutes: 30,
        type: tipo as 'presencial' | 'videollamada' | 'telefono',
        location: location || (tipo === 'presencial' ? 'Oficina 321 - Quito' : undefined),
      })

      // Update cita with Google Calendar info
      await updateCita(cita.id, {
        google_event_id: calendarResult.eventId,
        google_calendar_link: calendarResult.htmlLink,
      })

      calendarLink = calendarResult.htmlLink
    } catch (calErr: any) {
      console.error('[Retell Schedule] Google Calendar ERROR:', calErr?.message, calErr?.response?.data || calErr)
      // Continue — cita still saved in Supabase
    }

    // Log activity on lead
    if (leadId) {
      await createActivity({
        lead_id: leadId,
        type: 'cita',
        description: `Cita agendada: ${tipo} el ${appointment_date} a las ${appointment_time}`,
        metadata: {
          cita_id: cita.id,
          retell_call_id: call_id,
          google_calendar_link: calendarLink,
        },
      })
    }

    // Format friendly response for Retell agent to read back
    const dateObj = new Date(dateTimeStr)
    const dayNames = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
    const monthNames = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
    const dayName = dayNames[dateObj.getDay()]
    const monthName = monthNames[dateObj.getMonth()]
    const friendlyDate = `${dayName} ${dateObj.getDate()} de ${monthName}`
    const friendlyTime = appointment_time

    return NextResponse.json({
      success: true,
      message: `Perfecto, su cita queda agendada para el ${friendlyDate} a las ${friendlyTime}. ${tipo === 'videollamada' ? 'Le enviaremos el enlace de la videollamada.' : tipo === 'presencial' ? 'Le esperamos en nuestra oficina.' : 'Le llamaremos a su número.'} Un asesor le contactará para confirmar.`,
      cita_id: cita.id,
      calendar_link: calendarLink,
    })
  } catch (error: any) {
    console.error('[Retell Schedule] ERROR:', error?.message, error?.stack || error)
    return NextResponse.json({
      success: false,
      message: `Error al agendar: ${error?.message || 'desconocido'}. Un asesor le contactará para confirmar.`,
      debug_error: error?.message,
    })
  }
}
