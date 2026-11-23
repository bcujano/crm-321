// «Preguntar» sobre una decisión (Byron, 2026-11-23: «poder preguntar algo que no entienda, que no sea solo sí o no, y que me responda»).
// Responde el Super Agente con la decisión como contexto (título, contexto, recomendación, sesión de origen y el detalle de su «Para
// dirección»), con sus herramientas de SOLO LECTURA para datos reales del CRM (regla C: ningún número lo escribe el modelo). Modelo rápido
// (módulo propio → Haiku; ia-chat.modeloClaude). La conversación queda guardada en la decisión.
// Si Byron contesta libre («sí, pero con $3»), el agente la marca «respondida con nota»; si no puede responder, la marca «para dirección».
import type { AuthContext } from '@/lib/auth-helpers'
import { DEFINICIONES, ejecutar, type ResultadoAccion } from '@/lib/agente/herramientas'
import { promptSistema } from '@/lib/agente/gerentes'
import { agenteConHerramientas, SIN_IA, type Herramienta } from '@/lib/ia-herramientas'
import { anotarConversacion, NOMBRE_URGENCIA, type Decision, type MensajeDecision } from '@/lib/direccion/decisiones'

type Db = { from: (t: string) => any }
export const MODULO_PREGUNTAR = 'direccion_decisiones'
/** Las herramientas que cambian datos no entran: en este chat solo se consulta. */
const SOLO_LECTURA = new Set(['mover_etapa', 'registrar_nota', 'programar_whatsapp'])

const MARCAR: Herramienta = {
  name: 'marcar_decision',
  description: 'Marca la decisión que se está conversando. «con_nota»: Byron dio una respuesta propia o con condiciones (por ejemplo «sí, pero con $3», «no, mejor el lunes»); pasa en «nota» su respuesta en sus palabras, corta. «para_direccion»: no puedes responder su pregunta con el detalle ni con las herramientas. No la uses si Byron solo pregunta o pide que le expliques.',
  parameters: { type: 'object', properties: { tipo: { type: 'string', enum: ['con_nota', 'para_direccion'] }, nota: { type: 'string', description: 'Solo con con_nota: la respuesta de Byron, máximo 200 caracteres.' } }, required: ['tipo'] },
}

export function contextoDecision(d: Decision) {
  return `

DECISIÓN QUE BYRON ESTÁ MIRANDO (Dirección → Decisiones, #${d.numero})
- Título: ${d.titulo}
- Contexto: ${d.contexto || 'sin contexto'}
- Urgencia: ${NOMBRE_URGENCIA[d.urgencia]}
- Recomendación de dirección: ${d.recomendacion || 'sin recomendación'}
- Sesión que la pidió: ${d.sesion || 'sin dato'}${d.handoff ? ` (su informe: ${d.handoff})` : ''}
- Detalle de esa sesión («Para dirección»):
${d.detalle || 'SIN DETALLE: la sesión no dejó explicación. Si la pregunta lo necesita, dilo y márcala para dirección.'}

CÓMO RESPONDES EN ESTE CHAT
- Byron tiene TDAH: 3 a 5 líneas como máximo, primero la respuesta, sin relleno.
- Las cifras salen SOLO del detalle de arriba o de una herramienta consultada en este mensaje, y dices de dónde salen. Si no hay dato, di que no lo hay. Nunca estimes.
- No ejecutas nada: solo explicas y consultas. Byron decide con Sí, No o Después, o contestándote libre.
- Si Byron te da una respuesta propia o con condiciones, usa marcar_decision con tipo «con_nota» y dile que dirección la va a leer.
- Si no puedes responder con el detalle ni con tus herramientas, dilo en una línea y usa marcar_decision con tipo «para_direccion».`
}

export async function preguntarDecision(db: Db, auth: AuthContext, d: Decision, mensaje: string): Promise<{ error: string } | { decision: Decision; respuesta: MensajeDecision }> {
  const ahora = new Date().toISOString()
  const historial = (d.conversacion || []).slice(-12).map((m) => ({ role: m.rol === 'byron' ? 'user' : 'assistant', content: m.texto }))
  let marca: { conNota?: string | null; paraDireccion?: boolean } = {}
  const acciones: ResultadoAccion[] = []
  const herramientas = [...(DEFINICIONES as unknown as Herramienta[]).filter((h) => !SOLO_LECTURA.has(h.name)), MARCAR]
  const r = await agenteConHerramientas({
    modulo: MODULO_PREGUNTAR, nivel: 'rapido', openaiModelo: 'gpt-4.1-mini',
    system: promptSistema('general', { nombre: auth.agent.nombre, rol: auth.agent.role }, '/direccion/decisiones') + contextoDecision(d),
    historial: [...historial, { role: 'user', content: mensaje }],
    herramientas,
    ejecutar: async (nombre, args) => {
      if (nombre === 'marcar_decision') {
        marca = args.tipo === 'con_nota' ? { conNota: String(args.nota || mensaje).slice(0, 200) } : { paraDireccion: true }
        return { ok: true }
      }
      if (SOLO_LECTURA.has(nombre)) return { error: 'En este chat solo se consulta.' }
      return ejecutar(nombre, args, auth, acciones)
    },
    maxPasos: 5, maxTokens: 700, temperature: 0.2, extra: { agent_id: auth.agent.id, decision: d.numero },
  })
  let texto = r.texto
  if (!texto) { texto = r.fallo ? SIN_IA : 'No alcancé a responder. Se la paso a dirección.'; marca = { ...marca, paraDireccion: !marca.conNota } }
  const respuesta: MensajeDecision = { rol: 'agente', texto, en: new Date().toISOString(), costo: r.costo, modelo: r.modelo }
  const g = await anotarConversacion(db, d.numero, [{ rol: 'byron', texto: mensaje, en: ahora }, respuesta], marca, auth.agent.nombre || auth.agent.id)
  return 'error' in g ? g : { decision: g.decision, respuesta }
}
