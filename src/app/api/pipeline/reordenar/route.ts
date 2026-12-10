// Reordenar el pipeline con las reglas fijas de `lib/pipeline.ts`.
//   GET  (cron diario 8:00 Ecuador): re-evalúa los leads abiertos (capta citas y cotizaciones nuevas).
//   POST { calificar?: boolean, desde?: number, limite?: number } (superadmin o x-webhook-secret): lo mismo + calificación IA.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { autorizadoSistema } from '@/lib/auth-sistema'
import { evaluarEtapa, calificarLead } from '@/lib/pipeline'
import { clienteDeEmpresa } from '@/lib/cliente-empresa'
import { EMPRESA_321 } from '@/lib/empresa-solicitud'

export const maxDuration = 300
const ABIERTAS = '(nuevo,contactado,calificado,cotizado)'

// Ruta de sistema: recorre los leads de todas las empresas (cron, n8n o superadministrador), salvo los de prueba y los de demo.
const autorizado = (request: NextRequest) => autorizadoSistema(request)

async function reordenar(calificar: boolean, desde = 0, limite = 1000) {
  const s = (await clienteDeEmpresa(EMPRESA_321))
  const { data: leads } = await s.from('leads').select('id').filter('stage', 'in', ABIERTAS).not('es_prueba', 'is', true).order('created_at').range(desde, desde + limite - 1)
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
