// Contador de palabra clave por pieza (plan estratégico 2026-11-19, orden 1): cuántas personas comentaron cada palabra, en qué marca y en qué semana.
// Cuenta la Actividad de los leads con origen «palabra_clave» (la deja /api/meta/palabra-clave). Ningún número lo escribe un modelo.

// Respaldo mientras el catálogo de recursos (SQL 114) no tenga palabras aprobadas: la ruta le pasa las del catálogo.
export const PALABRAS_FIJAS: readonly string[] = ['SISTEMA', 'GUIA', 'PROYECTO', 'CASA', 'SUITE', 'TERRENO', 'KIT', 'REELS']
export const SEMANAS = 8

export interface ComentarioFecha { lead_id: string; palabra: string; pieza: string | null; fecha: string }

export interface FilaContador {
  palabra: string
  comentarios: number
  personas: number
  porMarca: Record<string, number>
  /** Comentarios por semana, de la más antigua a la actual (SEMANAS valores). */
  porSemana: number[]
}
export interface ContadorPalabras { semanas: string[]; filas: FilaContador[]; comentarios: number; sinPieza: number }

/** Lunes (UTC) de la semana de una fecha, en AAAA-MM-DD. */
export function lunesDe(t: number): string {
  const d = new Date(t)
  const dia = (d.getUTCDay() + 6) % 7
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dia)).toISOString().slice(0, 10)
}

const sinTilde = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim()

export function calcularContador(comentarios: ComentarioFecha[], marcaDePieza: Map<string, string | null>, ahora = Date.now(), fijas: readonly string[] = PALABRAS_FIJAS): ContadorPalabras {
  const semanas = Array.from({ length: SEMANAS }, (_, i) => lunesDe(ahora - (SEMANAS - 1 - i) * 7 * 86400e3))
  const filas = new Map<string, FilaContador & { _p: Set<string> }>()
  const fila = (p: string) => {
    let f = filas.get(p)
    if (!f) { f = { palabra: p, comentarios: 0, personas: 0, porMarca: {}, porSemana: semanas.map(() => 0), _p: new Set() }; filas.set(p, f) }
    return f
  }
  for (const p of fijas) fila(p)
  let sinPieza = 0, total = 0
  for (const c of comentarios) {
    const palabra = sinTilde(c.palabra)
    const f = fila(fijas.includes(palabra) ? palabra : 'OTRAS')
    f.comentarios++; total++
    if (!f._p.has(c.lead_id)) { f._p.add(c.lead_id); f.personas++ }
    const marca = c.pieza ? marcaDePieza.get(c.pieza) ?? null : null
    if (!c.pieza) sinPieza++
    const k = marca || 'sin marca'
    f.porMarca[k] = (f.porMarca[k] || 0) + 1
    const i = semanas.indexOf(lunesDe(Date.parse(c.fecha)))
    if (i >= 0) f.porSemana[i]++
  }
  const lista = [...filas.values()].filter((f) => f.palabra !== 'OTRAS' || f.comentarios > 0).map(({ _p, ...f }) => f)
  return { semanas, filas: lista, comentarios: total, sinPieza }
}
