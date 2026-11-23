// Dirección → Decisiones: la lista de lo que Byron decide (lib/direccion/decisiones.ts). GET con sesión; POST responde Sí / No / Después.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { conteo, listarDecisiones, responderDecision, type EstadoDecision } from '@/lib/direccion/decisiones'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { decisiones, error } = await listarDecisiones(await clienteDe(auth))
  return NextResponse.json({ decisiones, conteo: conteo(decisiones), error, puedeResponder: auth.isAdmin, leido: new Date().toISOString() })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Solo un administrador responde las decisiones' }, { status: 403 })
  const b = await request.json().catch(() => ({})) as { numero?: number; estado?: EstadoDecision; nota?: string }
  const r = await responderDecision(await clienteDe(auth), Number(b.numero), b.estado as EstadoDecision, b.nota, auth.agent.nombre || auth.agent.id)
  return 'error' in r ? NextResponse.json(r, { status: 400 }) : NextResponse.json(r)
}
