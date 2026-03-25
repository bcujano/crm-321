import { NextRequest, NextResponse } from 'next/server'
import Retell from 'retell-sdk'

// POST - Twilio webhook for incoming calls to +18582983992
// Flow: Caller → Twilio → this API → registers with Retell → returns TwiML to bridge
export async function POST(request: NextRequest) {
  try {
    // Parse Twilio webhook form data
    const formData = await request.formData()
    const callerNumber = formData.get('From') as string || ''
    const calledNumber = formData.get('To') as string || ''
    const callSid = formData.get('CallSid') as string || ''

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
