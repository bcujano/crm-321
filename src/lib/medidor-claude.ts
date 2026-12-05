// Medidor de uso de Claude en la creación de contenido (traído de montestechec, 2026-11). Todas las cuentas las hace este código sobre lo que
// el motor anotó después de cada corrida de Claude Code (estudio_estado, clave «uso_claude»: motor/motor/uso_claude.py), la señal del
// estudio local (pausa por el límite del plan) y el gasto con llave de la tabla ia_uso. Nunca un modelo. Anthropic no publica el tope
// exacto del plan: aquí no hay porcentaje del tope, solo el uso medido y el estado (disponible / en pausa hasta HH:MM).

export interface Corrida {
  at: string; ejecutor: string; modelo?: string | null; pieza?: string | null; tipo?: string; ok: boolean
  entrada?: number; salida?: number; cache_escritura?: number; cache_lectura?: number; costo_usd?: number; turnos?: number; minutos?: number
  error?: string; tipo_error?: string
  /** Corrida reconstruida de los eventos de la pieza (antes de que el estudio anotara tokens): cuenta corridas y minutos, no tokens. */
  sin_tokens?: boolean
}
export interface ValorUso { corridas?: Corrida[]; pausa_hasta?: string | null; ultimo_limite?: { at: string; error?: string | null; tipo?: string | null; hasta?: string | null } | null }
export interface FilaIaUso { modelo: string; tokens_entrada?: number | null; tokens_salida?: number | null; costo_usd?: number | string | null }

export interface Tramo {
  corridas: number; ok: number; fallidas: number
  /** Tokens procesados: entrada + caché (escritura y lectura) + salida. */
  tokens: number; salida: number; costo_usd: number; minutos: number; turnos: number; reels: number; carruseles: number
  /** Corridas que traen tokens medidos; si es 0 y hay corridas, los tokens son «sin dato», no cero. */
  con_tokens: number
  /** Fallas porque el plan ya estaba en su límite: Claude las rechaza en menos de un segundo y casi no consumen. */
  por_limite: number
}
export interface Medidor {
  cinco_horas: Tramo; hoy: Tramo; siete_dias: Tramo
  por_dia: { dia: string; etiqueta: string; tokens: number; corridas: number; con_tokens: number }[]
  pausa: { en_pausa: boolean; hasta: string | null; hora: string | null }
  ultimo_limite: { at: string; titulo: string; hora: string; fecha: string; corridas_5h_antes: number; tokens_5h_antes: number } | null
  api_mes: { usd: number; llamadas: number; tokens: number; desde: string }
  ultima_corrida: string | null
  hay_datos: boolean
}

const ZONA = 'America/Guayaquil'
const H = 3600_000
const fmtHora = (d: Date) => d.toLocaleTimeString('es-EC', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hour12: false })
const fmtFecha = (d: Date) => d.toLocaleDateString('es-EC', { timeZone: ZONA, day: 'numeric', month: 'short' })
/** «2026-11-16» del día en Ecuador. */
const diaEc = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: ZONA })
const n = (x: unknown) => (Number.isFinite(Number(x)) ? Number(x) : 0)

export function tokensDe(c: Corrida): number {
  return n(c.entrada) + n(c.salida) + n(c.cache_escritura) + n(c.cache_lectura)
}

export function sumar(cs: Corrida[]): Tramo {
  const hechas = (tipo: string) => new Set(cs.filter((c) => c.ok && c.tipo === tipo).map((c) => c.pieza || c.at)).size
  return {
    corridas: cs.length, ok: cs.filter((c) => c.ok).length, fallidas: cs.filter((c) => !c.ok).length,
    tokens: cs.reduce((s, c) => s + tokensDe(c), 0), salida: cs.reduce((s, c) => s + n(c.salida), 0),
    costo_usd: Math.round(cs.reduce((s, c) => s + n(c.costo_usd), 0) * 100) / 100,
    minutos: Math.round(cs.reduce((s, c) => s + n(c.minutos), 0)), turnos: cs.reduce((s, c) => s + n(c.turnos), 0),
    reels: hechas('reel'), carruseles: hechas('carrusel'), con_tokens: cs.filter((c) => !c.sin_tokens).length,
    por_limite: cs.filter((c) => !c.ok && /^limite_/.test(String(c.tipo_error || ''))).length,
  }
}

/** Evento de una pieza (publicaciones_eventos). El estudio local anota «generando» (con su equipo) al tomarla y «entregada» o «error» al
 *  terminar, con los minutos. Con eso se reconstruyen las corridas anteriores al registro de tokens (2026-11-16: el medidor salía en cero
 *  aunque el estudio había trabajado todo el día). */
export interface EventoPieza { pieza_id: string; tipo: string; detalle?: Record<string, unknown> | null; created_at: string }

const LIMITE = /hit your (?:\S+ )?limit|usage limit|limit reached|l[ií]mite del plan/i

export function corridasDeEventos(eventos: EventoPieza[], tipoDePieza: (id: string) => string): Corrida[] {
  const orden = [...eventos].filter((e) => e?.created_at && !Number.isNaN(Date.parse(e.created_at))).sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
  const abiertas = new Map<string, EventoPieza>()
  const out: Corrida[] = []
  for (const e of orden) {
    if (e.tipo === 'generando') {
      if ((e.detalle as { equipo?: string } | null)?.equipo) abiertas.set(e.pieza_id, e)   // solo el estudio local (plan de Claude)
      continue
    }
    if (e.tipo !== 'entregada' && e.tipo !== 'error') continue
    const ini = abiertas.get(e.pieza_id)
    if (!ini) continue
    abiertas.delete(e.pieza_id)
    const d = (e.detalle || {}) as { minutos?: number; error?: string; pasa_a?: string }
    const error = e.tipo === 'error' ? String(d.error || 'error') : undefined
    out.push({ at: e.created_at, ejecutor: 'claude_max', pieza: e.pieza_id, tipo: tipoDePieza(e.pieza_id), ok: e.tipo === 'entregada', sin_tokens: true,
      minutos: Number(d.minutos) || Math.round((Date.parse(e.created_at) - Date.parse(ini.created_at)) / 6000) / 10,
      ...(error ? { error: `${error}${d.pasa_a ? ` · pasa a ${d.pasa_a}` : ''}`, tipo_error: LIMITE.test(error) ? (/5-hour|5 horas|l[ií]mite del plan del agente/i.test(error) ? 'limite_5h' : 'limite_plan') : undefined } : {}) })
  }
  return out
}

/** «la cola (sigue a las 20:02)» anotado a las 23:22 UTC → el instante de esas 20:02 en Ecuador (el mismo día o el siguiente). */
export function siguePausa(c: Corrida): string | null {
  const m = /sigue a las (\d{1,2}):(\d{2})/.exec(String(c.error || ''))
  if (!m) return null
  const t = Date.parse(c.at)
  const ec = new Date(t - 5 * H)
  let x = Date.UTC(ec.getUTCFullYear(), ec.getUTCMonth(), ec.getUTCDate(), Number(m[1]) + 5, Number(m[2]))
  if (x <= t) x += 24 * H
  return new Date(x).toISOString()
}

/** Primer instante del mes en curso, en hora de Ecuador (UTC−5). */
export function inicioDelMes(ahora: Date): Date {
  const ec = new Date(ahora.getTime() - 5 * H)
  return new Date(Date.UTC(ec.getUTCFullYear(), ec.getUTCMonth(), 1, 5))
}

const TITULOS: Record<string, string> = {
  limite_5h: 'Límite de 5 horas del plan de Claude', limite_semanal: 'Límite semanal de Claude', limite_plan: 'Límite de uso del plan de Claude',
  limite_minuto: 'Límite por minuto de Claude', credito: 'Crédito de Claude insuficiente',
}

export function calcularMedidor(uso: ValorUso | null | undefined, local: { pausa_plan_hasta?: string | null } | null | undefined,
  iaUso: FilaIaUso[], ahora = new Date(), historicas: Corrida[] = []): Medidor {
  const t = ahora.getTime()
  const medidas = (uso?.corridas || []).filter((c) => c && c.at && !Number.isNaN(Date.parse(c.at)))
  // Las reconstruidas de los eventos solo cuentan si el estudio no anotó esa misma corrida (misma pieza, ±30 min)
  const extra = historicas.filter((h) => !medidas.some((c) => c.pieza && c.pieza === h.pieza && Math.abs(Date.parse(c.at) - Date.parse(h.at)) < 30 * 60_000))
  const cs = [...medidas, ...extra].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
  const desde = (ms: number) => cs.filter((c) => Date.parse(c.at) > t - ms && Date.parse(c.at) <= t)
  const hoy = diaEc(ahora)

  const por_dia = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(t - (6 - i) * 24 * H)
    const dia = diaEc(d)
    const del = cs.filter((c) => diaEc(new Date(c.at)) === dia)
    return { dia, etiqueta: d.toLocaleDateString('es-EC', { timeZone: ZONA, weekday: 'short' }).replace('.', ''), tokens: del.reduce((s, c) => s + tokensDe(c), 0), corridas: del.length, con_tokens: del.filter((c) => !c.sin_tokens).length }
  })

  // Pausa: la que informa el estudio en vivo y la que anotó el medidor; vale la más lejana que todavía no pasó
  const limites = cs.filter((c) => !c.ok && (c.tipo_error === 'limite_5h' || c.tipo_error === 'limite_plan' || c.tipo_error === 'limite_semanal'))
  const ultLim = limites[limites.length - 1]
  const candidatas = [local?.pausa_plan_hasta, uso?.pausa_hasta, ultLim ? siguePausa(ultLim) : null].filter((x): x is string => !!x && Date.parse(x) > t).sort()
  const hasta = candidatas.length ? candidatas[candidatas.length - 1] : null

  let ultimo_limite: Medidor['ultimo_limite'] = null
  const ul = uso?.ultimo_limite && (!ultLim || Date.parse(uso.ultimo_limite.at) >= Date.parse(ultLim.at)) ? uso.ultimo_limite
    : ultLim ? { at: ultLim.at, error: null, tipo: ultLim.tipo_error } : null
  if (ul?.at && !Number.isNaN(Date.parse(ul.at))) {
    const a = Date.parse(ul.at)
    const antes = cs.filter((c) => Date.parse(c.at) > a - 5 * H && Date.parse(c.at) <= a)
    const titulo = String(ul.error || '').replace(/\s*\(se renueva[^)]*\)/, '').split(/[.:]/)[0].trim() || TITULOS[String(ul.tipo)] || 'Límite del plan de Claude'
    ultimo_limite = { at: ul.at, titulo, hora: fmtHora(new Date(a)), fecha: fmtFecha(new Date(a)), corridas_5h_antes: antes.length, tokens_5h_antes: antes.reduce((s, c) => s + tokensDe(c), 0) }
  }

  const claude = iaUso.filter((f) => /^claude/i.test(String(f.modelo || '')))
  return {
    cinco_horas: sumar(desde(5 * H)),
    hoy: sumar(cs.filter((c) => diaEc(new Date(c.at)) === hoy)),
    siete_dias: sumar(desde(7 * 24 * H)),
    por_dia,
    pausa: { en_pausa: !!hasta, hasta, hora: hasta ? fmtHora(new Date(hasta)) : null },
    ultimo_limite,
    api_mes: {
      usd: Math.round(claude.reduce((s, f) => s + n(f.costo_usd), 0) * 100) / 100, llamadas: claude.length,
      tokens: claude.reduce((s, f) => s + n(f.tokens_entrada) + n(f.tokens_salida), 0), desde: inicioDelMes(ahora).toISOString(),
    },
    ultima_corrida: cs.length ? cs[cs.length - 1].at : null,
    hay_datos: cs.length > 0 || claude.length > 0,
  }
}

/** 1 234 567 → «1,2 M»; 45 300 → «45 mil». Para leer de un vistazo. */
export function tokensCorto(x: number): string {
  if (x >= 1e6) return `${(x / 1e6).toLocaleString('es-EC', { maximumFractionDigits: 1 })} M`
  if (x >= 1e3) return `${Math.round(x / 1e3).toLocaleString('es-EC')} mil`
  return String(Math.round(x))
}

/** Qué parte del límite de 5 horas del plan va gastada. Anthropic no publica el tope, así que el tope es el que se midió: lo procesado en las
 *  5 horas anteriores a la última vez que el plan paró al estudio. Sin esa referencia con tokens medidos, es «sin dato» (nunca se estima).
 *  Puede pasar de 100 si hoy se procesó más que la vez que paró. */
export function usoDelLimite(m: Medidor): { pct: number | null; tokens: number; tope: number | null } {
  const tokens = m.cinco_horas.tokens
  const tope = m.ultimo_limite && m.ultimo_limite.tokens_5h_antes > 0 ? m.ultimo_limite.tokens_5h_antes : null
  if (m.pausa.en_pausa) return { pct: 100, tokens, tope }
  if (!tope || (m.cinco_horas.corridas && !m.cinco_horas.con_tokens)) return { pct: null, tokens, tope }
  return { pct: Math.round((tokens / tope) * 100), tokens, tope }
}

export interface PartidaGasto { clave: string; etiqueta: string; pct: number; tokens: number; corridas: number; costo_usd: number }
const ETIQUETA_TIPO: Record<string, string> = { reel: 'Reels', carrusel: 'Carruseles' }

/** En qué se fue lo gastado en las últimas 5 horas, por tipo de pieza. El porcentaje es sobre tokens si las corridas los traen y, si no, sobre
 *  corridas (`base` lo dice). Cada línea trae su costo equivalente. Solo cuentas sobre lo que el estudio anotó. */
export function gastoPorTipo(corridas: Corrida[], ahora = new Date()): { base: 'tokens' | 'corridas'; partidas: PartidaGasto[] } {
  const t = ahora.getTime()
  const cs = corridas.filter((c) => { const a = Date.parse(c.at); return a > t - 5 * H && a <= t })
  const base: 'tokens' | 'corridas' = cs.some((c) => !c.sin_tokens && tokensDe(c) > 0) ? 'tokens' : 'corridas'
  const grupos = new Map<string, Corrida[]>()
  for (const c of cs) { const k = c.tipo === 'reel' || c.tipo === 'carrusel' ? c.tipo : 'otros'; grupos.set(k, [...(grupos.get(k) || []), c]) }
  const peso = (x: Corrida[]) => (base === 'tokens' ? x.reduce((a, c) => a + tokensDe(c), 0) : x.length)
  const total = [...grupos.values()].reduce((a, x) => a + peso(x), 0)
  const partidas = [...grupos.entries()].map(([clave, x]) => ({
    clave, etiqueta: ETIQUETA_TIPO[clave] || 'Otros', pct: total ? Math.round((peso(x) / total) * 100) : 0,
    tokens: x.reduce((a, c) => a + tokensDe(c), 0), corridas: x.length, costo_usd: Math.round(x.reduce((a, c) => a + n(c.costo_usd), 0) * 100) / 100,
  })).sort((a, b) => b.pct - a.pct)
  return { base, partidas }
}

export interface GastoProveedor { proveedor: string; usd: number; llamadas: number }
/** Gasto con llave del mes por proveedor (tabla ia_uso). El saldo restante no se puede leer con la llave: nunca se muestra uno inventado. */
export function gastoPorProveedor(filas: FilaIaUso[]): GastoProveedor[] {
  const prov = (m: string) => (/^claude/i.test(m) ? 'Claude' : /^(gpt|o\d|chatgpt|text-|whisper|tts|dall)/i.test(m) ? 'OpenAI' : /^(gemini|imagen|veo)/i.test(m) ? 'Gemini' : 'Otros')
  const mapa = new Map<string, GastoProveedor>()
  for (const f of filas) {
    const k = prov(String(f.modelo || ''))
    const a = mapa.get(k) || { proveedor: k, usd: 0, llamadas: 0 }
    a.usd += n(f.costo_usd); a.llamadas += 1; mapa.set(k, a)
  }
  return [...mapa.values()].map((a) => ({ ...a, usd: Math.round(a.usd * 100) / 100 })).sort((a, b) => b.usd - a.usd)
}
