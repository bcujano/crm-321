// Bienvenida de AiUDA de un cliente (ver lib/aiuda/bienvenida.ts).
//  GET                                   → bienvenida, texto que recibiría y si el envío automático está encendido.
//  POST  { accion: 'preparar', componentes? }   → la prepara a mano (cliente cerrado sin aviso de CREATOR).
//  PATCH { componentes?, aprobada?, enviar_en?, cancelar?, reactivar? } → cambios desde la ficha.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { esDeOtraEmpresa } from '@/lib/empresa-sesion'
import { activa } from '@/lib/automatizaciones'
import { guardarBienvenida, leerBienvenida, leerConfigBienvenida, prepararBienvenida, vistaPrevia } from '@/lib/aiuda/bienvenida'

async function permitido(request: NextRequest, params: Promise<{ id: string }>) {
  const auth = await verifyAuth(request)
  if (!auth) return { error: NextResponse.json({ error: 'No autorizado' }, { status: 401 }) }
  const { id } = await params
  const db = await clienteDe(auth)
  const { data: lead } = await db.from('leads').select('id,agent_id,empresa_id').eq('id', id).maybeSingle()
  if (!lead || esDeOtraEmpresa(auth, lead) || (!auth.isAdmin && lead.agent_id !== auth.agent.id)) return { error: NextResponse.json({ error: 'Acceso denegado' }, { status: 403 }) }
  return { id, quien: auth.agent.nombre || auth.agent.email || auth.agent.id }
}

async function respuesta(id: string) {
  const [b, cfg, automatico] = await Promise.all([leerBienvenida(id), leerConfigBienvenida(), activa('bienvenida_aiuda', false)])
  return { bienvenida: b, texto: b ? await vistaPrevia(id, b.componentes) : null, plantilla: cfg?.plantilla || null, hora: cfg?.hora ?? 7, automatico }
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const p = await permitido(request, params); if ('error' in p) return p.error
  return NextResponse.json(await respuesta(p.id))
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const p = await permitido(request, params); if ('error' in p) return p.error
  const b = await request.json().catch(() => ({}))
  if (b.accion !== 'preparar') return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
  const r = await prepararBienvenida({ lead_id: p.id, componentes: b.componentes })
  if ('omitida' in r && !('bienvenida' in r)) return NextResponse.json({ error: `No se preparó: ${r.omitida}.` }, { status: 400 })
  return NextResponse.json(await respuesta(p.id))
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const p = await permitido(request, params); if ('error' in p) return p.error
  const b = await request.json().catch(() => ({}))
  try {
    await guardarBienvenida(p.id, { componentes: b.componentes, aprobada: typeof b.aprobada === 'boolean' ? b.aprobada : undefined, enviar_en: b.enviar_en, cancelar: b.cancelar === true, reactivar: b.reactivar === true }, String(p.quien))
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo guardar' }, { status: 400 }) }
  return NextResponse.json(await respuesta(p.id))
}
