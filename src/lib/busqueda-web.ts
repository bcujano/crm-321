// Búsqueda en internet con citas. Se usa para precios de obra, estudios de mercado, comparables de avalúo, el radar de cuentas y los datos de
// los ebooks. Siempre devuelve las fuentes para poder verificar. No se raspa ningún portal: se consulta el buscador y se cita el enlace.
// Proveedor (Byron, 19-nov: «todo Claude»): Claude con su búsqueda web (`web_search_20250305`; el modelo lo decide `modeloClaude`, Haiku salvo
// prueba). Respaldo: OpenAI Responses con web_search. Cada consulta queda en `ia_uso` con su costo (tokens + $0,01 por búsqueda de Claude).
import { getServiceClient } from '@/lib/supabase'
import { costoDe, gastoClaudeDelMes, modeloClaude, TOPE_ANTHROPIC_USD } from '@/lib/ia-chat'
import { esPlataforma, hayAlguna, llavesDe, SinLlaveIA } from '@/lib/ia-llaves'

export type Fuente = { titulo?: string; url: string }
export type ResultadoBusqueda = { texto: string; fuentes: Fuente[]; costo: number; modelo: string; busquedas: number
  /** Solo las URL que el modelo CITÓ en su texto (no todos los resultados de la búsqueda). */
  citas: string[] }

const USD_POR_BUSQUEDA_CLAUDE = 0.01 // $10 por cada 1.000 búsquedas (tarifa publicada de la búsqueda web de Claude)
const REGLAS = `Reglas: usa fuentes reales y cítalas. Si un dato no lo encuentras, dilo explícitamente en vez de estimarlo.
Prioriza fuentes de Ecuador y del año en curso. Español de Ecuador.`

type Bloque = { type: string; text?: string; citations?: { url?: string; title?: string }[]; content?: { type?: string; url?: string; title?: string }[] }

async function conClaude(llave: string, modelo: string, entrada: string, o: { maxUsos: number; maxTokens: number; timeoutMs: number }) {
  const messages: { role: 'user' | 'assistant'; content: unknown }[] = [{ role: 'user', content: entrada }]
  const tools = [{ type: 'web_search_20250305', name: 'web_search', max_uses: o.maxUsos }]
  const bloques: Bloque[] = []
  let entradaT = 0, salidaT = 0, busquedas = 0
  // «pause_turn»: el servidor pausó una búsqueda larga; se reenvía la respuesta tal cual para que continúe (máximo 3 vueltas).
  for (let vuelta = 0; vuelta < 3; vuelta++) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': llave, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: modelo, max_tokens: o.maxTokens, tools, messages, thinking: { type: /^claude-sonnet-5-5/.test(modelo) ? 'between_tools' : 'disabled' } }),
      signal: AbortSignal.timeout(o.timeoutMs),
    })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(`Claude ${r.status}: ${j?.error?.message || ''}`.slice(0, 240))
    const u = j.usage || {}
    entradaT += Number(u.input_tokens || 0) + Math.round(Number(u.cache_creation_input_tokens || 0) * 1.25 + Number(u.cache_read_input_tokens || 0) * 0.1)
    salidaT += Number(u.output_tokens || 0)
    busquedas += Number(u.server_tool_use?.web_search_requests || 0)
    bloques.push(...((j.content || []) as Bloque[]))
    if (j.stop_reason !== 'pause_turn') break
    messages.push({ role: 'assistant', content: j.content })
  }
  const texto = bloques.filter((b) => b.type === 'text').map((b) => b.text || '').join('').trim()
  if (!texto) throw new Error('Claude no devolvió texto de la búsqueda')
  const vistos = new Set<string>()
  const fuentes: Fuente[] = [
    ...bloques.flatMap((b) => b.citations || []),
    ...bloques.filter((b) => b.type === 'web_search_tool_result').flatMap((b) => (Array.isArray(b.content) ? b.content : [])),
  ].filter((a) => a.url && !vistos.has(a.url) && vistos.add(a.url)).map((a) => ({ titulo: a.title, url: String(a.url) })).slice(0, 12)
  const citas = [...new Set(bloques.flatMap((b) => b.citations || []).map((c) => String(c.url || '')).filter(Boolean))]
  return { texto, fuentes, citas, entrada: entradaT, salida: salidaT, busquedas }
}

async function conOpenAI(llave: string, modelo: string, entrada: string, timeoutMs: number) {
  const res = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { Authorization: `Bearer ${llave}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: modelo, tools: [{ type: 'web_search' }], input: entrada }),
    signal: AbortSignal.timeout(timeoutMs),
  })
  const d = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(`OpenAI ${res.status}: ${d.error?.code || d.error?.message || ''}`.slice(0, 240))
  const bloques = (d.output || []).flatMap((o: { content?: unknown[] }) => o.content || []) as { text?: string; annotations?: { url?: string; title?: string }[] }[]
  const texto = bloques.map((c) => c.text).filter(Boolean).join('\n')
  const vistos = new Set<string>()
  const fuentes: Fuente[] = bloques.flatMap((c) => c.annotations || [])
    .filter((a) => a.url && !vistos.has(a.url) && vistos.add(a.url))
    .map((a) => ({ titulo: a.title, url: String(a.url).replace(/\?utm_source=openai/, '') })).slice(0, 12)
  return { texto, fuentes, citas: fuentes.map((f) => f.url), entrada: Number(d.usage?.input_tokens || 0), salida: Number(d.usage?.output_tokens || 0) }
}

/**
 * Una búsqueda en internet con IA. `entrada` va tal cual (sin reglas agregadas) si `crudo` es true; si no, se agregan las reglas de fuentes.
 * Lanza error solo si fallan Claude y OpenAI.
 */
export async function buscarWebIA(entrada: string, o: {
  modulo: string; agentId?: string | null; crudo?: boolean; maxUsos?: number; maxTokens?: number; timeoutMs?: number
  openaiModelo?: string; extra?: Record<string, unknown>
  /** Empresa que pide la búsqueda; si falta se deduce del `agentId`. Una empresa cliente usa SOLO sus llaves. */
  empresaId?: string | null
}): Promise<ResultadoBusqueda> {
  let empresaId = o.empresaId ?? null
  if (!empresaId && o.agentId) { const { data } = await getServiceClient().from('agents').select('empresa_id').eq('id', o.agentId).maybeSingle(); empresaId = (data?.empresa_id as string | null) || null }
  const propias = empresaId && !esPlataforma(empresaId) ? await llavesDe(empresaId) : null
  if (propias && !hayAlguna(propias)) throw new SinLlaveIA()
  const llaveClaude = propias ? propias.anthropic : process.env.ANTHROPIC_API_KEY
  const llaveOpenAI = propias ? propias.openai : process.env.OPENAI_API_KEY
  const texto = o.crudo ? entrada : `${entrada}\n\n${REGLAS}`
  const timeoutMs = o.timeoutMs || 180000
  const anotar = async (modelo: string, ent: number, sal: number, costo: number) => {
    const db = getServiceClient()
    const fila = { modulo: o.modulo, modelo, tokens_entrada: ent, tokens_salida: sal, costo_usd: Number(costo.toFixed(5)), agent_id: o.agentId || null }
    const r = await db.from('ia_uso').insert({ ...fila, ...(o.extra || {}) })
    if (r.error) await db.from('ia_uso').insert(fila)
  }
  let aviso = ''
  if (llaveClaude && process.env.IA_PROVEEDOR !== 'openai') {
    const modelo = modeloClaude(o.modulo)
    try {
      if (!propias && (await gastoClaudeDelMes()) >= TOPE_ANTHROPIC_USD) throw new Error(`tope mensual de Claude (${TOPE_ANTHROPIC_USD} USD) alcanzado`)
      const r = await conClaude(llaveClaude, modelo, texto, { maxUsos: o.maxUsos || 5, maxTokens: o.maxTokens || 2500, timeoutMs })
      const costo = costoDe(modelo, r.entrada, r.salida) + r.busquedas * USD_POR_BUSQUEDA_CLAUDE
      await anotar(modelo, r.entrada, r.salida, costo).catch(() => undefined)
      return { texto: r.texto, fuentes: r.fuentes, citas: r.citas, costo, modelo, busquedas: r.busquedas }
    } catch (e) {
      aviso = (e as Error).message
      console.warn(`[busqueda-web] ${o.modulo}: respaldo OpenAI (${aviso})`)
    }
  }
  const modelo = o.openaiModelo || 'gpt-4.1'
  if (!llaveOpenAI) throw new SinLlaveIA('Para buscar en la web conecta tu llave de OpenAI o de Anthropic en Configuración → Mis llaves de IA.')
  const r = await conOpenAI(llaveOpenAI, modelo, texto, timeoutMs)
  // OpenAI cobra la búsqueda aparte de los tokens: se suma aproximado (≈ $0,025 por consulta).
  const costo = costoDe(modelo, r.entrada, r.salida) + 0.025
  await anotar(modelo, r.entrada, r.salida, costo).catch(() => undefined)
  return { texto: r.texto, fuentes: r.fuentes, citas: r.citas, costo, modelo, busquedas: 1 }
}

/** Compatibilidad: la firma de siempre (precios de obra, mercado, comparables, prospección, simulador, índice de mercado). */
export async function buscarWeb(pregunta: string, opciones: { modelo?: string; contexto?: string; agentId?: string; modulo?: string } = {}) {
  const r = await buscarWebIA(`${opciones.contexto ? opciones.contexto + '\n\n' : ''}${pregunta}`, {
    modulo: opciones.modulo || 'busqueda_web', agentId: opciones.agentId, openaiModelo: opciones.modelo,
  })
  return { texto: r.texto, fuentes: r.fuentes }
}
