import { NextRequest, NextResponse } from 'next/server'
import { createLead, updateLead, createActivity, getLeads, upsertLeadByPhone, sanitizeBudget, detectServiceType, autoActivateSequence, shouldActivateSequence, getLeadById } from '@/lib/leads-service'
import { getServiceClient } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  const secret = request.headers.get('x-webhook-secret')
  if (secret !== process.env.N8N_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { action, data } = body

    switch (action) {
      case 'new_lead': {
        // Smart upsert: if phone exists, update instead of creating duplicate
        if (data.telefono) {
          // Extract activity description before upserting (not a lead column)
          const activityDesc = data.activity_description
          delete data.activity_description

          // Strip fields that don't exist in the leads table
          delete data.agente_asignado

          // Normalize ultimo_contacto to ISO format if present
          if (data.ultimo_contacto && typeof data.ultimo_contacto === 'string' && data.ultimo_contacto.includes('/')) {
            try {
              const [datePart, timePart] = data.ultimo_contacto.split(' - ')
              const [y, m, d] = datePart.split('/')
              data.ultimo_contacto = new Date(`${y}-${m}-${d}T${timePart || '00:00'}:00-05:00`).toISOString()
            } catch { data.ultimo_contacto = new Date().toISOString() }
          }

          const { lead, isNew } = await upsertLeadByPhone(data)

          // Auto-log activity if description provided
          if (activityDesc) {
            await createActivity({
              lead_id: lead.id,
              type: 'mensaje',
              description: String(activityDesc),
            })
          }

          return NextResponse.json({
            success: true,
            message: isNew ? 'Lead registrado' : 'Lead actualizado',
            lead_id: lead.id,
            is_new: isNew,
          })
        }
        // No phone — sanitize and create
        if (data.presupuesto_estimado !== undefined) {
          data.presupuesto_estimado = sanitizeBudget(data.presupuesto_estimado)
        }
        if (data.servicio_detalle) {
          data.service_type = detectServiceType(data.servicio_detalle)
        }
        const lead = await createLead(data)
        return NextResponse.json({ success: true, message: 'Lead registrado', lead_id: lead.id })
      }

      case 'update_lead': {
        const { id, ...updates } = data
        if (updates.presupuesto_estimado !== undefined) {
          updates.presupuesto_estimado = sanitizeBudget(updates.presupuesto_estimado)
        }
        // Check for stage change before update
        let oldStage: string | null = null
        if (updates.stage) {
          const oldLead = await getLeadById(id)
          oldStage = oldLead.stage
        }
        const lead = await updateLead(id, updates)
        // Auto-activate sequence on stage change
        if (updates.stage && oldStage && shouldActivateSequence(oldStage, updates.stage)) {
          await autoActivateSequence(id, updates.stage)
        }
        return NextResponse.json({ success: true, message: 'Lead actualizado', lead })
      }

      case 'log_activity': {
        const activity = await createActivity(data)
        return NextResponse.json({ success: true, message: 'Actividad registrada', activity_id: activity.id })
      }

      case 'follow_up_sent': {
        const { lead_id, ...activityData } = data
        await createActivity({
          lead_id,
          type: 'seguimiento_auto',
          description: activityData.message || 'Seguimiento automático enviado',
          metadata: activityData,
        })
        await updateLead(lead_id, {
          ultimo_contacto: new Date().toISOString(),
          seguimientos_enviados: data.seguimientos_enviados,
        })
        return NextResponse.json({ success: true, message: 'Seguimiento registrado' })
      }

      case 'mark_follow_up_done': {
        const { follow_up_id, status: followUpStatus } = data
        if (!follow_up_id || !followUpStatus) {
          return NextResponse.json({ error: 'follow_up_id and status are required' }, { status: 400 })
        }

        const supabase = getServiceClient()

        // Update the follow-up record
        const { data: followUp, error: updateError } = await supabase
          .from('scheduled_follow_ups')
          .update({
            status: followUpStatus,
            completed_at: new Date().toISOString(),
          })
          .eq('id', follow_up_id)
          .select('*, leads(id, nombre, seguimientos_enviados)')
          .single()

        if (updateError) {
          console.error('Error updating follow-up:', updateError)
          return NextResponse.json({ error: 'Failed to update follow-up' }, { status: 500 })
        }

        const leadId = followUp.lead_id
        const currentCount = followUp.leads?.seguimientos_enviados ?? 0

        // Log activity on the lead
        await createActivity({
          lead_id: leadId,
          type: 'seguimiento_auto',
          description: followUpStatus === 'sent'
            ? `Seguimiento automático enviado (paso ${followUp.step_number})`
            : `Seguimiento automático falló (paso ${followUp.step_number})`,
          metadata: {
            follow_up_id,
            sequence_id: followUp.sequence_id,
            step_number: followUp.step_number,
            status: followUpStatus,
          },
        })

        // Update lead.ultimo_contacto and increment seguimientos_enviados
        const leadUpdates: Record<string, unknown> = {
          ultimo_contacto: new Date().toISOString(),
          seguimientos_enviados: currentCount + 1,
        }

        // Find the next pending follow-up for this lead
        const { data: nextFollowUp } = await supabase
          .from('scheduled_follow_ups')
          .select('scheduled_at')
          .eq('lead_id', leadId)
          .eq('status', 'pending')
          .order('scheduled_at', { ascending: true })
          .limit(1)
          .single()

        leadUpdates.proximo_seguimiento = nextFollowUp?.scheduled_at ?? null

        await updateLead(leadId, leadUpdates)

        return NextResponse.json({
          success: true,
          message: 'Follow-up marked as ' + followUpStatus,
          next_follow_up: nextFollowUp?.scheduled_at ?? null,
        })
      }

      default:
        return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 })
    }
  } catch (error) {
    console.error('Webhook error:', error)
    return NextResponse.json({ error: 'Webhook processing error' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  const secret = request.headers.get('x-webhook-secret')
  if (secret !== process.env.N8N_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const type = searchParams.get('type')

  try {
    switch (type) {
      case 'pending_follow_ups': {
        const leads = await getLeads()
        const now = new Date()
        const pending = leads.filter(
          (l) => l.proximo_seguimiento && new Date(l.proximo_seguimiento) <= now && !l.stage.startsWith('cerrado')
        )
        return NextResponse.json({ success: true, follow_ups: pending })
      }

      case 'hot_leads': {
        const leads = await getLeads({ temperature: 'caliente' })
        const active = leads.filter((l) => !l.stage.startsWith('cerrado'))
        return NextResponse.json({ success: true, leads: active })
      }

      case 'due_follow_ups': {
        const supabase = getServiceClient()
        const now = new Date().toISOString()

        const { data: dueFollowUps, error: queryError } = await supabase
          .from('scheduled_follow_ups')
          .select(`
            id,
            lead_id,
            sequence_id,
            message_template,
            scheduled_at,
            step_number,
            leads (
              nombre,
              telefono,
              stage,
              temperature,
              ultimo_contacto,
              servicio_detalle,
              service_type,
              presupuesto_estimado,
              notas,
              cotizacion_numero,
              cotizacion_monto,
              source,
              ubicacion_proyecto,
              metros_cuadrados
            )
          `)
          .eq('status', 'pending')
          .lte('scheduled_at', now)
          .order('scheduled_at', { ascending: true })

        if (queryError) {
          console.error('Error querying due follow-ups:', queryError)
          return NextResponse.json({ error: 'Failed to query follow-ups' }, { status: 500 })
        }

        const followUps = (dueFollowUps ?? []).map((fu: Record<string, unknown>) => {
          const lead = fu.leads as Record<string, unknown> | null
          return {
            id: fu.id,
            lead_id: fu.lead_id,
            lead_name: lead?.nombre ?? 'Sin nombre',
            lead_phone: lead?.telefono ?? '',
            lead_stage: lead?.stage ?? '',
            lead_temperature: lead?.temperature ?? '',
            sequence_id: fu.sequence_id,
            message_template: fu.message_template,
            scheduled_at: fu.scheduled_at,
            step_number: fu.step_number,
            // Datos extra para agentes IA
            lead_ultimo_contacto: lead?.ultimo_contacto ?? null,
            lead_servicio: lead?.servicio_detalle ?? '',
            lead_service_type: lead?.service_type ?? 'otro',
            lead_presupuesto: lead?.presupuesto_estimado ?? null,
            lead_notas: lead?.notas ?? '',
            lead_cotizacion_numero: lead?.cotizacion_numero ?? null,
            lead_cotizacion_monto: lead?.cotizacion_monto ?? null,
            lead_source: lead?.source ?? '',
            lead_ubicacion: lead?.ubicacion_proyecto ?? '',
            lead_metros: lead?.metros_cuadrados ?? null,
          }
        })

        return NextResponse.json({ success: true, follow_ups: followUps })
      }

      default:
        return NextResponse.json({ error: 'Specify type parameter' }, { status: 400 })
    }
  } catch (error) {
    console.error('Webhook GET error:', error)
    return NextResponse.json({ error: 'Error fetching data' }, { status: 500 })
  }
}
