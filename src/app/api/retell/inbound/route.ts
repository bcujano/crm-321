import { NextRequest, NextResponse } from 'next/server'
import Retell from 'retell-sdk'
import { firmaTwilioValida } from '@/lib/twilio-firma'
import { getServiceClient } from '@/lib/supabase'

const digitos = (t: unknown) => String(t || '').replace(/\D/g, '')

/** ¿Llama dirección (Byron o un admin) y hay un tema pendiente? Entonces contesta su gerente IA, no recepción. */
async function temaPendiente(numero: string) {
  const tel = digitos(numero)
  if (tel.length < 9) return null
  const s = getServiceClient()
  const { data: admins } = await s.from('agents').select('telefono').eq('active', true).in('role', ['superadmin', 'admin']).not('telefono', 'is', null)
  const propios = [...(admins || []).map((a: any) => digitos(a.telefono)), digitos(process.env.DIRECCION_TELEFONO), ...String(process.env.DIRECCION_TELEFONOS_EXTRA || '').split(',').map(digitos)]
  if (!propios.some((p) => p.length >= 9 && p.slice(-9) === tel.slice(-9))) return null
  const { data } = await s.from('reuniones_direccion').select('*').in('estado', ['pendiente', 'no_contesto', 'whatsapp_enviado'])
    .gte('created_at', new Date(Date.now() - 3 * 86400e3).toISOString()).order('created_at', { ascending: false }).limit(1).maybeSingle()
  return data || null
}

// Force Node.js runtime (not Edge) for full API compatibility
export const runtime = 'nodejs'

// POST - Twilio webhook for incoming calls to +18582983992
// Flow: Caller → Twilio → this API → registers with Retell → returns TwiML to bridge
export async function POST(request: NextRequest) {
  try {
    // Parse Twilio webhook data (application/x-www-form-urlencoded)
    const body = await request.text()
    const params = new URLSearchParams(body)
    const callerNumber = params.get('From') || ''
    const calledNumber = params.get('To') || ''
    const callSid = params.get('CallSid') || ''

    if (!firmaTwilioValida(request, params)) {
      console.error('[Retell Inbound] Firma de Twilio ausente o inválida')
      return new NextResponse('Forbidden', { status: 403 })
    }

    console.log('[Retell Inbound] Incoming call:', { from: callerNumber, to: calledNumber, callSid })

    const apiKey = process.env.RETELL_API_KEY
    const inboundAgentId = process.env.RETELL_INBOUND_AGENT_ID

    if (!apiKey || !inboundAgentId) {
      console.error('[Retell Inbound] Missing RETELL_API_KEY or RETELL_INBOUND_AGENT_ID')
      // Return TwiML that plays an error message
      return new NextResponse(
        `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say language="es-MX" voice="Polly.Mia">Lo sentimos, nuestro sistema no está disponible en este momento. Por favor intente más tarde o comuníquese por WhatsApp. Gracias.</Say>
  <Hangup/>
</Response>`,
        { headers: { 'Content-Type': 'text/xml' } }
      )
    }

    const client = new Retell({ apiKey })

    // Register inbound call with Retell (creates agent session)
    // Dirección con un tema pendiente → contesta el gerente IA con el contexto ya cargado.
    const pendiente = await temaPendiente(callerNumber).catch(() => null)
    const gerenteId = process.env.RETELL_GERENTE_AGENT_ID
    const usarGerente = !!(pendiente && gerenteId)
    if (usarGerente) {
      await getServiceClient().from('reuniones_direccion').update({ estado: 'llamando', updated_at: new Date().toISOString() }).eq('id', pendiente!.id)
    }

    const registeredCall = await client.call.registerPhoneCall({
      agent_id: usarGerente ? gerenteId! : inboundAgentId,
      from_number: callerNumber,
      to_number: calledNumber,
      direction: 'inbound',
      // El flujo "RECEPCIÓN 321 INMO" usa {{current_date}}: sin esto la IA no sabe qué día es y agenda en fechas pasadas.
      retell_llm_dynamic_variables: {
        current_date: new Date().toLocaleDateString('es-EC', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Guayaquil' }),
        ...(usarGerente ? {
          cargo: pendiente!.cargo || 'Gerente General IA',
          asunto: pendiente!.asunto || '',
          detalle: String(pendiente!.detalle || '').slice(0, 1500),
          opciones: String(pendiente!.opciones || 'Pide su decisión.').slice(0, 800),
        } : {}),
      },
      metadata: {
        twilio_call_sid: callSid,
        source: 'inbound_ecuador',
        ...(usarGerente ? { tipo: 'gerente', reunion_id: pendiente!.id } : {}),
      },
    })

    console.log('[Retell Inbound] Registered call:', registeredCall.call_id)

    // Build SIP URI to connect Twilio audio → Retell agent
    const sipUri = `sip:${registeredCall.call_id}@5t4n6j0wnrl.sip.livekit.cloud;transport=tcp`

    // Return TwiML that bridges the caller to Retell's AI agent
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Dial>
    <Sip>${sipUri}</Sip>
  </Dial>
</Response>`

    return new NextResponse(twiml, {
      headers: { 'Content-Type': 'text/xml' },
    })
  } catch (error: any) {
    console.error('[Retell Inbound] ERROR:', error?.message, error)

    // Return TwiML error message so the caller hears something
    return new NextResponse(
      `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say language="es-MX" voice="Polly.Mia">Lo sentimos, hubo un error al conectar su llamada. Por favor intente más tarde o comuníquese por WhatsApp. Gracias.</Say>
  <Hangup/>
</Response>`,
      { headers: { 'Content-Type': 'text/xml' } }
    )
  }
}
