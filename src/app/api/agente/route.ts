import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { turnoAgente, gastoDelMes, TOPE_MENSUAL_USD } from '@/lib/agente/turno'
import { departamentoDe, GERENTES, type Departamento } from '@/lib/agente/gerentes'
import { clienteDe } from '@/lib/cliente-empresa'

export const maxDuration = 60

// GET ?conversacion_id=… → mensajes; sin parámetro → mis conversaciones recientes.
export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const db = await clienteDe(auth)
  const id = new URL(request.url).searchParams.get('conversacion_id')
  if (id) {
    const { data: conv } = await db.from('agente_conversaciones').select('*').eq('id', id).eq('agent_id', auth.agent.id).single()
    if (!conv) return NextResponse.json({ error: 'Conversación no encontrada' }, { status: 404 })
    const { data } = await db.from('agente_mensajes').select('rol,contenido,acciones,created_at').eq('conversacion_id', id).order('created_at')
    return NextResponse.json({ conversacion: conv, mensajes: data || [] })
  }
  const { data } = await db.from('agente_conversaciones').select('id,titulo,departamento,updated_at')
    .eq('agent_id', auth.agent.id).order('updated_at', { ascending: false }).limit(40)
  return NextResponse.json({ conversaciones: data || [], gerentes: GERENTES })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!process.env.OPENAI_API_KEY) return NextResponse.json({ error: 'OpenAI no configurado' }, { status: 500 })

  const body = await request.json()
  const pregunta = String(body.mensaje || '').trim().slice(0, 4000)
  if (!pregunta) return NextResponse.json({ error: 'Escribe una pregunta' }, { status: 400 })
  const pantalla = String(body.pantalla || '/').slice(0, 200)
  const dep: Departamento = (body.departamento && body.departamento in GERENTES) ? body.departamento : departamentoDe(pantalla)

  if ((await gastoDelMes()) >= TOPE_MENSUAL_USD) {
    return NextResponse.json({ error: `Se alcanzó el tope mensual de IA ($${TOPE_MENSUAL_USD}). Súbelo en la configuración si lo necesitas.` }, { status: 429 })
  }
  try {
    const contexto = body.registro ? `
Registro abierto en pantalla: ${JSON.stringify(body.registro).slice(0, 300)}` : ''
    const { costo: _c, ...r } = await turnoAgente({ auth, pregunta, dep, pantalla, conversacionId: body.conversacion_id, contexto })
    return NextResponse.json(r)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
