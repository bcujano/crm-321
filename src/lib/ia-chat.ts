// Una sola puerta para la IA que atiende clientes y leads (Byron, 19-nov: «dale agentes con la API de $200»).
// Proveedor principal: Anthropic (Claude) con llave de API —servicio a terceros, Términos Comerciales—. Respaldos automáticos, en orden:
// Gemini (Google AI Studio) y OpenAI (ver `respaldos`). Cada llamada queda en `ia_uso` con su modelo y costo. Tope mensual de Claude:
// IA_TOPE_ANTHROPIC_USD (por defecto 200, los créditos de API del plan de Byron); al llegar al tope, todo pasa a los respaldos hasta el mes siguiente.
import { getServiceClient } from '@/lib/supabase'
import { sinUTC } from '@/lib/hora-quito'
import { esPlataforma, hayAlguna, llavesDe, SinLlaveIA, type Llaves } from '@/lib/ia-llaves'

export type MensajeIA = { role: string; content: string } // 'system' | 'user' | 'assistant' (otro valor cuenta como usuario)
export type NivelIA = 'rapido' | 'capaz'
export type ProveedorIA = 'anthropic' | 'google' | 'openai'
export type ResultadoIA = { texto: string; proveedor: ProveedorIA; modelo: string; costo: number; entrada: number; salida: number; aviso?: string }

// Respaldos (Byron, 25-nov: «motores gratuitos para poner más respaldos al agente»). Todos hablan el formato de OpenAI (chat/completions),
// así que sumar otro (Groq, Cerebras…) es una entrada más aquí. Orden: IA_RESPALDOS (separado por comas), por defecto «google,openai».
// Se salta el que no tiene llave. Gemini usa la capa gratis de AI Studio mientras no se active la facturación (su costo queda en 0;
// con facturación, poner el precio real en IA_GEMINI_PRECIO = «entrada,salida» en USD por millón de tokens).
export type Respaldo = { proveedor: Exclude<ProveedorIA, 'anthropic'>; nombre: string; url: string; llave: string; modelo: string; aceptaPdf: boolean }
// Gemini: IA_GEMINI_MODELO admite varios, separados por comas, y se prueban en orden. Por defecto flash-lite primero (prueba del 4-dic
// con el agente de privados: flash-lite respondió el JSON completo en ~2 s; gemini-flash-latest tardó 15-20 s, a veces devolvió 503 por
// demanda y con 600 tokens se le cortaba el JSON porque su razonamiento gasta del mismo tope).
const geminiModelos = () => (process.env.IA_GEMINI_MODELO || 'gemini-3.1-flash-lite,gemini-flash-latest').split(',').map((s) => s.trim()).filter(Boolean)
/** `llaves`: las de una empresa cliente. Con ellas se usan SOLO esas; sin ellas, las del servidor (321 e instalaciones propias). */
export function respaldos(nivel: NivelIA, openaiModelo?: string, llaves?: Llaves): Respaldo[] {
  const todos: Record<Respaldo['proveedor'], Respaldo[]> = {
    google: geminiModelos().map((modelo) => ({
      proveedor: 'google' as const, nombre: 'Gemini', url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
      llave: llaves ? (llaves.google || '') : (process.env.GOOGLE_AI_API_KEY || ''), modelo, aceptaPdf: false,
    })),
    openai: [{
      proveedor: 'openai', nombre: 'OpenAI', url: 'https://api.openai.com/v1/chat/completions',
      llave: llaves ? (llaves.openai || '') : (process.env.OPENAI_API_KEY || ''), modelo: openaiModelo || (nivel === 'capaz' ? 'gpt-4.1' : 'gpt-4.1-mini'), aceptaPdf: true,
    }],
  }
  const orden = (process.env.IA_RESPALDOS || 'google,openai').split(',').map((s) => s.trim()).filter((s): s is Respaldo['proveedor'] => s in todos)
  return [...new Set(orden)].flatMap((k) => todos[k]).filter((r) => r.llave)
}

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
  const precioGemini = (process.env.IA_GEMINI_PRECIO || '0,0').split(',').map((n) => Number(n) || 0) as [number, number]
  const [pe, ps] = PRECIOS[modelo] || (/^gemini/.test(modelo) ? precioGemini : PRECIOS['gpt-4.1'])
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
/** Gemini (formato OpenAI) recibe las fotos en base64: las que vienen por URL se bajan antes. La que no baja se omite. */
async function imagenesEnBase64(imagenes: ImagenIA[] | undefined): Promise<ImagenIA[] | undefined> {
  if (!imagenes?.length) return imagenes
  const r = await Promise.all(imagenes.map(async (img) => {
    if (img.startsWith('data:')) return img
    try {
      const res = await fetch(img, { signal: AbortSignal.timeout(15000) })
      if (!res.ok) return null
      const tipo = (res.headers.get('content-type') || 'image/jpeg').split(';')[0]
      return `data:${tipo};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`
    } catch { return null }
  }))
  return r.filter((x): x is string => !!x)
}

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

async function llamarClaude(modelo: string, system: string, messages: { role: string; content: unknown }[], maxTokens: number, timeoutMs: number, llave = process.env.ANTHROPIC_API_KEY || '') {
  // Caché de las instrucciones: dentro de la misma conversación (turnos a minutos) se cobran al 10 %.
  const sistema = [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }]
  const pedir = (sinPensar: boolean) => fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': llave, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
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

/** Mensaje de error de un respaldo: «Gemini 429: RESOURCE_EXHAUSTED quota…». Gemini a veces devuelve el error dentro de una lista. */
export function errorDeRespaldo(rs: Respaldo, status: number, j: unknown) {
  const e = (Array.isArray(j) ? j[0]?.error : (j as { error?: unknown })?.error) as { code?: unknown; status?: unknown; message?: unknown } | undefined
  const codigo = typeof e?.code === 'string' ? e.code : typeof e?.status === 'string' ? e.status : ''
  return [`${rs.nombre} ${status}:`, codigo, e?.message ? String(e.message) : ''].filter(Boolean).join(' ').slice(0, 240)
}

/** Llamada en formato OpenAI (chat/completions) a cualquiera de los respaldos. */
async function llamarCompatible(rs: Respaldo, system: string | undefined, mensajes: { role: string; content: unknown }[], o: { json?: boolean; maxTokens: number; temperature?: number; timeoutMs: number }) {
  const r = await fetch(rs.url, {
    method: 'POST', headers: { Authorization: `Bearer ${rs.llave}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      // Gemini razona antes de responder y ese razonamiento sale del mismo tope: se le da margen para que la respuesta no quede cortada.
      model: rs.modelo, max_tokens: rs.proveedor === 'google' ? o.maxTokens + 2048 : o.maxTokens, ...(o.temperature !== undefined ? { temperature: o.temperature } : {}),
      ...(o.json ? { response_format: { type: 'json_object' } } : {}),
      messages: [...(system ? [{ role: 'system', content: system }] : []), ...mensajes],
    }),
    signal: AbortSignal.timeout(o.timeoutMs),
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(errorDeRespaldo(rs, r.status, j))
  const texto = String(j.choices?.[0]?.message?.content || '').trim()
  if (!texto) throw new Error(`${rs.nombre} sin texto`)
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
 * Una respuesta de IA para quien atiende clientes. Primero Claude (`modeloClaude`); si falla, no hay llave, se pasó el tope o no devolvió
 * JSON cuando se pidió, los respaldos en orden (Gemini y OpenAI con `openaiModelo`). Lanza error solo si fallan todos.
 */
export async function chatIA(o: {
  modulo: string; nivel: NivelIA; system?: string; mensajes: MensajeIA[]; json?: boolean
  maxTokens?: number; temperature?: number; openaiModelo?: string; timeoutMs?: number; extra?: Record<string, unknown>
  /** Fotos que acompañan al último mensaje del usuario (URL https o data URI). */
  imagenes?: ImagenIA[]
  /** PDF (en base64, sin el prefijo data:) que acompañan al último mensaje del usuario. */
  pdfs?: string[]
  /** Empresa que pide la IA. Una empresa cliente usa SOLO sus propias llaves (Configuración → Mis llaves de IA); sin este dato se usan las del servidor. */
  empresaId?: string | null
}): Promise<ResultadoIA> {
  const maxTokens = o.maxTokens || 800
  const timeoutMs = o.timeoutMs || 45000
  const extra = o.extra || {}
  const fallos: string[] = []
  const propias = o.empresaId && !esPlataforma(o.empresaId) ? await llavesDe(o.empresaId) : null
  if (propias && !hayAlguna(propias)) throw new SinLlaveIA()
  const llaveClaude = propias ? propias.anthropic : process.env.ANTHROPIC_API_KEY
  if (llaveClaude && process.env.IA_PROVEEDOR !== 'openai') {
    try {
      if (!propias && (await gastoClaudeDelMes()) >= TOPE_ANTHROPIC_USD) throw new Error(`tope mensual de Claude (${TOPE_ANTHROPIC_USD} USD) alcanzado`)
      const modelo = modeloClaude(o.modulo)
      const p = prepararParaClaude([o.system, o.json ? PIDE_JSON : ''].filter(Boolean).join('\n\n'), o.mensajes)
      const r = await llamarClaude(modelo, p.system, conImagenes(p.messages, o.imagenes, 'anthropic', o.pdfs), maxTokens, timeoutMs, llaveClaude)
      const costo = costoDe(modelo, r.entrada, r.salida)
      await anotarUso(o.modulo, modelo, r.entrada, r.salida, costo, extra)
      const texto = o.json ? extraerJSON(r.texto) : sinUTC(r.texto)
      if (texto) return { texto, proveedor: 'anthropic', modelo, costo, entrada: r.entrada, salida: r.salida }
      fallos.push('Claude no devolvió JSON válido')
    } catch (e) {
      fallos.push((e as Error).message)
    }
  }
  const lista = respaldos(o.nivel, o.openaiModelo, propias || undefined)
  if (!lista.length) throw propias ? new SinLlaveIA('Tu llave de IA no cubre esta función. Conecta una de OpenAI, Google o Anthropic en Configuración → Mis llaves de IA.') : new Error([...fallos, 'sin llave de ningún respaldo'].join(' · '))
  for (const rs of lista) {
    // Gemini en formato OpenAI no lee PDF: si el pedido trae uno, ese respaldo se salta.
    if (o.pdfs?.length && !rs.aceptaPdf) { fallos.push(`${rs.nombre} no lee PDF`); continue }
    console.warn(`[ia-chat] ${o.modulo}: respaldo ${rs.nombre} (${fallos.join(' · ')})`)
    try {
      const imagenes = rs.proveedor === 'google' ? await imagenesEnBase64(o.imagenes) : o.imagenes
      const r = await llamarCompatible(rs, o.system, conImagenes(o.mensajes, imagenes, 'openai', o.pdfs), { json: o.json, maxTokens, temperature: o.temperature, timeoutMs })
      const texto = o.json ? extraerJSON(r.texto) : sinUTC(r.texto)
      const costo = costoDe(rs.modelo, r.entrada, r.salida)
      await anotarUso(o.modulo, rs.modelo, r.entrada, r.salida, costo, extra)
      if (!texto) { fallos.push(`${rs.nombre} no devolvió JSON válido`); continue }
      return { texto, proveedor: rs.proveedor, modelo: rs.modelo, costo, entrada: r.entrada, salida: r.salida, ...(fallos.length ? { aviso: fallos.join(' · ') } : {}) }
    } catch (e) {
      fallos.push((e as Error).message)
    }
  }
  throw new Error(fallos.join(' · '))
}
