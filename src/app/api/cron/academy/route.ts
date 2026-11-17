// Envía los seguimientos vencidos de Academy. n8n lo llama cada 5 minutos con su credencial (x-webhook-secret);
// Vercel lo llama una vez al día de respaldo (Bearer CRON_SECRET). También corre el seguimiento de clientes de IA de AiUDA (mismo número;
// apagado hasta que Byron encienda «seguimiento_aiuda» en el Panel de Control).
import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { enviarVencidos } from '@/lib/academy/seguimientos'
import { seguimientoAiuda } from '@/lib/aiuda/seguimiento'
import { enviarBienvenidas } from '@/lib/aiuda/bienvenida'

export const maxDuration = 60

const igual = (a: string, b?: string) => !!b && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

export async function GET(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace('Bearer ', '') || ''
  const secreto = request.headers.get('x-webhook-secret') || ''
  const ok = igual(bearer, process.env.CRON_SECRET) || igual(secreto, process.env.N8N_WEBHOOK_SECRET) || igual(secreto, process.env.N8N_WEBHOOK_SECRET_NUEVO)
  if (!ok) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const academy = await enviarVencidos(20)
  // Sin el detalle por lead (nombres) en los registros de n8n: solo el resumen.
  const r: Record<string, unknown> = await seguimientoAiuda().catch((e) => ({ error: String(e) }))
  // Bienvenida de clientes nuevos de AiUDA (sale a su hora, 7:00 de Ecuador; solo las aprobadas o con «bienvenida_aiuda» encendido).
  const b: Record<string, unknown> = await enviarBienvenidas().catch((e) => ({ error: String(e) }))
  return NextResponse.json({ ...academy, aiuda: { ...r, plan: undefined }, bienvenida_aiuda: { ...b, plan: undefined } })
}
