// Sincroniza la entrega de los seguimientos con Chatwoot (diario; además corre dentro de cada oleada).
import { esCron } from '@/lib/auth-sistema'
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { sincronizarEstados } from '@/lib/sync-estados'

export const maxDuration = 120

export async function GET(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace('Bearer ', '')
  const ok = esCron(bearer) || (await verifyAuth(request))?.agent.role === 'superadmin'
  if (!ok) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json(await sincronizarEstados())
}
