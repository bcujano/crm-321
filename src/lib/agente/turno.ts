// Un turno de conversación con un gerente IA (o el Super Agente): modelo + herramientas + costo + memoria.
// Lo usan la barra del CRM (/api/agente) y WhatsApp (/api/agente/whatsapp).
import { getServiceClient } from '@/lib/supabase'
import type { AuthContext } from '@/lib/auth-helpers'
import { DEFINICIONES, ejecutar, estadoPausaPlantillas, type ResultadoAccion } from '@/lib/agente/herramientas'
import { GERENTES, promptSistema, type Departamento } from '@/lib/agente/gerentes'
import { agenteConHerramientas, SIN_IA } from '@/lib/ia-herramientas'
import { esPlataforma } from '@/lib/ia-llaves'
import { HERRAMIENTAS_DIRECCION, ejecutarOrdenDireccion, esOrdenDireccion } from '@/lib/comandante'

// Gerentes de departamento: Claude Haiku (rápido). Super Agente: Claude Sonnet (capaz). OpenAI queda de respaldo (lib/ia-herramientas.ts).
const MODELO_GERENTE = process.env.AGENTE_MODELO || 'gpt-4.1-mini'
const MODELO_SUPER = process.env.SUPER_AGENTE_MODELO || 'gpt-4.1'
export const TOPE_MENSUAL_USD = Number(process.env.IA_TOPE_MENSUAL_USD || 50)
const MAX_PASOS = 6
// Regla C: cada cifra sale de una consulta hecha en ESTE mensaje (prueba con Haiku, 19-nov: repetía cifras de la conversación anterior).
const CIFRAS_FRESCAS = `

CIFRAS: toda cifra, nombre o estado que des en esta respuesta debe salir de una herramienta consultada en ESTE mensaje. No repitas datos de mensajes anteriores de la conversación (pueden estar viejos) y no menciones fallas de mensajes anteriores.`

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
  const openaiModelo = dep === 'general' ? MODELO_SUPER : MODELO_GERENTE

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

  const acciones: ResultadoAccion[] = []
  const usadas: { herramienta: string; argumentos: unknown; error?: string }[] = []
  const r = await agenteConHerramientas({
    modulo: dep === 'general' ? 'super_agente' : `agente_${dep}`, nivel: 'rapido', openaiModelo,
    system: promptSistema(dep, { nombre: auth.agent.nombre, rol: auth.agent.role }, pantalla) + (p.contexto || '') + CIFRAS_FRESCAS,
    historial: [...historial, { role: 'user', content: pregunta }],
    // El Super Agente es el único asistente del dueño (19-nov): además de consultar, ejecuta las órdenes de dirección (antes «comandante»).
    herramientas: [...(DEFINICIONES as unknown as { name: string; description: string; parameters: Record<string, unknown> }[]), ...(dep === 'general' && auth.isAdmin ? HERRAMIENTAS_DIRECCION : [])],
    ejecutar: async (nombre, args) => {
      try {
        let res: unknown
        if (dep === 'general' && auth.isAdmin && esOrdenDireccion(nombre)) {
          res = await ejecutarOrdenDireccion(nombre, args)
          acciones.push({ tipo: nombre, lead_id: typeof args.lead_id === 'string' ? args.lead_id : undefined, detalle: `${nombre.replace(/_/g, ' ')}${args.lead_id ? ` (${String(args.lead_id).slice(0, 8)})` : ''}` })
        } else res = await ejecutar(nombre, args, auth, acciones)
        usadas.push({ herramienta: nombre, argumentos: args })
        return res
      } catch (e) {
        usadas.push({ herramienta: nombre, argumentos: args, error: (e as Error).message })
        throw e
      }
    },
    maxPasos: MAX_PASOS, temperature: 0.3, extra: { agent_id: auth.agent.id }, cifrasConHerramienta: true, empresaId: auth.agent.empresa_id,
  })
  let respuesta: string
  if (r.fallo && !r.texto) {
    // Nunca un error técnico al usuario: texto corto en español; el detalle queda guardado con el mensaje.
    usadas.push({ herramienta: 'falla_ia', argumentos: null, error: r.fallo.slice(0, 500) })
    respuesta = acciones.length
      ? `Ejecuté ${acciones.length === 1 ? 'una acción' : `${acciones.length} acciones`} (${acciones.map((x) => x.detalle).join('; ').slice(0, 400)}), pero no alcancé a terminar la respuesta: falló el servicio de inteligencia artificial. Quedó registrado.`
      : SIN_IA
  } else {
    respuesta = frenar(r.texto || 'No alcancé a completar la respuesta. Pregúntame algo más específico.', acciones)
  }
  // Veracidad (control fijo): si habla de seguimientos con la pausa de plantillas activa y no lo dice, se agrega el aviso con la cifra real.
  if (esPlataforma(auth.agent.empresa_id) && /seguimiento/i.test(respuesta) && !/pausa/i.test(respuesta)) {
    const pausa = await estadoPausaPlantillas().catch(() => ({ activa: false, retenidos: 0 }))
    if (pausa.activa) respuesta += `

⏸️ Ojo: los seguimientos con plantilla están *en pausa hasta que se pague Meta* (${pausa.retenidos} retenidos). Solo salen los que van dentro de la ventana de 24 h.`
  }
  const costo = r.costo

  await Promise.all([
    db.from('agente_mensajes').insert([
      { conversacion_id: conversacionId, rol: 'user', contenido: pregunta, pantalla },
      { conversacion_id: conversacionId, rol: 'assistant', contenido: respuesta, herramientas: usadas, acciones: acciones.length ? acciones : null, pantalla },
    ]),
    db.from('agente_conversaciones').update({ updated_at: new Date().toISOString() }).eq('id', conversacionId),
  ])

  return { conversacion_id: conversacionId, respuesta, acciones, departamento: dep, cargo: GERENTES[dep].cargo, costo }
}
