// Revisión de las respuestas del agente de comentarios y mensajes directos (antes: tarea programada de Claude «revision-redes», 3 veces
// al día; Byron, 2026-11-19: lo automático corre en el sistema y se ve en el dashboard). Califica cada respuesta que salió:
//   · error: rompe una regla. Lo deciden reglas fijas, sin IA (regla C): números que no están en la publicación ni en la ficha, más de
//     2 frases en un comentario, cortesía con venta, WhatsApp de otra marca, frases prohibidas, «escríbenos por interno», respuesta
//     repetida, palabra clave que tomó la IA.
//   · floja / buena: si no rompe reglas, un modelo chico dice si se podía hacer mejor (solo opina; no escribe números ni envía nada).
// Lo que antes hacía la tarea de Claude de CORREGIR el código no es una rutina: es desarrollo. Los errores quedan en el dashboard.
// Los lunes, además, el informe de la semana por marca. Resultado en rutinas_informes (SQL 111).
import type { getServiceClient } from '@/lib/supabase'
import { esDM, marcasRedes, pideLaPalabra, sinProhibidas, soloCortesia, whatsappAjeno, type Canal, type MarcaRedes } from '@/lib/redes-respuestas'

type Db = ReturnType<typeof getServiceClient>
export type Nivel = 'error' | 'floja' | 'buena'
export interface EventoRedes { id: string; created_at: string; evento: string; marca_id: string; marca: string; canal: Canal; texto: string
  publicacion: string; respuesta: string; quitado: string[]; error: string | null; setter: boolean }
export interface Calificado extends EventoRedes { nivel: Nivel | null; motivos: string[]; por: 'reglas' | 'ia' | null }

const frases = (t: string) => t.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean)
const norm = (t: string) => t.toLowerCase().replace(/\s+/g, ' ').trim()
// Cifras que importan para la regla C: precios ($), porcentajes y números de 3 dígitos o más. «3 lofts» o «2 suites» no.
const numeros = (t: string) => [...t.replace(/https?:\/\/\S+|wa\.me\/\d+/gi, ' ').matchAll(/(\$\s?)?\d[\d.,]*\s?%?/g)]
  .map((m) => m[0]).filter((n) => /[$%]/.test(n) || n.replace(/\D/g, '').length >= 3)
  .map((n) => n.replace(/[$\s%]/g, '').replace(/[.,]$/, ''))
const INGLES = /\b(the|and|you|your|thanks|thank|please|we|our|with|for|this|that|are|is)\b/gi

/** Reglas fijas sobre una respuesta que salió. Devuelve los motivos de error (vacío = no rompe reglas). */
export function erroresFijos(e: EventoRedes, m: MarcaRedes | null, otras: EventoRedes[]): string[] {
  const out: string[] = []
  const r = e.respuesta
  if (!r) return out
  // Cifras completas (no dígitos sueltos dentro de otra cifra); lo que dijo la persona también vale como fuente.
  const fuentes = new Set(numeros([e.publicacion, e.texto, m?.redes.que_hace, m?.redes.cierre, ...(m?.redes.enlaces || []), ...(m?.redes.ejemplos || [])].join(' ')))
  const ajenos = [...new Set(numeros(r))].filter((n) => !fuentes.has(n))
  if (ajenos.length) out.push(`Dice ${ajenos.map((n) => `«${n}»`).join(', ')}, que no está en la publicación ni en la ficha de la marca`)
  if (!esDM(e.canal)) {
    const n = frases(r).length
    if (soloCortesia(e.texto) && n > 1) out.push(`Era un comentario de cortesía y respondió con ${n} frases: va una sola, sin vender`)
    else if (n > 2) out.push(`Comentario público con ${n} frases: el máximo es 2`)
  }
  if (m) {
    const ajeno = whatsappAjeno(r, m)
    if (ajeno) out.push(`Lleva el WhatsApp de otra marca (${ajeno})`)
    const p = sinProhibidas(r, m)
    if (p.quitado.length) out.push(`Usa una frase prohibida: ${p.quitado.join(', ')}`)
  }
  if (esDM(e.canal) && /por (interno|privado|inbox)/i.test(r)) out.push('En un mensaje directo dice «escríbenos por interno»')
  if (otras.some((o) => o.id !== e.id && o.marca_id === e.marca_id && norm(o.respuesta) === norm(r))) out.push('Es igual a otra respuesta de la misma marca')
  const en = (r.match(INGLES) || []).length
  if (en >= 3 && en / Math.max(1, r.split(/\s+/).length) > 0.15) out.push('Está en inglés')
  if (!e.setter && e.publicacion && pideLaPalabra(e.texto, e.publicacion)) out.push('La persona escribió la palabra clave de la publicación y la respondió la IA, no la palabra clave')
  return out
}

/** Lo que el agente hizo desde `desde` (respuestas, ignorados y fallos), con el nombre de la marca. */
export async function leerEventos(db: Db, desde: string, hasta = new Date().toISOString()): Promise<{ eventos: EventoRedes[]; marcas: MarcaRedes[] }> {
  const marcas = await marcasRedes(db as never)
  const nombre = new Map(marcas.map((m) => [m.id, m.nombre]))
  const { data, error } = await db.from('trazas').select('id,evento,entidad_id,detalle,created_at').eq('entidad', 'redes')
    .in('evento', ['respuesta', 'ignorado', 'fallo']).gte('created_at', desde).lt('created_at', hasta).order('created_at').limit(1000)
  if (error) throw new Error(`trazas: ${error.message}`)
  const eventos = (data || []).map((t): EventoRedes => {
    const d = (t.detalle || {}) as Record<string, any>
    return { id: t.id, created_at: t.created_at, evento: t.evento, marca_id: String(t.entidad_id || ''), marca: nombre.get(String(t.entidad_id)) || 'Marca sin ficha',
      canal: d.canal, texto: String(d.texto || ''), publicacion: String(d.publicacion || ''), respuesta: String(d.respuesta || ''),
      quitado: Array.isArray(d.quitado) ? d.quitado : [], error: d.error ? String(d.error).slice(0, 300) : null, setter: !!d.setter }
  })
  return { eventos, marcas }
}

const SISTEMA_FLOJA = `Revisas respuestas del agente de comentarios y mensajes directos de una marca en Instagram y Facebook. Ninguna rompe reglas (eso ya se revisó).
Para cada una di si es "floja" (se podía hacer mejor) o "buena". Floja: no contesta lo que la persona preguntó; genérica (serviría para cualquier comentario);
no aprovecha un dato que sí estaba en la publicación; no invita al cierre cuando la persona mostró interés; el control fijo cortó la parte útil; suena a robot.
Una respuesta corta y cálida a un saludo o una risa es buena. No inventes datos ni cifras. Motivo: una frase en español, para el dueño de la marca.
Responde solo JSON: {"calificaciones":[{"id":"…","nivel":"floja"|"buena","motivo":"…"}]}`

/** El modelo chico califica floja/buena las que no rompen reglas. Sin llave o si falla, quedan sin calificar (nunca se inventa). */
async function calificarConIA(db: Db, xs: Calificado[]): Promise<number> {
  if (!xs.length || !process.env.OPENAI_API_KEY) return 0
  const entrada = xs.map((x) => ({ id: x.id, marca: x.marca, canal: esDM(x.canal) ? 'mensaje directo' : 'comentario público', publicacion: x.publicacion.slice(0, 600),
    llego: x.texto.slice(0, 500), respondio: x.respuesta.slice(0, 700), control_fijo_quito: x.quitado }))
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'gpt-4.1-mini', temperature: 0.1, max_tokens: 2000, response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: SISTEMA_FLOJA }, { role: 'user', content: JSON.stringify(entrada) }] }),
    signal: AbortSignal.timeout(60000),
  })
  const j = await r.json().catch(() => null)
  if (!r.ok || !j) return 0
  try {
    const o = JSON.parse(j.choices[0].message.content)
    const porId = new Map<string, { nivel: string; motivo: string }>((o.calificaciones || []).map((c: any) => [String(c.id), c]))
    for (const x of xs) {
      const c = porId.get(x.id)
      if (c && (c.nivel === 'floja' || c.nivel === 'buena')) { x.nivel = c.nivel; x.por = 'ia'; if (c.nivel === 'floja' && c.motivo) x.motivos = [String(c.motivo).slice(0, 300)] }
    }
  } catch { return 0 }
  const costo = ((j.usage?.prompt_tokens || 0) * 0.4 + (j.usage?.completion_tokens || 0) * 1.6) / 1e6
  if (costo) await db.from('ia_uso').insert({ modulo: 'revision_redes', modelo: 'gpt-4.1-mini', tokens_entrada: j.usage?.prompt_tokens || 0, tokens_salida: j.usage?.completion_tokens || 0, costo_usd: Number(costo.toFixed(5)) }).then(() => undefined, () => undefined)
  return costo
}

/** Califica lo del día (hora de Ecuador) sin volver a calificar lo que ya estaba calificado en la foto de hoy. */
export async function revisarDia(db: Db, previos: Calificado[] = [], ahora = Date.now()) {
  const hoy = new Date(ahora).toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
  const inicio = Date.parse(`${hoy}T00:00:00-05:00`), fin = new Date(inicio + 864e5).toISOString()
  const { eventos, marcas } = await leerEventos(db, new Date(inicio).toISOString(), fin)
  const ventana = (await leerEventos(db, new Date(ahora - 7 * 864e5).toISOString(), fin)).eventos.filter((e) => e.evento === 'respuesta')
  const ya = new Map(previos.map((p) => [p.id, p]))
  const marca = new Map(marcas.map((m) => [m.id, m]))
  const lista: Calificado[] = eventos.map((e) => ya.get(e.id) || { ...e, nivel: null, motivos: [], por: null })
  const nuevas = lista.filter((x) => x.evento === 'respuesta' && !x.nivel)
  for (const x of nuevas) {
    const errs = erroresFijos(x, marca.get(x.marca_id) || null, ventana)
    if (errs.length) { x.nivel = 'error'; x.motivos = errs; x.por = 'reglas' }
  }
  const costo = await calificarConIA(db, nuevas.filter((x) => !x.nivel))
  return { fecha: hoy, eventos: lista, costo_ia: Number(costo.toFixed(5)) }
}

export interface InformeSemana { desde: string; hasta: string; marcas: { marca: string; respuestas: number; ignorados: number; fallos: number
  error: number; floja: number; buena: number; sin_calificar: number; preguntas: { pregunta: string; veces: number }[]; falta_en_ficha: string[]; mejores: string[] }[] }

const SISTEMA_SEMANA = `Recibes lo que le escribieron en una semana a una marca en Instagram y Facebook y lo que respondió su agente, con su calificación.
Devuelve solo JSON: {"preguntas":[{"pregunta":"…","veces":N}],"falta_en_ficha":["línea exacta a sumar en «Qué hace la marca»"],"mejores":["respuesta real tal cual"]}.
- preguntas: agrupa las preguntas parecidas y cuenta cuántas veces llegó cada grupo (cuenta solo las que están en los datos; máximo 5).
- falta_en_ficha: solo si el agente no pudo contestar bien porque el dato no está en la ficha ni en la publicación. Escribe la línea a sumar con un hueco
  [DATO] donde va lo que Byron debe completar: nunca inventes el dato. Máximo 3.
- mejores: copia tal cual 2 o 3 respuestas calificadas "buena" que sirvan de referencia. Si no hay, lista vacía.`

/** Informe de la semana por marca: conteos por cuenta y, con un modelo chico, las preguntas que más se repiten y lo que falta en la ficha. */
export async function informeSemana(db: Db, dias: Calificado[][], ahora = Date.now()): Promise<InformeSemana> {
  const todos = dias.flat()
  const porMarca = new Map<string, Calificado[]>()
  for (const e of todos) { const xs = porMarca.get(e.marca) || []; xs.push(e); porMarca.set(e.marca, xs) }
  const marcas: InformeSemana['marcas'] = []
  for (const [marca, xs] of porMarca) {
    const r = xs.filter((x) => x.evento === 'respuesta')
    const fila = { marca, respuestas: r.length, ignorados: xs.filter((x) => x.evento === 'ignorado').length, fallos: xs.filter((x) => x.evento === 'fallo').length,
      error: r.filter((x) => x.nivel === 'error').length, floja: r.filter((x) => x.nivel === 'floja').length, buena: r.filter((x) => x.nivel === 'buena').length,
      sin_calificar: r.filter((x) => !x.nivel).length, preguntas: [] as { pregunta: string; veces: number }[], falta_en_ficha: [] as string[], mejores: [] as string[] }
    if (r.length >= 3 && process.env.OPENAI_API_KEY) {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'gpt-4.1-mini', temperature: 0.1, max_tokens: 1500, response_format: { type: 'json_object' },
          messages: [{ role: 'system', content: SISTEMA_SEMANA }, { role: 'user', content: JSON.stringify(r.map((x) => ({ llego: x.texto.slice(0, 400), respondio: x.respuesta.slice(0, 500), nivel: x.nivel, publicacion: x.publicacion.slice(0, 300) }))) }] }),
        signal: AbortSignal.timeout(60000),
      }).catch(() => null)
      const j = res?.ok ? await res.json().catch(() => null) : null
      try {
        const o = JSON.parse(j.choices[0].message.content)
        const textos = new Set(r.map((x) => x.respuesta))
        fila.preguntas = (o.preguntas || []).slice(0, 5).map((p: any) => ({ pregunta: String(p.pregunta).slice(0, 200), veces: Math.min(Number(p.veces) || 0, r.length) }))
        fila.falta_en_ficha = (o.falta_en_ficha || []).slice(0, 3).map((x: unknown) => String(x).slice(0, 300))
        fila.mejores = (o.mejores || []).map(String).filter((x: string) => textos.has(x)).slice(0, 3)   // solo respuestas reales, copiadas tal cual
        const costo = ((j.usage?.prompt_tokens || 0) * 0.4 + (j.usage?.completion_tokens || 0) * 1.6) / 1e6
        if (costo) await db.from('ia_uso').insert({ modulo: 'revision_redes', modelo: 'gpt-4.1-mini', tokens_entrada: j.usage?.prompt_tokens || 0, tokens_salida: j.usage?.completion_tokens || 0, costo_usd: Number(costo.toFixed(5)) }).then(() => undefined, () => undefined)
      } catch { /* sin agrupación: quedan los conteos */ }
    }
    marcas.push(fila)
  }
  const f = (d: number) => new Date(ahora - d * 864e5).toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
  return { desde: f(7), hasta: f(1), marcas: marcas.sort((a, b) => b.respuestas - a.respuestas) }
}
