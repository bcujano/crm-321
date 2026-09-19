import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { getServiceClient } from '@/lib/supabase'
import { DEFINICIONES, ejecutar, type ResultadoAccion } from '@/lib/agente/herramientas'
import { departamentoDe, GERENTES, promptSistema, type Departamento } from '@/lib/agente/gerentes'

export const maxDuration = 60

// Gerentes de departamento: rápidos y baratos. Super Agente: el modelo más capaz.
const MODELO_GERENTE = process.env.AGENTE_MODELO || 'gpt-4.1-mini'
const MODELO_SUPER = process.env.SUPER_AGENTE_MODELO || 'gpt-4.1'
const PRECIOS: Record<string, [number, number]> = { 'gpt-4.1': [2, 8], 'gpt-4.1-mini': [0.4, 1.6] } // USD por millón (entrada, salida)
const TOPE_MENSUAL_USD = Number(process.env.IA_TOPE_MENSUAL_USD || 50)
const MAX_PASOS = 6

async function gastoDelMes(db: ReturnType<typeof getServiceClient>) {
  const inicio = new Date(new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' }).slice(0, 8) + '01T00:00:00-05:00').toISOString()
  const { data } = await db.from('ia_uso').select('costo_usd').gte('created_at', inicio)
  return (data || []).reduce((t, f) => t + Number(f.costo_usd || 0), 0)
}

// GET ?conversacion_id=… → mensajes; sin parámetro → mis conversaciones recientes.
export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const db = getServiceClient()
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
  const key = process.env.OPENAI_API_KEY
  if (!key) return NextResponse.json({ error: 'OpenAI no configurado' }, { status: 500 })

  const body = await request.json()
  const pregunta = String(body.mensaje || '').trim().slice(0, 4000)
  if (!pregunta) return NextResponse.json({ error: 'Escribe una pregunta' }, { status: 400 })
  const pantalla = String(body.pantalla || '/').slice(0, 200)
  const dep: Departamento = (body.departamento && body.departamento in GERENTES) ? body.departamento : departamentoDe(pantalla)
  const modelo = dep === 'general' ? MODELO_SUPER : MODELO_GERENTE
  const db = getServiceClient()

  if ((await gastoDelMes(db)) >= TOPE_MENSUAL_USD) {
    return NextResponse.json({ error: `Se alcanzó el tope mensual de IA ($${TOPE_MENSUAL_USD}). Súbelo en la configuración si lo necesitas.` }, { status: 429 })
  }

  // Conversación: se continúa la existente (solo si es del usuario) o se crea una nueva.
  let conversacionId: string | null = body.conversacion_id || null
  let historial: { role: string; content: string }[] = []
  if (conversacionId) {
    const { data: conv } = await db.from('agente_conversaciones').select('id').eq('id', conversacionId).eq('agent_id', auth.agent.id).single()
    if (!conv) conversacionId = null
    else {
      const { data } = await db.from('agente_mensajes').select('rol,contenido').eq('conversacion_id', conversacionId)
        .order('created_at', { ascending: false }).limit(16)
      historial = (data || []).reverse().map((m) => ({ role: m.rol, content: m.contenido }))
    }
  }
  if (!conversacionId) {
    const { data, error } = await db.from('agente_conversaciones').insert({
      agent_id: auth.agent.id, departamento: dep, titulo: pregunta.slice(0, 80),
    }).select('id').single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    conversacionId = data.id
  }

  const contexto = body.registro ? `\nRegistro abierto en pantalla: ${JSON.stringify(body.registro).slice(0, 300)}` : ''
  const mensajes: any[] = [
    { role: 'system', content: promptSistema(dep, { nombre: auth.agent.nombre, rol: auth.agent.role }, pantalla) + contexto },
    ...historial,
    { role: 'user', content: pregunta },
  ]
  const acciones: ResultadoAccion[] = []
  const usadas: { herramienta: string; argumentos: unknown; error?: string }[] = []
  let entrada = 0, salida = 0, respuesta = ''

  try {
    for (let paso = 0; paso < MAX_PASOS; paso++) {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: modelo, temperature: 0.3, messages: mensajes,
          tools: DEFINICIONES.map((d) => ({ type: 'function', function: d })),
        }),
      })
      const datos = await res.json()
      if (!res.ok) throw new Error(datos.error?.message || `OpenAI ${res.status}`)
      entrada += datos.usage?.prompt_tokens || 0
      salida += datos.usage?.completion_tokens || 0
      const msg = datos.choices[0].message
      mensajes.push(msg)
      if (!msg.tool_calls?.length) { respuesta = msg.content || ''; break }
      for (const llamada of msg.tool_calls) {
        let args: any = {}
        try { args = JSON.parse(llamada.function.arguments || '{}') } catch {}
        let resultado: unknown
        try {
          resultado = await ejecutar(llamada.function.name, args, auth, acciones)
          usadas.push({ herramienta: llamada.function.name, argumentos: args })
        } catch (e: any) {
          resultado = { error: e.message }
          usadas.push({ herramienta: llamada.function.name, argumentos: args, error: e.message })
        }
        mensajes.push({ role: 'tool', tool_call_id: llamada.id, content: JSON.stringify(resultado).slice(0, 24000) })
      }
    }
    if (!respuesta) respuesta = 'No alcancé a completar la respuesta. Pregúntame algo más específico.'
  } catch (e: any) {
    respuesta = `No pude responder: ${e.message}`
  }

  const [pe, ps] = PRECIOS[modelo] || PRECIOS['gpt-4.1']
  const costo = (entrada * pe + salida * ps) / 1e6
  await Promise.all([
    db.from('agente_mensajes').insert([
      { conversacion_id: conversacionId, rol: 'user', contenido: pregunta, pantalla },
      { conversacion_id: conversacionId, rol: 'assistant', contenido: respuesta, herramientas: usadas, acciones: acciones.length ? acciones : null, pantalla },
    ]),
    db.from('agente_conversaciones').update({ updated_at: new Date().toISOString() }).eq('id', conversacionId),
    db.from('ia_uso').insert({ modulo: dep === 'general' ? 'super_agente' : `agente_${dep}`, modelo, tokens_entrada: entrada, tokens_salida: salida, costo_usd: costo, agent_id: auth.agent.id }),
  ])

  return NextResponse.json({ conversacion_id: conversacionId, respuesta, acciones, departamento: dep, cargo: GERENTES[dep].cargo })
}
