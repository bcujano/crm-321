// IA de las landings de 321: redacta los textos de venta A PARTIR DE LA FICHA del producto, servicio o propiedad. Costo mostrado antes, tope de tokens y registro en `ia_uso`.
// Reglas duras (C): no escribe precios, cifras, fechas, medidas ni testimonios; todo número lo pone el sistema desde la ficha. No inventa características que la ficha no tenga.
import { getServiceClient } from '@/lib/supabase'
import { gastoDelMes, TOPE_MENSUAL_USD } from '@/lib/agente/turno'
import { MODELOS } from '@/lib/academy/ia'
import type { AnguloLanding, Ficha, LandingTextos, ObjetivoLanding, TipoLanding } from './tipos'
import { ANGULOS, OBJETIVOS } from './tipos'

const r4 = (x: number) => Math.round(x * 10000) / 10000
export interface CostoLanding { tipico_usd: number; maximo_usd: number; modelo: string }

export function estimarTextos(ficha: Ficha): CostoLanding {
  const ent = 900 + Math.ceil((ficha.descripcion.length + ficha.specs.length * 40) / 3.2), t = 1500, m = 2400
  const c = (s: number) => r4((ent * MODELOS.economico.entrada + s * MODELOS.economico.salida) / 1e6)
  return { tipico_usd: c(t), maximo_usd: c(m), modelo: MODELOS.economico.id }
}

const DINERO = /\$\s?\d|\d\s?(usd|d[oó]lares)|\d+\s?%|\d+\s?m²|\d+\s?m2|\d{4,}/i
const t = (v: unknown, n: number) => (typeof v === 'string' ? v.trim().slice(0, n) : '')
const lim = (v: unknown, n: number) => { const s = t(v, n); return s && !DINERO.test(s) ? s : '' }
const lista = (v: unknown, n: number, largo: number) => (Array.isArray(v) ? v.map((x) => lim(x, largo)).filter(Boolean).slice(0, n) : [])
const pares = (v: unknown, n: number) => (Array.isArray(v) ? v.map((x) => ({ titulo: lim((x as { titulo?: string })?.titulo, 70), texto: lim((x as { texto?: string })?.texto, 220) })).filter((p) => p.titulo && p.texto).slice(0, n) : [])

export async function generarTextos(p: { brief?: LandingTextos['brief']; tipo: TipoLanding; angulo: AnguloLanding; objetivo: ObjetivoLanding; ficha: Ficha; marca: string; agentId?: string; maxUsd?: number }): Promise<{ textos: Partial<LandingTextos>; costo_usd: number }> {
  if (!process.env.OPENAI_API_KEY) throw new Error('Falta la clave de IA en el servidor.')
  if ((await gastoDelMes()) >= TOPE_MENSUAL_USD) throw new Error('Se alcanzó el tope mensual de gasto en IA.')
  const est = estimarTextos(p.ficha)
  if (p.maxUsd != null && est.maximo_usd > p.maxUsd * 1.5) throw new Error(`El costo máximo (${est.maximo_usd} USD) pasa de lo que aceptaste (${p.maxUsd} USD). Vuelve a estimar.`)
  const ang = ANGULOS[p.angulo]
  const fondos = p.angulo === 'levantar_fondos'
  const sistema = `Eres redactor de ${p.marca || 'una inmobiliaria y constructora'} en Ecuador. Escribes para una landing de ${p.tipo} con el ángulo «${ang.nombre}» y la acción: ${OBJETIVOS[p.objetivo].nombre}. Español neutro, claro y concreto, sin exageraciones.
ÁNGULO: ${ang.redaccion}
`
    + 'REGLAS: usa SOLO lo que dice la ficha; no inventes características, materiales, plazos, garantías ni certificaciones; NO escribas precios, cifras, porcentajes, medidas, fechas ni años (el sistema los muestra aparte); no inventes testimonios ni clientes; no prometas rentabilidad; nada de urgencia falsa.\n'
    + 'El titular habla del RESULTADO para la persona (6 a 12 palabras), no del nombre del producto. Cada beneficio explica qué gana la persona, no repite una característica.\n'
    + 'Responde SOLO JSON: {"hero_titulos":["3 alternativas de titular, máx. 80 caracteres"],"hero_subtitulo":"15 a 25 palabras","promesa":"1 frase verificable","beneficios":[{"titulo":"máx. 60","texto":"máx. 200"}] (4 a 6),"para_quien":["4 a 5, máx. 110"],"no_es_para":["2 o 3, máx. 110"],"incluye":["3 a 6 cosas que la ficha confirma, máx. 90"],"proceso":[{"titulo":"paso","texto":"máx. 160"}] (3 pasos de cómo se avanza hasta tenerlo),"faq":[{"q":"pregunta","a":"respuesta solo con lo que dice la ficha; si no se sabe, di que se confirma por WhatsApp"}] (4 a 5),"cta_texto":"máx. 4 palabras"' + (fondos ? ',"riesgos":["BORRADOR de 4 a 6 riesgos GENERALES de este tipo de proyecto, sin cifras ni nombres: construcción, mercado, financiamiento, permisos, liquidez; la persona los revisa con su abogado"]' : '') + '}'
  const b = p.brief || {}
  const intake = [b.publico && `Público: ${b.publico}`, b.oferta && `Oferta: ${b.oferta}`, b.diferencial && `Qué lo hace distinto: ${b.diferencial}`, b.objecion && `Objeción principal a vencer: ${b.objecion}`, b.prueba && `Prueba real disponible: ${b.prueba}`].filter(Boolean).join('\n')
  const usuario = `${intake ? `BRIEF DE VENTA (dato del equipo, úsalo):\n${intake}\n\n` : ''}FICHA:\nNombre: ${p.ficha.titulo}\nCategoría: ${p.ficha.categoria}\nDescripción: ${p.ficha.descripcion.slice(0, 1500) || '(sin descripción)'}\nEspecificaciones: ${p.ficha.specs.map((s) => `${s.etiqueta}: ${s.valor}`).join(' | ') || '(ninguna)'}\nUbicación: ${p.ficha.ubicacion || '(no aplica)'}`
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODELOS.economico.id, temperature: 0.6, max_tokens: 2400, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: sistema }, { role: 'user', content: usuario }] }),
    signal: AbortSignal.timeout(100000),
  })
  const d = await res.json()
  if (!res.ok) throw new Error(d.error?.message || `OpenAI ${res.status}`)
  if (d.choices[0].finish_reason === 'length') throw new Error('La respuesta salió demasiado larga. Vuelve a intentar.')
  let j: Record<string, unknown>
  try { j = JSON.parse(d.choices[0].message.content) } catch { throw new Error('La IA devolvió un formato inesperado. Vuelve a intentar.') }
  const costo = ((d.usage?.prompt_tokens || 0) * MODELOS.economico.entrada + (d.usage?.completion_tokens || 0) * MODELOS.economico.salida) / 1e6
  const fila = { modulo: 'landing', modelo: MODELOS.economico.id, tokens_entrada: d.usage?.prompt_tokens || 0, tokens_salida: d.usage?.completion_tokens || 0, costo_usd: Number(costo.toFixed(5)), agent_id: p.agentId || null }
  const db = getServiceClient()
  const ins = await db.from('ia_uso').insert({ ...fila, accion: 'landing' })
  if (ins.error) await db.from('ia_uso').insert(fila)
  const titulos = lista(j.hero_titulos, 3, 100)
  const faq = Array.isArray(j.faq) ? (j.faq as { q?: string; a?: string }[]).map((x) => ({ q: lim(x?.q, 140), a: lim(x?.a, 320) })).filter((x) => x.q && x.a).slice(0, 5) : []
  return {
    costo_usd: Number(costo.toFixed(5)),
    textos: {
      hero_titulo: titulos[0] || undefined, hero_titulos: titulos.slice(1), hero_subtitulo: lim(j.hero_subtitulo, 220) || undefined, promesa: lim(j.promesa, 200) || undefined,
      beneficios: pares(j.beneficios, 6), para_quien: lista(j.para_quien, 5, 130), no_es_para: lista(j.no_es_para, 3, 130), incluye: lista(j.incluye, 6, 110),
      proceso: pares(j.proceso, 3), faq, cta_texto: lim(j.cta_texto, 40) || undefined,
      ...(fondos ? { inversion: { riesgos: lista(j.riesgos, 6, 260) } } : {}),
    },
  }
}

export interface EstiloSugerido { estilo: string; color_acento: string; color_primario: string; razon: string }
export const COSTO_ESTILO_USD = 0.002

/** Mira una pieza de referencia (flyer, anuncio, render) y sugiere el diseño de landing y los colores. Barato: imagen en baja resolución. */
export async function sugerirEstilo(imagenUrl: string, agentId?: string): Promise<{ sugerencia: EstiloSugerido; costo_usd: number }> {
  if (!process.env.OPENAI_API_KEY) throw new Error('Falta la clave de IA en el servidor.')
  if ((await gastoDelMes()) >= TOPE_MENSUAL_USD) throw new Error('Se alcanzó el tope mensual de gasto en IA.')
  if (!/^https:\/\//.test(imagenUrl)) throw new Error('La imagen debe ser un enlace https.')
  const { DISENOS } = await import('./disenos')
  const lista = DISENOS.map((d) => `${d.id} = ${d.descripcion}`).join('\n')
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODELOS.economico.id, temperature: 0.3, max_tokens: 300, response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: `Eres director de arte. Miras una pieza gráfica de referencia y eliges el diseño de landing que mejor la continúa y los colores que usa. Respondes SOLO JSON: {"estilo":"<id>","color_acento":"#rrggbb (el color de énfasis de la pieza)","color_primario":"#rrggbb (el color oscuro dominante)","razon":"una frase"}\nDiseños disponibles:\n${lista}` },
        { role: 'user', content: [{ type: 'text', text: 'Analiza esta pieza de referencia.' }, { type: 'image_url', image_url: { url: imagenUrl, detail: 'low' } }] },
      ],
    }),
    signal: AbortSignal.timeout(60000),
  })
  const d = await res.json()
  if (!res.ok) throw new Error(d.error?.message || `OpenAI ${res.status}`)
  let j: Record<string, unknown> = {}
  try { j = JSON.parse(d.choices[0].message.content) } catch { throw new Error('La IA devolvió un formato inesperado. Vuelve a intentar.') }
  const hex = (v: unknown, def: string) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : def)
  const ids = DISENOS.map((x) => x.id)
  const costo = ((d.usage?.prompt_tokens || 0) * MODELOS.economico.entrada + (d.usage?.completion_tokens || 0) * MODELOS.economico.salida) / 1e6
  const fila = { modulo: 'landing', modelo: MODELOS.economico.id, tokens_entrada: d.usage?.prompt_tokens || 0, tokens_salida: d.usage?.completion_tokens || 0, costo_usd: Number(costo.toFixed(5)), agent_id: agentId || null }
  const db = getServiceClient()
  const ins = await db.from('ia_uso').insert({ ...fila, accion: 'landing_estilo' })
  if (ins.error) await db.from('ia_uso').insert(fila)
  return { costo_usd: Number(costo.toFixed(5)), sugerencia: { estilo: ids.includes(String(j.estilo)) ? String(j.estilo) : 'editorial', color_acento: hex(j.color_acento, '#e8501c'), color_primario: hex(j.color_primario, '#111827'), razon: String(j.razon || '').slice(0, 240) } }
}
