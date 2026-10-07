// Redacción con IA para los niveles 2 en adelante: introducción, ideas clave, listas de verificación y cierre.
// La IA solo redacta sobre lo que el curso ya trae; no agrega datos, cifras ni promesas (regla C). Costo mostrado antes de gastar,
// tope de tokens de salida y registro en `ia_uso`.
import { getServiceClient } from '@/lib/supabase'
import { gastoDelMes, TOPE_MENSUAL_USD } from '@/lib/agente/turno'
import type { ContenidoEbook, NivelEbook } from './tipos'

const MODELO = process.env.ACADEMY_MODELO_ECONOMICO || 'gpt-4.1-mini'
const ENTRADA = 0.4, SALIDA = 1.6 // USD por millón de tokens

export interface EstimacionEbook { costo_tipico_usd: number; costo_maximo_usd: number; modelo: string }

/** Tokens de salida por nivel: el 2 redacta idea clave, resumen y lista; el 3 suma gráficos, ejercicios y glosario; el 4 suma contraportada. */
const salida = (n: number, nivel: NivelEbook) => {
  const pro = nivel >= 3
  return { tipica: 500 + n * 330 + (pro ? 700 + n * 420 : 0) + (nivel >= 4 ? 140 : 0), maxima: 900 + n * 520 + (pro ? 1200 + n * 700 : 0) + (nivel >= 4 ? 260 : 0) }
}

export function estimar(contenido: ContenidoEbook, nivel: NivelEbook = 2): EstimacionEbook {
  const n = Math.max(1, contenido.capitulos.length)
  const chars = JSON.stringify(contenido.capitulos).length + 900
  const entrada = Math.ceil(chars / 3.2) + 700 + (nivel >= 3 ? 500 : 0)
  const { tipica, maxima } = salida(n, nivel)
  const r = (x: number) => Math.round(x * 10000) / 10000
  return { costo_tipico_usd: r((entrada * ENTRADA + tipica * SALIDA) / 1e6), costo_maximo_usd: r((entrada * ENTRADA + maxima * SALIDA) / 1e6), modelo: MODELO }
}

const DINERO = /\$\s?\d|\d\s?(usd|d[oó]lares)|\d+\s?%/i
const limpiar = (t: unknown, n: number) => { const s = typeof t === 'string' ? t.trim().slice(0, n) : ''; return s && !DINERO.test(s) ? s : '' }

export async function redactar(contenido: ContenidoEbook, o: { agentId?: string; cursoId?: string; maxUsd?: number; nivel?: NivelEbook } = {}): Promise<ContenidoEbook> {
  if (!process.env.OPENAI_API_KEY) throw new Error('Falta la clave de IA en el servidor.')
  if ((await gastoDelMes()) >= TOPE_MENSUAL_USD) throw new Error('Se alcanzó el tope mensual de gasto en IA.')
  const nivel = o.nivel ?? 2
  const est = estimar(contenido, nivel)
  if (o.maxUsd != null && est.costo_maximo_usd > o.maxUsd * 1.5) throw new Error(`El costo máximo (${est.costo_maximo_usd} USD) pasa de lo que aceptaste (${o.maxUsd} USD). Vuelve a estimar.`)
  const n = contenido.capitulos.length
  const pro = nivel >= 3
  const extraCap = pro ? ',"proceso":["3 a 5 pasos, verbo en infinitivo, máx. 34 caracteres cada uno"],"antes":["2 o 3 situaciones SIN el método, máx. 62 caracteres cada una"],"despues":["2 o 3 situaciones CON el método, máx. 62 caracteres cada una"],"ejercicio":{"consigna":"actividad para hacer en papel con su propio negocio, máx. 280 caracteres","lineas":4},"plantilla":{"titulo":"nombre de la hoja imprimible, máx. 48 caracteres","campos":["3 a 5 campos para completar, máx. 40 caracteres cada uno"]}' : ''
  const extraRaiz = (pro ? ',"glosario":[{"termino":"máx. 30 caracteres","definicion":"máx. 160 caracteres"}]' : '') + (nivel >= 4 ? ',"contraportada":"texto de contraportada, máx. 380 caracteres, sin precios ni promesas de resultados"' : '')
  const reglasPro = pro ? ' Glosario: 6 a 10 términos que aparezcan en los módulos. Los pasos, comparaciones, ejercicios y plantillas deben salir de los temas y la práctica del módulo.' : ''
  const sistema = `Eres editor de ebooks educativos de ${contenido.base.organizacion}. Escribes en español neutro, tuteo, claro y práctico, para personas que NO son técnicas.\n`
    + 'REGLAS: usa SOLO lo que dice el curso (módulos, objetivos, temas, práctica); no inventes datos, estudios, cifras, herramientas ni promesas de resultados; no escribas precios, montos, fechas ni porcentajes; no uses la palabra «recargo».\n'
    + `Responde SOLO JSON: {"introduccion":"2 párrafos, máx. 700 caracteres","capitulos":[{"idea_clave":"1 frase, máx. 200","resumen":"1 párrafo, máx. 600","checklist":["3 a 5 acciones concretas, máx. 90 caracteres cada una"],"reflexion":"1 pregunta, máx. 160"${extraCap}}],"cierre":"máx. 450 caracteres, invita a dar el siguiente paso sin presionar"${extraRaiz}} con EXACTAMENTE ${n} capítulos, en el mismo orden que los módulos.${reglasPro}`
  const usuario = `CURSO: ${contenido.base.titulo}${contenido.base.subtitulo ? ` — ${contenido.base.subtitulo}` : ''}\nPARA: ${contenido.base.perfil || 'emprendedores y dueños de negocio'}\nTEMA: ${contenido.base.tema.slice(0, 400)}\nMÓDULOS:\n${JSON.stringify(contenido.capitulos.map((c, i) => ({ n: i + 1, titulo: c.titulo, objetivos: c.objetivos, temas: c.temas, practica: c.practica })))}`
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODELO, temperature: 0.5, max_tokens: salida(n, nivel).maxima, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: sistema }, { role: 'user', content: usuario }] }),
    signal: AbortSignal.timeout(100000),
  })
  const d = await res.json()
  if (!res.ok) throw new Error(d.error?.message || `OpenAI ${res.status}`)
  const costo = ((d.usage?.prompt_tokens || 0) * ENTRADA + (d.usage?.completion_tokens || 0) * SALIDA) / 1e6
  const fila = { modulo: 'academy_ebook', modelo: MODELO, tokens_entrada: d.usage?.prompt_tokens || 0, tokens_salida: d.usage?.completion_tokens || 0, costo_usd: Number(costo.toFixed(5)), agent_id: o.agentId || null }
  const db = getServiceClient()
  const ins = await db.from('ia_uso').insert({ ...fila, curso_id: o.cursoId || null, accion: 'ebook' })
  if (ins.error) await db.from('ia_uso').insert(fila)
  if (d.choices[0].finish_reason === 'length') throw new Error('El ebook salió más largo de lo permitido. Vuelve a intentar.')
  type CapJ = { idea_clave?: string; resumen?: string; checklist?: string[]; reflexion?: string; proceso?: string[]; antes?: string[]; despues?: string[]; ejercicio?: { consigna?: string; lineas?: number }; plantilla?: { titulo?: string; campos?: string[] } }
  let j: { introduccion?: string; capitulos?: CapJ[]; cierre?: string; glosario?: { termino?: string; definicion?: string }[]; contraportada?: string }
  try { j = JSON.parse(d.choices[0].message.content) } catch { throw new Error('La IA devolvió un formato inesperado. Vuelve a intentar.') }
  const caps = Array.isArray(j.capitulos) ? j.capitulos : []
  const lista = (x: unknown, n: number, largo: number, max: number) => Array.isArray(x) ? x.map((t) => limpiar(t, largo)).filter(Boolean).slice(0, max) : []
  const glosario = pro ? (Array.isArray(j.glosario) ? j.glosario : []).map((g) => ({ termino: limpiar(g?.termino, 40), definicion: limpiar(g?.definicion, 200) })).filter((g) => g.termino && g.definicion).slice(0, 10) : []
  return {
    ...contenido,
    introduccion: limpiar(j.introduccion, 900) || undefined,
    cierre: limpiar(j.cierre, 600) || undefined,
    glosario: glosario.length ? glosario : undefined,
    contraportada: nivel >= 4 ? limpiar(j.contraportada, 460) || undefined : undefined,
    capitulos: contenido.capitulos.map((c, i) => {
      const k = caps[i] || {}
      const proceso = pro ? lista(k.proceso, 5, 44, 5) : [], antes = pro ? lista(k.antes, 3, 80, 3) : [], despues = pro ? lista(k.despues, 3, 80, 3) : []
      const consigna = pro ? limpiar(k.ejercicio?.consigna, 340) : '', campos = pro ? lista(k.plantilla?.campos, 5, 50, 5) : []
      return {
        ...c,
        idea_clave: limpiar(k.idea_clave, 240) || undefined, resumen: limpiar(k.resumen, 800) || undefined,
        checklist: Array.isArray(k.checklist) ? k.checklist.map((x) => limpiar(x, 110)).filter(Boolean).slice(0, 5) : undefined,
        reflexion: limpiar(k.reflexion, 200) || undefined,
        proceso: proceso.length >= 3 ? proceso : undefined,
        comparacion: antes.length && despues.length ? { antes, despues } : undefined,
        ejercicio: consigna ? { consigna, lineas: Math.min(6, Math.max(3, Number(k.ejercicio?.lineas) || 4)) } : undefined,
        plantilla: campos.length >= 3 ? { titulo: limpiar(k.plantilla?.titulo, 60) || 'Hoja de trabajo', campos } : undefined,
      }
    }),
  }
}
