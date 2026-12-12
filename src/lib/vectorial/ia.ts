// Propuesta de textos para una pieza con IA. La IA solo redacta (titulares, subtítulo, botón, puntos); precios, fechas y cifras las
// pone el sistema. Costo mostrado antes de gastar, tope de tokens de salida y registro en `ia_uso`.
import { chatIA } from '@/lib/ia-chat'
import { esPlataforma, hayAlguna, llavesDe } from '@/lib/ia-llaves'
import { gastoDelMes, TOPE_MENSUAL_USD } from '@/lib/agente/turno'
import { promptDiseno } from './conocimiento'
import { PLANTILLAS, type PlantillaId } from './tipos'

const MODELO = process.env.ACADEMY_MODELO_ECONOMICO || 'gpt-4.1-mini'
const PRECIO_ENTRADA = 0.4, PRECIO_SALIDA = 1.6 // USD por millón de tokens (gpt-4.1-mini)
const SALIDA_MAX = 700
export const costoPropuesta = (entradaTokens = 900) => ({ tipico: (entradaTokens * PRECIO_ENTRADA + 450 * PRECIO_SALIDA) / 1e6, maximo: (entradaTokens * PRECIO_ENTRADA + SALIDA_MAX * PRECIO_SALIDA) / 1e6 })

export interface Propuesta { titular: string; subtitulo?: string; etiqueta?: string; cta?: string; puntos?: string[] }
const DINERO = /\$\s?\d|\d\s?(usd|d[oó]lares)|\d+\s?%/i

/** Tres propuestas de texto. `contexto` = hechos del producto (sin cifras que la IA pueda inventar). */
export async function proponerTextos(p: { plantilla: PlantillaId; idea?: string; contexto: string; marca: string; agentId?: string; empresaId?: string | null }): Promise<{ propuestas: Propuesta[]; avisos: string[]; costo_usd: number }> {
  if (!hayAlguna(await llavesDe(p.empresaId))) throw new Error('Conecta tu API de IA en Configuración → Mis APIs de IA.')
  if (esPlataforma(p.empresaId) && (await gastoDelMes()) >= TOPE_MENSUAL_USD) throw new Error('Se alcanzó el tope mensual de gasto en IA.')
  const sistema = `Eres redactor publicitario de ${p.marca}. Propones textos para una pieza gráfica de anuncio (plantilla «${PLANTILLAS[p.plantilla].nombre}»).\n${promptDiseno()}\n`
    + 'Responde SOLO JSON: {"propuestas":[{"titular":"...","subtitulo":"...","etiqueta":"...","cta":"...","puntos":["..."]}]} con exactamente 3 propuestas distintas entre sí (ángulos diferentes: ahorro de tiempo, ganar dinero, miedo a quedarse atrás). '
    + 'etiqueta: máx. 3 palabras. cta: máx. 4 palabras. puntos: solo si la plantilla es «Lista de beneficios» (3 o 4, máx. 8 palabras cada uno).'
  const usuario = `PRODUCTO Y CONTEXTO:\n${p.contexto.slice(0, 1800)}\n\nIDEA DEL EQUIPO: ${p.idea?.slice(0, 300) || 'ninguna, propón tú'}`
  let texto: string, costo: number
  try {
    const r = await chatIA({
      empresaId: p.empresaId, modulo: 'marketing_vectorial', nivel: 'rapido', system: sistema, mensajes: [{ role: 'user', content: usuario }], json: true,
      temperature: 0.8, maxTokens: SALIDA_MAX, timeoutMs: 60000, openaiModelo: MODELO, extra: { agent_id: p.agentId || null },
    })
    texto = r.texto; costo = r.costo
  } catch (e) {
    console.error('[vectorial/ia]', (e as Error).message)
    throw new Error('La IA no respondió. Vuelve a intentar en unos minutos.')
  }
  let crudo: { propuestas?: Propuesta[] } = {}
  try { crudo = JSON.parse(texto) } catch { throw new Error('La IA devolvió un formato inesperado. Vuelve a intentar.') }
  const avisos: string[] = []
  const limpia = (t: unknown, n: number) => {
    const s = typeof t === 'string' ? t.trim().slice(0, n) : ''
    if (s && (DINERO.test(s) || /recargo/i.test(s))) { avisos.push('Se descartó un texto de la IA que traía montos o la palabra «recargo»: eso lo pone el sistema.'); return undefined }
    return s || undefined
  }
  const propuestas = (crudo.propuestas || []).slice(0, 3).map((x) => ({
    titular: limpia(x.titular, 90) || '', subtitulo: limpia(x.subtitulo, 140), etiqueta: limpia(x.etiqueta, 28), cta: limpia(x.cta, 40),
    puntos: Array.isArray(x.puntos) ? x.puntos.map((q) => limpia(q, 90)).filter((q): q is string => !!q).slice(0, 4) : undefined,
  })).filter((x) => x.titular)
  if (!propuestas.length) throw new Error('La IA no devolvió propuestas utilizables. Vuelve a intentar.')
  return { propuestas, avisos, costo_usd: Number(costo.toFixed(5)) }
}
