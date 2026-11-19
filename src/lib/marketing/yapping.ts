// Yapping (Byron aprobó el 2026-11-19; diseño en docs/50-clipping-y-yapping.md §3 y §5.3): Byron habla a cámara con PUNTOS, no con guion.
// 1) Tema escrito o nota de voz → puntos de conversación con 3 ganchos (Gemini por API desde el servidor; sin Claude Code).
// 2) Teleprompter en el CRM (celular). 3) La toma va a Drive «Material 321/Yapping» → la PC corta silencios y muletillas, subtitula y deja
// la pieza por aprobar (postpro-321 motor/yapping.py). Regla C: el modelo no puede poner cifras que no estén en lo que dijo o escribió Byron.
import type { FichaMarca } from '@/lib/marketing/marcas'
import { palabrasDeFicha } from '@/lib/marketing/clipping'

export const CARPETA_YAPPING = 'Material 321/Yapping'
export const MODELO_YAPPING = process.env.YAPPING_MODELO || process.env.GEMINI_MODELO_VISION || 'gemini-3.1-flash-lite'
// Precio oficial de Gemini 3.1 Flash-Lite leído el 2026-11-19 (aistudio.google.com/docs/pricing): audio de entrada US$ 0,50 y salida US$ 1,50
// por millón de tokens. El texto de entrada se cobra con el precio del audio (cota superior: la página no lo separaba en la lectura).
const PRECIO = { entrada: 0.5, salida: 1.5 }

export interface PuntosYapping {
  situacion: string            // la situación con algo en juego que sostiene el video (ganchos y portadas, regla 1–2)
  ganchos: string[]            // 3 formas de abrir (≤ 12 palabras)
  puntos: string[]             // 3 a 5 puntos en el orden de la historia
  cierre: string               // la frase final con la palabra clave
  avisos: string[]             // cifras que la IA puso y no estaban en lo que diste: se quitan y se avisa
}

export function instrucciones(o: { marca: string; publico?: string; palabra: string; destino: string; hechos: string[] }) {
  return [
    'Eres productor de videos cortos hablados a cámara («yapping»). La persona va a hablar con sus palabras, sin leer un guion: dale PUNTOS cortos para acordarse, no frases para leer.',
    `Marca: ${o.marca}.${o.publico ? ` Público: ${o.publico}.` : ''}`,
    'Reglas del gancho (datos propios de la cuenta): una SITUACIÓN que la persona reconoce como suya, con algo en juego (plata, tiempo, familia, un error). Nunca un título de explicador («cómo…», «qué es…»). Máximo 12 palabras. Se dice en el primer segundo.',
    'Puntos: de 3 a 5, cada uno de máximo 14 palabras, en el orden de la historia: situación → qué salió mal o qué está en juego → qué hizo o qué aprendió → la idea que se lleva quien mira.',
    `Cierre: una frase corta que invite a comentar «${o.palabra}» para ${o.destino}. La palabra va tal cual, en mayúsculas.`,
    'NO inventes cifras, nombres, casos ni resultados: usa solo lo que está en el tema o en la nota de voz. Si falta un dato, el punto dice «(tu dato)».',
    o.hechos.length ? `No repitas estas situaciones ya publicadas en la cuenta:\n- ${o.hechos.slice(0, 30).join('\n- ')}` : '',
    'Responde JSON: {"transcripcion":"(si hay nota de voz, lo que dijo, literal)","situacion":"…","ganchos":["…","…","…"],"puntos":["…"],"cierre":"…"}',
  ].filter(Boolean).join('\n')
}

const cifras = (t: string) => (t.match(/\d[\d.,]*/g) || []).map((x) => x.replace(/[.,]$/, ''))
/** Quita los puntos y ganchos con cifras que no estaban en lo que dio la persona (regla C) y deja dicho cuáles. */
export function limpiarCifras(r: Omit<PuntosYapping, 'avisos'>, fuente: string): PuntosYapping {
  const dadas = new Set(cifras(fuente))
  const avisos: string[] = []
  const ok = (t: string) => { const malas = cifras(t).filter((c) => !dadas.has(c)); if (malas.length) avisos.push(`«${t}» traía ${malas.join(', ')}, que no diste: se quitó`); return !malas.length }
  return { situacion: ok(r.situacion) ? r.situacion : '', ganchos: r.ganchos.filter(ok), puntos: r.puntos.filter(ok), cierre: r.cierre, avisos }
}

export function validarRespuesta(j: unknown, palabra: string): Omit<PuntosYapping, 'avisos'> & { transcripcion: string } {
  const o = (j || {}) as Record<string, unknown>
  const lista = (x: unknown, max: number) => (Array.isArray(x) ? x.map((s) => String(s).trim()).filter(Boolean).slice(0, max) : [])
  const cierre = String(o.cierre || '').trim()
  return {
    transcripcion: String(o.transcripcion || '').trim().slice(0, 6000),
    situacion: String(o.situacion || '').trim().slice(0, 300),
    ganchos: lista(o.ganchos, 3).map((g) => g.slice(0, 120)),
    puntos: lista(o.puntos, 5).map((p) => p.slice(0, 160)),
    cierre: cierre.toUpperCase().includes(palabra.toUpperCase()) ? cierre.slice(0, 200) : `Comenta ${palabra} y te escribo.`,
  }
}

export interface PedidoPuntos { tema?: string; audio?: { base64: string; tipo: string } | null; palabra: string }

/** Pide los puntos a Gemini (texto y, si hay, la nota de voz en la misma llamada). Devuelve también el costo calculado con el precio oficial. */
export async function pedirPuntos(p: PedidoPuntos, ficha: FichaMarca, hechos: string[]) {
  const pal = palabrasDeFicha(ficha).find((x) => x.palabra.toUpperCase() === p.palabra.toUpperCase())
  if (!pal) throw new Error(`Elige la palabra clave de la ficha de ${ficha.nombre}`)
  const tema = String(p.tema || '').trim().slice(0, 2000)
  if (!tema && !p.audio) throw new Error('Escribe el tema o graba una nota de voz')
  const clave = process.env.GOOGLE_AI_API_KEY || process.env.GEMINI_API_KEY
  if (!clave) throw new Error('Falta la llave de Google en el servidor')
  const pr = (ficha.contenido.produccion || {}) as { publico?: string }
  const partes: object[] = [{ text: tema ? `Tema: ${tema}` : 'Tema: el de la nota de voz.' }]
  if (p.audio) partes.push({ inlineData: { mimeType: p.audio.tipo, data: p.audio.base64 } })
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODELO_YAPPING}:generateContent`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': clave }, signal: AbortSignal.timeout(120000),
    body: JSON.stringify({ systemInstruction: { parts: [{ text: instrucciones({ marca: ficha.nombre, publico: pr.publico, palabra: pal.palabra.toUpperCase(), destino: pal.destino, hechos }) }] },
      contents: [{ role: 'user', parts: partes }], generationConfig: { temperature: 0.7, responseMimeType: 'application/json' } }),
  })
  const d = await r.json()
  if (!r.ok) throw new Error(`Gemini: ${d.error?.message || r.status}`)
  const texto = (d.candidates?.[0]?.content?.parts || []).filter((x: { thought?: boolean }) => !x.thought).map((x: { text?: string }) => x.text || '').join('')
  let j: unknown
  try { j = JSON.parse(texto.replace(/^```(?:json)?|```$/g, '').trim()) } catch { throw new Error('La IA no devolvió los puntos en orden: vuelve a intentar') }
  const v = validarRespuesta(j, pal.palabra)
  const limpio = limpiarCifras(v, `${tema} ${v.transcripcion}`)
  const u = d.usageMetadata || {}
  const tin = Number(u.promptTokenCount || 0), tout = Number(u.candidatesTokenCount || 0) + Number(u.thoughtsTokenCount || 0)
  return { ...limpio, transcripcion: v.transcripcion, tema, palabra: pal.palabra.toUpperCase(), destino: pal.destino,
    uso: { modelo: MODELO_YAPPING, tokens_entrada: tin, tokens_salida: tout, costo_usd: Number(((tin * PRECIO.entrada + tout * PRECIO.salida) / 1e6).toFixed(5)) } }
}
