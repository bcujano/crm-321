// «Agente de WhatsApp» de la empresa (Leyenda): ver su estado y pedir la instalación única de $120 con su número y su Meta. Solo administración.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { esPlataforma } from '@/lib/ia-llaves'
import { limitar } from '@/lib/limite-peticiones'
import { estadoWhatsapp, solicitarWhatsapp } from '@/lib/suscripciones/servidor'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const empresaId = auth.agent.empresa_id
  if (!empresaId || esPlataforma(empresaId)) return NextResponse.json({ plataforma: true })
  try { return NextResponse.json({ plataforma: false, ...(await estadoWhatsapp(empresaId)) }) } catch { return NextResponse.json({ plataforma: true }) }
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Solo el administrador de la empresa puede pedir la instalación.' }, { status: 403 })
  const empresaId = auth.agent.empresa_id
  if (!empresaId || esPlataforma(empresaId)) return NextResponse.json({ error: 'Esta cuenta no necesita instalación.' }, { status: 400 })
  const limite = limitar(request, `wa-empresa-${empresaId}`, 10, 10 * 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  try { return NextResponse.json({ paso: await solicitarWhatsapp(empresaId, b) }) } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo completar.' }, { status: 400 }) }
}
