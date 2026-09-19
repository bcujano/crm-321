// Reordenar el pipeline con las reglas fijas de `lib/pipeline.ts`.
//   GET  (cron diario 8:00 Ecuador): re-evalúa los leads abiertos (capta citas y cotizaciones nuevas).
//   POST { calificar?: boolean, desde?: number, limite?: number } (superadmin o x-webhook-secret): lo mismo + calificación IA.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { verifyAuth } from '@/lib/auth-helpers'
import { evaluarEtapa, calificarLead } from '@/lib/pipeline'

export const maxDuration = 300
const ABIERTAS = '(nuevo,contactado,calificado,cotizado)'

async function autorizado(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace('Bearer ', '')
  const cabecera = request.headers.get('x-webhook-secret')
  if (bearer && bearer === process.env.CRON_SECRET) return true
  if (cabecera && [process.env.N8N_WEBHOOK_SECRET, process.env.N8N_WEBHOOK_SECRET_NUEVO].includes(cabecera)) return true
  const auth = await verifyAuth(request)
  return auth?.agent.role === 'superadmin'
}

async function reordenar(calificar: boolean, desde = 0, limite = 1000) {
  const s = getServiceClient()
  const { data: leads } = await s.from('leads').select('id').filter('stage', 'in', ABIERTAS).order('created_at').range(desde, desde + limite - 1)
  const cambios: unknown[] = [], calificados: unknown[] = [], errores: string[] = []
  for (const l of leads || []) {
    try { const c = await evaluarEtapa(l.id, { activarSecuencia: true }); if (c) cambios.push(c) } catch (e: any) { errores.push(`${l.id}: ${e.message}`) }
    if (calificar) {
      try { const r = await calificarLead(l.id); if (r) calificados.push(r) } catch (e: any) { errores.push(`calificar ${l.id}: ${e.message}`) }
    }
  }
  return { revisados: leads?.length || 0, movidos: cambios.length, cambios, calificados: calificados.length, detalle_calificacion: calificados, errores }
}

export async function GET(request: NextRequest) {
  if (!(await autorizado(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json(await reordenar(false))
}

export async function POST(request: NextRequest) {
  if (!(await autorizado(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  return NextResponse.json(await reordenar(!!b.calificar, Number(b.desde) || 0, Math.min(Number(b.limite) || 1000, 1000)))
}
