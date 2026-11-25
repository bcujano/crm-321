// Precalificación automática de un terreno para la landing /aportantes. Entra la ficha pública del predio (la misma que arma la
// herramienta de consulta del CRM, `predioParaDemo`) y sale un veredicto con sus motivos, en palabras para el dueño:
//   califica     → pasa a reunión, videollamada o visita (el botón de agendar aparece);
//   revision     → el equipo lo mira a mano (faltan datos, no se pudo ubicar, uso especial o riesgos): se registra y se le avisa;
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
  /** Datos del predio que se muestran al dueño (nada de propietario ni avalúo). */
  ficha: { clave: string | null; parroquia: string | null; area_m2: number | null; zonificacion: string | null; uso: string | null; pisos: number | null; altura_m: number | null } | null
}
type Reglas = typeof requisitos.precalificacion
export const REGLAS: Reglas = requisitos.precalificacion

export function precalificar(predio: PredioDemo | null, reglas: Reglas = REGLAS): Precalificacion {
  if (!predio) {
    return { veredicto: 'revision', motivos: ['No pudimos ubicar tu terreno en el catastro de Quito. Un especialista lo revisa a mano con los datos que nos dejaste.'], ficha: null }
  }
  const z = predio.zonificacion
  const ficha = { clave: predio.clave_catastral, parroquia: predio.parroquia, area_m2: predio.area_lote_m2, zonificacion: z.codigo, uso: z.uso_principal, pisos: z.pisos_maximos, altura_m: z.altura_maxima_m }
  const no: string[] = [], rev: string[] = [], si: string[] = []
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

  if (predio.bloqueado.riesgos > 0) rev.push('El Municipio registra riesgos en la zona: el equipo los revisa antes de agendar.')

  if (no.length) return { veredicto: 'no_califica', motivos: no, ficha }
  if (rev.length) return { veredicto: 'revision', motivos: rev, ficha }
  return { veredicto: 'califica', motivos: si, ficha }
}

/** Qué escribió el dueño: coordenadas «lat, lon», número de predio o clave (solo cifras) o una dirección. */
export function parametrosDeBusqueda(entrada: string): URLSearchParams | null {
  const s = entrada.trim().slice(0, 160)
  if (!s) return null
  const p = new URLSearchParams()
  const coords = s.match(/^\s*(-?\d+(?:[.,]\d+)?)\s*[,;]\s*(-?\d+(?:[.,]\d+)?)\s*$/)
  if (coords) { p.set('lat', coords[1].replace(',', '.')); p.set('lon', coords[2].replace(',', '.')) }
  else if (/^[\d\s-]{5,}$/.test(s)) p.set('clave', s.replace(/\D/g, '').slice(0, 20))
  else p.set('direccion', s)
  return p
}
