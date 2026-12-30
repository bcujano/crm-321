// Dirección → Planes: la plataforma (321) administra los planes que vende y ve a sus clientes. Solo el superadmin de la plataforma.
//  GET   → todos los planes (también los no publicados), las suscripciones con su empresa, y lo que falta para cobrar.
//  PATCH → { id, ...campos } edita un plan (precio, texto, publicar). Cambiar un precio no toca a quien ya contrató: su precio quedó congelado.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { EMPRESA_321 } from '@/lib/empresa-solicitud'
import { editarPlan, panelDePlanes } from '@/lib/suscripciones/servidor'
import { paypalConfigurado, webhookPaypalConfigurado } from '@/lib/suscripciones/paypal'
import { payphoneConfigurado } from '@/lib/academy/payphone'

async function plataforma(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth || auth.agent.role !== 'superadmin') return null
  const e = auth.agent.empresa_propia_id ?? auth.agent.empresa_id
  return !e || e === EMPRESA_321 ? auth : null
}

export async function GET(request: NextRequest) {
  if (!(await plataforma(request))) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  try {
    return NextResponse.json({ ...(await panelDePlanes()), cobro: { paypal: paypalConfigurado(), paypal_aviso: webhookPaypalConfigurado(), payphone: payphoneConfigurado() } })
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 }) }
}

const dinero = (v: unknown) => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= 100000 ? Math.round(n * 100) / 100 : undefined }
const entero = (v: unknown) => (v === null || v === '' ? null : Number.isInteger(Number(v)) && Number(v) >= 0 ? Number(v) : undefined)

export async function PATCH(request: NextRequest) {
  if (!(await plataforma(request))) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  if (!b.id) return NextResponse.json({ error: 'Falta el plan.' }, { status: 400 })
  const c: Record<string, unknown> = {}
  if (typeof b.nombre === 'string' && b.nombre.trim()) c.nombre = b.nombre.trim().slice(0, 80)
  if (typeof b.descripcion === 'string') c.descripcion = b.descripcion.trim().slice(0, 300)
  if (Array.isArray(b.caracteristicas)) c.caracteristicas = b.caracteristicas.map((x: unknown) => String(x).trim().slice(0, 120)).filter(Boolean).slice(0, 12)
  if (b.precio_mensual !== undefined) { const n = dinero(b.precio_mensual); if (n && n > 0) c.precio_mensual = n }
  if (b.precio_anual !== undefined) { if (b.precio_anual === null || b.precio_anual === '') c.precio_anual = null; else { const n = dinero(b.precio_anual); if (n && n > 0) c.precio_anual = n } }
  if (b.cuota_inicial !== undefined) { const n = dinero(b.cuota_inicial); if (n !== undefined) c.cuota_inicial = n }
  for (const k of ['precio_usa_mensual', 'precio_usa_anual', 'cuota_usa']) if (b[k] !== undefined) { if (b[k] === null || b[k] === '') c[k] = null; else { const n = dinero(b[k]); if (n !== undefined && n > 0) c[k] = n } }
  if (b.usuarios_max !== undefined) { const n = entero(b.usuarios_max); if (n !== undefined) c.usuarios_max = n }
  if (b.leads_max !== undefined) { const n = entero(b.leads_max); if (n !== undefined) c.leads_max = n }
  if (typeof b.publicado === 'boolean') c.publicado = b.publicado
  if (!Object.keys(c).length) return NextResponse.json({ error: 'Nada que cambiar.' }, { status: 400 })
  try { return NextResponse.json({ plan: await editarPlan(String(b.id), c) }) } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo guardar.' }, { status: 500 }) }
}
