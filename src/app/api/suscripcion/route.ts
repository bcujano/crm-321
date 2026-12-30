// «Mi suscripción» de la empresa que inició sesión (también la ve una cuenta suspendida: es lo único que puede llamar).
//  GET                       → plan, estado, próximo cobro, historial y el enlace de pago pendiente si lo hay.
//  POST { accion: 'pagar' }  → enlace de pago del período (PayPhone o transferencia) o aprobación de PayPal.
//  POST { accion: 'baja', motivo } → pide la baja: sigue entrando hasta que termine lo ya pagado.
// Solo administración de la empresa. Nunca devuelve datos de otra empresa: todo se busca por el empresa_id de la sesión.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { mercadoDe } from '@/lib/suscripciones/mercado'
import { cambiarForma, estadoParaEmpresa, mejorarPlan, pagarAhora, pedirBaja } from '@/lib/suscripciones/servidor'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const empresaId = auth.agent.empresa_id
  if (!empresaId) return NextResponse.json({ suscripcion: null, cuenta: 'activa', texto: '', cobros: [], pendiente: null, formas: [] })
  try { return NextResponse.json(await estadoParaEmpresa(empresaId, mercadoDe(request.headers))) } catch (e) {
    console.error('[suscripcion] GET', e)
    return NextResponse.json({ error: 'No se pudo leer tu suscripción' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Solo el administrador de la empresa puede hacerlo.' }, { status: 403 })
  const empresaId = auth.agent.empresa_id
  if (!empresaId) return NextResponse.json({ error: 'Tu cuenta no tiene suscripción.' }, { status: 400 })
  const b = await request.json().catch(() => ({}))
  try {
    if (b.accion === 'pagar') return NextResponse.json({ paso: await pagarAhora(empresaId, auth.agent.nombre, auth.agent.email) })
    if (b.accion === 'mejorar') return NextResponse.json({ paso: await mejorarPlan(empresaId, { plan: String(b.plan || ''), periodo: b.periodo === 'anual' ? 'anual' : 'mensual', forma: b.forma, nombre: auth.agent.nombre, email: auth.agent.email }, mercadoDe(request.headers)) })
    if (b.accion === 'cambiar_forma') return NextResponse.json({ paso: await cambiarForma(empresaId, { forma: b.forma, nombre: auth.agent.nombre, email: auth.agent.email }, mercadoDe(request.headers)) })
    if (b.accion === 'baja') return NextResponse.json(await pedirBaja(empresaId, String(b.motivo || '').trim()))
    return NextResponse.json({ error: 'Acción no válida' }, { status: 400 })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo completar.' }, { status: 400 })
  }
}
