import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { rellenarAgenda } from '@/lib/marketing/produccion-continua'

export const maxDuration = 120

// Producción continua (2026-10-31): cada día deja `dias` de agenda llena en cada cuenta con la producción activa (lib/marketing/produccion-continua.ts).
// Corre con el cron de Vercel (6:00 de Ecuador) y también con el botón «Llenar ahora» de Animaciones. Lo que encarga llega a «por aprobar».
export async function GET(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace('Bearer ', '')
  const cabecera = request.headers.get('x-webhook-secret')
  const valido = (bearer && bearer === process.env.CRON_SECRET) ||
    (cabecera && [process.env.N8N_WEBHOOK_SECRET, process.env.N8N_WEBHOOK_SECRET_NUEVO].includes(cabecera))
  if (!valido) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const r = await rellenarAgenda(getServiceClient())
    return NextResponse.json({ ok: true, creadas: r.creadas.length, detalle: r.creadas, omitidos: r.omitidos })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
