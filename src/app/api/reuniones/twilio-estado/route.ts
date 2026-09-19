// Estado final de la llamada del gerente IA a dirección, reportado por Twilio.
// Si nadie contesta (o la operadora la rechaza), Retell nunca se entera: aquí se cierra la reunión y sale el WhatsApp.
import { NextRequest, NextResponse } from 'next/server'
import { firmaTwilioValida } from '@/lib/twilio-firma'
import { getServiceClient } from '@/lib/supabase'
import { enviarWhatsApp } from '@/lib/notificar'

export const runtime = 'nodejs'
const SIN_CONTESTAR = ['no-answer', 'busy', 'failed', 'canceled']

export async function POST(request: NextRequest) {
  const params = new URLSearchParams(await request.text())
  if (!firmaTwilioValida(request, params)) return new NextResponse('Forbidden', { status: 403 })
  const reunionId = request.nextUrl.searchParams.get('r')
  const estado = params.get('CallStatus') || ''
  if (!reunionId || !SIN_CONTESTAR.includes(estado)) return new NextResponse('ok')

  const s = getServiceClient()
  const { data: r } = await s.from('reuniones_direccion').select('*').eq('id', reunionId).single()
  if (!r || r.estado !== 'llamando') return new NextResponse('ok')
  const w = await enviarWhatsApp(r.para_telefono, `📞 Te llamé y no pude hablar contigo (${r.cargo}).\n\n*${r.asunto}*\n${r.detalle || ''}\n\nRespóndeme por aquí o entra al CRM: crm.321archlab.com/registro-reuniones`)
  await s.from('reuniones_direccion').update({
    estado: w.ok ? 'whatsapp_enviado' : 'no_contesto', duracion_seg: 0, updated_at: new Date().toISOString(),
    error_mensaje: `Twilio: ${estado}${w.error ? ` · WhatsApp: ${w.error}` : ''}`,
  }).eq('id', r.id)
  return new NextResponse('ok')
}
