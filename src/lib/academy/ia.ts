// Asistente de diseño de cursos: propone la malla, el contenido, la presentación, los manuales y las tarjetas del speaker.
// La IA solo redacta; las horas y los totales los calcula este código (regla C: ningún número lo escribe un modelo).
//
// COSTO: antes de cada generación se puede pedir `estimar()` (el administrador ve cuánto costará y decide), cada llamada
// tiene un tope de tokens de salida (el costo máximo está acotado) y todo queda en `ia_uso` con curso y acción.
import { getServiceClient } from '@/lib/supabase'
import { gastoDelMes, TOPE_MENSUAL_USD } from '@/lib/agente/turno'
import type { Modulo, LandingCurso, Diapositiva, Tarjeta } from './tipos'
import { objetivoDe, siguientePaso } from './objetivos'
import { promptDiseno } from '@/lib/vectorial/conocimiento'
import type { Curso } from './tipos'

import { NOMBRE_ACCION, type AccionIA, type Estimacion, type NivelModelo } from './ia-tipos'
export { NOMBRE_ACCION }
export type { AccionIA, Estimacion, NivelModelo }

export const MODELOS: Record<NivelModelo, { id: string; nombre: string; entrada: number; salida: number; ayuda: string }> = {
  economico: { id: process.env.ACADEMY_MODELO_ECONOMICO || 'gpt-4.1-mini', nombre: 'Económico', entrada: 0.4, salida: 1.6, ayuda: 'Más barato (unas 5 veces menos). Suficiente para la mayoría de textos.' },
  premium: { id: process.env.ACADEMY_MODELO_PREMIUM || 'gpt-4.1', nombre: 'Premium', entrada: 2, salida: 8, ayuda: 'Mejor redacción y más cuidado en documentos largos.' },
}

/** Tope de tokens de salida por acción: acota el costo máximo de cada llamada. */
const SALIDA_MAX: Record<AccionIA, number> = { malla: 1800, contenido: 3200, presentacion: 6500, manual_instructor: 8000, manual_alumno: 6500, tarjetas: 4500, estilo: 500 }
const SALIDA_TIPICA: Record<AccionIA, number> = { malla: 900, contenido: 1800, presentacion: 3800, manual_instructor: 5200, manual_alumno: 4200, tarjetas: 2600, estilo: 250 }
const FIJO_ENTRADA = 900 // instrucciones de la tarea

const costoDe = (m: NivelModelo, entrada: number, salida: number) => (entrada * MODELOS[m].entrada + salida * MODELOS[m].salida) / 1e6
const redondea = (x: number) => Math.round(x * 10000) / 10000

/** Cuánto costaría una generación, antes de hacerla. `caracteres` = tamaño del material que se le entrega a la IA. */
export async function estimar(accion: AccionIA, modelo: NivelModelo, caracteres: number): Promise<Estimacion> {
  const entrada = Math.ceil(caracteres / 3.2) + FIJO_ENTRADA + (accion === 'estilo' ? 300 : 0)
  return {
    accion, modelo, modelo_id: MODELOS[modelo].id, entrada_tokens: entrada,
    salida_tipica_tokens: SALIDA_TIPICA[accion], salida_max_tokens: SALIDA_MAX[accion],
    costo_tipico_usd: redondea(costoDe(modelo, entrada, SALIDA_TIPICA[accion])),
    costo_maximo_usd: redondea(costoDe(modelo, entrada, SALIDA_MAX[accion])),
    gasto_mes_usd: redondea(await gastoDelMes()), tope_mes_usd: TOPE_MENSUAL_USD,
  }
}

export interface OpcionesIA { modelo?: NivelModelo; cursoId?: string; agentId?: string; maxUsd?: number }

async function registrar(modulo: string, o: OpcionesIA, modelo: string, usage: { prompt_tokens?: number; completion_tokens?: number } | undefined, costo: number, accion: AccionIA) {
  const fila = { modulo, modelo, tokens_entrada: usage?.prompt_tokens || 0, tokens_salida: usage?.completion_tokens || 0, costo_usd: Number(costo.toFixed(5)), agent_id: o.agentId || null }
  const db = getServiceClient()
  const r = await db.from('ia_uso').insert({ ...fila, curso_id: o.cursoId || null, accion })
  // Si todavía no se aplicó el SQL 044, el gasto se registra igual (sin curso ni acción): nunca se pierde el costo.
  if (r.error) await db.from('ia_uso').insert(fila)
}

async function pedirJSON<T>(accion: AccionIA, sistema: string, usuario: string, o: OpcionesIA, imagenUrl?: string): Promise<T> {
  const nivel: NivelModelo = o.modelo || 'economico'
  const modelo = MODELOS[nivel]
  if ((await gastoDelMes()) >= TOPE_MENSUAL_USD) throw new Error('Se alcanzó el tope mensual de gasto en IA. Súbelo en las variables del sistema o espera al mes siguiente.')
  if (o.maxUsd != null) {
    const est = await estimar(accion, nivel, sistema.length + usuario.length)
    // El administrador aceptó un costo; si el trabajo real es más caro de lo que vio, no se hace.
    if (est.costo_maximo_usd > o.maxUsd * 1.5) throw new Error(`El costo máximo (${est.costo_maximo_usd} USD) pasa de lo que aceptaste (${o.maxUsd} USD). Vuelve a estimar.`)
  }
  const contenidoUsuario = imagenUrl
    ? [{ type: 'text', text: usuario }, { type: 'image_url', image_url: { url: imagenUrl, detail: 'low' } }]
    : usuario
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: modelo.id, temperature: 0.5, max_tokens: SALIDA_MAX[accion], response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: sistema }, { role: 'user', content: contenidoUsuario }],
    }),
    signal: AbortSignal.timeout(170000),
  })
  const d = await res.json()
  if (!res.ok) throw new Error(d.error?.message || `OpenAI ${res.status}`)
  const costo = costoDe(nivel, d.usage?.prompt_tokens || 0, d.usage?.completion_tokens || 0)
  await registrar(`academy_${accion}`, o, modelo.id, d.usage, costo, accion).catch(() => undefined)
  if (d.choices[0].finish_reason === 'length') throw new Error('El documento era más largo de lo permitido y se cortó. Prueba con el modelo Premium o con un curso más corto.')
  try { return JSON.parse(d.choices[0].message.content) as T } catch { throw new Error('La IA devolvió un formato inesperado. Vuelve a intentar.') }
}

export interface ParametrosCurso {
  tema: string; duracion_horas: number; sesiones: number; modalidad: string; asistentes?: number | null
  nivel?: string | null; perfil?: string | null; objetivo?: string | null; enfoque?: string | null
  dicta?: string | null; lugar?: string | null
}

const CONTEXTO = (p: ParametrosCurso) => `PARÁMETROS DEL CURSO
- Tema: ${p.tema}
- Duración total: ${p.duracion_horas} horas en ${p.sesiones} sesión(es)
- Modalidad: ${p.modalidad}${p.lugar ? ` (${p.lugar})` : ''}
- Asistentes esperados: ${p.asistentes ?? 'sin definir'}
- Nivel: ${p.nivel || 'sin definir'}
- Perfil del asistente: ${p.perfil || 'emprendedores y dueños de negocio'}
- Objetivo académico: ${p.objetivo || 'que el asistente aplique lo aprendido a su negocio el mismo día'}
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

export async function generarMalla(p: ParametrosCurso, o: OpcionesIA = {}): Promise<Modulo[]> {
  const r = await pedirJSON<{ modulos: Modulo[] }>('malla',
    `Eres diseñador instruccional de talleres presenciales para negocios en Ecuador. Respondes SOLO JSON.
Diseña la malla del curso con entre 3 y 8 módulos que sumen la duración indicada (el sistema ajustará las horas finales). Cada módulo debe durar al menos 1 hora: si la duración total es corta, usa menos módulos.
Cada módulo: {"titulo","horas","objetivos":[2-3 verbos medibles],"temas":[3-5],"practica":"ejercicio concreto de 1-2 frases"}.
Reglas: lenguaje claro, sin relleno, sin prometer resultados económicos, ejercicios que se hagan en la sala.
Formato: {"modulos":[...]}`,
    CONTEXTO(p), o)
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

export async function generarContenido(p: ParametrosCurso, malla: Modulo[], o: OpcionesIA = {}): Promise<ContenidoGenerado> {
  const r = await pedirJSON<ContenidoGenerado>('contenido',
    `Eres un copywriter y diseñador instruccional para talleres de IA en Ecuador. Respondes SOLO JSON, en español de Ecuador con tildes y ñ.
Con los parámetros y la malla genera:
{"contenido":{"guion_sesiones":[{"sesion":1,"titulo":"","actividades":["…"]}],"ejercicios":["…"],"materiales":["…"]},
 "landing":{"hero_titulo":"máx 80 caracteres, con la palabra clave del tema","hero_subtitulo":"1-2 frases","promesa":"1 frase concreta y verificable","para_quien":["4-5"],"aprenderas":["5-7 resultados concretos"],"incluye":["solo lo que el curso entrega de verdad"],"faq":[{"q":"","a":""}] (5 preguntas: duración, lugar, requisitos, certificado, qué llevar),"cta_texto":"máx 4 palabras"},
 "anuncio":{"titulares":["3, máx 40 caracteres"],"textos":["3, 2-3 líneas cada uno"],"ctas":["3 de: LEARN_MORE, SIGN_UP, WHATSAPP_MESSAGE"]},
 "wa_mensaje":"mensaje corto para abrir el chat de WhatsApp pidiendo inscripción"}
Reglas: NO inventes testimonios, cifras de resultados, cupos, precios, fechas, lugares ni cosas incluidas; no prometas ingresos. El guion tiene una entrada por sesión indicada.

Para el bloque «anuncio» (titulares, textos y botón) aplica estas reglas de diseño:
${promptDiseno()}`,
    `${CONTEXTO(p)}\n\nMALLA:\n${JSON.stringify(malla)}`, o)
  return {
    contenido: { guion_sesiones: r.contenido?.guion_sesiones || [], ejercicios: r.contenido?.ejercicios || [], materiales: r.contenido?.materiales || [] },
    landing: r.landing || {},
    anuncio: { titulares: r.anuncio?.titulares || [], textos: r.anuncio?.textos || [], ctas: r.anuncio?.ctas || [] },
    wa_mensaje: String(r.wa_mensaje || '').slice(0, 200),
  }
}

// ───────── Materiales: presentación, manuales y tarjetas ─────────

/** Todo lo que la IA necesita saber del curso para escribir un material. */
export function materialBase(c: Curso, speaker: string | null, fecha?: string | null): { texto: string; caracteres: number } {
  const meta = (c.meta_negocio || {}) as Record<string, unknown>
  const guion = (c.contenido as { guion_sesiones?: unknown })?.guion_sesiones
  const texto = `CURSO: ${c.titulo}
Tema: ${c.tema || c.titulo}
Duración: ${c.duracion_horas ?? '—'} horas en ${c.sesiones ?? 1} sesión(es). Modalidad: ${c.modalidad}. Lugar: ${c.lugar || 'por definir'}.${fecha ? ` Fecha: ${fecha}.` : ''}
Nivel: ${c.nivel || 'sin definir'}. Perfil del asistente: ${c.perfil_asistente || 'dueños de negocio y emprendedores'}.
Objetivo académico: ${c.objetivo || 'aplicar lo aprendido a su negocio'}.
Instructor: ${speaker || 'el instructor'}. Dicta: ${c.dicta_nombre || 'AiUDA'}.
Objetivo de negocio de quien dicta: ${objetivoDe(c.objetivo_negocio).nombre}. Qué se ofrece después del curso: ${siguientePaso(c) || 'nada en particular'}.${meta.nota ? ` Nota: ${String(meta.nota)}.` : ''}
MALLA (módulos con horas, objetivos, temas y práctica):
${JSON.stringify(c.malla)}
${guion ? `GUION POR SESIÓN:\n${JSON.stringify(guion)}` : ''}
${(c.contenido as { ejercicios?: unknown })?.ejercicios ? `EJERCICIOS PROPUESTOS:\n${JSON.stringify((c.contenido as { ejercicios?: unknown }).ejercicios)}` : ''}`
  return { texto, caracteres: texto.length }
}

export async function generarPresentacion(base: string, o: OpcionesIA = {}): Promise<{ diapositivas: Diapositiva[] }> {
  const r = await pedirJSON<{ diapositivas: Diapositiva[] }>('presentacion',
    `Eres diseñador de presentaciones para PROYECTAR en un salón con público. Respondes SOLO JSON en español de Ecuador con tildes y ñ.
Formato: {"diapositivas":[{"tipo":"portada|agenda|contenido|ejercicio|pausa|cierre","titulo":"","subtitulo":"","puntos":["…"],"notas":"lo que dice el orador"}]}
Reglas: una sola idea por diapositiva; máximo 5 puntos y máximo 12 palabras por punto (se lee desde el fondo de la sala); empieza con 1 portada y 1 agenda; sigue el orden de la malla y de las sesiones; los ejercicios llevan instrucciones claras y el tiempo; incluye una pausa de 15 minutos cada unos 90 minutos de clase; termina con un cierre que resuma y presente el siguiente paso indicado, sin presionar; aproximadamente 2 a 3 diapositivas por hora de curso (mínimo 12, máximo 45). El campo "notas" tiene 2 a 4 frases para el orador.
NO inventes datos, cifras, estudios, nombres ni casos reales: si hace falta un ejemplo, dilo como ejemplo hipotético.`,
    base, o)
  const tipos = ['portada', 'agenda', 'contenido', 'ejercicio', 'pausa', 'cierre']
  return {
    diapositivas: (r.diapositivas || []).slice(0, 60).map((s) => ({
      tipo: (tipos.includes(s.tipo) ? s.tipo : 'contenido') as Diapositiva['tipo'], titulo: String(s.titulo || '').slice(0, 120),
      subtitulo: s.subtitulo ? String(s.subtitulo).slice(0, 160) : undefined, puntos: (s.puntos || []).map(String).slice(0, 6), notas: s.notas ? String(s.notas).slice(0, 700) : undefined,
    })),
  }
}

export async function generarManual(tipo: 'manual_instructor' | 'manual_alumno', base: string, o: OpcionesIA = {}): Promise<{ markdown: string }> {
  const instructor = tipo === 'manual_instructor'
  const r = await pedirJSON<{ markdown: string }>(tipo,
    `Eres autor de materiales de formación para talleres presenciales en Ecuador. Respondes SOLO JSON: {"markdown":"…"} con el documento completo en Markdown (títulos con #, ##, ###; listas con - o 1.; **negrita**), en español de Ecuador con tildes y ñ.
${instructor
  ? `Escribe el MANUAL DEL INSTRUCTOR. Estructura: 1) Propósito y resultado esperado, 2) Perfil del grupo, 3) Preparación previa (lista de verificación de sala, equipos y materiales), 4) Cronograma por sesión con tiempos, 5) Por cada módulo: objetivo, tiempo, guion paso a paso, preguntas para el grupo, ejercicios con criterio de éxito, errores comunes y cómo corregirlos, 6) Manejo de dudas y de la dinámica del grupo, 7) Cierre y siguiente paso (el indicado, sin presionar), 8) Evaluación y entrega de certificados, 9) Anexos útiles.`
  : `Escribe el MANUAL DEL ALUMNO. Estructura: 1) Bienvenida y cómo usar este manual, 2) Objetivo y agenda, 3) Por cada módulo: ideas clave, ejemplos, ejercicio con espacio para responder (usa líneas ________), 4) Glosario de términos, 5) Lista de verificación final, 6) Qué hacer después, 7) Espacio para notas. Tono cercano y claro.`}
Reglas: usa solo la información entregada; NO inventes cifras, estudios, nombres ni casos reales (los ejemplos se marcan como hipotéticos); no prometas ingresos.`,
    base, o)
  return { markdown: String(r.markdown || '').slice(0, 60000) }
}

/** Reparte el total de minutos entre las tarjetas en proporción a lo que propuso la IA (múltiplos de 1 min, suma exacta). */
export function normalizarMinutos(tarjetas: Tarjeta[], total: number): Tarjeta[] {
  if (!tarjetas.length || !total) return tarjetas
  const suma = tarjetas.reduce((t, x) => t + Math.max(0, Number(x.minutos) || 0), 0) || tarjetas.length
  const brutas = tarjetas.map((x) => ((Math.max(0, Number(x.minutos) || 0) || 1) / suma) * total)
  const base = brutas.map((b) => Math.max(1, Math.floor(b)))
  let resto = total - base.reduce((t, b) => t + b, 0)
  const orden = brutas.map((b, i) => ({ i, f: b - Math.floor(b) })).sort((a, b) => b.f - a.f)
  for (let k = 0; resto > 0; k = (k + 1) % orden.length, resto--) base[orden[k].i]++
  for (let k = base.length - 1; resto < 0 && k >= 0; k--) while (resto < 0 && base[k] > 1) { base[k]--; resto++ }
  return tarjetas.map((x, i) => ({ ...x, minutos: base[i] }))
}

export async function generarTarjetas(base: string, o: OpcionesIA = {}, totalMin = 0): Promise<{ tarjetas: Tarjeta[] }> {
  const r = await pedirJSON<{ tarjetas: Tarjeta[] }>('tarjetas',
    `Eres productor de TV y preparas las TARJETAS DE NOTAS del presentador: las que van pasando en la mano para llevar la conferencia en orden, de un vistazo. Respondes SOLO JSON en español de Ecuador con tildes y ñ.
Formato: {"tarjetas":[{"id":"1","modulo":"módulo al que pertenece","titulo":"corto","minutos":número,"puntos":["3 a 5 viñetas de máximo 10 palabras"],"frase":"frase de apertura o de impacto","transicion":"frase para pasar a la siguiente tarjeta","pregunta":"pregunta para el público","alerta":"opcional: tiempo, riesgo o cuidado"}]}
Reglas: orden cronológico de TODO el curso, incluyendo apertura, ejercicios, pausas y cierre (con el siguiente paso indicado); una tarjeta cada 10 a 15 minutos de clase (más pequeñas en los ejercicios); los minutos de todas las tarjetas deben sumar la duración total del curso (el sistema ajustará el reparto final); cada tarjeta se lee en 5 segundos. NO inventes datos, cifras ni casos reales.`,
    `${base}${totalMin ? `
DURACIÓN TOTAL DEL CURSO: ${totalMin} minutos.` : ''}`, o)
  const hechas = {
    tarjetas: (r.tarjetas || []).slice(0, 80).map((t, i) => ({
      id: String(t.id || i + 1), modulo: String(t.modulo || '').slice(0, 100), titulo: String(t.titulo || '').slice(0, 100), minutos: Math.max(0, Math.round(Number(t.minutos) || 0)),
      puntos: (t.puntos || []).map(String).slice(0, 6), frase: t.frase ? String(t.frase).slice(0, 220) : undefined, transicion: t.transicion ? String(t.transicion).slice(0, 220) : undefined,
      pregunta: t.pregunta ? String(t.pregunta).slice(0, 220) : undefined, alerta: t.alerta ? String(t.alerta).slice(0, 220) : undefined,
    })),
  }
  return { tarjetas: normalizarMinutos(hechas.tarjetas, totalMin) }
}

export interface EstiloSugerido { estilo: 'kraft' | 'tecnologico' | 'editorial' | 'minimalista' | 'conversion'; color_acento: string; color_primario: string; razon: string }

/** Mira un flyer o pieza de referencia y sugiere el estilo de landing y los colores. Barato: imagen en baja resolución. */
export async function sugerirEstilo(imagenUrl: string, o: OpcionesIA = {}): Promise<EstiloSugerido> {
  const r = await pedirJSON<EstiloSugerido>('estilo',
    `Eres director de arte. Miras una pieza gráfica de referencia (flyer o anuncio) y eliges el estilo de landing que mejor la continúa y los colores que usa. Respondes SOLO JSON:
{"estilo":"kraft|tecnologico|editorial|minimalista|conversion","color_acento":"#rrggbb (el color de énfasis de la pieza)","color_primario":"#rrggbb (el color oscuro dominante)","razon":"una frase"}
Estilos: kraft = papel kraft/beige con tipografía gruesa y notas adhesivas; tecnologico = fondo oscuro con brillos; editorial = claro con serif; minimalista = blanco y limpio; conversion = contraste fuerte y botones grandes.`,
    'Analiza esta pieza de referencia.', { ...o, modelo: o.modelo || 'economico' }, imagenUrl)
  const hex = (v: string, def: string) => (/^#[0-9a-fA-F]{6}$/.test(v) ? v : def)
  const estilos = ['kraft', 'tecnologico', 'editorial', 'minimalista', 'conversion']
  return { estilo: (estilos.includes(r.estilo) ? r.estilo : 'conversion') as EstiloSugerido['estilo'], color_acento: hex(r.color_acento, '#e8501c'), color_primario: hex(r.color_primario, '#0f172a'), razon: String(r.razon || '').slice(0, 240) }
}
