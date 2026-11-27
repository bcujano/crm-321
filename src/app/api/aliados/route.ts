// Ventas → Aliados (solo administradores).
//  GET                         → aliados con sus clientes referidos y la comisión de cada uno (lib/aliados-servidor.ts).
//  PATCH { id, estado }        → cambia el estado del aliado (nuevo, activo, pausado).
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { cargarAliados } from '@/lib/aliados-servidor'

const ESTADOS = new Set(['nuevo', 'activo', 'pausado'])

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  try {
    return NextResponse.json({ aliados: await cargarAliados(await clienteDe(auth) as never) })
  } catch (e) {
    const m = String((e as { message?: string })?.message ?? e)
    if (/aliados|aliado_id/.test(m)) return NextResponse.json({ error: 'Falta la tabla de aliados en la base (migración 119).' }, { status: 503 })
    return NextResponse.json({ error: 'No se pudieron leer los aliados.' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const b = await request.json().catch(() => ({}))
  if (typeof b.id !== 'string' || !ESTADOS.has(b.estado)) return NextResponse.json({ error: 'Datos incompletos' }, { status: 400 })
  const db = await clienteDe(auth)
  const { error } = await db.from('aliados').update({ estado: b.estado, updated_at: new Date().toISOString() }).eq('id', b.id)
  if (error) return NextResponse.json({ error: 'No se pudo cambiar el estado.' }, { status: 500 })
  return NextResponse.json({ ok: true })
}
