// Lecturas de la Biblioteca de estilos (regla B): cuentas sobre lo que el sistema ya tiene de cada estilo; ninguna la escribe un modelo.
import type { Lectura } from './hoy-lectura'

export interface EstiloLeido {
  id: string; nombre: string; estado?: string; referencia_url?: string
  voz?: { pps?: number[]; medidas?: { pps?: number } } | null
  recientes?: { n: number; pps: number | null; con_formula: number } | null
}

export function lecturasEstilos(estilos: EstiloLeido[]): Lectura[] {
  const c: Lectura[] = []
  const vivos = estilos.filter((e) => ['aprobado', 'por_aprobar'].includes(e.estado || ''))
  const sinVoz = vivos.filter((e) => !e.voz)
  if (sinVoz.length) c.push({
    titulo: `${sinVoz.length} estilos no tienen su voz analizada`,
    texto: 'Sin ese análisis hablan con el tono de la marca y se parecen entre sí. Si tienes la referencia original, ábrelo y pulsa «Rehacer el estilo»; si no la guardaste, vuelve a subirla.',
    fuente: sinVoz.map((e) => e.nombre).join(' · ').slice(0, 300), tono: 'alerta', para: 'Marketing' })
  // Dos estilos que salen del mismo reel de referencia son, en el fondo, el mismo
  const porRef = new Map<string, string[]>()
  for (const e of vivos) if (e.referencia_url) porRef.set(e.referencia_url, [...(porRef.get(e.referencia_url) || []), e.nombre])
  const repetidos = [...porRef.values()].filter((v) => v.length > 1)
  if (repetidos.length) c.push({
    titulo: 'Hay estilos que nacieron del mismo reel',
    texto: 'Cambian los dibujos pero no la forma de hablar, y en la agenda compiten entre sí. Decide con cuál te quedas y retira el otro.',
    fuente: repetidos.map((v) => v.join(' y ')).join(' · '), tono: 'oportunidad', para: 'Marketing' })
  const lejos = vivos.filter((e) => e.recientes && e.recientes.n >= 3 && e.recientes.pps && e.voz?.medidas?.pps && Math.abs(e.recientes.pps - e.voz.medidas.pps) / e.voz.medidas.pps > 0.25)
  if (lejos.length) c.push({
    titulo: `${lejos.length} estilos hablan a otro ritmo que su original`,
    texto: 'Los últimos reels de estos estilos no suenan como la referencia. Rehaz esos reels con el estilo ya corregido o ajusta la duración en su ficha.',
    fuente: lejos.map((e) => `${e.nombre}: ${e.recientes!.pps} palabras por segundo en sus últimos ${e.recientes!.n} reels contra ${e.voz!.medidas!.pps} del original`).join(' · ').slice(0, 400), tono: 'alerta', para: 'Marketing' })
  const igual = vivos.filter((e) => e.recientes && e.recientes.n >= 3 && e.recientes.con_formula / e.recientes.n >= 0.5)
  if (igual.length) c.push({
    titulo: `${igual.length} estilos siguen cerrando con la fórmula de la marca`,
    texto: 'Más de la mitad de sus últimos reels terminan igual («un asesor de 321 te ayuda…»). Eso es lo que hace que todos suenen parecido: esos reels son de antes de que cada estilo tuviera su voz.',
    fuente: igual.map((e) => `${e.nombre}: ${e.recientes!.con_formula} de ${e.recientes!.n}`).join(' · '), tono: 'alerta', para: 'Marketing',
    cruzar: { texto: 'Reels por aprobar', href: '/marketing/contenido?pestana=aprobar' } })
  return c
}
