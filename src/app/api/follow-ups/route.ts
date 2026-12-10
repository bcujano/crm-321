import { NextRequest, NextResponse } from 'next/server'
import { getScheduledFollowUps, updateLead, getLeadById, createActivity } from '@/lib/leads-service'
import { verifyAuth } from '@/lib/auth-helpers'
import { toEcuadorISO, formatEcuador } from '@/lib/dates'
import { clienteDe } from '@/lib/cliente-empresa'

// GET - fetch pending follow-ups
export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || 'pending'
    const followUps = await getScheduledFollowUps({ status }, await clienteDe(auth))
    // Non-admin agents only see follow-ups for their own leads
    const filtered = auth.isAdmin
      ? followUps
      : followUps.filter((fu: any) => {
          const lead = fu.leads
          return lead && lead.agent_id === auth.agent.id
        })
    return NextResponse.json({ success: true, followUps: filtered })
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

    // Non-admin: verify ownership
    if (!auth.isAdmin) {
      const lead = await getLeadById(leadId, await clienteDe(auth))
      if (lead.agent_id !== auth.agent.id) {
        return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
      }
    }

    const db = await clienteDe(auth)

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
    } as any, await clienteDe(auth))

    // Log activity
    await createActivity({
      lead_id: leadId,
      type: 'seguimiento_auto',
      description: `Secuencia cancelada. ${cancelled?.length || 0} seguimientos pendientes cancelados.`,
    }, await clienteDe(auth))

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
    const body = await request.json()
    const { action } = body

    // === MANUAL SEND: create follow-ups for selected leads ===
    if (action === 'send_manual') {
      const { lead_ids, message, scheduled_at } = body
      if (!lead_ids?.length || !message) {
        return NextResponse.json({ error: 'lead_ids and message required' }, { status: 400 })
      }

      const db = await clienteDe(auth)
      const scheduleTime = scheduled_at ? toEcuadorISO(scheduled_at) : new Date().toISOString()
      const isImmediate = !scheduled_at

      const entries = lead_ids.map((lid: string) => ({
        lead_id: lid,
        sequence_id: null,
        scheduled_at: scheduleTime,
        message_template: message,
        message_type: 'whatsapp',
        status: 'pending',
        step_number: 0,
      }))

      const { data, error } = await db.from('scheduled_follow_ups').insert(entries).select()
      if (error) throw error

      // Log activity for each lead
      for (const lid of lead_ids) {
        await createActivity({
          lead_id: lid,
          type: 'seguimiento_auto',
          description: isImmediate
            ? `Mensaje manual enviado: "${message.substring(0, 80)}..."`
            : `Mensaje manual programado para ${formatEcuador(scheduleTime)}: "${message.substring(0, 60)}..."`,
        }, await clienteDe(auth))
      }

      // If immediate, trigger n8n workflow to process now
      if (isImmediate) {
        try {
          const n8nUrl = process.env.N8N_TRIGGER_URL
          if (n8nUrl) {
            await fetch(n8nUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).catch(() => {})
          }
        } catch { /* n8n trigger is best-effort */ }
      }

      return NextResponse.json({ success: true, created: data?.length || 0 }, { status: 201 })
    }

    // === ACTIVATE SEQUENCE (existing logic) ===
    const { lead_id, sequence_id, steps } = body
    // steps = [{ day: 1, message: '...' }, { day: 3, message: '...' }, ...]

    // Non-admin: verify ownership before activating sequence
    if (!auth.isAdmin) {
      const lead = await getLeadById(lead_id, await clienteDe(auth))
      if (lead.agent_id !== auth.agent.id) {
        return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
      }
    }

    const db = await clienteDe(auth)
    const now = new Date()

    // Cancel any existing pending follow-ups for this lead
    await db
      .from('scheduled_follow_ups')
      .update({ status: 'cancelled' })
      .eq('lead_id', lead_id)
      .eq('status', 'pending')

    // Create new scheduled follow-ups
    // C2: se guarda el código de la secuencia (antes iba null y 91 envíos quedaron sin saber de qué secuencia eran).
    const entries = steps.map((step: { day: number; message: string }) => {
      const scheduledDate = new Date(now)
      scheduledDate.setDate(scheduledDate.getDate() + step.day)
      return {
        lead_id,
        sequence_id: sequence_id || null,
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
    } as any, await clienteDe(auth))

    // Log activity
    await createActivity({
      lead_id,
      type: 'seguimiento_auto',
      description: `Secuencia "${sequence_id}" activada con ${steps.length} pasos`,
    }, await clienteDe(auth))

    return NextResponse.json({ success: true, followUps: data }, { status: 201 })
  } catch (error) {
    console.error('Error activating sequence:', error)
    return NextResponse.json({ error: 'Error activating sequence' }, { status: 500 })
  }
}
