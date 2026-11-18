// Plazo de inicio del lead: cuándo quiere empezar la obra (COMERCIAL con orden de Byron, 2026-11-10: «arregla punto débil crm»).
// Una sola función para todo el sistema: la ficha lo guarda (sql/107), el webhook de n8n lo manda (datos_lead.timeline del agente),
// el supervisor lo anota si el cliente lo escribe, y la reserva de Black Friday lo lee de la ficha.
// Reglas fijas, sin IA. Si las palabras no dicen un plazo claro, no se inventa: queda «sin dato».

const MESES_NOMBRE = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const NUMERO: Record<string, number> = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 }
const N = `(\\d+|${Object.keys(NUMERO).join('|')})`
const UNIDAD = '(semanas?|mes(?:es)?|anos?)'
const DIA_MS = 86400e3
const MES_MS = 30.44 * DIA_MS

const limpio = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
const cantidad = (n: string) => Number(n) || NUMERO[n] || 1
const enMeses = (k: number, u: string) => (u.startsWith('semana') ? k / 4 : u.startsWith('mes') ? k : k * 12)
const fechaEc = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
const mesYAnio = (d: Date) => { const [a, m] = fechaEc(d).split('-').map(Number); return { anio: a, mes: m - 1 } }

/** Meses hasta un mes con nombre (y año, si lo dice). Si el mes ya pasó este año, es el del año que viene. */
function hastaMes(mes: number, anio: number | null, ahora: Date) {
  const hoy = mesYAnio(ahora)
  if (anio) return Math.max(0, (anio - hoy.anio) * 12 + mes - hoy.mes)
  return (mes - hoy.mes + 12) % 12
}

/**
 * En cuántos meses quiere empezar, según sus mensajes (del más nuevo al más viejo; vale el primero que lo diga). null: no lo dijo.
 * Para conversación libre: exige la forma completa («en 2 meses», «para enero») y así no confunde «hace 2 meses» ni «enero» suelto.
 */
export function mesesHastaInicio(textos: string[], ahora = new Date()): number | null {
  for (const crudo of textos) {
    const t = limpio(crudo || '')
    if (/\b(de inmediato|inmediatamente|ahora mismo|lo antes posible|cuanto antes|lo mas pronto|este mes|ya mismo|urgente)\b/.test(t)) return 0
    const n = new RegExp(String.raw`\ben\s+${N}\s+${UNIDAD}\b`).exec(t)
    if (n) return enMeses(cantidad(n[1]), n[2])
    if (/\b(el\s+)?(proximo|siguiente)\s+mes\b|\bel\s+otro\s+mes\b/.test(t)) return 1
    if (/\b(el\s+)?(proximo|siguiente)\s+ano\b|\bel\s+ano\s+que\s+viene\b|\bel\s+otro\s+ano\b/.test(t)) return 12
    const m = new RegExp(String.raw`\b(en|para|desde|a partir de|hasta|antes de|a inicios de|a finales de|a mediados de)\s+(${MESES_NOMBRE.join('|')})(?:\s+(?:de\s+|del\s+)?(20\d\d))?\b`).exec(t)
    if (m) return hastaMes(MESES_NOMBRE.indexOf(m[2]), m[3] ? Number(m[3]) : null, ahora)
  }
  return null
}

/**
 * Meses hasta el inicio a partir del plazo que anotó el agente (datos_lead.timeline): viene corto y suelto («3 meses», «inmediato»,
 * «enero 2027», «1-3 meses»). Un rango toma el extremo largo (no se da por listo a quien quizá tarda más). null: no hay plazo claro.
 */
export function mesesDePlazo(plazo: string | null | undefined, ahora = new Date()): number | null {
  const t = limpio(String(plazo ?? ''))
  if (!t || /\b(no sabe|no se|sin fecha|indefinid|no defin|por definir|no tiene|ninguno|null|n\/a)\b/.test(t)) return null
  const libre = mesesHastaInicio([t], ahora)
  if (libre !== null) return libre
  if (/^(ya|ahora|hoy|inmediat\w*|urgente|enseguida|pronto ya)\b/.test(t)) return 0
  const menos = new RegExp(String.raw`\bmenos de\s+${N}\s+${UNIDAD}\b`).exec(t)
  if (menos) return Math.max(0, enMeses(cantidad(menos[1]), menos[2]) - 0.5)
  const rango = new RegExp(String.raw`\b${N}\s*(?:-|a|o)\s*${N}\s+${UNIDAD}\b`).exec(t)
  if (rango) return enMeses(Math.max(cantidad(rango[1]), cantidad(rango[2])), rango[3])
  const suelto = new RegExp(String.raw`\b${N}\s+${UNIDAD}\b`).exec(t)
  if (suelto) return enMeses(cantidad(suelto[1]), suelto[2])
  const mes = new RegExp(String.raw`\b(${MESES_NOMBRE.join('|')})\b(?:\s+(?:de\s+|del\s+)?(20\d\d))?`).exec(t)
  if (mes) return hastaMes(MESES_NOMBRE.indexOf(mes[1]), mes[2] ? Number(mes[2]) : null, ahora)
  const anio = /\b(20\d\d)\b/.exec(t)
  if (anio) { const hoy = mesYAnio(ahora); const a = Number(anio[1]); return a > hoy.anio ? (a - hoy.anio) * 12 - hoy.mes : a === hoy.anio ? 0 : null }
  return null
}

/** Fecha estimada de inicio (AAAA-MM-DD, Ecuador) que sale del plazo dicho hoy. null si el plazo no es claro. */
export function inicioEstimado(plazo: string | null | undefined, ahora = new Date()): string | null {
  const m = mesesDePlazo(plazo, ahora)
  return m === null ? null : fechaEc(new Date(ahora.getTime() + m * MES_MS))
}

/** Meses que faltan desde hoy hasta la fecha estimada de la ficha (0 si ya llegó). null sin fecha. */
export function mesesHastaFecha(fecha: string | null | undefined, ahora = new Date()): number | null {
  if (!fecha || !/^\d{4}-\d{2}-\d{2}/.test(fecha)) return null
  const d = Date.parse(`${fecha.slice(0, 10)}T12:00:00-05:00`)
  if (!Number.isFinite(d)) return null
  return Math.max(0, Math.round(((d - ahora.getTime()) / MES_MS) * 10) / 10)
}

/** Texto corto para la ficha: «en ~2 meses (ene 2027)», «ya», o null. */
export function plazoTexto(fecha: string | null | undefined, ahora = new Date()): string | null {
  const m = mesesHastaFecha(fecha, ahora)
  if (m === null || !fecha) return null
  const etiqueta = new Intl.DateTimeFormat('es-EC', { month: 'short', year: 'numeric', timeZone: 'America/Guayaquil' }).format(new Date(`${fecha.slice(0, 10)}T12:00:00-05:00`)).replace('.', '')
  return m < 0.5 ? `ya (${etiqueta})` : `en ~${Math.round(m)} ${Math.round(m) === 1 ? 'mes' : 'meses'} (${etiqueta})`
}
