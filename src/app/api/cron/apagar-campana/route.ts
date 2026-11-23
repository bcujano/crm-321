// Apagado programado de la campaña de temporada (vercel.json: 28-nov 00:00 y 06:00 de Ecuador; la segunda es respaldo y no repite nada).
// Reemplaza la tarea programada de Claude «apagar-black-friday-cargotectura» (Byron, 2026-11-19). Lógica en lib/apagar-campana.ts.
// El cron entra con CRON_SECRET y aplica (solo si ya pasó la hora). El superadmin con sesión ve lo que haría (?vista=1) sin cambiar nada.
import { esCron as esCronSecreto } from '@/lib/auth-sistema'
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDeOServicio } from '@/lib/cliente-empresa'
import { activa, config, registrarEjecucion } from '@/lib/automatizaciones'
import { apagarCampana, type ConfigApagado } from '@/lib/apagar-campana'
import { guardarFoto } from '@/lib/copiloto'

export const maxDuration = 120

export async function GET(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  const esCron = esCronSecreto(bearer)
  const auth = esCron ? null : await verifyAuth(request)
  if (!esCron && auth?.agent.role !== 'superadmin') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const cfg = (await config('apagar_campana')) as Partial<ConfigApagado>
  if (!cfg.campana || !cfg.fin || !cfg.patron_meta) return NextResponse.json({ sin_config: true })
  // El cron entra sin sesión (cliente de servicio); el superadmin solo ve la vista previa, acotada a su empresa.
  const db = await clienteDeOServicio(auth)
  const aplicar = esCron && request.nextUrl.searchParams.get('vista') !== '1'
  if (aplicar) {
    if (!(await activa('apagar_campana'))) return NextResponse.json({ apagada: true })
    const { data: previo } = await db.from('rutinas_informes').select('datos').eq('rutina', 'apagar_campana').order('fecha', { ascending: false }).limit(1)
    const p = previo?.[0]?.datos as { campana?: string; aplicado?: boolean } | undefined
    if (p?.aplicado && p.campana === cfg.campana) return NextResponse.json({ ya_aplicado: true })
  }
  try {
    const r = await apagarCampana(db, cfg as ConfigApagado, aplicar)
    if (aplicar) {
      await guardarFoto(db, 'apagar_campana', { ...r, nombre: cfg.nombre || cfg.campana })
      if (r.aplicado) await registrarEjecucion('apagar_campana', `${cfg.nombre || cfg.campana}: ${r.piezas_canceladas} piezas canceladas, ${r.creativos_vencidos} creativos vencidos, ${r.campanas_pausadas.length} campañas pausadas${r.campanas_sin_pausar.length ? `, ${r.campanas_sin_pausar.length} SIN PAUSAR` : ''}${r.errores.length ? ' · con errores' : ''}`)
    }
    return NextResponse.json(r)
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
