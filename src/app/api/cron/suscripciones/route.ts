// Pasada diaria de suscripciones: crea los enlaces de pago de PayPhone/transferencia que tocan, pone cada cuenta en su estado
// (al día, por pagar, suspendida, cancelada) y cierra los registros que nunca pagaron. No envía nada a nadie.
import { NextRequest, NextResponse } from 'next/server'
import { autorizadoSistema } from '@/lib/auth-sistema'
import { pasadaDiaria } from '@/lib/suscripciones/servidor'

export const maxDuration = 120

export async function GET(request: NextRequest) {
  if (!(await autorizadoSistema(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try { return NextResponse.json(await pasadaDiaria()) } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 }) }
}
