// Soporte de plataforma: el superadmin de la plataforma (321) gestiona a las empresas clientes. Solo él; todo queda en la auditoría.
//  POST { accion: 'entrar' | 'salir' | 'suspender' | 'reactivar' | 'regalar_dias' | 'marcar_pago', empresa_id, dias? }
//  Estar «dentro» de una empresa lo hace el navegador con la cabecera x-empresa-activa (lib/suscripciones/soporte.ts); aquí solo se registra.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { esSuperadminDePlataforma } from '@/lib/suscripciones/soporte'
import { accionDeSoporte, registroDeSoporte, type AccionSoporte } from '@/lib/suscripciones/servidor'

const ACCIONES: AccionSoporte[] = ['entrar', 'salir', 'suspender', 'reactivar', 'regalar_dias', 'marcar_pago', 'eliminar']

async function plataforma(request: NextRequest) {
  const auth = await verifyAuth(request)
  // Con la cabecera x-empresa-activa el empresa_id de la sesión es el de la empresa visitada: se mira la propia.
  const propia = auth ? { role: auth.agent.role, empresa_id: auth.agent.empresa_propia_id ?? auth.agent.empresa_id } : null
  return auth && propia && esSuperadminDePlataforma(propia) ? auth : null
}

export async function POST(request: NextRequest) {
  const auth = await plataforma(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  if (!ACCIONES.includes(b.accion) || !/^[0-9a-f-]{36}$/i.test(String(b.empresa_id || ''))) return NextResponse.json({ error: 'Pedido no válido.' }, { status: 400 })
  try {
    return NextResponse.json({ ok: true, ...(await accionDeSoporte({ id: auth.agent.id, nombre: auth.agent.nombre }, { accion: b.accion, empresaId: b.empresa_id, dias: b.dias })) })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo completar.' }, { status: 400 })
  }
}

export async function GET(request: NextRequest) {
  const auth = await plataforma(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const id = new URL(request.url).searchParams.get('empresa_id') || ''
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Falta la empresa.' }, { status: 400 })
  return NextResponse.json({ registro: await registroDeSoporte(id) })
}
