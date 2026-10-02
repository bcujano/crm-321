// Asistente de diseño de cursos: propone la malla y el contenido a partir de los parámetros del curso.
// La IA solo redacta; las horas y los totales las calcula este código (regla C: ningún número lo escribe un modelo).
import { getServiceClient } from '@/lib/supabase'
import { gastoDelMes, TOPE_MENSUAL_USD } from '@/lib/agente/turno'
import type { Modulo, LandingCurso } from './tipos'

const MODELO = process.env.ACADEMY_MODELO || 'gpt-4.1'
const PRECIO: Record<string, [number, number]> = { 'gpt-4.1': [2, 8], 'gpt-4.1-mini': [0.4, 1.6] }

export interface ParametrosCurso {
  tema: string; duracion_horas: number; sesiones: number; modalidad: string; asistentes?: number | null
  nivel?: string | null; perfil?: string | null; objetivo?: string | null; enfoque?: string | null
  dicta?: string | null; lugar?: string | null
}

async function pedirJSON<T>(sistema: string, usuario: string, modulo: string, agentId?: string): Promise<T> {
  if ((await gastoDelMes()) >= TOPE_MENSUAL_USD) throw new Error('Se alcanzó el tope mensual de gasto en IA. Súbelo en las variables del sistema o espera al mes siguiente.')
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODELO, temperature: 0.5, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: sistema }, { role: 'user', content: usuario }] }),
    signal: AbortSignal.timeout(120000),
  })
  const d = await res.json()
  if (!res.ok) throw new Error(d.error?.message || `OpenAI ${res.status}`)
  const [pe, ps] = PRECIO[MODELO] || [2, 8]
  const costo = ((d.usage?.prompt_tokens || 0) * pe + (d.usage?.completion_tokens || 0) * ps) / 1e6
  try {
    await getServiceClient().from('ia_uso').insert({ modulo, modelo: MODELO, tokens_entrada: d.usage?.prompt_tokens || 0, tokens_salida: d.usage?.completion_tokens || 0, costo_usd: Number(costo.toFixed(5)), agent_id: agentId || null })
  } catch { /* el registro de costo nunca bloquea */ }
  return JSON.parse(d.choices[0].message.content) as T
}

const CONTEXTO = (p: ParametrosCurso) => `PARÁMETROS DEL CURSO
- Tema: ${p.tema}
- Duración total: ${p.duracion_horas} horas en ${p.sesiones} sesión(es)
- Modalidad: ${p.modalidad}${p.lugar ? ` (${p.lugar})` : ''}
- Asistentes esperados: ${p.asistentes ?? 'sin definir'}
- Nivel: ${p.nivel || 'sin definir'}
- Perfil del asistente: ${p.perfil || 'emprendedores y dueños de negocio'}
- Objetivo: ${p.objetivo || 'que el asistente aplique lo aprendido a su negocio el mismo día'}
- Enfoque pedido: ${p.enfoque || 'práctico, con ejercicios sobre el negocio real de cada asistente'}
- Dicta: ${p.dicta || 'AiUDA'}`

/** Repara las horas: reparte la duración total en proporción a lo que propuso el modelo. Suma exacta, en medias horas. */
export function normalizarHoras(modulos: Modulo[], total: number): Modulo[] {
  if (!modulos.length) return modulos
  const suma = modulos.reduce((t, m) => t + (Number(m.horas) || 0), 0) || modulos.length
  const medias = Math.max(modulos.length, Math.round(total * 2))
  const brutas = modulos.map((m) => ((Number(m.horas) || 1) / suma) * medias)
  const base = brutas.map((b) => Math.max(1, Math.floor(b)))
  let resto = medias - base.reduce((t, b) => t + b, 0)
  const orden = brutas.map((b, i) => ({ i, f: b - Math.floor(b) })).sort((a, b) => b.f - a.f)
  for (let k = 0; resto > 0; k = (k + 1) % orden.length, resto--) base[orden[k].i]++
  for (let k = base.length - 1; resto < 0 && k >= 0; k--) while (resto < 0 && base[k] > 1) { base[k]--; resto++ }
  return modulos.map((m, i) => ({ ...m, horas: base[i] / 2 }))
}

export async function generarMalla(p: ParametrosCurso, agentId?: string): Promise<Modulo[]> {
  const r = await pedirJSON<{ modulos: Modulo[] }>(
    `Eres diseñador instruccional de talleres presenciales para negocios en Ecuador. Respondes SOLO JSON.
Diseña la malla del curso con entre 3 y 8 módulos que sumen la duración indicada (el sistema ajustará las horas finales). Cada módulo debe durar al menos 1 hora: si la duración total es corta, usa menos módulos.
Cada módulo: {"titulo","horas","objetivos":[2-3 verbos medibles],"temas":[3-5],"practica":"ejercicio concreto de 1-2 frases"}.
Reglas: lenguaje claro, sin relleno, sin prometer resultados económicos, ejercicios que se hagan en la sala.
Formato: {"modulos":[...]}`,
    CONTEXTO(p), 'academy_malla', agentId)
  const limpios = (r.modulos || []).slice(0, 10).map((m) => ({
    titulo: String(m.titulo || '').slice(0, 120), horas: Number(m.horas) || 1,
    objetivos: (m.objetivos || []).map(String).slice(0, 4), temas: (m.temas || []).map(String).slice(0, 6), practica: String(m.practica || '').slice(0, 400),
  }))
  return normalizarHoras(limpios, p.duracion_horas)
}

export interface ContenidoGenerado {
  contenido: { guion_sesiones: { sesion: number; titulo: string; actividades: string[] }[]; ejercicios: string[]; materiales: string[] }
  landing: LandingCurso
  anuncio: { titulares: string[]; textos: string[]; ctas: string[] }
  wa_mensaje: string
}

export async function generarContenido(p: ParametrosCurso, malla: Modulo[], agentId?: string): Promise<ContenidoGenerado> {
  const r = await pedirJSON<ContenidoGenerado>(
    `Eres un copywriter y diseñador instruccional para talleres de IA en Ecuador. Respondes SOLO JSON, en español de Ecuador con tildes y ñ.
Con los parámetros y la malla genera:
{"contenido":{"guion_sesiones":[{"sesion":1,"titulo":"","actividades":["…"]}],"ejercicios":["…"],"materiales":["…"]},
 "landing":{"hero_titulo":"máx 80 caracteres, con la palabra clave del tema","hero_subtitulo":"1-2 frases","promesa":"1 frase concreta y verificable","para_quien":["4-5"],"aprenderas":["5-7 resultados concretos"],"incluye":["materiales, certificado, etc."],"faq":[{"q":"","a":""}] (5 preguntas: duración, lugar, requisitos, certificado, qué llevar),"cta_texto":"máx 4 palabras"},
 "anuncio":{"titulares":["3, máx 40 caracteres"],"textos":["3, 2-3 líneas cada uno"],"ctas":["3 de: LEARN_MORE, SIGN_UP, WHATSAPP_MESSAGE"]},
 "wa_mensaje":"mensaje corto para abrir el chat de WhatsApp pidiendo inscripción"}
Reglas: NO inventes testimonios, cifras de resultados, cupos, precios ni fechas; no prometas ingresos. El guion tiene una entrada por sesión indicada.`,
    `${CONTEXTO(p)}\n\nMALLA:\n${JSON.stringify(malla)}`, 'academy_contenido', agentId)
  return {
    contenido: { guion_sesiones: r.contenido?.guion_sesiones || [], ejercicios: r.contenido?.ejercicios || [], materiales: r.contenido?.materiales || [] },
    landing: r.landing || {},
    anuncio: { titulares: r.anuncio?.titulares || [], textos: r.anuncio?.textos || [], ctas: r.anuncio?.ctas || [] },
    wa_mensaje: String(r.wa_mensaje || '').slice(0, 200),
  }
}
