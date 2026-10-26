// Revisión diaria del Radar de referentes: lee las cuentas activas de todas las empresas con la vía oficial de Meta (src/lib/radar.ts).
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { verifyAuth } from '@/lib/auth-helpers'
import { activa, registrarEjecucion } from '@/lib/automatizaciones'
import { actualizarCuenta } from '@/lib/radar'

export const maxDuration = 300

async function autorizado(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (bearer && bearer === process.env.CRON_SECRET) return true
  return !!(await verifyAuth(request))?.isAdmin
}

export async function GET(request: NextRequest) {
  if (!(await autorizado(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!(await activa('radar_referentes'))) return NextResponse.json({ apagada: true })
  const db = getServiceClient()
  const { data, error } = await db.from('radar_cuentas').select('id,usuario,empresa_id').eq('activa', true)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  let ok = 0, fallas = 0
  for (const c of data || []) { const r = await actualizarCuenta(db, c); if (r.ok) ok++; else fallas++ }
  await registrarEjecucion('radar_referentes', `${ok} cuentas leídas${fallas ? `, ${fallas} con error` : ''}`)
  return NextResponse.json({ ok, fallas })
}
