// Una sola puerta para la IA que atiende clientes y leads (Byron, 19-nov: «dale agentes con la API de $200»).
// Proveedor principal: Anthropic (Claude) con llave de API —servicio a terceros, Términos Comerciales—. Respaldo automático: OpenAI.
// Cada llamada queda en `ia_uso` con su modelo y costo. Tope mensual de Claude: IA_TOPE_ANTHROPIC_USD (por defecto 200, los créditos
// de API del plan de Byron); al llegar al tope, todo pasa solo a OpenAI hasta el mes siguiente.
import { getServiceClient } from '@/lib/supabase'
import { sinUTC } from '@/lib/hora-quito'

export type MensajeIA = { role: string; content: string } // 'system' | 'user' | 'assistant' (otro valor cuenta como usuario)
export type NivelIA = 'rapido' | 'capaz'
export type ResultadoIA = { texto: string; proveedor: 'anthropic' | 'openai'; modelo: string; costo: number; entrada: number; salida: number; aviso?: string }

// Regla de modelo (Byron, 19-nov: «el más económico necesario para que funcione bien el agente»). UN SOLO LUGAR para todos los agentes:
// Haiku por defecto. Un agente sube a Sonnet solo si una prueba con conversaciones reales demuestra que Haiku falla en algo que importa
// (calificar mal, inventar datos, no seguir las reglas): se agrega su módulo a IA_AGENTES_SONNET (variable de entorno, separada por comas)
// y la prueba se anota en docs/handoff/agente-whatsapp.md. Opus nunca en agentes. El agente de 321 en n8n («Claude Arqui») sigue la misma regla.
const HAIKU = process.env.IA_CLAUDE_RAPIDO || 'claude-haiku-5-5'
const SONNET = process.env.IA_CLAUDE_CAPAZ || 'claude-sonnet-5-5'
const AGENTES_SONNET = new Set((process.env.IA_AGENTES_SONNET || '').split(',').map((s) => s.trim()).filter(Boolean))
/** Modelo de Claude de un módulo (agente). `nivel` ya no decide el modelo de Claude: solo el de respaldo en OpenAI. */
export function modeloClaude(modulo: string) {
  return AGENTES_SONNET.has(modulo) ? SONNET : HAIKU
}
// USD por millón de tokens (entrada, salida). Haiku 5.5 cobra más sobre 100 mil tokens de entrada; aquí nunca llegamos.
const PRECIOS: Record<string, [number, number]> = {
  'claude-haiku-5-5': [0.1, 0.5], 'claude-sonnet-5-5': [2, 10], 'claude-opus-5-5': [5, 25],
  'gpt-4.1': [2, 8], 'gpt-4.1-mini': [0.4, 1.6], 'gpt-4.1-nano': [0.1, 0.4], 'gpt-4o-mini': [0.15, 0.6],
}
export const TOPE_ANTHROPIC_USD = Number(process.env.IA_TOPE_ANTHROPIC_USD || 200)

export function costoDe(modelo: string, entrada: number, salida: number) {
  const [pe, ps] = PRECIOS[modelo] || PRECIOS['gpt-4.1']
  return Number(((entrada * pe + salida * ps) / 1e6).toFixed(6))
}

// Gasto del mes en Claude (todas las llamadas de la llave, también reels). Se guarda 10 minutos para no leer la base en cada mensaje.
let cacheGasto: { valor: number; hasta: number } | null = null
export async function gastoClaudeDelMes(forzar = false) {
  if (!forzar && cacheGasto && cacheGasto.hasta > Date.now()) return cacheGasto.valor
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
  const inicio = new Date(hoy.slice(0, 8) + '01T00:00:00-05:00').toISOString()
  const { data } = await getServiceClient().from('ia_uso').select('costo_usd').ilike('modelo', 'claude%').gte('created_at', inicio).limit(50000)
  const valor = (data || []).reduce((t, f) => t + Number(f.costo_usd || 0), 0)
  cacheGasto = { valor, hasta: Date.now() + 10 * 60e3 }
  return valor
}

const PIDE_JSON = 'Responde únicamente con un objeto JSON válido, sin texto antes ni después y sin bloques de código.'

/** Saca el objeto JSON de una respuesta (por si el modelo lo envuelve en ```json). Devuelve null si no es JSON válido. */
export function extraerJSON(texto: string): string | null {
  const t = texto.trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/, '').trim()
  for (const c of [t, t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)]) {
    if (!c) continue
    try { JSON.parse(c); return c } catch { /* sigue */ }
  }
  return null
}

/** Ordena la conversación como la pide Claude: system aparte, turnos alternados, empieza y termina con el usuario. */
export function prepararParaClaude(system: string | undefined, mensajes: MensajeIA[]) {
  const sistemas = [system || '', ...mensajes.filter((m) => m.role === 'system').map((m) => m.content)].filter((s) => s.trim())
  const turnos: { role: 'user' | 'assistant'; content: string }[] = []
  for (const m of mensajes) {
    if (m.role === 'system' || !String(m.content || '').trim()) continue
    const ultimo = turnos[turnos.length - 1]
    if (ultimo && ultimo.role === (m.role === 'assistant' ? 'assistant' : 'user')) ultimo.content += '\n\n' + m.content
    else turnos.push({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content) })
  }
  if (!turnos.length || turnos[0].role !== 'user') turnos.unshift({ role: 'user', content: '(inicio de la conversación)' })
  if (turnos[turnos.length - 1].role !== 'user') turnos.push({ role: 'user', content: '(continúa)' })
  return { system: sistemas.join('\n\n'), messages: turnos }
}

/** Imagen para la IA: URL pública (https) o data URI (data:image/jpeg;base64,…). */
export type ImagenIA = string
function bloqueImagenClaude(img: ImagenIA) {
  const m = /^data:([^;]+);base64,([\s\S]+)$/.exec(img)
  return m ? { type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } } : { type: 'image', source: { type: 'url', url: img } }
}
/** Agrega las imágenes al último mensaje del usuario (formato de cada proveedor). */
function conImagenes<T extends { role: string; content: unknown }>(mensajes: T[], imagenes: ImagenIA[] | undefined, proveedor: 'anthropic' | 'openai', pdfs: string[] = []): T[] {
  if (!imagenes?.length && !pdfs.length) return mensajes
  imagenes = imagenes || []
  const i = mensajes.map((m) => m.role).lastIndexOf('user')
  if (i < 0) return mensajes
  const texto = String(mensajes[i].content || '')
  const partes = proveedor === 'anthropic'
    ? [...pdfs.map((data) => ({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data } })), ...imagenes.map(bloqueImagenClaude), { type: 'text', text: texto }]
    : [...pdfs.map((data, k) => ({ type: 'file', file: { filename: `documento-${k + 1}.pdf`, file_data: `data:application/pdf;base64,${data}` } })), { type: 'text', text: texto }, ...imagenes.map((url) => ({ type: 'image_url', image_url: { url } }))]
  return mensajes.map((m, j) => (j === i ? { ...m, content: partes } : m))
}

async function llamarClaude(modelo: string, system: string, messages: { role: string; content: unknown }[], maxTokens: number, timeoutMs: number) {
  // Caché de las instrucciones: dentro de la misma conversación (turnos a minutos) se cobran al 10 %.
  const sistema = [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }]
  const pedir = (sinPensar: boolean) => fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY || '', 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify(sinPensar
      ? { model: modelo, max_tokens: maxTokens, system: sistema, messages, thinking: { type: 'disabled' } }
      : { model: modelo, max_tokens: maxTokens + 2000, system: sistema, messages, output_config: { effort: 'low' } }),
    signal: AbortSignal.timeout(timeoutMs),
  })
  let r = await pedir(true)
  // Si el modelo no acepta apagar el razonamiento, se pide con el esfuerzo mínimo.
  if (r.status === 400) { const e = await r.text(); if (/thinking|effort/i.test(e)) r = await pedir(false); else throw new Error(`Claude 400: ${e.slice(0, 200)}`) }
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(`Claude ${r.status}: ${j?.error?.message || ''}`.slice(0, 240))
  if (j.stop_reason === 'refusal') throw new Error('Claude rechazó responder')
  const texto = (j.content || []).filter((b: { type: string }) => b.type === 'text').map((b: { text: string }) => b.text).join('').trim()
  if (!texto) throw new Error(`Claude sin texto (${j.stop_reason || '?'})`)
  // Lo leído del caché cuesta 0,1× y lo escrito 1,25×: se cuenta como tokens de entrada equivalentes, para que el costo sea el real.
  const u = j.usage || {}
  const entrada = Math.round(Number(u.input_tokens || 0) + Number(u.cache_creation_input_tokens || 0) * 1.25 + Number(u.cache_read_input_tokens || 0) * 0.1)
  return { texto, entrada, salida: Number(u.output_tokens || 0) }
}

async function llamarOpenAI(modelo: string, system: string | undefined, mensajes: { role: string; content: unknown }[], o: { json?: boolean; maxTokens: number; temperature?: number; timeoutMs: number }) {
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: modelo, max_tokens: o.maxTokens, ...(o.temperature !== undefined ? { temperature: o.temperature } : {}),
      ...(o.json ? { response_format: { type: 'json_object' } } : {}),
      messages: [...(system ? [{ role: 'system', content: system }] : []), ...mensajes],
    }),
    signal: AbortSignal.timeout(o.timeoutMs),
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(`OpenAI ${r.status}: ${j?.error?.code || j?.error?.message || ''}`.slice(0, 240))
  const texto = String(j.choices?.[0]?.message?.content || '').trim()
  if (!texto) throw new Error('OpenAI sin texto')
  return { texto, entrada: Number(j.usage?.prompt_tokens || 0), salida: Number(j.usage?.completion_tokens || 0) }
}

async function anotarUso(modulo: string, modelo: string, entrada: number, salida: number, costo: number, extra: Record<string, unknown>) {
  const db = getServiceClient()
  const fila = { modulo, modelo, tokens_entrada: entrada, tokens_salida: salida, costo_usd: costo }
  const r = await db.from('ia_uso').insert({ ...fila, ...extra })
  if (r.error) await db.from('ia_uso').insert(fila)
  if (modelo.startsWith('claude') && cacheGasto) cacheGasto.valor += costo
}

/**
 * Una respuesta de IA para quien atiende clientes. Primero Claude (rápido = Haiku 5.5, capaz = Sonnet 5.5); si falla, no hay llave,
 * se pasó el tope o no devolvió JSON cuando se pidió, OpenAI con `openaiModelo`. Lanza error solo si fallan los dos.
 */
export async function chatIA(o: {
  modulo: string; nivel: NivelIA; system?: string; mensajes: MensajeIA[]; json?: boolean
  maxTokens?: number; temperature?: number; openaiModelo?: string; timeoutMs?: number; extra?: Record<string, unknown>
  /** Fotos que acompañan al último mensaje del usuario (URL https o data URI). */
  imagenes?: ImagenIA[]
  /** PDF (en base64, sin el prefijo data:) que acompañan al último mensaje del usuario. */
  pdfs?: string[]
}): Promise<ResultadoIA> {
  const maxTokens = o.maxTokens || 800
  const timeoutMs = o.timeoutMs || 45000
  const extra = o.extra || {}
  let aviso: string | undefined
  if (process.env.ANTHROPIC_API_KEY && process.env.IA_PROVEEDOR !== 'openai') {
    try {
      if ((await gastoClaudeDelMes()) >= TOPE_ANTHROPIC_USD) throw new Error(`tope mensual de Claude (${TOPE_ANTHROPIC_USD} USD) alcanzado`)
      const modelo = modeloClaude(o.modulo)
      const p = prepararParaClaude([o.system, o.json ? PIDE_JSON : ''].filter(Boolean).join('\n\n'), o.mensajes)
      const r = await llamarClaude(modelo, p.system, conImagenes(p.messages, o.imagenes, 'anthropic', o.pdfs), maxTokens, timeoutMs)
      const costo = costoDe(modelo, r.entrada, r.salida)
      await anotarUso(o.modulo, modelo, r.entrada, r.salida, costo, extra)
      const texto = o.json ? extraerJSON(r.texto) : sinUTC(r.texto)
      if (texto) return { texto, proveedor: 'anthropic', modelo, costo, entrada: r.entrada, salida: r.salida }
      aviso = 'Claude no devolvió JSON válido'
    } catch (e) {
      aviso = (e as Error).message
    }
    console.warn(`[ia-chat] ${o.modulo}: respaldo OpenAI (${aviso})`)
  }
  const modelo = o.openaiModelo || (o.nivel === 'capaz' ? 'gpt-4.1' : 'gpt-4.1-mini')
  const r = await llamarOpenAI(modelo, o.system, conImagenes(o.mensajes, o.imagenes, 'openai', o.pdfs), { json: o.json, maxTokens, temperature: o.temperature, timeoutMs })
  const costo = costoDe(modelo, r.entrada, r.salida)
  await anotarUso(o.modulo, modelo, r.entrada, r.salida, costo, extra)
  return { texto: o.json ? r.texto : sinUTC(r.texto), proveedor: 'openai', modelo, costo, entrada: r.entrada, salida: r.salida, aviso }
}
