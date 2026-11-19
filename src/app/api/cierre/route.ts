// «Cierre» (Byron, 2026-11-19): la lista de leads para cerrar hoy, enviar el mensaje aprobado o posponer. Solo administradores.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { cargarCierre, enviarCierre, posponerCierre } from '@/lib/cierre-servidor'

export const maxDuration = 60

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  return NextResponse.json(await cargarCierre(await clienteDe(auth) as never))
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const b = await request.json().catch(() => ({}))
  const db = await clienteDe(auth) as never
  if (!b.lead_id) return NextResponse.json({ error: 'Falta el lead' }, { status: 400 })
  if (b.accion === 'enviar') { const r = await enviarCierre(db, String(b.lead_id), String(b.texto || '')); return NextResponse.json(r, { status: r.ok ? 200 : 409 }) }
  if (b.accion === 'posponer') { const r = await posponerCierre(db, String(b.lead_id), String(b.fecha || ''), b.nota ? String(b.nota) : undefined); return NextResponse.json(r, { status: r.ok ? 200 : 400 }) }
  return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
}
