import { NextRequest, NextResponse } from 'next/server'
import Retell from 'retell-sdk'
import { getLeadById, getActivities, createActivity } from '@/lib/leads-service'
import { verifyAuth } from '@/lib/auth-helpers'

const STAGE_LABELS: Record<string, string> = {
  nuevo: 'Lead nuevo, primer contacto',
  contactado: 'Ya se contactó una vez, necesita seguimiento',
  calificado: 'Lead calificado, tiene interés real',
  cotizado: 'Se envió cotización, necesita cierre',
  videollamada: 'Post videollamada, en negociación activa',
  negociacion: 'En negociación avanzada',
  cerrado_ganado: 'Cliente ganado',
  cerrado_perdido: 'Lead perdido',
}

const TEMP_LABELS: Record<string, string> = {
  frio: 'bajo interés, ser persuasivo',
  tibio: 'interés moderado, reforzar valor',
  caliente: 'alto interés, ir directo al cierre',
}

const SERVICE_LABELS: Record<string, string> = {
  construccion_convencional: 'Construcción Convencional',
  cargotectura: 'Cargotectura / Containers',
  remodelacion: 'Remodelación',
  diseno_arquitectonico: 'Diseño Arquitectónico',
  corretaje_venta: 'Corretaje - Venta',
  corretaje_arriendo: 'Corretaje - Arriendo',
  administracion_inmueble: 'Administración de Inmueble',
  avaluo: 'Avalúo',
  inspeccion: 'Inspección',
  consultoria: 'Consultoría',
  otro: 'Otro',
}

function buildCallObjective(stage: string, temperature: string): string {
  switch (stage) {
    case 'nuevo':
      return 'Presentar 321 Soluciones Inmobiliarias, entender necesidades, agendar reunión o videollamada'
    case 'contactado':
      return 'Dar seguimiento al primer contacto, resolver dudas, avanzar a calificación'
    case 'calificado':
      return 'Confirmar necesidades, ofrecer cotización personalizada, agendar videollamada'
    case 'cotizado':
      return temperature === 'caliente'
        ? 'Cerrar la venta, resolver objeciones finales, confirmar presupuesto y plazos'
        : 'Dar seguimiento a la cotización enviada, resolver dudas, negociar condiciones'
    case 'videollamada':
      return 'Seguimiento post videollamada, resolver dudas finales, avanzar a negociación'
    case 'negociacion':
      return 'Negociar condiciones finales, cerrar acuerdo, definir siguiente paso concreto'
    default:
      return 'Dar seguimiento cordial, entender estado actual del interés'
  }
}

// Countries NOT supported by Retell natively — route via Twilio direct + Retell SIP
const TWILIO_DIRECT_PREFIXES = ['+593'] // Ecuador

function needsTwilioDirect(phone: string): boolean {
  return TWILIO_DIRECT_PREFIXES.some((prefix) => phone.startsWith(prefix))
}

// POST - Create outbound call
export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { lead_id } = await request.json()
    if (!lead_id) return NextResponse.json({ error: 'lead_id requerido' }, { status: 400 })

    // Verify ownership
    if (!auth.isAdmin) {
      const lead = await getLeadById(lead_id)
      if (lead.agent_id !== auth.agent.id) {
        return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
      }
    }

    const lead = await getLeadById(lead_id)
    if (!lead.telefono) {
      return NextResponse.json({ error: 'Lead sin teléfono' }, { status: 400 })
    }

    // Get recent activities for context
    const activities = await getActivities(lead_id)
    const recentHistory = activities
      .slice(0, 5)
      .map((a) => `[${a.type}] ${a.description || ''}`)
      .join(' | ')

    // Format phone to E.164
    let phone = lead.telefono.replace(/[^\d+]/g, '')
    if (phone.startsWith('+593')) {
      // Already correct
    } else if (phone.startsWith('593')) {
      phone = `+${phone}`
    } else if (phone.startsWith('0') && phone.length === 10) {
      phone = `+593${phone.substring(1)}`
    } else if (!phone.startsWith('+')) {
      phone = `+593${phone}`
    }

    const apiKey = process.env.RETELL_API_KEY
    const agentId = process.env.RETELL_AGENT_ID
    const fromNumber = process.env.RETELL_FROM_NUMBER

    if (!apiKey || !agentId || !fromNumber) {
      return NextResponse.json({
        error: 'Retell AI no configurado. Configura RETELL_API_KEY, RETELL_AGENT_ID y RETELL_FROM_NUMBER en Vercel.',
      }, { status: 500 })
    }

    const client = new Retell({ apiKey })
    const objective = buildCallObjective(lead.stage, lead.temperature)

    const dynamicVars = {
      lead_name: lead.nombre,
      lead_service: SERVICE_LABELS[lead.service_type] || lead.service_type,
      lead_service_detail: lead.servicio_detalle || 'No especificado',
      lead_stage: STAGE_LABELS[lead.stage] || lead.stage,
      lead_temperature: TEMP_LABELS[lead.temperature] || lead.temperature,
      lead_budget: lead.presupuesto_estimado ? `$${lead.presupuesto_estimado.toLocaleString()}` : 'No definido',
      lead_location: lead.ubicacion_proyecto || 'No definida',
      lead_area: lead.metros_cuadrados ? `${lead.metros_cuadrados} m²` : 'No definido',
      lead_urgency: lead.urgencia_score > 7 ? 'ALTA' : lead.urgencia_score > 4 ? 'MEDIA' : 'BAJA',
      lead_need: lead.necesidad_score > 7 ? 'ALTA' : lead.necesidad_score > 4 ? 'MEDIA' : 'BAJA',
      lead_notes: (lead.notas || '').substring(0, 500),
      recent_history: recentHistory.substring(0, 500),
      call_objective: objective,
      has_quote: lead.cotizacion_numero ? `Sí, cotización ${lead.cotizacion_numero} por $${lead.cotizacion_monto?.toLocaleString() || '0'}` : 'No',
      agent_name: auth.agent.nombre,
      current_date: new Date().toLocaleDateString('es-EC', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Guayaquil' }),
    }

    const metadata = {
      crm_lead_id: lead_id,
      crm_agent_id: auth.agent.id,
      crm_agent_name: auth.agent.nombre,
    }

    // ================================================================
    // ROUTE A: Ecuador (and other unsupported countries)
    // Uses Twilio direct PSTN + Retell register-phone-call via SIP
    // ================================================================
    if (needsTwilioDirect(phone)) {
      const twilioSid = process.env.TWILIO_ACCOUNT_SID
      const twilioToken = process.env.TWILIO_AUTH_TOKEN
      const twilioFrom = process.env.TWILIO_FROM_NUMBER || '+18582983992'

      if (!twilioSid || !twilioToken) {
        return NextResponse.json({
          error: 'Twilio no configurado para llamadas Ecuador. Configura TWILIO_ACCOUNT_SID y TWILIO_AUTH_TOKEN en Vercel.',
        }, { status: 500 })
      }

      console.log(`[CALL-DIAG] Lead: ${lead_id} | DB phone: "${lead.telefono}" | Normalized: "${phone}" | From: ${twilioFrom}`)

      // Step 1: Register the call with Retell (creates agent session)
      const registeredCall = await client.call.registerPhoneCall({
        agent_id: agentId,
        from_number: twilioFrom,
        to_number: phone,
        direction: 'outbound',
        retell_llm_dynamic_variables: dynamicVars,
        metadata,
      })

      console.log(`[CALL-DIAG] Retell registered: call_id=${registeredCall.call_id}`)

      // Step 2: Build SIP URI to connect Twilio audio → Retell agent
      const sipUri = `sip:${registeredCall.call_id}@5t4n6j0wnrl.sip.livekit.cloud;transport=tcp`

      // Step 3: Create Twilio outbound call with inline TwiML
      // When Ecuador phone answers → Twilio dials Retell SIP → agent connects
      const twiml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<Response>',
        '  <Dial timeout="30" answerOnBridge="false">',
        `    <Sip>${sipUri}</Sip>`,
        '  </Dial>',
        '  <Say language="es-MX">La conexión con el agente falló. Intente nuevamente.</Say>',
        '</Response>',
      ].join('\n')

      console.log(`[CALL-DIAG] Twilio To=${phone} | SIP=${sipUri}`)

      const twilioRes = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Calls.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64')}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            To: phone,
            From: twilioFrom,
            Twiml: twiml,
          }),
        }
      )

      if (!twilioRes.ok) {
        const twilioError = await twilioRes.json().catch(() => ({}))
        console.error(`[CALL-DIAG] Twilio FAILED: status=${twilioRes.status}`, JSON.stringify(twilioError))
        throw new Error(
          (twilioError as any)?.message || `Twilio error: ${twilioRes.status}`
        )
      }

      const twilioCall = await twilioRes.json()
      console.log(`[CALL-DIAG] Twilio OK: sid=${(twilioCall as any)?.sid} status=${(twilioCall as any)?.status}`)

      // Step 4: Log activity
      await createActivity({
        lead_id,
        type: 'llamada_ia',
        description: `Llamada IA iniciada (Ecuador directo). Objetivo: ${objective}`,
        metadata: {
          retell_call_id: registeredCall.call_id,
          twilio_call_sid: (twilioCall as any)?.sid,
          to_number: phone,
          agent_name: auth.agent.nombre,
          route: 'twilio_direct',
        },
      })

      return NextResponse.json({
        success: true,
        call_id: registeredCall.call_id,
        twilio_sid: (twilioCall as any)?.sid,
        status: 'initiated',
        route: 'twilio_direct',
      })
    }

    // ================================================================
    // ROUTE B: Standard Retell (USA and supported countries)
    // ================================================================
    const call = await client.call.createPhoneCall({
      from_number: fromNumber,
      to_number: phone,
      override_agent_id: agentId,
      retell_llm_dynamic_variables: dynamicVars,
      metadata,
    })

    // Log activity
    await createActivity({
      lead_id,
      type: 'llamada_ia',
      description: `Llamada IA iniciada (Retell). Objetivo: ${objective}`,
      metadata: {
        retell_call_id: call.call_id,
        to_number: phone,
        agent_name: auth.agent.nombre,
        route: 'retell_standard',
      },
    })

    return NextResponse.json({
      success: true,
      call_id: call.call_id,
      status: call.call_status,
      route: 'retell_standard',
    })
  } catch (error: any) {
    console.error('Error creating Retell call:', error)
    return NextResponse.json({
      error: error.message || 'Error al crear llamada',
    }, { status: 500 })
  }
}
