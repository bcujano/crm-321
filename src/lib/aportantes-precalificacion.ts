// Precalificación automática de un terreno para la landing /aportantes. Entra la ficha pública del predio (la misma que arma la
// herramienta de consulta del CRM, `predioParaDemo`) y sale un veredicto con sus motivos, en palabras para el dueño:
//   califica     → pasa a reunión, videollamada o visita (el botón de agendar aparece);
//   revision     → el equipo lo mira a mano (faltan datos, no se pudo ubicar o uso especial): se registra y se le avisa;
//   (los riesgos del Municipio no cambian el veredicto: van a `notasEquipo`, solo para el CRM)
//   no_califica  → no pasa a reunión; se registra igual con el motivo.
// Regla C: solo cuentas sobre datos del catastro y de la zonificación; si falta un dato NUNCA se rechaza, pasa a revisión.
// Los umbrales viven en src/data/aportantes-requisitos.json (otra empresa cambia el archivo, no el código).
import requisitos from '@/data/aportantes-requisitos.json'
import type { PredioDemo } from '@/lib/pagina/predio-demo'

export type Veredicto = 'califica' | 'revision' | 'no_califica'
export interface Precalificacion {
  veredicto: Veredicto
  /** Cada motivo, escrito para el dueño. */
  motivos: string[]
  /** Lo que el equipo debe revisar y que NO cambia el veredicto (p. ej. riesgos del Municipio). Va a las notas del CRM, no al dueño. */
  notasEquipo: string[]
  /** Datos del predio que se muestran al dueño (nada de propietario ni avalúo). */
  ficha: { clave: string | null; parroquia: string | null; area_m2: number | null; zonificacion: string | null; uso: string | null; pisos: number | null; altura_m: number | null } | null
}
type Reglas = typeof requisitos.precalificacion
export const REGLAS: Reglas = requisitos.precalificacion

export function precalificar(predio: PredioDemo | null, reglas: Reglas = REGLAS): Precalificacion {
  if (!predio) {
    return { veredicto: 'revision', motivos: ['No pudimos ubicar tu terreno en el catastro de Quito. Un especialista lo revisa a mano con los datos que nos dejaste.'], notasEquipo: [], ficha: null }
  }
  const z = predio.zonificacion
  const ficha = { clave: predio.clave_catastral, parroquia: predio.parroquia, area_m2: predio.area_lote_m2, zonificacion: z.codigo, uso: z.uso_principal, pisos: z.pisos_maximos, altura_m: z.altura_maxima_m }
  const no: string[] = [], rev: string[] = [], si: string[] = [], equipo: string[] = []
  const area = predio.area_lote_m2
  if (area == null || area <= 0) rev.push('El catastro no trae el tamaño de tu lote: lo confirma el equipo.')
  else if (area < reglas.m2_minimo) no.push(`Tu lote mide ${Math.round(area)} m² y el mínimo para aportar es ${reglas.m2_minimo} m².`)
  else si.push(`Tu lote mide ${Math.round(area)} m², sobre el mínimo de ${reglas.m2_minimo} m².`)

  if (!z.codigo && z.pisos_maximos == null) rev.push('El Municipio no publica la zonificación de este punto: el equipo la revisa.')
  else if (z.pisos_maximos == null) rev.push('No encontramos cuántos pisos permite la normativa en tu lote: lo confirma el equipo.')
  else if (z.pisos_maximos < reglas.pisos_minimos) no.push(`La normativa permite ${z.pisos_maximos} piso${z.pisos_maximos === 1 ? '' : 's'} en tu lote y un proyecto de edificio necesita al menos ${reglas.pisos_minimos}.`)
  else si.push(`La normativa permite hasta ${z.pisos_maximos} pisos.`)

  const uso = `${z.clasificacion || ''} ${z.uso_principal || ''}`
  if (new RegExp(reglas.usos_sin_desarrollo, 'i').test(uso)) no.push('Es un suelo de protección: no admite desarrollo inmobiliario.')
  else if (new RegExp(reglas.usos_a_revisar, 'i').test(uso)) rev.push('Es suelo agrícola o rural: el equipo revisa si admite un proyecto.')

  // Byron, 2026-11-25: el riesgo municipal se anota para el equipo y el lote califica igual.
  if (predio.bloqueado.riesgos > 0) equipo.push(`El Municipio registra ${predio.bloqueado.riesgos} riesgo${predio.bloqueado.riesgos === 1 ? '' : 's'} en la zona: revisarlos antes de la reunión.`)

  if (no.length) return { veredicto: 'no_califica', motivos: no, notasEquipo: equipo, ficha }
  if (rev.length) return { veredicto: 'revision', motivos: rev, notasEquipo: equipo, ficha }
  return { veredicto: 'califica', motivos: si, notasEquipo: equipo, ficha }
}

const num = (v: string) => Number(v.replace(',', '.'))
const coordValida = (lat: number, lon: number) => Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180

/** «0°12'04.3"S 78°26'02.8"W» → decimales (con el signo por S/W). */
export function dmsACoordenadas(texto: string): { lat: number; lon: number } | null {
  const m = texto.match(/(\d{1,3})\s*°\s*(\d{1,2})\s*['′]\s*(\d{1,2}(?:[.,]\d+)?)\s*["″]?\s*([NSns])[\s,+]+(\d{1,3})\s*°\s*(\d{1,2})\s*['′]\s*(\d{1,2}(?:[.,]\d+)?)\s*["″]?\s*([EWOewo])/)
  if (!m) return null
  const lat = (Number(m[1]) + Number(m[2]) / 60 + num(m[3]) / 3600) * (/s/i.test(m[4]) ? -1 : 1)
  const lon = (Number(m[5]) + Number(m[6]) / 60 + num(m[7]) / 3600) * (/[wo]/i.test(m[8]) ? -1 : 1)
  return { lat: Number(lat.toFixed(6)), lon: Number(lon.toFixed(6)) }
}

/** Saca las coordenadas de un enlace de Google Maps ya completo. Prefiere el pin exacto (!3d…!4d…) sobre el centro de la vista (@lat,lon). */
export function coordenadasDeEnlace(enlace: string): { lat: number; lon: number } | null {
  let u = enlace.trim()
  try { u = decodeURIComponent(u) } catch { /* se usa tal cual */ }
  const dec = '(-?\\d{1,3}(?:\\.\\d+)?)'
  const pin = u.match(new RegExp(`!3d${dec}!4d${dec}`))
  if (pin) return { lat: Number(pin[1]), lon: Number(pin[2]) }
  const q = u.match(new RegExp(`[?&](?:q|ll|query|center|destination|daddr|saddr)=\\+?${dec}\\s*[,+ ]\\s*\\+?${dec}`))
  if (q) return { lat: Number(q[1]), lon: Number(q[2]) }
  const dms = dmsACoordenadas(u.replace(/\+/g, ' '))
  if (dms) return dms
  const ruta = u.match(new RegExp(`/(?:place|search|dir)/\\+?${dec}\\s*,\\s*\\+?${dec}`))
  if (ruta) return { lat: Number(ruta[1]), lon: Number(ruta[2]) }
  const vista = u.match(new RegExp(`@${dec},${dec}`))
  if (vista) return { lat: Number(vista[1]), lon: Number(vista[2]) }
  return null
}

const HOSTS_CORTOS = /^(maps\.app\.goo\.gl|goo\.gl|g\.co|share\.google|maps\.google\.[a-z.]+|www\.google\.[a-z.]+)$/i
/** Solo enlaces de Google (para no abrir cualquier dirección desde el servidor). */
export function esEnlaceDeGoogle(entrada: string): boolean {
  try { const u = new URL(entrada.trim()); return /^https?:$/.test(u.protocol) && HOSTS_CORTOS.test(u.hostname) } catch { return false }
}

/** Qué escribió el dueño: enlace de Google Maps (largo o corto), coordenadas «lat, lon» (decimales o grados), número de predio o clave (solo cifras) o una dirección.
 *  `abrir` sigue un enlace corto y devuelve la dirección final; en las pruebas se reemplaza. */
export async function parametrosDeBusqueda(entrada: string, abrir: (url: string) => Promise<string | null> = seguirEnlace): Promise<URLSearchParams | null> {
  const s = entrada.trim().slice(0, 600)
  if (!s) return null
  const p = new URLSearchParams()
  const poner = (c: { lat: number; lon: number } | null) => { if (c && coordValida(c.lat, c.lon)) { p.set('lat', String(c.lat)); p.set('lon', String(c.lon)); return true } return false }
  if (esEnlaceDeGoogle(s)) {
    if (poner(coordenadasDeEnlace(s))) return p
    const final = await abrir(s).catch(() => null)
    if (final && poner(coordenadasDeEnlace(final))) return p
    return null
  }
  const coords = s.match(/^\s*(-?\d+(?:[.,]\d+)?)\s*[,;]\s*(-?\d+(?:[.,]\d+)?)\s*$/)
  if (coords) { p.set('lat', coords[1].replace(',', '.')); p.set('lon', coords[2].replace(',', '.')); return p }
  if (poner(dmsACoordenadas(s))) return p
  if (/^[\d\s-]{5,}$/.test(s)) p.set('clave', s.replace(/\D/g, '').slice(0, 20))
  else p.set('direccion', s.slice(0, 160))
  return p
}

/** Abre un enlace corto de Google Maps (maps.app.goo.gl…) y devuelve la dirección a la que lleva. Máximo 4 saltos y 6 s; solo hosts de Google. */
export async function seguirEnlace(url: string): Promise<string | null> {
  let actual = url
  for (let i = 0; i < 4; i++) {
    if (!esEnlaceDeGoogle(actual)) {
      // La pantalla de consentimiento de Google guarda el destino en «continue».
      return actual
    }
    const r = await fetch(actual, { redirect: 'manual', signal: AbortSignal.timeout(6000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; 321-CRM)' } })
    const sig = r.headers.get('location')
    if (!sig) return r.status === 200 ? actual : null
    actual = new URL(sig, actual).toString()
    const cont = new URL(actual).searchParams.get('continue')
    if (cont) actual = cont
    if (coordenadasDeEnlace(actual)) return actual
  }
  return coordenadasDeEnlace(actual) ? actual : null
}
