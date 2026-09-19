import { NextRequest, NextResponse } from 'next/server'
import Retell from 'retell-sdk'
import { createHmac, timingSafeEqual } from 'crypto'

// Firma de Twilio (X-Twilio-Signature): HMAC-SHA1 de la URL + parámetros POST ordenados, con el auth token.
// Se aceptan los dominios del CRM porque la firma depende de la URL exacta configurada en Twilio.
function firmaTwilioValida(request: NextRequest, params: URLSearchParams): boolean {
  const token = process.env.TWILIO_AUTH_TOKEN
  const firma = request.headers.get('x-twilio-signature') || ''
  if (!token || !firma) return false
  const datos = [...params.keys()].sort().map((k) => k + params.get(k)).join('')
  const ruta = new URL(request.url).pathname + new URL(request.url).search
  const urls = new Set([request.url, `https://crm.321archlab.com${ruta}`, `https://crm-321.vercel.app${ruta}`])
  return [...urls].some((u) => {
    const esperada = createHmac('sha1', token).update(u + datos).digest('base64')
    return esperada.length === firma.length && timingSafeEqual(Buffer.from(esperada), Buffer.from(firma))
  })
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
    const registeredCall = await client.call.registerPhoneCall({
      agent_id: inboundAgentId,
      from_number: callerNumber,
      to_number: calledNumber,
      direction: 'inbound',
      // El flujo "RECEPCIÓN 321 INMO" usa {{current_date}}: sin esto la IA no sabe qué día es y agenda en fechas pasadas.
      retell_llm_dynamic_variables: {
        current_date: new Date().toLocaleDateString('es-EC', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Guayaquil' }),
      },
      metadata: {
        twilio_call_sid: callSid,
        source: 'inbound_ecuador',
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
