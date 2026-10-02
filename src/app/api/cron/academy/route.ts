// Envía los seguimientos vencidos de Academy. n8n lo llama cada 5 minutos con su credencial (x-webhook-secret);
// Vercel lo llama una vez al día de respaldo (Bearer CRON_SECRET).
import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { enviarVencidos } from '@/lib/academy/seguimientos'

export const maxDuration = 60

const igual = (a: string, b?: string) => !!b && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

export async function GET(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace('Bearer ', '') || ''
  const secreto = request.headers.get('x-webhook-secret') || ''
  const ok = igual(bearer, process.env.CRON_SECRET) || igual(secreto, process.env.N8N_WEBHOOK_SECRET) || igual(secreto, process.env.N8N_WEBHOOK_SECRET_NUEVO)
  if (!ok) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  return NextResponse.json(await enviarVencidos(20))
}
