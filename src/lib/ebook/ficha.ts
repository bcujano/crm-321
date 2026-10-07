// Ficha de venta del ebook para Amazon KDP y Hotmart: título, subtítulo, descripción, 7 palabras clave y categorías sugeridas, más la lista de
// verificación de publicación. La redacta la IA SOLO con lo que dice el curso (sin cifras, precios ni promesas de resultados: regla C);
// el precio lo decide la persona. Costo mostrado antes de gastar y registrado en `ia_uso` (módulo `academy_ebook`).
import { getServiceClient } from '@/lib/supabase'
import { gastoDelMes, TOPE_MENSUAL_USD } from '@/lib/agente/turno'
import { armarBasico, cargarBase } from './contenido'

const MODELO = process.env.ACADEMY_MODELO_ECONOMICO || 'gpt-4.1-mini'
const ENTRADA = 0.4, SALIDA = 1.6
const DINERO = /\$\s?\d|\d\s?(usd|d[oó]lares)|\d+\s?%/i

export interface FichaEbook {
  titulo: string; subtitulo: string; descripcion: string; palabras_clave: string[]; categorias: string[]
  autor: string; idioma: string; generada_at: string; costo_usd: number
}

export const estimarFicha = () => ({ costo_tipico_usd: 0.0018, costo_maximo_usd: 0.0036, modelo: MODELO })

/** Categorías de donde elegir (nombres de las listas de Amazon/Hotmart; verifica el nombre exacto en el panel al publicar). La IA solo elige de aquí. */
export const CATEGORIAS = [
  'Negocios y economía › Emprendimiento', 'Negocios y economía › Marketing y ventas', 'Negocios y economía › Administración y liderazgo',
  'Computación › Inteligencia artificial', 'Negocios y economía › Bienes raíces', 'Negocios y economía › Desarrollo profesional',
  'Negocios y economía › Atención al cliente', 'Educación › Técnicas de estudio',
]

/** Lo que hay que hacer para publicar (datos que no cambian con el curso). */
export const CHECKLIST_PUBLICACION = [
  'Amazon KDP: sube el EPUB (libro digital) y la portada 2:3 de 1600×2400 px; Amazon convierte el EPUB a formato Kindle.',
  'Amazon KDP, tapa blanda (opcional): sube el PDF 6×9 in; la cubierta completa (portada + lomo + contraportada) se arma aparte con el ancho según las páginas.',
  'Pega el título, subtítulo, descripción y las 7 palabras clave de la ficha; elige las categorías de la lista (verifica el nombre exacto en el panel).',
  'Idioma español, tu nombre como autor y el derecho de publicación (eres el titular del contenido).',
  'Precio: lo decides tú. Revisa en KDP el rango de precios con el que se aplica la regalía más alta y compara con el precio de tu curso.',
  'Hotmart: crea un producto digital, sube el PDF de lectura, pega la descripción y usa el mockup 1080×1080 como imagen de anuncio.',
  'Antes de enviar: abre el EPUB en Kindle Previewer o Apple Books y revisa que el índice y los enlaces funcionen.',
  'Usa la referencia ACA-<curso> en los enlaces de WhatsApp del ebook para medir qué ventas llegan al curso.',
]

export async function generarFicha(cursoId: string, o: { agentId?: string; maxUsd?: number } = {}): Promise<FichaEbook> {
  if (!process.env.OPENAI_API_KEY) throw new Error('Falta la clave de IA en el servidor.')
  if ((await gastoDelMes()) >= TOPE_MENSUAL_USD) throw new Error('Se alcanzó el tope mensual de gasto en IA.')
  const est = estimarFicha()
  if (o.maxUsd != null && est.costo_maximo_usd > o.maxUsd * 1.5) throw new Error(`El costo máximo (${est.costo_maximo_usd} USD) pasa de lo que aceptaste (${o.maxUsd} USD).`)
  const base = await cargarBase(cursoId)
  if (!base) throw new Error('Curso no encontrado')
  const c = armarBasico(base)
  const sistema = `Eres editor de ebooks educativos en español para ${base.organizacion}. Escribes la ficha de venta para Amazon KDP y Hotmart.\n`
    + 'REGLAS: usa SOLO lo que dice el curso; no inventes datos, estudios, cifras, reseñas, resultados garantizados ni herramientas; no escribas precios, montos, porcentajes ni fechas; no uses «recargo».\n'
    + `Responde SOLO JSON: {"titulo":"máx. 80 caracteres","subtitulo":"máx. 140","descripcion":"3 párrafos separados por \\n\\n, máx. 1400 caracteres, empieza con el problema de la persona y termina invitando a leer","palabras_clave":["exactamente 7, máx. 45 caracteres cada una, como las escribiría quien busca el libro"],"categorias":["2 o 3 elegidas EXACTAMENTE de esta lista: ${CATEGORIAS.join(' | ')}"]}`
  const usuario = `CURSO: ${base.titulo}${base.subtitulo ? ` — ${base.subtitulo}` : ''}\nPARA: ${base.perfil || 'emprendedores y dueños de negocio'}\nTEMA: ${base.tema.slice(0, 400)}\nAPRENDERÁS: ${base.aprenderas.join('; ')}\nMÓDULOS: ${c.capitulos.map((k) => `${k.titulo} (${k.temas.slice(0, 3).join(', ')})`).join(' | ')}`
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODELO, temperature: 0.5, max_tokens: 1100, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: sistema }, { role: 'user', content: usuario }] }),
    signal: AbortSignal.timeout(60000),
  })
  const d = await res.json()
  if (!res.ok) throw new Error(d.error?.message || `OpenAI ${res.status}`)
  const costo = ((d.usage?.prompt_tokens || 0) * ENTRADA + (d.usage?.completion_tokens || 0) * SALIDA) / 1e6
  const db = getServiceClient()
  const fila = { modulo: 'academy_ebook', modelo: MODELO, tokens_entrada: d.usage?.prompt_tokens || 0, tokens_salida: d.usage?.completion_tokens || 0, costo_usd: Number(costo.toFixed(5)), agent_id: o.agentId || null }
  const ins = await db.from('ia_uso').insert({ ...fila, curso_id: cursoId, accion: 'ebook_ficha' })
  if (ins.error) await db.from('ia_uso').insert(fila)
  let j: { titulo?: string; subtitulo?: string; descripcion?: string; palabras_clave?: string[]; categorias?: string[] }
  try { j = JSON.parse(d.choices[0].message.content) } catch { throw new Error('La IA devolvió un formato inesperado. Vuelve a intentar.') }
  const limpio = (t: unknown, n: number) => { const s = typeof t === 'string' ? t.trim().slice(0, n) : ''; return s && !DINERO.test(s) ? s : '' }
  const ficha: FichaEbook = {
    titulo: limpio(j.titulo, 120) || base.titulo, subtitulo: limpio(j.subtitulo, 200) || base.subtitulo,
    descripcion: limpio(j.descripcion, 2000), autor: base.autor.nombre, idioma: 'Español', generada_at: new Date().toISOString(), costo_usd: Number(costo.toFixed(5)),
    palabras_clave: (Array.isArray(j.palabras_clave) ? j.palabras_clave : []).map((x) => limpio(x, 50)).filter(Boolean).slice(0, 7),
    categorias: (Array.isArray(j.categorias) ? j.categorias : []).filter((x): x is string => typeof x === 'string' && CATEGORIAS.includes(x)).slice(0, 3),
  }
  if (!ficha.descripcion) throw new Error('La IA no devolvió una descripción válida. Vuelve a intentar.')
  const { data: cr } = await db.from('academy_cursos').select('contenido').eq('id', cursoId).single()
  await db.from('academy_cursos').update({ contenido: { ...(cr?.contenido || {}), ebook_ficha: ficha }, updated_at: new Date().toISOString() }).eq('id', cursoId)
  return ficha
}
