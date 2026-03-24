import { NextRequest, NextResponse } from 'next/server'
import { updateCita, deleteCita } from '@/lib/leads-service'
import { deleteCalendarEvent } from '@/lib/google-calendar'
import { verifyAuth } from '@/lib/auth-helpers'

// PATCH - Update cita status
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { id } = await params
    const updates = await request.json()

    const cita = await updateCita(id, updates)
    return NextResponse.json({ cita })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// DELETE - Cancel cita + remove Google Calendar event
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { id } = await params

    // First try to get the cita to check for Google Calendar event
    const { getServiceClient } = await import('@/lib/supabase')
    const { data: cita } = await getServiceClient().from('citas').select('google_event_id').eq('id', id).single()

    // Delete from Google Calendar if event exists
    if (cita?.google_event_id) {
      try {
        await deleteCalendarEvent(cita.google_event_id)
      } catch (calErr) {
        console.error('Error deleting Google Calendar event:', calErr)
      }
    }

    await deleteCita(id)
    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
