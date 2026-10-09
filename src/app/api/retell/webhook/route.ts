import { NextRequest, NextResponse } from 'next/server'
import Retell from 'retell-sdk'
import { createActivity, updateLead, autoActivateSequence, shouldActivateSequence, getLeadById } from '@/lib/leads-service'
import { findLeadByPhone, upsertLeadByPhone } from '@/lib/leads-service'
import { manejarLlamadaGerente } from '@/lib/reuniones'
import { manejarLlamadaAcademy } from '@/lib/academy/voz'

// POST - Retell webhook for call events
export async function POST(request: NextRequest) {
  try {
    // Firma obligatoria y calculada sobre el cuerpo ORIGINAL (antes se aceptaban llamadas sin firma).
    const raw = await request.text()
    const signature = request.headers.get('x-retell-signature') || ''
    const apiKey = process.env.RETELL_API_KEY
    if (!apiKey || !signature || !Retell.verify(raw, apiKey, signature)) {
      console.error('Retell webhook: firma ausente o inválida')
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
    }
    const body = JSON.parse(raw)

    const { event, call } = body

    // Llamadas de los gerentes IA a dirección (registro de reuniones).
    if (call?.metadata?.tipo === 'gerente') {
      await manejarLlamadaGerente(event, call)
      return new NextResponse(null, { status: 204 })
    }
    // Llamadas de Academy (su propio agente de voz): se anotan en la Actividad de la persona y no tocan los leads de INMO.
    if (call?.metadata?.academy_lead_id) {
      await manejarLlamadaAcademy(event, call)
      return new NextResponse(null, { status: 204 })
    }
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

      // Auto-activate sequence after successful outbound call
      // If call was successful → move lead to "contactado" and activate Post Primer Contacto
      if (analysis?.call_successful) {
        try {
          const lead = await getLeadById(leadId)
          const oldStage = lead.stage
          // Only advance to contactado if currently nuevo
          if (oldStage === 'nuevo') {
            await updateLead(leadId, { stage: 'contactado' } as any)
            await autoActivateSequence(leadId, 'contactado')
          }
        } catch (seqErr) {
          console.error('[Retell Webhook] Error auto-activating sequence:', seqErr)
        }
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
// HELPER: Translate English summary to Spanish
// =============================================
function translateSummaryToSpanish(summary: string): string {
  // Retell's analysis often returns in English — translate common patterns
  const replacements: [RegExp, string][] = [
    [/\bThe agent\b/gi, 'El agente'],
    [/\bthe agent\b/gi, 'el agente'],
    [/\bThe user\b/gi, 'El usuario'],
    [/\bthe user\b/gi, 'el usuario'],
    [/\bThe call\b/gi, 'La llamada'],
    [/\bthe call\b/gi, 'la llamada'],
    [/\bscheduled\b/gi, 'agendó'],
    [/\ban appointment\b/gi, 'una cita'],
    [/\bappointment\b/gi, 'cita'],
    [/\bmeeting\b/gi, 'reunión'],
    [/\bat the office\b/gi, 'en la oficina'],
    [/\bhouse\b/gi, 'casa'],
    [/\bconstruction\b/gi, 'construcción'],
    [/\bbudget\b/gi, 'presupuesto'],
    [/\bquote\b/gi, 'cotización'],
    [/\bpreliminary quote\b/gi, 'cotización preliminar'],
    [/\bvia WhatsApp\b/gi, 'por WhatsApp'],
    [/\bexpressed interest\b/gi, 'expresó interés'],
    [/\binterested in\b/gi, 'interesado en'],
    [/\bbuilding\b/gi, 'construir'],
    [/\bluxury\b/gi, 'lujo'],
    [/\bhigh-end\b/gi, 'alta gama'],
    [/\bsquare meters\b/gi, 'metros cuadrados'],
    [/\bno meaningful dialogue\b/gi, 'sin diálogo significativo'],
    [/\bincoherent\b/gi, 'incoherente'],
    [/\bunrelated speech\b/gi, 'conversación no relacionada'],
    [/\bno progress\b/gi, 'sin avance'],
    [/\bended without\b/gi, 'terminó sin'],
    [/\brepeatedly attempted\b/gi, 'intentó repetidamente'],
    [/\bengage\b/gi, 'contactar'],
    [/\bsuccessful\b/gi, 'exitosa'],
    [/\bunsuccessful\b/gi, 'no exitosa'],
    [/\bpositive\b/gi, 'positivo'],
    [/\bnegative\b/gi, 'negativo'],
    [/\bneutral\b/gi, 'neutral'],
    [/\boffered to\b/gi, 'ofreció'],
    [/\breschedule\b/gi, 'reagendar'],
    [/\bfollow-up\b/gi, 'seguimiento'],
    [/\bprice range\b/gi, 'rango de precios'],
    [/\bper square meter\b/gi, 'por metro cuadrado'],
    [/\bconfirmed\b/gi, 'confirmó'],
    [/\bagreed\b/gi, 'acordó'],
    [/\bprovided\b/gi, 'proporcionó'],
    [/\brequested\b/gi, 'solicitó'],
    [/\bresponded with\b/gi, 'respondió con'],
    [/\bmostly\b/gi, 'mayormente'],
    [/\bbut\b/gi, 'pero'],
    [/\band\b/gi, 'y'],
    [/\babout\b/gi, 'sobre'],
    [/\bwith\b/gi, 'con'],
    [/\bfor\b/gi, 'para'],
    [/\bin\b/gi, 'en'],
  ]

  let translated = summary
  for (const [pattern, replacement] of replacements) {
    translated = translated.replace(pattern, replacement)
  }
  return translated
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

    // Translate summary if it appears to be in English
    const isEnglish = /\b(the agent|the user|the call|appointment|scheduled|building|interested)\b/i.test(summary)
    const translatedSummary = isEnglish ? translateSummaryToSpanish(summary) : summary

    const newNote = `\n[Llamada IA ${direction} - ${fecha} ${hora}]\n${translatedSummary}`
    const updatedNotes = ((lead.notas || '') + newNote).substring(0, 5000)
    await updateLead(leadId, { notas: updatedNotes } as any)
  } catch (err) {
    console.error('[Retell Webhook] Error appending call summary to notes:', err)
  }
}
