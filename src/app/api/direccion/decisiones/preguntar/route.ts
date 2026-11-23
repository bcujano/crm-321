// «Preguntar» sobre una decisión: chat con el Super Agente (lib/direccion/preguntar.ts). Solo administradores. Gasta IA (modelo rápido).
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { gastoDelMes, TOPE_MENSUAL_USD } from '@/lib/agente/turno'
import { listarDecisiones } from '@/lib/direccion/decisiones'
import { preguntarDecision } from '@/lib/direccion/preguntar'

export const maxDuration = 60

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Solo un administrador pregunta sobre las decisiones' }, { status: 403 })
  const b = await request.json().catch(() => ({})) as { numero?: number; mensaje?: string }
  const mensaje = String(b.mensaje || '').trim().slice(0, 1500)
  if (!mensaje) return NextResponse.json({ error: 'Escribe tu pregunta' }, { status: 400 })
  if ((await gastoDelMes()) >= TOPE_MENSUAL_USD) return NextResponse.json({ error: `Se alcanzó el tope mensual de IA ($${TOPE_MENSUAL_USD}).` }, { status: 429 })
  const db = await clienteDe(auth)
  const { decisiones, error } = await listarDecisiones(db)
  if (error) return NextResponse.json({ error }, { status: 500 })
  const d = decisiones.find((x) => x.numero === Number(b.numero))
  if (!d) return NextResponse.json({ error: 'No encuentro esa decisión' }, { status: 404 })
  const r = await preguntarDecision(db, auth, d, mensaje)
  return 'error' in r ? NextResponse.json(r, { status: 500 }) : NextResponse.json(r)
}
