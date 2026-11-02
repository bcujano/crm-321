// Revisión diaria del Radar de referentes: lee las cuentas activas de todas las empresas con la vía oficial de Meta (src/lib/radar.ts).
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { activa, registrarEjecucion } from '@/lib/automatizaciones'
import { revisarCuentasActivas } from '@/lib/radar'
import { getServiceClient } from '@/lib/supabase'
import { cosecharMenciones, validarCandidatos } from '@/lib/radar-descubrir'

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
  // Cuentas nuevas (2026-11-02): las @menciones de los referentes de cada marca entran a la cola y se validan con Meta (sin repetir lo visto)
  let descubrir: Record<string, unknown> = { apagada: true }
  if (await activa('radar_descubrir')) {
    try {
      const db = getServiceClient()
      const cosechadas = await cosecharMenciones(db)
      const v = await validarCandidatos(db)
      descubrir = { cosechadas, ...v }
      await registrarEjecucion('radar_descubrir', `${cosechadas} menciones nuevas en cola · ${v.validadas} validadas · ${v.sugeridas} sugeridas${v.limitado ? ' · Meta limitó: sigue mañana' : ''}`)
    } catch (e) { descubrir = { error: (e as Error).message } }
  }
  return NextResponse.json({ ok, fallas, descubrir })
}
