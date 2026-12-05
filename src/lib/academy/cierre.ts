// Cierre automático de un curso cuando ya pasó su última fecha. Traído de montestechec (2026-12) y adaptado a 321: aquí está APAGADO por
// defecto (`contenido.cierre_por_fecha === true` lo enciende curso por curso) y, en vez de bloquear cobros uno por uno, pasa el curso a
// «cerrado», el estado que la landing, la inscripción y el pago ya respetan. Cuentas puras, sin base de datos ni IA.

export type FechaCurso = { inicio: string; fin?: string | null }

/** ¿Este curso cierra solo al pasar su última fecha? Solo si Dirección lo encendió. */
export const cierraPorFecha = (contenido: unknown) => (contenido as { cierre_por_fecha?: unknown } | null)?.cierre_por_fecha === true

/** Fin de una fecha: su `fin`; si solo tiene inicio, el final de ese día en Ecuador (UTC-5, sin horario de verano). */
function finDe(f: FechaCurso): number {
  if (f.fin) return new Date(f.fin).getTime()
  const local = new Date(new Date(f.inicio).getTime() - 5 * 3600_000)
  return Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), 23, 59, 59) + 5 * 3600_000
}

/** El curso «terminó» si tiene fechas y todas ya pasaron. Sin fechas cargadas nunca se cierra solo. */
export function cursoTerminado(fechas: FechaCurso[], ahora = new Date()): boolean {
  const fines = fechas.map(finDe).filter((n) => Number.isFinite(n))
  return fines.length > 0 && fines.length === fechas.length && fines.every((t) => t < ahora.getTime())
}

/** ¿Hay que cerrarlo ahora? Publicado, con el cierre encendido y con todas sus fechas pasadas. */
export const debeCerrarse = (c: { estado: string; contenido: unknown }, fechas: FechaCurso[], ahora = new Date()) =>
  c.estado === 'publicado' && cierraPorFecha(c.contenido) && cursoTerminado(fechas, ahora)
