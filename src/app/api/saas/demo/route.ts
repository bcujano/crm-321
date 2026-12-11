// Empresa de demostración (datos ficticios): armar o quitar. Solo el superadmin de la plataforma, desde Dirección → Planes.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { esSuperadminDePlataforma } from '@/lib/suscripciones/soporte'
import { quitarDemo, sembrarDemo } from '@/lib/suscripciones/demo'

export const maxDuration = 120

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!esSuperadminDePlataforma({ role: auth.agent.role, empresa_id: auth.agent.empresa_propia_id ?? auth.agent.empresa_id })) return NextResponse.json({ error: 'Solo el superadmin de la plataforma' }, { status: 403 })
  const b = await request.json().catch(() => ({}))
  try {
    if (b.accion === 'quitar') return NextResponse.json({ informe: await quitarDemo() })
    return NextResponse.json({ informe: await sembrarDemo() })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo armar la demo.' }, { status: 500 })
  }
}
