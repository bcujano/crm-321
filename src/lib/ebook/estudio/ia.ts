// IA del Estudio de ebooks: planificar el esquema, investigar datos con fuente, redactar cada capítulo en bloques y armar los textos del libro.
// Costo mostrado antes de cada paso, tope de tokens de salida y registro en `ia_uso` (módulo `academy_ebook_estudio`).
// Regla C/F: la IA redacta, pero toda cifra pasa por un filtro: solo sobrevive si está en un dato investigado (con enlace verificado en la búsqueda),
// en los datos propios de la persona, o es un cálculo rotulado como ejemplo. Lo demás se descarta antes de llegar al libro.
import { getServiceClient } from '@/lib/supabase'
import { gastoDelMes, TOPE_MENSUAL_USD } from '@/lib/agente/turno'
import { chatIA } from '@/lib/ia-chat'
import { MODELOS } from '@/lib/academy/ia'
import type { NivelModelo } from '@/lib/academy/ia-tipos'
import { analizarProsa, frasesDe, parrafosAReescribir, PROHIBIDAS_PROMPT } from './humanidad'
import { NIVELES_LIBRO, type Bloque, type Brief, type CapituloLibro, type Esquema, type Hecho, type Libro } from './tipos'

const MOD = 'academy_ebook_estudio'
const r4 = (x: number) => Math.round(x * 10000) / 10000
const BUSQUEDA_USD = 0.025 // tarifa publicada por consulta de búsqueda web del modelo (se suma al costo de tokens)

export interface Costo { tipico_usd: number; maximo_usd: number; modelo: string; detalle: string }

const costoTokens = (m: NivelModelo, ent: number, sal: number) => (ent * MODELOS[m].entrada + sal * MODELOS[m].salida) / 1e6

async function registrar(m: NivelModelo, uso: { prompt_tokens?: number; completion_tokens?: number; input_tokens?: number; output_tokens?: number } | undefined, extra: number, agentId?: string, accion = 'ebook_estudio') {
  const ent = uso?.prompt_tokens ?? uso?.input_tokens ?? 0, sal = uso?.completion_tokens ?? uso?.output_tokens ?? 0
  const costo = costoTokens(m, ent, sal) + extra
  const fila = { modulo: MOD, modelo: MODELOS[m].id, tokens_entrada: ent, tokens_salida: sal, costo_usd: Number(costo.toFixed(5)), agent_id: agentId || null }
  const db = getServiceClient()
  const r = await db.from('ia_uso').insert({ ...fila, accion })
  if (r.error) await db.from('ia_uso').insert(fila)
  return costo
}

async function guardia(maxUsd: number | undefined, costo: Costo) {
  if (!process.env.OPENAI_API_KEY && !process.env.ANTHROPIC_API_KEY) throw new Error('Falta la clave de IA en el servidor.')
  if ((await gastoDelMes()) >= TOPE_MENSUAL_USD) throw new Error('Se alcanzó el tope mensual de gasto en IA.')
  if (maxUsd != null && costo.maximo_usd > maxUsd * 1.5) throw new Error(`El costo máximo (${costo.maximo_usd} USD) pasa de lo que aceptaste (${maxUsd} USD). Vuelve a estimar.`)
}

/** Pide JSON a la puerta única (Claude primero, OpenAI de respaldo con el modelo del nivel). chatIA anota el uso en ia_uso con su acción. */
async function chat(m: NivelModelo, sistema: string, usuario: string, maxTokens: number, temperatura: number, u: { accion: string; agentId?: string }) {
  let texto: string, costo: number
  try {
    const r = await chatIA({
      modulo: MOD, nivel: m === 'premium' ? 'capaz' : 'rapido', system: sistema, mensajes: [{ role: 'user', content: usuario }], json: true,
      temperature: temperatura, maxTokens, timeoutMs: 140000, openaiModelo: MODELOS[m].id,
      extra: { accion: u.accion, agent_id: u.agentId || null },
    })
    texto = r.texto; costo = r.costo
  } catch (e) {
    console.error(`[ebook/estudio] ${u.accion}:`, (e as Error).message)
    throw new Error('La IA no respondió. Vuelve a intentar en unos minutos.')
  }
  let j: unknown
  try { j = JSON.parse(texto) } catch { throw new Error('La IA devolvió un formato inesperado (o la respuesta salió más larga de lo permitido). Vuelve a intentar o reduce el nivel.') }
  return { j: j as Record<string, unknown>, costoIA: costo }
}

const txt = (v: unknown, n: number) => (typeof v === 'string' ? v.trim().slice(0, n) : '')
const arr = <T = unknown>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : [])

// ───────── Estimaciones
export function estimarPlan(b: Brief): Costo {
  const ent = 700 + Math.ceil((b.tema.length + b.publico.length + b.promesa.length + b.datos_propios.length) / 3.2)
  const sal = 350 + b.capitulos * 170
  return { tipico_usd: r4(costoTokens('economico', ent, sal)), maximo_usd: r4(costoTokens('economico', ent, sal * 1.6)), modelo: MODELOS.economico.id, detalle: `${b.capitulos} capítulos` }
}
export function estimarInvestigacion(capitulosConDato: number): Costo {
  const t = capitulosConDato * (BUSQUEDA_USD + costoTokens('premium', 3500, 650)), m = capitulosConDato * (BUSQUEDA_USD * 2 + costoTokens('premium', 7000, 1100))
  return { tipico_usd: r4(t), maximo_usd: r4(m), modelo: MODELOS.premium.id, detalle: `${capitulosConDato} búsquedas web con fuente` }
}
export function modeloDeNivel(nivel: number): NivelModelo { return nivel >= 3 ? 'premium' : 'economico' }
export function estimarCapitulo(b: Brief, hechosCap: number): Costo {
  const pal = NIVELES_LIBRO[b.nivel].palabras, m = modeloDeNivel(b.nivel)
  const ent = 1700 + Math.ceil((b.datos_propios.length + hechosCap * 220) / 3.2), sal = Math.ceil(pal * 2.0) + 700
  return { tipico_usd: r4(costoTokens(m, ent, sal)), maximo_usd: r4(costoTokens(m, ent, salidaMax(b))), modelo: MODELOS[m].id, detalle: `un capítulo de ~${pal} palabras` }
}
const salidaMax = (b: Brief) => Math.ceil(NIVELES_LIBRO[b.nivel].palabras * 2.6) + 1400
export function estimarExtras(b: Brief): Costo {
  const ent = 1500 + b.capitulos * 120, sal = 600 + (b.nivel >= 3 ? 700 : 0)
  return { tipico_usd: r4(costoTokens('economico', ent, sal)), maximo_usd: r4(costoTokens('economico', ent, sal * 1.5)), modelo: MODELOS.economico.id, detalle: 'bienvenida, cierre, glosario y contraportada' }
}
export const COSTO_IMAGEN_USD = 0.042 // gpt-image-1, calidad media, 1024×1024 (tarifa publicada)
export function estimarLibroCompleto(b: Brief, conBusqueda: boolean, hechosPorCap = 2): Costo {
  const cap = estimarCapitulo(b, hechosPorCap), plan = estimarPlan(b), ex = estimarExtras(b), inv = conBusqueda ? estimarInvestigacion(b.capitulos) : { tipico_usd: 0, maximo_usd: 0 }
  const img = b.imagenes ? b.capitulos * COSTO_IMAGEN_USD : 0
  return {
    tipico_usd: r4(plan.tipico_usd + inv.tipico_usd + cap.tipico_usd * b.capitulos + ex.tipico_usd + img),
    maximo_usd: r4(plan.maximo_usd + inv.maximo_usd + cap.maximo_usd * b.capitulos + ex.maximo_usd + img),
    modelo: `${MODELOS.economico.id} / ${MODELOS[modeloDeNivel(b.nivel)].id}`, detalle: 'libro completo',
  }
}

// ───────── Voz y reglas (lo que separa un libro serio de un texto genérico de IA)
const REGLAS_VOZ = [
  'Escribes como un autor con oficio, no como un asistente: específico, concreto, con criterio propio. Español latinoamericano neutro, tuteo.',
  'Prohibido el relleno: nada de «en el mundo actual», «hoy en día», «es importante destacar», «sin duda», «en conclusión». Cada párrafo aporta una idea, un ejemplo o una instrucción.',
  'Ritmo: alterna párrafos cortos (1 a 3 frases) con alguno más largo; abre cada capítulo con una escena, una pregunta incómoda o una afirmación que contradiga una creencia común.',
  'Enseña de verdad: nombra el marco o método (con un nombre propio fácil de recordar), explica por qué funciona, muestra el error típico y da los pasos para aplicarlo hoy.',
  'Ritmo humano: mezcla frases muy cortas (3 a 6 palabras) con otras largas; que tres frases seguidas no midan lo mismo ni empiecen igual. Una idea concreta por párrafo.',
  `Prohibido el relleno de plantilla: ${PROHIBIDAS_PROMPT}. Tampoco «no es X, sino Y» más de una vez por capítulo ni enumeraciones de tres seguidas («A, B y C») a cada rato.`,
  'Cada párrafo lleva algo concreto: un lugar, un nombre, una cifra del autor, una escena. Si el material del autor trae una anécdota, úsala casi textual y en primera persona del autor.',
  'Nunca inventes: ni estudios, ni cifras, ni nombres de personas o empresas, ni citas, ni resultados. Si no tienes un dato verificado, razona sin cifras.',
]

const BLOQUES_DOC = `Tipos de bloque permitidos (cada uno es un objeto JSON con "t"):
{"t":"p","texto":"párrafo"}  ·  {"t":"h","texto":"subtítulo corto"}  ·  {"t":"lista","items":["..."],"numerada":false}
{"t":"destacado","tipo":"idea|cuidado|dato","titulo":"opcional","texto":"..."}   ← «dato» solo con un dato verificado de DATOS
{"t":"cifras","items":[{"valor":"37 %","etiqueta":"qué mide","fuente":"nombre de la fuente"}]}   ← valores EXACTOS de DATOS o de DATOS PROPIOS
{"t":"grafico","tipo":"barras|lineas|dona","titulo":"...","unidad":"%","datos":[{"etiqueta":"...","valor":12}],"fuente":"nombre de la fuente","origen":"investigado|propio"}   ← valores EXACTOS de DATOS o de DATOS PROPIOS
{"t":"tabla","titulo":"opcional","columnas":["A","B"],"filas":[["...","..."]],"fuente":"opcional"}   ← tablas comparativas conceptuales, sin cifras inventadas
{"t":"caso","tipo":"real|ilustrativo","titulo":"...","contexto":"...","accion":"...","resultado":"...","aprendizaje":"..."}   ← «real» SOLO si sale de DATOS PROPIOS; si no, «ilustrativo» y sin cifras
{"t":"pasos","titulo":"opcional","items":["verbo + acción concreta"]}  ·  {"t":"ejercicio","consigna":"actividad para hacer en papel","lineas":4}  ·  {"t":"checklist","items":["..."]}`

// ───────── 1. Esquema
export async function planificar(b: Brief, o: { agentId?: string; maxUsd?: number } = {}): Promise<{ esquema: Esquema; costo_usd: number }> {
  const est = estimarPlan(b)
  await guardia(o.maxUsd, est)
  const sistema = `Eres editor jefe de una editorial de no ficción educativa. Diseñas libros que enseñan algo que el lector no ha visto antes y lo llevan a querer más.\n${REGLAS_VOZ.join('\n')}\n`
    + `Responde SOLO JSON: {"titulo":"título magnético y concreto, máx. 70 caracteres","subtitulo":"promesa clara, máx. 120","capitulos":[{"titulo":"máx. 70","objetivo":"qué podrá hacer o entender el lector, máx. 160","pregunta":"la pregunta que responde, máx. 140","dato_a_buscar":"qué cifra PÚBLICA y verificable respaldaría el capítulo que SEA PROBABLE que exista publicado por una fuente oficial o un informe de industria (estadísticas de INEC, MIDUVI, cámaras, bancos, organismos internacionales; evita pedir algo tan específico que nadie lo mide); vacío si no hace falta","caso":"idea del caso de estudio del capítulo, máx. 160"}]} con EXACTAMENTE ${b.capitulos} capítulos.\n`
    + 'Arco del libro: el capítulo 1 plantea el problema y por qué importa; los centrales construyen un método paso a paso; el último lleva a la acción y abre la puerta al siguiente paso. Cada capítulo debe poder leerse solo.'
  const usuario = `TEMA: ${b.tema}\nPARA: ${b.publico}\nPROMESA: ${b.promesa}\nTONO: ${b.tono}\nNIVEL: ${NIVELES_LIBRO[b.nivel].nombre}\nEXPERIENCIA Y DATOS PROPIOS DEL AUTOR (úsalos para que el libro sea único):\n${b.datos_propios.slice(0, 2500) || '(no aportó)'}`
  const { j, costoIA } = await chat('economico', sistema, usuario, Math.ceil(est.maximo_usd ? 350 + b.capitulos * 280 : 1800), 0.7, { accion: 'ebook_estudio_plan', agentId: o.agentId })
  const caps = arr<Record<string, unknown>>(j.capitulos).slice(0, b.capitulos).map((c) => ({
    titulo: txt(c.titulo, 90), objetivo: txt(c.objetivo, 200), pregunta: txt(c.pregunta, 180), dato_a_buscar: txt(c.dato_a_buscar, 200), caso: txt(c.caso, 200),
  })).filter((c) => c.titulo)
  if (caps.length < Math.min(b.capitulos, 3)) throw new Error('La IA no devolvió un esquema completo. Vuelve a intentar.')
  const costo = costoIA
  return { esquema: { titulo: txt(j.titulo, 100) || b.tema.slice(0, 70), subtitulo: txt(j.subtitulo, 160), capitulos: caps }, costo_usd: costo }
}

// ───────── 2. Investigación con fuente (búsqueda web real; el enlace tiene que haber salido de la búsqueda)
const norm = (u: string) => { try { const x = new URL(u); return `${x.hostname.replace(/^www\./, '')}${x.pathname.replace(/\/$/, '')}` } catch { return u } }

/** Abre la página citada y comprueba que la cifra esté escrita ahí. true/false si pudo abrirla; null si no (página con JavaScript, bloqueo, archivo). */
async function comprobarEnPagina(url: string, valor: string): Promise<boolean | null> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; verificador-de-datos)' }, redirect: 'follow' })
    if (!r.ok || !/text|html|json|xml/i.test(r.headers.get('content-type') || '')) return null
    const t = (await r.text()).slice(0, 2_500_000).replace(/<[^>]+>/g, ' ')
    const d = digitos(valor); if (!d) return null
    return [d, d.replace(/\./g, ','), d.replace(/,/g, '.'), d.replace(/[.,]/g, '')].some((v) => v.length >= 2 && t.includes(v))
  } catch { return null }
}

export async function investigarCapitulo(b: Brief, esquema: Esquema, i: number, o: { agentId?: string; maxUsd?: number } = {}): Promise<{ hechos: Omit<Hecho, 'id' | 'aprobado'>[]; costo_usd: number }> {
  const cap = esquema.capitulos[i]
  if (!cap?.dato_a_buscar) return { hechos: [], costo_usd: 0 }
  await guardia(o.maxUsd, estimarInvestigacion(1))
  const entrada = `Busca en la web 2 o 3 datos CUANTITATIVOS, recientes y verificables que respalden este capítulo de un libro para ${b.publico || 'emprendedores'}.\n`
    + `Tema del libro: ${b.tema}\nCapítulo: ${cap.titulo} — ${cap.objetivo}\nDato que se busca: ${cap.dato_a_buscar}\n`
    + 'Si no existe exactamente ese dato, busca el dato cuantitativo más cercano y pertinente al tema del capítulo (aclarando en «dato» qué mide realmente). Prioriza fuentes oficiales o institucionales (organismos, institutos de estadística, bancos centrales, universidades, informes de consultoras reconocidas, plataformas con datos abiertos). Prefiere datos de Ecuador o América Latina si existen; si no, globales.\n'
    + 'Reglas: copia la cifra TAL CUAL aparece en la fuente (no la redondees ni la conviertas); indica año y nombre de la fuente; incluye la URL exacta de la página donde lo viste. Si no encuentras un dato fiable, devuelve la lista vacía: no inventes.\n'
    + 'Responde SOLO JSON: {"hechos":[{"dato":"qué mide, en una frase","valor":"la cifra tal cual (ej. 37 %, 4,2 millones)","unidad":"unidad o vacío","anio":"año del dato","fuente":"nombre de la fuente","url":"https://..."}]}'
  const res = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODELOS.premium.id, tools: [{ type: 'web_search_preview', search_context_size: 'medium' }], input: entrada, max_output_tokens: 1400 }),
    signal: AbortSignal.timeout(120000),
  })
  const d = await res.json()
  if (!res.ok) throw new Error(d.error?.message || `OpenAI ${res.status}`)
  const msg = arr<{ type: string; content?: { type: string; text?: string; annotations?: { type: string; url?: string }[] }[] }>(d.output).find((x) => x.type === 'message')
  const parte = msg?.content?.find((c) => c.type === 'output_text')
  const citadas = new Set((parte?.annotations || []).filter((a) => a.type === 'url_citation' && a.url).map((a) => norm(a.url!)))
  let crudo: unknown = {}
  const m = (parte?.text || '').match(/\{[\s\S]*\}/)
  try { crudo = m ? JSON.parse(m[0]) : {} } catch { /* sin datos */ }
  // Cada dato se comprueba abriendo su página: si la cifra está escrita ahí queda «verificado»; si la página se abre y no la contiene, se descarta (lo recordó el modelo, no lo leyó);
  // si no se puede abrir, pasa marcado «sin comprobar» y la persona decide mirando el enlace. Nada entra al libro sin que la persona lo apruebe.
  const candidatos = arr<Record<string, unknown>>((crudo as { hechos?: unknown }).hechos).map((h) => ({
    capitulo: i, dato: txt(h.dato, 200), valor: txt(h.valor, 60), unidad: txt(h.unidad, 30), anio: txt(h.anio, 12), fuente: txt(h.fuente, 120), url: txt(h.url, 500),
  })).filter((h) => h.dato && h.valor && h.fuente && /^https:\/\//.test(h.url)).slice(0, 3)
  const hechos: Omit<Hecho, 'id' | 'aprobado'>[] = []
  for (const h of candidatos) {
    const ok = citadas.has(norm(h.url)) ? true : await comprobarEnPagina(h.url, h.valor)
    if (ok === false) continue
    hechos.push({ ...h, verificado: ok })
  }
  const costo = await registrar('premium', d.usage, BUSQUEDA_USD, o.agentId, 'ebook_estudio_investigar')
  return { hechos, costo_usd: costo }
}

// ───────── 3. Capítulos
/** Texto autorizado para cifras: datos aprobados + datos propios. Una cifra que no esté aquí no entra al libro. */
function corpus(hechos: Hecho[], b: Brief): string { return [b.datos_propios, ...hechos.map((h) => `${h.dato} ${h.valor} ${h.unidad} ${h.anio}`)].join(' ').replace(/\s+/g, ' ').toLowerCase() }
const digitos = (s: string) => s.replace(/[^\d,.]/g, '').replace(/[.,]+$/, '')

/** ¿La frase afirma una cifra (%, $, millones, mil…) que no está autorizada? */
function cifraNoAutorizada(frase: string, aut: string): boolean {
  const re = /(\$\s?\d[\d.,]*|\d[\d.,]*\s?(%|por ciento|millones|millón|mil millones|miles|usd|d[oó]lares))/gi
  for (const m of frase.matchAll(re)) {
    const d = digitos(m[0])
    if (!d) continue
    const variantes = [d, d.replace(/\./g, ','), d.replace(/,/g, '.'), d.replace(/[.,]/g, '')]
    if (!variantes.some((v) => v && aut.replace(/[.,]/g, (c) => c).includes(v))) return true
  }
  return false
}
function depurarTexto(t: string, aut: string): string {
  return t.split(/(?<=[.!?])\s+/).filter((f) => !cifraNoAutorizada(f, aut)).join(' ').trim()
}

function valorAutorizado(valor: string | number, aut: string): boolean {
  const d = digitos(String(valor)); if (!d) return false
  return [d, d.replace(/\./g, ','), d.replace(/,/g, '.')].some((v) => v && aut.includes(v))
}

export function sanear(bloques: unknown, hechos: Hecho[], b: Brief): Bloque[] {
  const aut = corpus(hechos, b), hayPropios = b.datos_propios.trim().length > 60
  const out: Bloque[] = []
  for (const x of arr<Record<string, unknown>>(bloques)) {
    const t = x?.t
    if (t === 'p' || t === 'h') { const s = t === 'p' ? depurarTexto(txt(x.texto, 2200), aut) : txt(x.texto, 140); if (s) out.push({ t, texto: s }) }
    else if (t === 'lista' || t === 'checklist') { const it = arr<string>(x.items).map((s) => depurarTexto(txt(s, 240), aut)).filter(Boolean).slice(0, 10); if (it.length) out.push(t === 'lista' ? { t, items: it, numerada: !!x.numerada } : { t, items: it }) }
    else if (t === 'pasos') { const it = arr<string>(x.items).map((s) => depurarTexto(txt(s, 200), aut)).filter(Boolean).slice(0, 8); if (it.length >= 2) out.push({ t, titulo: txt(x.titulo, 80) || undefined, items: it }) }
    else if (t === 'destacado') {
      const tipo = (['idea', 'cuidado', 'dato'] as const).includes(x.tipo as never) ? (x.tipo as 'idea' | 'cuidado' | 'dato') : 'idea'
      const s = depurarTexto(txt(x.texto, 600), aut); if (s && !(tipo === 'dato' && cifraNoAutorizada(s, aut) )) out.push({ t, tipo, titulo: txt(x.titulo, 60) || undefined, texto: s })
    }
    else if (t === 'cita') { if (hayPropios && txt(x.texto, 400)) out.push({ t, texto: txt(x.texto, 400), autor: txt(x.autor, 80) || undefined }) }
    else if (t === 'cifras') {
      const it = arr<Record<string, unknown>>(x.items).map((c) => ({ valor: txt(c.valor, 30), etiqueta: txt(c.etiqueta, 100), fuente: txt(c.fuente, 100) || undefined })).filter((c) => c.valor && c.etiqueta && valorAutorizado(c.valor, aut)).slice(0, 4)
      if (it.length) out.push({ t, items: it })
    }
    else if (t === 'grafico') {
      const datos = arr<Record<string, unknown>>(x.datos).map((d) => ({ etiqueta: txt(d.etiqueta, 40), valor: Number(d.valor) })).filter((d) => d.etiqueta && Number.isFinite(d.valor) && valorAutorizado(d.valor, aut)).slice(0, 8)
      const tipo = (['barras', 'lineas', 'dona'] as const).includes(x.tipo as never) ? (x.tipo as 'barras' | 'lineas' | 'dona') : 'barras'
      // Un gráfico necesita al menos 2 puntos TODOS autorizados; si la IA metió uno inventado, el gráfico completo se descarta (no se muestra a medias).
      if (datos.length >= 2 && datos.length === arr(x.datos).length && txt(x.fuente, 120)) out.push({ t, tipo, titulo: txt(x.titulo, 90), unidad: txt(x.unidad, 12) || undefined, datos, fuente: txt(x.fuente, 120), origen: x.origen === 'propio' ? 'propio' : 'investigado' })
    }
    else if (t === 'tabla') {
      const columnas = arr<string>(x.columnas).map((s) => txt(s, 40)).filter(Boolean).slice(0, 4)
      const filas = arr<string[]>(x.filas).map((f) => arr<string>(f).slice(0, columnas.length).map((s) => depurarTexto(txt(s, 140), aut))).filter((f) => f.length === columnas.length && f.every(Boolean)).slice(0, 8)
      if (columnas.length >= 2 && filas.length >= 2) out.push({ t, titulo: txt(x.titulo, 90) || undefined, columnas, filas, fuente: txt(x.fuente, 100) || undefined })
    }
    else if (t === 'caso') {
      const real = x.tipo === 'real' && hayPropios
      const f = (k: string) => depurarTexto(txt(x[k], 520), aut)
      const c = { contexto: f('contexto'), accion: f('accion'), resultado: f('resultado'), aprendizaje: f('aprendizaje') }
      if (c.contexto && c.accion && c.resultado) out.push({ t, tipo: real ? 'real' : 'ilustrativo', titulo: txt(x.titulo, 100), ...c, fuente: undefined })
    }
    else if (t === 'ejercicio') { const s = depurarTexto(txt(x.consigna, 420), aut); if (s) out.push({ t, consigna: s, lineas: Math.min(8, Math.max(3, Math.round(Number(x.lineas)) || 4)) }) }
  }
  return out
}

/** Texto del capítulo actual para que la IA lo reescriba aplicando una instrucción (solo texto; sin cifras nuevas: igual pasa por el filtro). */
function textoActual(c?: CapituloLibro): string {
  if (!c?.redactado) return ''
  return c.bloques.map((x) => (x.t === 'p' || x.t === 'h' ? x.texto : x.t === 'lista' || x.t === 'pasos' || x.t === 'checklist' ? x.items.join(' · ') : x.t === 'destacado' ? x.texto : x.t === 'ejercicio' ? x.consigna : '')).filter(Boolean).join('\n').slice(0, 7000)
}

export async function redactarCapitulo(b: Brief, esquema: Esquema, i: number, hechos: Hecho[], o: { agentId?: string; maxUsd?: number; instruccion?: string; actual?: CapituloLibro; voz?: string; material?: string[] } = {}): Promise<{ capitulo: CapituloLibro; costo_usd: number }> {
  const cap = esquema.capitulos[i]
  if (!cap) throw new Error('Capítulo inexistente')
  const mios = hechos.filter((h) => h.aprobado && h.capitulo === i)
  const material = (o.material || []).map((x) => x.trim()).filter(Boolean)
  // Lo que el autor cuenta en su material también es dato propio: sus cifras pueden aparecer en el capítulo.
  const bx: Brief = material.length ? { ...b, datos_propios: `${b.datos_propios}\n${material.join('\n')}`.slice(0, 9000) } : b
  const est = estimarCapitulo(b, mios.length)
  await guardia(o.maxUsd, est)
  const nivel = NIVELES_LIBRO[b.nivel], m = modeloDeNivel(b.nivel)
  const extras = b.nivel >= 3 ? 'Incluye, cuando haya datos, una fila de «cifras» y/o UN gráfico; una tabla comparativa si ayuda; un caso; pasos; un ejercicio y una lista de verificación.' : 'Incluye un caso corto, pasos, un ejercicio y una lista de verificación. Gráficos y cifras solo si hay DATOS.'
  const sistema = `Eres el autor del libro «${esquema.titulo}». Escribes un capítulo completo, listo para publicar.\n${REGLAS_VOZ.join('\n')}\n`
    + `${o.voz ? `VOZ DEL AUTOR:\n${o.voz}\n` : ''}`
    + `Largo: unas ${nivel.palabras} palabras en total entre los bloques de texto. Tono ${b.tono}. Público: ${b.publico}.\n`
    + `Estructura sugerida: gancho (escena, pregunta o creencia que se rompe) → idea central con nombre propio → por qué funciona → el error común → el método en pasos → un caso → ejercicio → lista de verificación → un puente de una frase hacia el siguiente capítulo. ${extras}\n`
    + 'DATOS y DATOS PROPIOS son la ÚNICA fuente de cifras permitida: cópialas exactas. Si no hay datos, no escribas porcentajes, montos ni estadísticas. Las cifras que no estén ahí se eliminan automáticamente.\n'
    + `${BLOQUES_DOC}\nResponde SOLO JSON: {"bajada":"1 frase que resume la promesa del capítulo, máx. 160","bloques":[...]}`
  const datos = mios.length ? mios.map((h) => `- ${h.dato}: ${h.valor}${h.unidad ? ' ' + h.unidad : ''} (${h.anio || 's/f'}) — fuente: ${h.fuente}`).join('\n') : '(no hay datos verificados para este capítulo)'
  const usuario = `LIBRO: ${esquema.titulo} — ${esquema.subtitulo}\nCAPÍTULO ${i + 1} de ${esquema.capitulos.length}: ${cap.titulo}\nObjetivo: ${cap.objetivo}\nPregunta que responde: ${cap.pregunta}\nIdea de caso: ${cap.caso}\n`
    + `CAPÍTULOS DEL LIBRO (para no repetir y para el puente): ${esquema.capitulos.map((c, k) => `${k + 1}. ${c.titulo}`).join(' | ')}\n\nDATOS (verificados, con fuente):\n${datos}\n\nDATOS PROPIOS DEL AUTOR (experiencia y casos reales; úsalos con prioridad):\n${b.datos_propios.slice(0, 3000) || '(no aportó)'}`
    + (material.length ? `\n\nMATERIAL DEL AUTOR PARA ESTE CAPÍTULO (sus respuestas; prioridad máxima, casi textual, es lo que hace único el capítulo):\n${material.map((m) => `- ${m}`).join('\n')}` : '')
  const instr = (o.instruccion || '').trim().slice(0, 500)
  const previo = instr ? textoActual(o.actual) : ''
  const editor = instr ? `\n\nINSTRUCCIÓN DEL EDITOR PARA ESTA VERSIÓN (cúmplela sin romper las reglas de datos): ${instr}${previo ? `\n\nVERSIÓN ACTUAL (reescríbela aplicando la instrucción; conserva lo que funciona):\n${previo}` : ''}` : ''
  const { j, costoIA } = await chat(m, sistema, usuario + editor, salidaMax(b), 0.65, { accion: 'ebook_estudio_capitulo', agentId: o.agentId })
  const bloques = sanear(j.bloques, mios, bx)
  if (bloques.filter((x) => x.t === 'p').length < 2) throw new Error('El capítulo salió muy corto después de verificar las cifras. Vuelve a intentar.')
  const costo = costoIA
  return { capitulo: { titulo: cap.titulo, bajada: txt(j.bajada, 200), bloques, redactado: true, ia: bloques.flatMap((x) => (x.t === 'p' ? [x.texto] : [])), material: o.material }, costo_usd: costo }
}

// ───────── 4. Bienvenida, cierre, glosario, contraportada
export async function redactarExtras(b: Brief, esquema: Esquema, capitulos: CapituloLibro[], o: { agentId?: string; maxUsd?: number } = {}): Promise<{ extras: Pick<Libro, 'introduccion' | 'cierre' | 'glosario' | 'contraportada'>; costo_usd: number }> {
  await guardia(o.maxUsd, estimarExtras(b))
  const sistema = `Eres el autor de «${esquema.titulo}». ${REGLAS_VOZ.slice(0, 3).join(' ')} Sin cifras ni estadísticas.\n`
    + `Responde SOLO JSON: {"introduccion":"2 a 3 párrafos que enganchan: el problema, a quién ayuda este libro y qué se llevará, máx. 1100 caracteres","cierre":"máx. 600 caracteres: resume el camino, da un siguiente paso concreto${b.cta_texto ? ' relacionado con: ' + b.cta_texto : ''}, sin presionar","contraportada":"máx. 420 caracteres, promesa y para quién es"${b.nivel >= 3 ? ',"glosario":[{"termino":"máx. 30","definicion":"máx. 170"}]' : ''}}${b.nivel >= 3 ? ' El glosario con 8 a 12 términos que aparezcan en los capítulos.' : ''}`
  const resumen = capitulos.map((c, k) => `${k + 1}. ${c.titulo}: ${c.bajada}`).join('\n')
  const { j, costoIA } = await chat('economico', sistema, `PÚBLICO: ${b.publico}\nPROMESA: ${b.promesa}\nCAPÍTULOS:\n${resumen}`, 1700, 0.6, { accion: 'ebook_estudio_extras', agentId: o.agentId })
  const glosario = b.nivel >= 3 ? arr<Record<string, unknown>>(j.glosario).map((g) => ({ termino: txt(g.termino, 40), definicion: txt(g.definicion, 200) })).filter((g) => g.termino && g.definicion).slice(0, 12) : undefined
  const costo = costoIA
  return { extras: { introduccion: txt(j.introduccion, 1400) || undefined, cierre: txt(j.cierre, 700) || undefined, contraportada: txt(j.contraportada, 480) || undefined, glosario }, costo_usd: costo }
}

// ───────── 5. Ilustración de capítulo (opcional, cuesta)
export async function ilustrarCapitulo(b: Brief, esquema: Esquema, i: number, o: { agentId?: string } = {}): Promise<{ png: Buffer; costo_usd: number }> {
  if (!process.env.OPENAI_API_KEY) throw new Error('Falta la clave de IA en el servidor.')
  if ((await gastoDelMes()) >= TOPE_MENSUAL_USD) throw new Error('Se alcanzó el tope mensual de gasto en IA.')
  const cap = esquema.capitulos[i]
  const prompt = `Ilustración editorial minimalista para la apertura de un capítulo de un libro de negocios titulado «${cap.titulo}» (tema: ${b.tema}). Estilo: ilustración vectorial plana, formas geométricas limpias, paleta sobria de 3 colores con un acento, mucho espacio en blanco, composición centrada. IMPORTANTE: sin texto, sin letras, sin números, sin logotipos, sin personas realistas.`
  const res = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'gpt-image-1', prompt, size: '1024x1024', quality: 'medium', n: 1 }),
    signal: AbortSignal.timeout(120000),
  })
  const d = await res.json()
  if (!res.ok || d.error) throw new Error(d.error?.message || `OpenAI imágenes ${res.status}`)
  const b64 = d.data?.[0]?.b64_json
  if (!b64) throw new Error('La IA no devolvió la imagen.')
  const fila = { modulo: MOD, modelo: 'gpt-image-1', tokens_entrada: 0, tokens_salida: 0, costo_usd: COSTO_IMAGEN_USD, agent_id: o.agentId || null }
  const db = getServiceClient()
  const r = await db.from('ia_uso').insert({ ...fila, accion: 'ebook_estudio_imagen' })
  if (r.error) await db.from('ia_uso').insert(fila)
  return { png: Buffer.from(b64, 'base64'), costo_usd: COSTO_IMAGEN_USD }
}

// ───────── 6. Humanizar: reescribe SOLO los pasajes marcados por el revisor de Humanidad (muletillas, ritmo plano, falta de detalle)
export function estimarHumanizar(nParrafos: number): Costo {
  const ent = 800 + nParrafos * 300, sal = 250 + nParrafos * 320
  return { tipico_usd: r4(costoTokens('economico', ent, sal)), maximo_usd: r4(costoTokens('economico', ent * 1.4, sal * 1.7)), modelo: MODELOS.economico.id, detalle: `${nParrafos} párrafos` }
}

export async function humanizarCapitulo(b: Brief, esquema: Esquema, i: number, hechos: Hecho[], cap: CapituloLibro, o: { agentId?: string; maxUsd?: number; voz?: string } = {}): Promise<{ capitulo: CapituloLibro; cambiados: number; omitidos: number; costo_usd: number }> {
  const idx = parrafosAReescribir(cap)
  if (!idx.length) return { capitulo: cap, cambiados: 0, omitidos: 0, costo_usd: 0 }
  await guardia(o.maxUsd, estimarHumanizar(idx.length))
  const material = (cap.material || []).map((x) => x.trim()).filter(Boolean)
  const bx: Brief = material.length ? { ...b, datos_propios: `${b.datos_propios}\n${material.join('\n')}`.slice(0, 9000) } : b
  const sistema = `Eres el editor de estilo del libro «${esquema.titulo}». Reescribes párrafos para que suenen a una persona real que sabe del tema, no a texto de plantilla.\n`
    + `REGLAS: conserva EXACTAMENTE la idea y los hechos de cada párrafo; no agregues cifras, nombres, estudios ni hechos nuevos. Elimina el relleno (${PROHIBIDAS_PROMPT}). Cada párrafo debe tener al menos una frase de 6 palabras o menos y otra de 22 o más; que no empiecen igual. Verbos concretos, nada de adjetivos huecos. Quita «no es X, sino Y» salvo que sea imprescindible. Misma extensión (±25 %). Tono ${b.tono}. Español latinoamericano, tuteo.\n`
    + (o.voz ? `VOZ DEL AUTOR:\n${o.voz}\n` : '')
    + (material.length ? `Si el MATERIAL DEL AUTOR contiene una anécdota que encaje con el párrafo, úsala (sin inventar más detalles).\n` : '')
    + 'Responde SOLO JSON: {"parrafos":[{"i":<número recibido>,"texto":"párrafo reescrito"}]}'
  const usuario = `${material.length ? `MATERIAL DEL AUTOR:\n${material.map((m) => `- ${m}`).join('\n')}\n\n` : ''}PÁRRAFOS A REESCRIBIR:\n${idx.map((k) => `[${k}] ${(cap.bloques[k] as { texto: string }).texto}`).join('\n\n')}`
  const { j, costoIA } = await chat('economico', sistema, usuario, Math.ceil(400 + idx.length * 520), 0.7, { accion: 'ebook_estudio_humanizar', agentId: o.agentId })
  const aut = corpus(hechos, bx)
  const bloques = [...cap.bloques], nuevosIA: string[] = []
  let cambiados = 0, omitidos = 0
  for (const x of arr<{ i?: number; texto?: string }>(j.parrafos)) {
    const k = Number(x.i)
    if (!idx.includes(k)) continue
    const orig = (cap.bloques[k] as { texto: string }).texto
    // Cifras: solo vale lo que ya estaba en el párrafo original o está autorizado.
    const nuevo = depurarTexto(txt(x.texto, 2400), `${aut} ${orig.toLowerCase()}`)
    const pO = orig.split(/\s+/).length, pN = nuevo.split(/\s+/).length
    const antes = analizarProsa(frasesDe(orig).map((frase) => ({ bloque: k, frase }))), despues = analizarProsa(frasesDe(nuevo).map((frase) => ({ bloque: k, frase })))
    // Solo se acepta si no empeora el texto ni cambia mucho de tamaño.
    if (!nuevo || pN < pO * 0.6 || pN > pO * 1.45 || despues.puntaje < antes.puntaje - 2 || nuevo === orig) { omitidos++; continue }
    bloques[k] = { t: 'p', texto: nuevo }; nuevosIA.push(nuevo); cambiados++
  }
  const costo = costoIA
  return { capitulo: { ...cap, bloques, ia: [...(cap.ia || []), ...nuevosIA] }, cambiados, omitidos, costo_usd: costo }
}

// ───────── 7. Imágenes dentro del texto (barato: calidad baja) y regalos del libro
export const COSTO_IMAGEN_BAJA_USD = 0.011 // gpt-image-1, calidad baja, 1024×1024 (tarifa publicada; confírmala en tu cuenta de OpenAI)

/** Genera una imagen para un bloque del libro. Misma regla de siempre: sin texto, sin letras, sin personas reales. */
export async function ilustrarBloque(b: Brief, descripcion: string, o: { agentId?: string } = {}): Promise<{ png: Buffer; costo_usd: number }> {
  if (!process.env.OPENAI_API_KEY) throw new Error('Falta la clave de IA en el servidor.')
  if ((await gastoDelMes()) >= TOPE_MENSUAL_USD) throw new Error('Se alcanzó el tope mensual de gasto en IA.')
  const d = txt(descripcion, 400)
  if (d.length < 8) throw new Error('Describe qué quieres ver en la imagen (al menos una frase corta).')
  const prompt = `Ilustración editorial para un libro de negocios sobre «${b.tema.slice(0, 120)}». Escena: ${d}. Estilo: ilustración vectorial plana, formas limpias, paleta sobria de 3 colores con un acento, composición clara, mucho aire. IMPORTANTE: sin texto, sin letras, sin números, sin logotipos, sin personas realistas ni rostros.`
  const res = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'gpt-image-1', prompt, size: '1024x1024', quality: 'low', n: 1 }), signal: AbortSignal.timeout(120000),
  })
  const j = await res.json()
  if (!res.ok || j.error) throw new Error(j.error?.message || `OpenAI imágenes ${res.status}`)
  const b64 = j.data?.[0]?.b64_json
  if (!b64) throw new Error('La IA no devolvió la imagen.')
  const fila = { modulo: MOD, modelo: 'gpt-image-1', tokens_entrada: 0, tokens_salida: 0, costo_usd: COSTO_IMAGEN_BAJA_USD, agent_id: o.agentId || null }
  const db = getServiceClient()
  const r = await db.from('ia_uso').insert({ ...fila, accion: 'ebook_estudio_imagen_bloque' })
  if (r.error) await db.from('ia_uso').insert(fila)
  return { png: Buffer.from(b64, 'base64'), costo_usd: COSTO_IMAGEN_BAJA_USD }
}

export function estimarRegalo(): Costo {
  return { tipico_usd: r4(costoTokens('economico', 2600, 1500)), maximo_usd: r4(costoTokens('economico', 4200, 2600)), modelo: MODELOS.economico.id, detalle: 'un regalo' }
}

/** Pack de prompts listos para copiar, a partir de lo que enseña el libro o un capítulo. No escribe cifras: los datos los pone quien los use. */
export async function generarPromptsRegalo(b: Brief, esquema: Esquema, capitulos: CapituloLibro[], capitulo: number | null, n: number, o: { agentId?: string; maxUsd?: number } = {}): Promise<{ prompts: { titulo: string; prompt: string }[]; costo_usd: number }> {
  await guardia(o.maxUsd, estimarRegalo())
  const cant = Math.min(20, Math.max(5, Math.round(n) || 10))
  const fuente = (capitulo !== null && capitulos[capitulo] ? [capitulos[capitulo]] : capitulos).map((c) => `${c.titulo}: ${c.bajada}\n${c.bloques.map((x) => (x.t === 'p' ? x.texto : x.t === 'pasos' || x.t === 'lista' ? x.items.join('; ') : '')).filter(Boolean).join(' ').slice(0, 1400)}`).join('\n\n').slice(0, 6000)
  const sistema = `Eres un experto en uso práctico de IA para ${b.publico || 'profesionales y emprendedores'}. Creas prompts listos para copiar y pegar en ChatGPT o Claude que resuelvan tareas REALES del tema del libro «${esquema.titulo}».\n`
    + 'REGLAS: cada prompt es completo, con rol, contexto, tarea, formato de salida y espacios [ENTRE CORCHETES] para que la persona ponga SUS datos; no escribas cifras, precios ni datos inventados; sin relleno; español latinoamericano; cada prompt útil por sí solo. Título corto y claro (máx. 60 caracteres), prompt de 40 a 160 palabras.\n'
    + `Responde SOLO JSON: {"prompts":[{"titulo":"...","prompt":"..."}]} con EXACTAMENTE ${cant} prompts, ordenados de más básico a más avanzado.`
  const { j, costoIA } = await chat('economico', sistema, `LIBRO: ${esquema.titulo} — ${esquema.subtitulo}\nPÚBLICO: ${b.publico}\nCONTENIDO BASE:\n${fuente}`, 800 + cant * 330, 0.7, { accion: 'ebook_estudio_regalo_prompts', agentId: o.agentId })
  const prompts = arr<Record<string, unknown>>(j.prompts).map((p) => ({ titulo: txt(p.titulo, 80), prompt: txt(p.prompt, 1500) })).filter((p) => p.titulo && p.prompt.length > 40).slice(0, cant)
  if (prompts.length < 3) throw new Error('La IA no devolvió suficientes prompts. Vuelve a intentar.')
  const costo = costoIA
  return { prompts, costo_usd: costo }
}

/** Define un mini-agente de IA (el «juguete»): instrucciones, saludo y preguntas sugeridas, acotado al tema del libro. */
export async function redactarAgenteRegalo(b: Brief, esquema: Esquema, idea: string, o: { agentId?: string; maxUsd?: number } = {}): Promise<{ agente: { nombre: string; instrucciones: string; saludo: string; sugerencias: string[] }; costo_usd: number }> {
  await guardia(o.maxUsd, estimarRegalo())
  const sistema = `Diseñas mini-agentes de IA que se regalan a los lectores de un libro. El agente ayuda con UNA tarea concreta del tema del libro «${esquema.titulo}».\n`
    + 'Escribe las instrucciones del agente (en segunda persona, para el modelo): su rol, qué SÍ hace, qué NO hace (se mantiene en el tema; si le piden otra cosa, redirige amablemente), cómo conversa (preguntas cortas para entender el caso antes de responder, respuestas breves y accionables, español latinoamericano), y límites (no inventa cifras, precios ni normas; cuando falte un dato lo pide o aclara que es una estimación; para decisiones legales, financieras o estructurales recomienda consultar a un profesional).\n'
    + 'Responde SOLO JSON: {"nombre":"nombre corto y simpático del agente (máx. 40)","saludo":"primer mensaje del agente (máx. 260 caracteres) que invita a empezar","instrucciones":"las instrucciones (200 a 350 palabras)","sugerencias":["4 preguntas de ejemplo para tocar y empezar (máx. 90 caracteres)"]}'
  const { j, costoIA } = await chat('economico', sistema, `LIBRO: ${esquema.titulo} — ${esquema.subtitulo}\nPÚBLICO: ${b.publico}\nIDEA DEL AGENTE (la da el autor): ${txt(idea, 400) || 'un asistente que aplique lo que enseña el libro a la situación de cada lector'}`, 1500, 0.7, { accion: 'ebook_estudio_regalo_agente', agentId: o.agentId })
  const agente = { nombre: txt(j.nombre, 60) || 'Asistente', saludo: txt(j.saludo, 300), instrucciones: txt(j.instrucciones, 2500), sugerencias: arr<string>(j.sugerencias).map((x) => txt(x, 100)).filter(Boolean).slice(0, 4) }
  if (agente.instrucciones.length < 120) throw new Error('La IA no devolvió instrucciones completas. Vuelve a intentar.')
  const costo = costoIA
  return { agente, costo_usd: costo }
}
