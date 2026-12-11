// Agentes con herramientas (Super Agente, gerentes del CRM, gerente IA de WhatsApp): el mismo criterio que `lib/ia-chat.ts`.
// Primero Claude (modelo según `modeloClaude`: Haiku salvo prueba) con el tope mensual de la llave; si falla ANTES de ejecutar alguna acción,
// los respaldos de `respaldos()` en orden (Gemini, OpenAI). Si alguno ya ejecutó acciones, no se repite nada con otro modelo (se duplicarían
// envíos o cambios). Nunca devuelve un error técnico: si fallan todos, devuelve `fallo` con el detalle (para registrarlo) y el texto lo pone quien llama.
import { costoDe, errorDeRespaldo, gastoClaudeDelMes, modeloClaude, prepararParaClaude, respaldos, TOPE_ANTHROPIC_USD, type MensajeIA, type NivelIA, type ProveedorIA, type Respaldo } from '@/lib/ia-chat'
import { getServiceClient } from '@/lib/supabase'
import { esPlataforma, hayAlguna, llavesDe, SinLlaveIA } from '@/lib/ia-llaves'
import { aHoraQuito, sinUTC } from '@/lib/hora-quito'

export type Herramienta = { name: string; description: string; parameters: Record<string, unknown> }
export type ResultadoAgente = {
  texto: string; proveedor: ProveedorIA | null; modelo: string; costo: number; entrada: number; salida: number
  herramientasUsadas: number; fallo?: string
}


/** Texto en español para el usuario cuando la IA no pudo responder. El detalle técnico queda en el registro, nunca en pantalla. */
export const SIN_IA = 'No pude responder ahora: falló el servicio de inteligencia artificial. Quedó registrado; inténtalo de nuevo en unos minutos.'

type Ejecutar = (nombre: string, args: Record<string, unknown>) => Promise<unknown>

async function conClaude(llave: string, modelo: string, system: string, historial: MensajeIA[], herramientas: Herramienta[], ejecutar: Ejecutar, o: { maxPasos: number; maxTokens: number; timeoutMs: number; limiteSalida: number; forzarHerramienta?: boolean }, cuenta: { usadas: number }) {
  const p = prepararParaClaude(system, historial)
  const messages: { role: 'user' | 'assistant'; content: unknown }[] = p.messages
  const tools = herramientas.map((h, i) => ({
    name: h.name, description: h.description, input_schema: h.parameters,
    ...(i === herramientas.length - 1 ? { cache_control: { type: 'ephemeral' } } : {}),
  }))
  const sistema = [{ type: 'text', text: p.system, cache_control: { type: 'ephemeral' } }]
  let entrada = 0, salida = 0
  for (let paso = 0; paso < o.maxPasos; paso++) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': llave, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      // Sonnet 5.5 no acepta «disabled»: su mínimo es «between_tools» (no piensa antes de responder; las notas entre herramientas
      // vuelven como bloques de razonamiento y se devuelven tal cual en el siguiente turno, como hace este bucle).
      body: JSON.stringify({ model: modelo, max_tokens: o.maxTokens, system: sistema, tools, messages, ...(o.forzarHerramienta && paso === 0 ? { tool_choice: { type: 'any' } } : {}), thinking: { type: /^claude-sonnet-5-5/.test(modelo) ? 'between_tools' : 'disabled' } }),
      signal: AbortSignal.timeout(o.timeoutMs),
    })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(`Claude ${r.status}: ${j?.error?.message || ''}`.slice(0, 240))
    const u = j.usage || {}
    entrada += Math.round(Number(u.input_tokens || 0) + Number(u.cache_creation_input_tokens || 0) * 1.25 + Number(u.cache_read_input_tokens || 0) * 0.1)
    salida += Number(u.output_tokens || 0)
    if (j.stop_reason === 'refusal') throw new Error('Claude rechazó responder')
    const bloques = (j.content || []) as { type: string; text?: string; id?: string; name?: string; input?: Record<string, unknown> }[]
    messages.push({ role: 'assistant', content: bloques })
    const llamadas = bloques.filter((b) => b.type === 'tool_use')
    if (!llamadas.length) {
      const texto = bloques.filter((b) => b.type === 'text').map((b) => b.text || '').join('').trim()
      return { texto, entrada, salida }
    }
    const resultados = []
    for (const ll of llamadas) {
      let res: unknown, esError = false
      try { res = aHoraQuito(await ejecutar(String(ll.name), ll.input || {})) } catch (e) { res = { error: (e as Error).message }; esError = true }
      cuenta.usadas++
      resultados.push({ type: 'tool_result', tool_use_id: ll.id, content: JSON.stringify(res ?? null).slice(0, o.limiteSalida), ...(esError ? { is_error: true } : {}) })
    }
    messages.push({ role: 'user', content: resultados })
  }
  return { texto: '', entrada, salida }
}

/** Gemini no acepta `additionalProperties` ni objetos sin propiedades en las herramientas: se quitan (no cambia lo que la herramienta pide). */
export function esquemaParaGemini(s: unknown): unknown {
  if (Array.isArray(s)) return s.map(esquemaParaGemini)
  if (!s || typeof s !== 'object') return s
  const o: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(s)) if (k !== 'additionalProperties' && k !== '$schema') o[k] = esquemaParaGemini(v)
  return o
}
function herramientaCompatible(h: Herramienta, proveedor: Respaldo['proveedor']) {
  if (proveedor !== 'google') return { type: 'function', function: h }
  const p = esquemaParaGemini(h.parameters) as { properties?: Record<string, unknown> }
  const vacio = !p.properties || !Object.keys(p.properties).length
  return { type: 'function', function: { name: h.name, description: h.description, ...(vacio ? {} : { parameters: p }) } }
}

/** Bucle de herramientas en formato OpenAI (chat/completions): sirve para todos los respaldos. El mensaje del modelo se devuelve tal cual
 * en el siguiente paso (Gemini necesita su firma de razonamiento, que viene dentro de `tool_calls`). */
async function conCompatible(rs: Respaldo, system: string, historial: MensajeIA[], herramientas: Herramienta[], ejecutar: Ejecutar, o: { maxPasos: number; timeoutMs: number; limiteSalida: number; temperature?: number }, cuenta: { usadas: number }) {
  const mensajes: Record<string, unknown>[] = [{ role: 'system', content: system }, ...historial]
  const tools = herramientas.map((h) => herramientaCompatible(h, rs.proveedor))
  let entrada = 0, salida = 0
  for (let paso = 0; paso < o.maxPasos; paso++) {
    const r = await fetch(rs.url, {
      method: 'POST', headers: { Authorization: `Bearer ${rs.llave}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: rs.modelo, messages: mensajes, tools, ...(o.temperature !== undefined ? { temperature: o.temperature } : {}) }),
      signal: AbortSignal.timeout(o.timeoutMs),
    })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(errorDeRespaldo(rs, r.status, j))
    entrada += Number(j.usage?.prompt_tokens || 0); salida += Number(j.usage?.completion_tokens || 0)
    const msg = j.choices?.[0]?.message || {}
    mensajes.push(msg)
    if (!msg.tool_calls?.length) return { texto: String(msg.content || '').trim(), entrada, salida }
    for (const ll of msg.tool_calls) {
      let args: Record<string, unknown> = {}
      try { args = JSON.parse(ll.function.arguments || '{}') } catch { /* sin argumentos */ }
      let res: unknown
      try { res = aHoraQuito(await ejecutar(ll.function.name, args)) } catch (e) { res = { error: (e as Error).message } }
      cuenta.usadas++
      mensajes.push({ role: 'tool', tool_call_id: ll.id, content: JSON.stringify(res ?? null).slice(0, o.limiteSalida) })
    }
  }
  return { texto: '', entrada, salida }
}

async function anotar(modulo: string, modelo: string, entrada: number, salida: number, costo: number, extra: Record<string, unknown>) {
  const db = getServiceClient()
  const fila = { modulo, modelo, tokens_entrada: entrada, tokens_salida: salida, costo_usd: costo }
  const r = await db.from('ia_uso').insert({ ...fila, ...extra })
  if (r.error) await db.from('ia_uso').insert(fila)
}

/** Un turno de un agente con herramientas. `historial` ya trae el mensaje nuevo al final. Nunca lanza error. */
export async function agenteConHerramientas(o: {
  modulo: string; nivel: NivelIA; system: string; historial: MensajeIA[]; herramientas: Herramienta[]; ejecutar: Ejecutar
  openaiModelo?: string; maxPasos?: number; maxTokens?: number; timeoutMs?: number; limiteSalida?: number; temperature?: number
  /** Control fijo (regla C): si responde con cifras sin haber consultado ninguna herramienta en este turno, se repite obligándolo a consultar. */
  cifrasConHerramienta?: boolean
  extra?: Record<string, unknown>
  /** Empresa que consulta: una empresa cliente usa SOLO sus llaves de IA; sin dato, las del servidor. */
  empresaId?: string | null
}): Promise<ResultadoAgente> {
  const maxPasos = o.maxPasos || 6, timeoutMs = o.timeoutMs || 45000, limiteSalida = o.limiteSalida || 24000, extra = o.extra || {}
  // La conversación previa también en hora de Quito: si el modelo ve «UTC» en un mensaje viejo, intenta «corregirlo» y la frase sale rara.
  o = { ...o, historial: o.historial.map((m) => ({ ...m, content: sinUTC(String(m.content || '')) })) }
  const cuenta = { usadas: 0 }
  const fallos: string[] = []
  const propias = o.empresaId && !esPlataforma(o.empresaId) ? await llavesDe(o.empresaId) : null
  if (propias && !hayAlguna(propias)) return { texto: new SinLlaveIA().message, proveedor: null, modelo: '', costo: 0, entrada: 0, salida: 0, herramientasUsadas: 0, fallo: 'sin llave de IA' }
  const llaveClaude = propias ? propias.anthropic : process.env.ANTHROPIC_API_KEY
  if (llaveClaude && process.env.IA_PROVEEDOR !== 'openai') {
    const modelo = modeloClaude(o.modulo)
    try {
      if (!propias && (await gastoClaudeDelMes()) >= TOPE_ANTHROPIC_USD) throw new Error(`tope mensual de Claude (${TOPE_ANTHROPIC_USD} USD) alcanzado`)
      let r = await conClaude(llaveClaude, modelo, o.system, o.historial, o.herramientas, o.ejecutar, { maxPasos, maxTokens: o.maxTokens || 1500, timeoutMs, limiteSalida }, cuenta)
      // Cifras sin consulta en este turno (las sacó de mensajes anteriores): se repite obligando a usar una herramienta. Sonnet 5.5 no acepta forzarla.
      // También si dice que «no pudo consultar» sin haber intentado ninguna herramienta (pasó con Haiku el 22-nov).
      if (o.cifrasConHerramienta && !cuenta.usadas && (/\d{2,}/.test(r.texto) || /no (pude|puedo|logr[eé]) (consultar|revisar|acceder|ver|obtener)/i.test(r.texto)) && !/^claude-sonnet-5-5/.test(modelo)) {
        const r2 = await conClaude(llaveClaude, modelo, o.system, o.historial, o.herramientas, o.ejecutar, { maxPasos, maxTokens: o.maxTokens || 1500, timeoutMs, limiteSalida, forzarHerramienta: true }, cuenta)
        r = { texto: r2.texto, entrada: r.entrada + r2.entrada, salida: r.salida + r2.salida }
      }
      const costo = costoDe(modelo, r.entrada, r.salida)
      await anotar(o.modulo, modelo, r.entrada, r.salida, costo, extra).catch(() => undefined)
      return { texto: sinUTC(r.texto), proveedor: 'anthropic', modelo, costo, entrada: r.entrada, salida: r.salida, herramientasUsadas: cuenta.usadas }
    } catch (e) {
      fallos.push((e as Error).message)
      console.warn(`[ia-herramientas] ${o.modulo}: Claude falló (${(e as Error).message})`)
    }
    // Ya ejecutó acciones con Claude: no se repite el turno con otro modelo.
    if (cuenta.usadas) return { texto: '', proveedor: null, modelo: modeloClaude(o.modulo), costo: 0, entrada: 0, salida: 0, herramientasUsadas: cuenta.usadas, fallo: fallos.join(' · ') }
  }
  const lista = respaldos(o.nivel, o.openaiModelo, propias || undefined)
  if (!lista.length) fallos.push('sin llave de ningún respaldo')
  for (const rs of lista) {
    try {
      const r = await conCompatible(rs, o.system, o.historial, o.herramientas, o.ejecutar, { maxPasos, timeoutMs, limiteSalida, temperature: o.temperature }, cuenta)
      const costo = costoDe(rs.modelo, r.entrada, r.salida)
      await anotar(o.modulo, rs.modelo, r.entrada, r.salida, costo, extra).catch(() => undefined)
      return { texto: sinUTC(r.texto), proveedor: rs.proveedor, modelo: rs.modelo, costo, entrada: r.entrada, salida: r.salida, herramientasUsadas: cuenta.usadas, ...(fallos.length ? { fallo: fallos.join(' · ') } : {}) }
    } catch (e) {
      fallos.push((e as Error).message)
      console.warn(`[ia-herramientas] ${o.modulo}: ${rs.nombre} falló (${(e as Error).message})`)
    }
    // Este respaldo ya ejecutó acciones: no se repite el turno con el siguiente.
    if (cuenta.usadas) return { texto: '', proveedor: null, modelo: rs.modelo, costo: 0, entrada: 0, salida: 0, herramientasUsadas: cuenta.usadas, fallo: fallos.join(' · ') }
  }
  console.error(`[ia-herramientas] ${o.modulo}: sin respuesta de IA (${fallos.join(' · ')})`)
  return { texto: '', proveedor: null, modelo: lista[lista.length - 1]?.modelo || modeloClaude(o.modulo), costo: 0, entrada: 0, salida: 0, herramientasUsadas: cuenta.usadas, fallo: fallos.join(' · ') }
}
