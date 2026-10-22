// Estado final de la llamada del gerente IA a dirección, reportado por Twilio.
// Si nadie contesta (o la operadora la rechaza), Retell nunca se entera: aquí se cierra la reunión y sale el WhatsApp.
import { NextRequest, NextResponse } from 'next/server'
import { firmaTwilioValida } from '@/lib/twilio-firma'
import { getServiceClient } from '@/lib/supabase'
import { enviarWhatsApp } from '@/lib/notificar'
import { appHost } from '@/lib/empresa'

export const runtime = 'nodejs'
const SIN_CONTESTAR = ['no-answer', 'busy', 'failed', 'canceled']

export async function POST(request: NextRequest) {
  const params = new URLSearchParams(await request.text())
  if (!firmaTwilioValida(request, params)) return new NextResponse('Forbidden', { status: 403 })
  const reunionId = request.nextUrl.searchParams.get('r')
  const estado = params.get('CallStatus') || ''
  const contesto = params.get('AnsweredBy') || ''   // human | machine_* | fax | unknown
  const buzon = contesto.startsWith('machine') || contesto === 'fax'
  if (!reunionId || !(SIN_CONTESTAR.includes(estado) || buzon)) return new NextResponse('ok')

  const s = getServiceClient()
  const { data: r } = await s.from('reuniones_direccion').select('*').eq('id', reunionId).single()
  if (!r || r.estado !== 'llamando') return new NextResponse('ok')
  const w = await enviarWhatsApp(r.para_telefono, `📞 Te llamé y no pude hablar contigo (${r.cargo}).\n\n*${r.asunto}*\n${r.detalle || ''}\n\nRespóndeme por aquí o entra al CRM: ${appHost()}/registro-reuniones`)
  await s.from('reuniones_direccion').update({
    estado: w.ok ? 'whatsapp_enviado' : 'no_contesto', duracion_seg: 0, updated_at: new Date().toISOString(),
    error_mensaje: `Twilio: ${buzon ? `contestó el buzón (${contesto})` : estado}${w.error ? ` · WhatsApp: ${w.error}` : ''}`,
  }).eq('id', r.id)
  return new NextResponse('ok')
}
