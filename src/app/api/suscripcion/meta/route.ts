// «Mi conexión con Meta»: la empresa conecta SU cuenta publicitaria, página, Instagram y píxel. Solo administración. El token no se devuelve nunca (solo los últimos 4).
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { esPlataforma } from '@/lib/ia-llaves'
import { limitar } from '@/lib/limite-peticiones'
import { estadoMeta, guardarMeta, quitarMeta } from '@/lib/meta-empresa'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const empresaId = auth.agent.empresa_id
  if (!empresaId || esPlataforma(empresaId)) return NextResponse.json({ plataforma: true })
  return NextResponse.json({ plataforma: false, ...(await estadoMeta(empresaId).catch(() => null)) })
}

export async function PUT(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Solo el administrador de la empresa puede conectar Meta.' }, { status: 403 })
  const empresaId = auth.agent.empresa_id
  if (!empresaId || esPlataforma(empresaId)) return NextResponse.json({ error: 'Esta cuenta usa la conexión del servidor.' }, { status: 400 })
  const limite = limitar(request, `meta-empresa-${empresaId}`, 12, 10 * 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  try { return NextResponse.json({ ok: true, ...(await guardarMeta(empresaId, b)) }) } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo guardar.' }, { status: 400 }) }
}

export async function DELETE(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administración.' }, { status: 403 })
  const empresaId = auth.agent.empresa_id
  if (!empresaId || esPlataforma(empresaId)) return NextResponse.json({ error: 'Esta cuenta usa la conexión del servidor.' }, { status: 400 })
  await quitarMeta(empresaId)
  return NextResponse.json({ ok: true })
}
