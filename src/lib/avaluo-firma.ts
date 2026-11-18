// Integridad y rastro de la firma de un informe (B7). Solo servidor: usa `crypto`.
import { createHash } from 'crypto'

/** JSON con las claves ordenadas: el mismo contenido da siempre el mismo texto, sin importar el orden en que se guardó. */
export function estable(v: unknown): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v ?? null)
  if (Array.isArray(v)) return `[${v.map(estable).join(',')}]`
  const o = v as Record<string, unknown>
  return `{${Object.keys(o).sort().filter((k) => o[k] !== undefined).map((k) => `${JSON.stringify(k)}:${estable(o[k])}`).join(',')}}`
}

type FilaAvaluo = { informe_md?: string | null; resultados?: unknown; valor_min?: number | null; valor_sugerido?: number | null; valor_max?: number | null; estado?: string; datos?: { firma?: { hash?: string } | null } | null }
const contenidoFirmable = (a: FilaAvaluo) => ({ informe_md: a.informe_md ?? null, resultados: a.resultados ?? null, valor_min: a.valor_min ?? null, valor_sugerido: a.valor_sugerido ?? null, valor_max: a.valor_max ?? null })
export const hashContenido = (a: FilaAvaluo) => createHash('sha256').update(estable(contenidoFirmable(a))).digest('hex')

/** ¿Lo firmado sigue igual? Devuelve null si no está firmado. */
export function integridad(a: FilaAvaluo) {
  const firma = a.datos?.firma
  if (a.estado !== 'firmado' && a.estado !== 'anulado') return null
  if (!firma?.hash) return { firmado: true, hash_coincide: null as boolean | null }
  return { firmado: true, hash_coincide: firma.hash === hashContenido(a) }
}

/** Reglas de la firma y la anulación: una sola vez, con rastro y con motivo. */
export function permiteFirmar(a: { estado?: string; verificacion?: { cifras_no_respaldadas?: number[] } | null }) {
  if (a.verificacion?.cifras_no_respaldadas?.length) return 'La memoria cita cifras que no salen del cálculo: no se puede firmar. Vuelve a emitir el informe.'
  if (a.estado === 'firmado') return 'Este informe ya está firmado. Para cambiar algo, anúlalo con su motivo y emite uno nuevo.'
  if (a.estado === 'anulado') return 'Este informe está anulado y no se puede firmar.'
  return null
}
export function permiteAnular(a: { estado?: string }, motivo?: string) {
  if (a.estado === 'anulado') return 'Este informe ya está anulado.'
  if (String(motivo || '').trim().length < 10) return 'Escribe el motivo de la anulación (al menos 10 caracteres): queda en el rastro del informe.'
  return null
}
