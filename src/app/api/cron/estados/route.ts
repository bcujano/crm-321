// Sincroniza la entrega de los seguimientos con Chatwoot: el aviso de Chatwoot (webhook) no trae el estado del mensaje, así que se consulta cada 30 minutos:
// enviado → entregado → leído, o fallido con su motivo. Sin esto el panel «¿Qué está funcionando?» no sabe qué llegó.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { getServiceClient } from '@/lib/supabase'
import { actualizarEstadoEnvio, type EstadoEnvio } from '@/lib/trazabilidad'

export const maxDuration = 120
const ESTADOS: Record<string, EstadoEnvio> = { sent: 'enviado', delivered: 'entregado', read: 'leido', failed: 'fallido', '0': 'enviado', '1': 'entregado', '2': 'leido', '3': 'fallido' }

async function autorizado(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace('Bearer ', '')
  if (bearer && bearer === process.env.CRON_SECRET) return true
  return (await verifyAuth(request))?.agent.role === 'superadmin'
}

export async function GET(request: NextRequest) {
  if (!(await autorizado(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const base = (process.env.CHATWOOT_URL || '').replace(/\/$/, ''), token = process.env.CHATWOOT_API_TOKEN
  if (!base || !token) return NextResponse.json({ error: 'Falta CHATWOOT_URL o CHATWOOT_API_TOKEN' }, { status: 500 })
  const db = getServiceClient()
  const desde = new Date(Date.now() - 5 * 86400e3).toISOString()
  const { data: envios } = await db.from('seguimiento_envios').select('id,estado,chatwoot_conversation_id,chatwoot_message_id').in('estado', ['enviado', 'entregado']).gte('enviado_at', desde).not('chatwoot_message_id', 'is', null).not('chatwoot_conversation_id', 'is', null).limit(400)
  const porConv = new Map<number, typeof envios>()
  for (const e of envios || []) { const k = Number(e.chatwoot_conversation_id); porConv.set(k, [...(porConv.get(k) || []), e]) }
  let cambios = 0
  for (const [conv, lista] of porConv) {
    try {
      const r = await fetch(`${base}/api/v1/accounts/1/conversations/${conv}/messages`, { headers: { api_access_token: token }, signal: AbortSignal.timeout(15000) })
      const j = await r.json()
      const msgs: { id: number; status?: string; content_attributes?: { external_error?: string } }[] = j.payload || []
      for (const e of lista || []) {
        const m = msgs.find((x) => x.id === Number(e.chatwoot_message_id)); const est = m ? ESTADOS[String(m.status || '').toLowerCase()] : undefined
        if (m && est && est !== e.estado) { if (await actualizarEstadoEnvio(Number(e.chatwoot_message_id), est, m.content_attributes?.external_error || null)) cambios++ }
      }
    } catch { /* una conversación que no responde no frena a las demás */ }
    await new Promise((x) => setTimeout(x, 150))
  }
  return NextResponse.json({ revisados: envios?.length || 0, cambios })
}
