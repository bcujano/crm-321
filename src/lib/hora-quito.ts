// Toda hora que ve un usuario va en hora de Quito (dirección general, 20-nov: «ponlo como control fijo, no solo como instrucción»).
// Dos capas, sin depender del modelo:
// 1. `aHoraQuito`: antes de que un agente lea el resultado de una herramienta, cada fecha-hora ISO (con zona) se convierte a hora de Quito.
// 2. `sinUTC`: si la respuesta final aún dice una hora «UTC/GMT/Z», se pasa a hora de Quito (UTC−5, Ecuador no cambia de horario).
const ZONA = 'America/Guayaquil'
const ISO = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/

/** «2026-11-20T14:00:00Z» → «2026-11-20 09:00 (hora de Quito)». Lo que no es fecha-hora con zona queda igual. */
export function fechaHoraQuito(iso: string): string {
  if (!ISO.test(iso.trim())) return iso
  const d = new Date(iso.trim())
  if (Number.isNaN(d.getTime())) return iso
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(d).map((x) => [x.type, x.value]))
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute} (hora de Quito)`
}

/** Recorre un resultado (objeto, lista o texto) y pasa toda fecha-hora ISO con zona a hora de Quito. */
export function aHoraQuito<T>(valor: T, profundidad = 0): T {
  if (profundidad > 12 || valor == null) return valor
  if (typeof valor === 'string') return fechaHoraQuito(valor) as unknown as T
  if (Array.isArray(valor)) return valor.map((v) => aHoraQuito(v, profundidad + 1)) as unknown as T
  if (typeof valor === 'object' && !(valor instanceof Date)) {
    return Object.fromEntries(Object.entries(valor as Record<string, unknown>).map(([k, v]) => [k, aHoraQuito(v, profundidad + 1)])) as T
  }
  if (valor instanceof Date) return fechaHoraQuito(valor.toISOString()) as unknown as T
  return valor
}

/** «14:00 UTC», «entre 14:00 y 15:05 UTC», «9:30 GMT» → hora de Quito (−5 h). */
export function sinUTC(texto: string): string {
  if (!/\b(UTC|GMT)\b/.test(texto)) return texto
  const menos5 = (h: string, m: string) => `${String((Number(h) + 19) % 24).padStart(2, '0')}:${m}`
  // Rango «entre 14:00 y 15:05 UTC» o «14:00–15:05 UTC»
  let t = texto.replace(/(\d{1,2}):(\d{2})(\s*(?:y|a|-|–|—)\s*)(\d{1,2}):(\d{2})\s*(?:h\s*)?\(?(?:UTC|GMT)\)?/g,
    (_x, h1, m1, sep, h2, m2) => `${menos5(h1, m1)}${sep}${menos5(h2, m2)} (hora de Quito)`)
  t = t.replace(/(\d{1,2}):(\d{2})\s*(?:h\s*)?\(?(?:UTC|GMT)\)?/g, (_x, h, m) => `${menos5(h, m)} (hora de Quito)`)
  return t.replace(/\s*\(?\b(?:UTC|GMT)\b\)?/g, ' (hora de Quito)').replace(/\(hora de Quito\)\s*\(hora de Quito\)/g, '(hora de Quito)')
}
