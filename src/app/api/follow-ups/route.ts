import { NextRequest, NextResponse } from 'next/server'
import { getScheduledFollowUps, updateLead, getLeadById, createActivity } from '@/lib/leads-service'
import { verifyAuth } from '@/lib/auth-helpers'
import { getServiceClient } from '@/lib/supabase'

// GET - fetch pending follow-ups
export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || 'pending'
    const followUps = await getScheduledFollowUps({ status })
    return NextResponse.json({ success: true, followUps })
  } catch (error) {
    console.error('Error fetching follow-ups:', error)
    return NextResponse.json({ error: 'Error fetching follow-ups' }, { status: 500 })
  }
}

// DELETE - remove a lead from its sequence
export async function DELETE(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { searchParams } = new URL(request.url)
    const leadId = searchParams.get('lead_id')
    if (!leadId) return NextResponse.json({ error: 'lead_id required' }, { status: 400 })

    const db = getServiceClient()

    // Cancel all pending follow-ups for this lead
    const { data: cancelled } = await db
      .from('scheduled_follow_ups')
      .update({ status: 'cancelled' })
      .eq('lead_id', leadId)
      .eq('status', 'pending')
      .select('id')

    // Clear sequence and next follow-up from lead
    await updateLead(leadId, {
      secuencia_activa: null,
      proximo_seguimiento: null,
    } as any)

    // Log activity
    await createActivity({
      lead_id: leadId,
      type: 'seguimiento_auto',
      description: `Secuencia cancelada. ${cancelled?.length || 0} seguimientos pendientes cancelados.`,
    })

    return NextResponse.json({ success: true, cancelled: cancelled?.length || 0 })
  } catch (error) {
    console.error('Error removing from sequence:', error)
    return NextResponse.json({ error: 'Error removing from sequence' }, { status: 500 })
  }
}

// POST - activate a sequence on a lead
export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { lead_id, sequence_id, steps } = await request.json()
    // steps = [{ day: 1, message: '...' }, { day: 3, message: '...' }, ...]

    const db = getServiceClient()
    const now = new Date()

    // Cancel any existing pending follow-ups for this lead
    await db
      .from('scheduled_follow_ups')
      .update({ status: 'cancelled' })
      .eq('lead_id', lead_id)
      .eq('status', 'pending')

    // Create new scheduled follow-ups
    // sequence_id column is UUID FK to follow_up_sequences table,
    // but we use hardcoded sequences, so pass null
    const entries = steps.map((step: { day: number; message: string }) => {
      const scheduledDate = new Date(now)
      scheduledDate.setDate(scheduledDate.getDate() + step.day)
      return {
        lead_id,
        sequence_id: null,
        scheduled_at: scheduledDate.toISOString(),
        message_template: step.message,
        message_type: 'whatsapp',
        status: 'pending',
      }
    })

    const { data, error } = await db.from('scheduled_follow_ups').insert(entries).select()
    if (error) throw error

    // Update lead with active sequence and next follow-up
    const firstStep = entries[0]
    await updateLead(lead_id, {
      secuencia_activa: sequence_id,
      proximo_seguimiento: firstStep.scheduled_at,
    } as any)

    // Log activity
    await createActivity({
      lead_id,
      type: 'seguimiento_auto',
      description: `Secuencia "${sequence_id}" activada con ${steps.length} pasos`,
    })

    return NextResponse.json({ success: true, followUps: data }, { status: 201 })
  } catch (error) {
    console.error('Error activating sequence:', error)
    return NextResponse.json({ error: 'Error activating sequence' }, { status: 500 })
  }
}
