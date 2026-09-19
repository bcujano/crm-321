/**
 * Helpers de manejo de fechas/horas con timezone Ecuador (UTC-5).
 *
 * Convención del sistema:
 * - Fechas que el USUARIO captura via <input datetime-local|date|time> se interpretan
 *   como hora local de Ecuador y se almacenan en Supabase como ISO UTC equivalente.
 * - Timestamps de metadata (created_at, updated_at, sent_at, ultimo_contacto) se
 *   guardan en UTC puro (no necesitan estos helpers).
 * - Al renderizar fechas para el usuario se DEBE usar timeZone: 'America/Guayaquil'.
 */

export const ECUADOR_TZ = 'America/Guayaquil'
export const ECUADOR_OFFSET = '-05:00'

/**
 * Toma un string de fecha que viene de un <input datetime-local|date|time>
 * (ej: "2026-04-25T23:13" o "2026-04-25") y le agrega el offset de Ecuador
 * para que JavaScript la interprete correctamente como hora Ecuador (no UTC).
 *
 * Si el string ya tiene timezone (Z, +05:00, -05:00, etc.) se respeta.
 * Si es solo fecha (sin "T"), se asume mediodía Ecuador para evitar saltos al día anterior.
 */
export function toEcuadorISO(input: string): string {
  if (!input) return input
  const hasTimezone = /Z$|[+-]\d{2}:?\d{2}$/.test(input)
  if (hasTimezone) return new Date(input).toISOString()

  const hasTime = input.includes('T') || /\d{1,2}:\d{2}/.test(input)
  const normalized = hasTime ? input : `${input}T12:00:00`
  return new Date(`${normalized}${ECUADOR_OFFSET}`).toISOString()
}

/**
 * Formatea una fecha ISO para mostrarse al usuario en hora Ecuador.
 * Por defecto formato corto: "25/04/2026, 23:13".
 */
export function formatEcuador(
  isoOrDate: string | Date | null | undefined,
  options: Intl.DateTimeFormatOptions = {
    dateStyle: 'short',
    timeStyle: 'short',
  }
): string {
  if (!isoOrDate) return ''
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate
  if (isNaN(d.getTime())) return ''
  return d.toLocaleString('es-EC', { ...options, timeZone: ECUADOR_TZ })
}

/**
 * Solo fecha en Ecuador: "25/04/2026"
 */
export function formatEcuadorDate(isoOrDate: string | Date | null | undefined): string {
  return formatEcuador(isoOrDate, { dateStyle: 'short' })
}

/**
 * Solo hora en Ecuador: "23:13"
 */
export function formatEcuadorTime(isoOrDate: string | Date | null | undefined): string {
  return formatEcuador(isoOrDate, { timeStyle: 'short' })
}

/**
 * "Now" como ISO UTC. Útil para comparaciones (.lte/.gte) contra columnas timestamp
 * que estén bien guardadas en UTC. Ambos lados siempre en UTC.
 */
export function nowUTC(): string {
  return new Date().toISOString()
}
