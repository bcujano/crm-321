import { NextRequest, NextResponse } from 'next/server'
import Retell from 'retell-sdk'
import { createActivity, updateLead } from '@/lib/leads-service'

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

    if (!call?.metadata?.crm_lead_id) {
      // Not a CRM-initiated call, ignore
      return new NextResponse(null, { status: 204 })
    }

    const leadId = call.metadata.crm_lead_id as string

    switch (event) {
      case 'call_started': {
        await createActivity({
          lead_id: leadId,
          type: 'llamada_ia',
          description: 'Llamada IA conectada',
          metadata: { retell_call_id: call.call_id },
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
          description: `Llamada IA finalizada. Duración: ${minutes}m ${seconds}s. Motivo: ${call.disconnection_reason || 'desconocido'}`,
          metadata: {
            retell_call_id: call.call_id,
            duration_ms: call.duration_ms,
            disconnection_reason: call.disconnection_reason,
            transcript: call.transcript?.substring(0, 2000),
            recording_url: call.recording_url,
          },
        })

        // Update lead's ultimo_contacto
        await updateLead(leadId, {
          ultimo_contacto: new Date().toISOString(),
        } as any)
        break
      }

      case 'call_analyzed': {
        const analysis = call.call_analysis
        let description = 'Análisis de llamada IA completado.'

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
            call_analysis: analysis,
            recording_url: call.recording_url,
            transcript: call.transcript?.substring(0, 3000),
          },
        })
        break
      }
    }

    return new NextResponse(null, { status: 204 })
  } catch (error) {
    console.error('Error processing Retell webhook:', error)
    return NextResponse.json({ error: 'Webhook processing error' }, { status: 500 })
  }
}
