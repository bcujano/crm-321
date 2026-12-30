// Herramientas sueltas de la empresa (Básico y Pro): ver el catálogo con su estado, activar una (cobro del mes) o quitarla.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { comprarExtra, extrasDe, quitarExtra } from '@/lib/suscripciones/servidor'
import { mercadoDe } from '@/lib/suscripciones/mercado'
import { cupoDe } from '@/lib/suscripciones/cupo-reels'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const empresaId = auth.agent.empresa_id
  if (!empresaId) return NextResponse.json({ puedeComprar: false, motivo: '', formas: [], extras: [] })
  try {
    const info = await extrasDe(empresaId, mercadoDe(request.headers))
    const c = await cupoDe(empresaId).catch(() => null)   // el cupo mensual de reels en la nube (solo Leyenda tiene)
    return NextResponse.json({ ...info, cupoReels: c && c.cupo ? c : null })
  } catch (e) {
    console.error('[suscripcion/extras] GET', e)
    return NextResponse.json({ puedeComprar: false, motivo: '', formas: [], extras: [] })
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Solo el administrador de la empresa puede activar herramientas.' }, { status: 403 })
  const empresaId = auth.agent.empresa_id
  if (!empresaId) return NextResponse.json({ error: 'Tu cuenta no tiene suscripción.' }, { status: 400 })
  const b = await request.json().catch(() => ({}))
  try {
    if (b.accion === 'comprar') return NextResponse.json({ paso: await comprarExtra(empresaId, { codigo: String(b.codigo || ''), forma: b.forma }, mercadoDe(request.headers)) })
    if (b.accion === 'quitar') return NextResponse.json(await quitarExtra(empresaId, String(b.codigo || '')))
    return NextResponse.json({ error: 'Acción no válida' }, { status: 400 })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo completar.' }, { status: 400 })
  }
}
