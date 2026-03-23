import { NextRequest, NextResponse } from 'next/server'
import { updateFollowUpStatus, createActivity, updateLead, getLeadById } from '@/lib/leads-service'
import { verifyAuth } from '@/lib/auth-helpers'
import { getServiceClient } from '@/lib/supabase'

// PATCH - mark follow-up as sent/completed
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { id } = await params
    const { status } = await request.json()

    // Non-admin: verify ownership of the lead this follow-up belongs to
    if (!auth.isAdmin) {
      const db = getServiceClient()
      const { data: fu } = await db.from('scheduled_follow_ups').select('lead_id').eq('id', id).single()
      if (fu) {
        const lead = await getLeadById(fu.lead_id)
        if (lead.agent_id !== auth.agent.id) {
          return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
        }
      }
    }

    const result = await updateFollowUpStatus(id, status, status === 'sent' ? new Date().toISOString() : undefined)

    // If marked as sent, find next pending follow-up for this lead and update proximo_seguimiento
    if (status === 'sent') {
      const db = getServiceClient()
      const { data: followUp } = await db
        .from('scheduled_follow_ups')
        .select('lead_id, message_template')
        .eq('id', id)
        .single()

      if (followUp) {
        // Log activity
        await createActivity({
          lead_id: followUp.lead_id,
          type: 'seguimiento_auto',
          description: `Seguimiento enviado: "${followUp.message_template}"`,
        })

        // Find next pending
        const { data: nextFollowUp } = await db
          .from('scheduled_follow_ups')
          .select('scheduled_at')
          .eq('lead_id', followUp.lead_id)
          .eq('status', 'pending')
          .order('scheduled_at', { ascending: true })
          .limit(1)

        // Update lead's next follow-up and increment counter
        const updateData: Record<string, unknown> = {}

        if (nextFollowUp && nextFollowUp.length > 0) {
          updateData.proximo_seguimiento = nextFollowUp[0].scheduled_at
        } else {
          updateData.proximo_seguimiento = null
          updateData.secuencia_activa = null
        }

        await db.from('leads').update(updateData).eq('id', followUp.lead_id)

        // Increment seguimientos_enviados manually
        const { data: lead } = await db.from('leads').select('seguimientos_enviados').eq('id', followUp.lead_id).single()
        if (lead) {
          await db.from('leads').update({ seguimientos_enviados: (lead.seguimientos_enviados || 0) + 1 }).eq('id', followUp.lead_id)
        }
      }
    }

    return NextResponse.json({ success: true, followUp: result })
  } catch (error) {
    console.error('Error updating follow-up:', error)
    return NextResponse.json({ error: 'Error updating follow-up' }, { status: 400 })
  }
}
