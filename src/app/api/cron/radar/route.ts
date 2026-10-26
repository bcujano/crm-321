// Revisión diaria del Radar de referentes: lee las cuentas activas de todas las empresas con la vía oficial de Meta (src/lib/radar.ts).
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { activa, registrarEjecucion } from '@/lib/automatizaciones'
import { revisarCuentasActivas } from '@/lib/radar'

export const maxDuration = 300

async function autorizado(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (bearer && bearer === process.env.CRON_SECRET) return true
  return !!(await verifyAuth(request))?.isAdmin
}

export async function GET(request: NextRequest) {
  if (!(await autorizado(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!(await activa('radar_referentes'))) return NextResponse.json({ apagada: true })
  const { ok, fallas, error } = await revisarCuentasActivas()
  if (error) return NextResponse.json({ error }, { status: 500 })
  await registrarEjecucion('radar_referentes', `${ok} cuentas leídas${fallas ? `, ${fallas} con error` : ''}`)
  return NextResponse.json({ ok, fallas })
}
