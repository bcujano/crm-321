// Cron diario de la cadencia perpetua: renueva el horizonte de cada lead y, en oleadas pequeñas, inscribe a los que aún no tienen cadencia.
// Nada se envía aquí: solo se programa. El envío lo hace el flujo de seguimiento (n8n) con las plantillas de Meta.
import { esCron } from '@/lib/auth-sistema'
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { activa, config, registrarEjecucion } from '@/lib/automatizaciones'
import { activarPrioritariosSinAtender, inscribirOleada, renovarCadencias } from '@/lib/cadencia'
import { sincronizarEstados } from '@/lib/sync-estados'

export const maxDuration = 120

async function autorizado(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace('Bearer ', '')
  if (esCron(bearer)) return true
  return (await verifyAuth(request))?.agent.role === 'superadmin'
}

export async function GET(request: NextRequest) {
  if (!(await autorizado(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!(await activa('reactivacion'))) return NextResponse.json({ apagada: true })
  const max = Number((await config('reactivacion')).max_por_dia) || 10
  const simular = request.nextUrl.searchParams.get('simular') === '1'
  const renovacion = simular ? { renovados: 0, filas: 0 } : await renovarCadencias()
  const oleada = await inscribirOleada(max, simular)
  const prioritarios = simular ? null : await activarPrioritariosSinAtender().catch(() => null)
  if (!simular) await registrarEjecucion('reactivacion', `${oleada.inscritos} inscritos · ${renovacion.renovados} renovados${prioritarios?.activados.length ? ` · ${prioritarios.activados.length} prioritarios` : ''}`)
  const estados = simular ? null : await sincronizarEstados().catch(() => null)
  return NextResponse.json({ renovacion, oleada, estados })
}
