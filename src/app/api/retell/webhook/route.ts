import { NextRequest, NextResponse } from 'next/server'
import Retell from 'retell-sdk'
import { createActivity, updateLead } from '@/lib/leads-service'
import { findLeadByPhone, upsertLeadByPhone } from '@/lib/leads-service'

// POST - Retell webhook for call events
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const signature = request.headers.get('x-retell-signature') || ''
    const apiKey = process.env.RETELL_API_KEY

    // Verify webhook signature
    if (apiKey && signature) {
      const isValid = Retell.verify(JSON.stringify(body), apiKey, signature)
      if (!isValid) {
        console.error('Invalid Retell webhook signature')
        return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
      }
    }

    const { event, call } = body
    const isOutbound = !!call?.metadata?.crm_lead_id
    const isInbound = !isOutbound && call?.direction === 'inbound'

    // === OUTBOUND CALLS (CRM-initiated) ===
    if (isOutbound) {
      const leadId = call.metadata.crm_lead_id as string
      await handleOutboundEvent(event, call, leadId)
      return new NextResponse(null, { status: 204 })
    }

    // === INBOUND CALLS (lead calls us) ===
    if (isInbound) {
      await handleInboundEvent(event, call)
      return new NextResponse(null, { status: 204 })
    }

    // Unknown call type, ignore
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    console.error('Error processing Retell webhook:', error)
    return NextResponse.json({ error: 'Webhook processing error' }, { status: 500 })
  }
}

// =============================================
// OUTBOUND: CRM initiated calls
// =============================================
async function handleOutboundEvent(event: string, call: any, leadId: string) {
  switch (event) {
    case 'call_started': {
      await createActivity({
        lead_id: leadId,
        type: 'llamada_ia',
        description: 'Llamada IA saliente conectada',
        metadata: { retell_call_id: call.call_id, direction: 'outbound' },
      })
      break
    }

    case 'call_ended': {
      const durationSecs = call.duration_ms ? Math.round(call.duration_ms / 1000) : 0
      const minutes = Math.floor(durationSecs / 60)
      const seconds = durationSecs % 60

      await createActivity({
        lead_id: leadId,
        type: 'llamada_ia',
        description: `Llamada IA saliente finalizada. Duración: ${minutes}m ${seconds}s. Motivo: ${call.disconnection_reason || 'desconocido'}`,
        metadata: {
          retell_call_id: call.call_id,
          direction: 'outbound',
          duration_ms: call.duration_ms,
          disconnection_reason: call.disconnection_reason,
          transcript: call.transcript?.substring(0, 2000),
          recording_url: call.recording_url,
        },
      })

      await updateLead(leadId, {
        ultimo_contacto: new Date().toISOString(),
      } as any)
      break
    }

    case 'call_analyzed': {
      const analysis = call.call_analysis
      let description = 'Análisis de llamada IA saliente completado.'

      if (analysis) {
        const parts: string[] = []
        if (analysis.call_summary) parts.push(`Resumen: ${analysis.call_summary}`)
        if (analysis.user_sentiment) parts.push(`Sentimiento: ${analysis.user_sentiment}`)
        if (analysis.call_successful !== undefined) parts.push(`Exitosa: ${analysis.call_successful ? 'Sí' : 'No'}`)
        description = parts.join(' | ') || description
      }

      await createActivity({
        lead_id: leadId,
        type: 'llamada_ia',
        description: description.substring(0, 1000),
        metadata: {
          retell_call_id: call.call_id,
          direction: 'outbound',
          call_analysis: analysis,
          recording_url: call.recording_url,
          transcript: call.transcript?.substring(0, 3000),
        },
      })

      // Append call summary to lead notes
      if (analysis?.call_summary) {
        await appendCallSummaryToNotes(leadId, analysis.call_summary, 'saliente')
      }
      break
    }
  }
}

// =============================================
// INBOUND: Lead calls our number
// =============================================
async function handleInboundEvent(event: string, call: any) {
  // Extract caller phone number
  const callerPhone = call.from_number || call.caller_number || ''

  switch (event) {
    case 'call_started': {
      console.log(`[Retell Inbound] Call started from ${callerPhone}`)
      break
    }

    case 'call_ended': {
      const durationSecs = call.duration_ms ? Math.round(call.duration_ms / 1000) : 0
      const minutes = Math.floor(durationSecs / 60)
      const seconds = durationSecs % 60

      // Try to find existing lead by phone
      const cleanPhone = callerPhone.replace(/[^\d]/g, '')
      const existingLead = cleanPhone ? await findLeadByPhone(cleanPhone) : null

      if (existingLead) {
        // Known lead — log activity on their record
        await createActivity({
          lead_id: existingLead.id,
          type: 'llamada_ia',
          description: `Llamada ENTRANTE recibida. Duración: ${minutes}m ${seconds}s.`,
          metadata: {
            retell_call_id: call.call_id,
            direction: 'inbound',
            from_number: callerPhone,
            duration_ms: call.duration_ms,
            disconnection_reason: call.disconnection_reason,
            transcript: call.transcript?.substring(0, 2000),
            recording_url: call.recording_url,
          },
        })

        await updateLead(existingLead.id, {
          ultimo_contacto: new Date().toISOString(),
        } as any)
      } else if (cleanPhone) {
        // Unknown caller — create new lead automatically
        const { lead } = await upsertLeadByPhone({
          nombre: `Llamada entrante ${callerPhone}`,
          telefono: cleanPhone,
          source: 'otro',
          stage: 'nuevo',
          temperature: 'tibio',
          notas: `Lead generado automáticamente por llamada entrante al número Retell. Duración: ${minutes}m ${seconds}s.`,
        })

        await createActivity({
          lead_id: lead.id,
          type: 'llamada_ia',
          description: `Llamada ENTRANTE recibida (nuevo lead). Duración: ${minutes}m ${seconds}s.`,
          metadata: {
            retell_call_id: call.call_id,
            direction: 'inbound',
            from_number: callerPhone,
            duration_ms: call.duration_ms,
            disconnection_reason: call.disconnection_reason,
            transcript: call.transcript?.substring(0, 2000),
            recording_url: call.recording_url,
          },
        })
      }
      break
    }

    case 'call_analyzed': {
      const analysis = call.call_analysis
      const cleanPhone = callerPhone.replace(/[^\d]/g, '')
      const existingLead = cleanPhone ? await findLeadByPhone(cleanPhone) : null

      if (existingLead) {
        let description = 'Análisis de llamada ENTRANTE completado.'

        if (analysis) {
          const parts: string[] = []
          if (analysis.call_summary) parts.push(`Resumen: ${analysis.call_summary}`)
          if (analysis.user_sentiment) parts.push(`Sentimiento: ${analysis.user_sentiment}`)
          if (analysis.call_successful !== undefined) parts.push(`Exitosa: ${analysis.call_successful ? 'Sí' : 'No'}`)
          description = parts.join(' | ') || description
        }

        await createActivity({
          lead_id: existingLead.id,
          type: 'llamada_ia',
          description: description.substring(0, 1000),
          metadata: {
            retell_call_id: call.call_id,
            direction: 'inbound',
            call_analysis: analysis,
            recording_url: call.recording_url,
            transcript: call.transcript?.substring(0, 3000),
          },
        })

        // Append call summary to lead notes
        if (analysis?.call_summary) {
          await appendCallSummaryToNotes(existingLead.id, analysis.call_summary, 'entrante')
        }

        // Auto-update lead info from call analysis
        if (analysis?.custom_analysis_data) {
          const data = analysis.custom_analysis_data
          const updates: Record<string, unknown> = {}
          if (data.nombre && existingLead.nombre.startsWith('Llamada entrante')) {
            updates.nombre = data.nombre
          }
          if (data.servicio) updates.servicio_detalle = data.servicio
          if (Object.keys(updates).length > 0) {
            await updateLead(existingLead.id, updates as any)
          }
        }
      }
      break
    }
  }
}

// =============================================
// HELPER: Append call summary to lead notes
// =============================================
async function appendCallSummaryToNotes(leadId: string, summary: string, direction: string) {
  try {
    const { getLeadById } = await import('@/lib/leads-service')
    const lead = await getLeadById(leadId)
    const fecha = new Date().toLocaleDateString('es-EC', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/Guayaquil' })
    const hora = new Date().toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Guayaquil' })
    const newNote = `\n[Llamada IA ${direction} - ${fecha} ${hora}]\n${summary}`
    const updatedNotes = ((lead.notas || '') + newNote).substring(0, 5000)
    await updateLead(leadId, { notas: updatedNotes } as any)
  } catch (err) {
    console.error('[Retell Webhook] Error appending call summary to notes:', err)
  }
}
