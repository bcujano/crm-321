import { NextRequest, NextResponse } from 'next/server'
import { createLead, updateLead, createActivity, getLeads, upsertLeadByPhone, sanitizeBudget, detectServiceType } from '@/lib/leads-service'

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
        const lead = await updateLead(id, updates)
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

      default:
        return NextResponse.json({ error: 'Specify type parameter' }, { status: 400 })
    }
  } catch (error) {
    console.error('Webhook GET error:', error)
    return NextResponse.json({ error: 'Error fetching data' }, { status: 500 })
  }
}
