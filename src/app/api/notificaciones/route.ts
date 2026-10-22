import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { notificar } from '@/lib/notificar'
import { GERENTES } from '@/lib/agente/gerentes'
import { clienteDe } from '@/lib/cliente-empresa'

// Campana del CRM: mis notificaciones (las dirigidas a mí y, si soy admin, las generales).
export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  let q = (await clienteDe(auth)).from('notificaciones').select('id,nivel,departamento,titulo,detalle,enlace,leida,canal,entrega,created_at')
    .order('created_at', { ascending: false }).limit(30)
  q = auth.isAdmin ? q.or(`para_agent_id.is.null,para_agent_id.eq.${auth.agent.id}`) : q.eq('para_agent_id', auth.agent.id)
  const { data, error } = await q
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ notificaciones: data, sin_leer: (data || []).filter((n) => !n.leida).length })
}

// Marcar como leídas: { ids: [...] } o { todas: true }.
export async function PATCH(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const body = await request.json()
  let q = (await clienteDe(auth)).from('notificaciones').update({ leida: true })
  q = auth.isAdmin ? q.or(`para_agent_id.is.null,para_agent_id.eq.${auth.agent.id}`) : q.eq('para_agent_id', auth.agent.id)
  if (!body.todas) q = q.in('id', Array.isArray(body.ids) ? body.ids : [])
  const { error } = await q
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ ok: true })
}

// Crear una notificación desde n8n/motor (cabecera x-webhook-secret) o desde el CRM por un admin
// (p. ej. "llámame ahora con esto"). El nivel decide el canal: info → campana, importante → WhatsApp, critica → llamada.
export async function POST(request: NextRequest) {
  const secreto = request.headers.get('x-webhook-secret')
  const porSecreto = !!secreto && [process.env.N8N_WEBHOOK_SECRET, process.env.N8N_WEBHOOK_SECRET_NUEVO].includes(secreto)
  if (!porSecreto) {
    const auth = await verifyAuth(request)
    if (!auth?.isAdmin) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }
  const b = await request.json()
  if (!b.titulo || !['info', 'importante', 'critica'].includes(b.nivel)) {
    return NextResponse.json({ error: 'titulo y nivel (info|importante|critica) son obligatorios' }, { status: 400 })
  }
  const dep = b.departamento in GERENTES ? b.departamento : 'general'
  const r = await notificar({ nivel: b.nivel, departamento: dep, titulo: String(b.titulo).slice(0, 200), detalle: b.detalle ? String(b.detalle).slice(0, 2000) : undefined,
    enlace: b.enlace, clave: b.clave, opciones: b.opciones })
  return NextResponse.json(r)
}
