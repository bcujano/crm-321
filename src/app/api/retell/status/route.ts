import { NextRequest, NextResponse } from 'next/server'
import Retell from 'retell-sdk'
import { verifyAuth } from '@/lib/auth-helpers'

// GET - Check Retell call status (for real-time UI polling)
export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const callId = request.nextUrl.searchParams.get('call_id')
  if (!callId) return NextResponse.json({ error: 'call_id requerido' }, { status: 400 })

  const apiKey = process.env.RETELL_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'Retell no configurado' }, { status: 500 })

  try {
    const client = new Retell({ apiKey })
    const call = await client.call.retrieve(callId)

    return NextResponse.json({
      call_id: call.call_id,
      status: call.call_status,           // registered, ongoing, ended, error
      start_timestamp: call.start_timestamp,
      end_timestamp: call.end_timestamp,
      disconnection_reason: call.disconnection_reason,
      duration_ms: call.start_timestamp && call.end_timestamp
        ? call.end_timestamp - call.start_timestamp
        : call.start_timestamp
          ? Date.now() - call.start_timestamp
          : null,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Error consultando estado' }, { status: 500 })
  }
}
