// Revisión diaria del Radar de referentes: lee las cuentas activas de todas las empresas con la vía oficial de Meta (src/lib/radar.ts).
import { esCron } from '@/lib/auth-sistema'
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth, type AuthContext } from '@/lib/auth-helpers'
import { activa, registrarEjecucion } from '@/lib/automatizaciones'
import { revisarCuentasActivas } from '@/lib/radar'
import { clienteDeOServicio } from '@/lib/cliente-empresa'
import { cosecharMenciones, validarCandidatos } from '@/lib/radar-descubrir'
import { explorarWeb } from '@/lib/radar-explorar-web'

export const maxDuration = 300

/** El cron entra con CRON_SECRET (todas las empresas); un admin con sesión, acotado a la suya. */
async function autorizado(request: NextRequest): Promise<{ ok: boolean; auth: AuthContext | null }> {
  const bearer = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (esCron(bearer)) return { ok: true, auth: null }
  const auth = await verifyAuth(request)
  return { ok: !!auth?.isAdmin, auth }
}

export async function GET(request: NextRequest) {
  const { ok: permitido, auth } = await autorizado(request)
  if (!permitido) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!(await activa('radar_referentes'))) return NextResponse.json({ apagada: true })
  const { ok, fallas, error } = await revisarCuentasActivas()
  if (error) return NextResponse.json({ error }, { status: 500 })
  await registrarEjecucion('radar_referentes', `${ok} cuentas leídas${fallas ? `, ${fallas} con error` : ''}`)
  // Cuentas nuevas (2026-11-02): las @menciones de los referentes de cada marca entran a la cola y se validan con Meta (sin repetir lo visto)
  let descubrir: Record<string, unknown> = { apagada: true }
  let web: Record<string, unknown> = { apagada: true }
  if (await activa('radar_descubrir')) {
    try {
      const db = await clienteDeOServicio(auth)
      // Cuentas nuevas por la web (2026-11-19, antes una tarea de Claude): una marca por día; entran a la misma cola y se validan abajo.
      // Gasta (búsqueda web): nace apagada hasta que Byron la enciende en el Panel de Control.
      if (await activa('radar_explorar', false)) {
        try {
          const w = await explorarWeb(db)
          web = w
          await registrarEjecucion('radar_explorar', w.error ? `${w.marca}: se detuvo (${w.error})` : `${w.marca}: ${w.busquedas} búsquedas · ${w.encontradas} cuentas encontradas · ${w.nuevas} nuevas en cola`)
        } catch (e) { web = { error: (e as Error).message } }
      }
      const cosechadas = await cosecharMenciones(db)
      const v = await validarCandidatos(db)
      descubrir = { cosechadas, ...v }
      await registrarEjecucion('radar_descubrir', `${cosechadas} menciones nuevas en cola · ${v.validadas} validadas · ${v.sugeridas} sugeridas${v.limitado ? ' · Meta limitó: sigue mañana' : ''}`)
    } catch (e) { descubrir = { error: (e as Error).message } }
  }
  return NextResponse.json({ ok, fallas, descubrir, web })
}
