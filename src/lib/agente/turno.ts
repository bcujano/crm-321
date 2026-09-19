// Un turno de conversación con un gerente IA (o el Super Agente): modelo + herramientas + costo + memoria.
// Lo usan la barra del CRM (/api/agente) y WhatsApp (/api/agente/whatsapp).
import { getServiceClient } from '@/lib/supabase'
import type { AuthContext } from '@/lib/auth-helpers'
import { DEFINICIONES, ejecutar, type ResultadoAccion } from '@/lib/agente/herramientas'
import { GERENTES, promptSistema, type Departamento } from '@/lib/agente/gerentes'

// Gerentes de departamento: rápidos y baratos. Super Agente: el modelo más capaz.
const MODELO_GERENTE = process.env.AGENTE_MODELO || 'gpt-4.1-mini'
const MODELO_SUPER = process.env.SUPER_AGENTE_MODELO || 'gpt-4.1'
const PRECIOS: Record<string, [number, number]> = { 'gpt-4.1': [2, 8], 'gpt-4.1-mini': [0.4, 1.6] } // USD por millón (entrada, salida)
export const TOPE_MENSUAL_USD = Number(process.env.IA_TOPE_MENSUAL_USD || 50)
const MAX_PASOS = 6

export async function gastoDelMes(db = getServiceClient()) {
  const inicio = new Date(new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' }).slice(0, 8) + '01T00:00:00-05:00').toISOString()
  const { data } = await db.from('ia_uso').select('costo_usd').gte('created_at', inicio)
  return (data || []).reduce((t, f) => t + Number(f.costo_usd || 0), 0)
}

// Freno contra respuestas inventadas (patrón de laundry-vip): si el modelo dice que hizo algo
// pero ninguna acción se ejecutó en este turno, la respuesta se reemplaza.
const DICE_QUE_HIZO = /(^|[^\p{L}])(moví|registré|programé|envié|agendé|asigné|creé|actualicé|cambié|guardé|anoté)(?![\p{L}])/iu
function frenar(respuesta: string, acciones: ResultadoAccion[]) {
  if (acciones.length || !DICE_QUE_HIZO.test(respuesta)) return respuesta
  return 'No ejecuté ninguna acción en el sistema en este mensaje. Si quieres que lo haga, pídemelo de forma directa (por ejemplo: "mueve a Nisreen a contactado").'
}

export async function turnoAgente(p: {
  auth: AuthContext; pregunta: string; dep: Departamento; pantalla: string
  conversacionId?: string | null; titulo?: string; contexto?: string
}) {
  const db = getServiceClient()
  const { auth, pregunta, dep, pantalla } = p
  const modelo = dep === 'general' ? MODELO_SUPER : MODELO_GERENTE

  // Conversación: se continúa la existente (solo si es del usuario) o se crea una nueva.
  let conversacionId = p.conversacionId || null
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
      agent_id: auth.agent.id, departamento: dep, titulo: (p.titulo || pregunta).slice(0, 80),
    }).select('id').single()
    if (error) throw error
    conversacionId = data.id as string
  }

  const mensajes: any[] = [
    { role: 'system', content: promptSistema(dep, { nombre: auth.agent.nombre, rol: auth.agent.role }, pantalla) + (p.contexto || '') },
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
        headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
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
    respuesta = frenar(respuesta, acciones)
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

  return { conversacion_id: conversacionId, respuesta, acciones, departamento: dep, cargo: GERENTES[dep].cargo, costo }
}
