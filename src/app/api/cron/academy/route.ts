// Envía los seguimientos vencidos de Academy. n8n lo llama cada pocos minutos; Vercel lo llama una vez al día de respaldo.
import { NextRequest, NextResponse } from 'next/server'
import { enviarVencidos } from '@/lib/academy/seguimientos'

export const maxDuration = 60

export async function GET(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace('Bearer ', '')
  if (!bearer || bearer !== process.env.CRON_SECRET) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  return NextResponse.json(await enviarVencidos(20))
}
