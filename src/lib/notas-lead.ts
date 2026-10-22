// Notas del lead = resumen corto. La conversación vive en Actividad.
//
// Byron, 2026-09-27: «quiero que notas sean notas super resumidas como anota el creator los leads de IA.
// Limpia las secciones notas que tengan copia de las conversaciones del iAgente y lead».
// Hasta ese día cada mensaje de WhatsApp se guardaba DOS veces: como actividad y pegado al final de las
// notas. Ahora:
//   · Actividad = el historial completo (mensajes, seguimientos, llamadas).
//   · Notas = líneas «Campo: valor», como las del creator, rearmadas con los datos del lead, más lo que
//     haya escrito una persona (eso nunca se toca).

/** Una entrada automática: «[2026-05-10 14:22] Cliente: …» o «[04/03 17:05] Seguimiento: …». */
const ENTRADA_AUTO = /\[[0-9/: -]{5,16}\]\s*(Cliente|Seguimiento):[\s\S]*?(?=\n\[[0-9/: -]{5,16}\]\s*(?:Cliente|Seguimiento):|$)/g

/** Las líneas que arma el sistema. Desde el 2026-10-22 solo se agregan; nunca se reemplazan ni se borran. */
export const CAMPOS_RESUMEN = ['Nombre', 'Interés', 'Ubicación', 'Tamaño', 'Presupuesto', 'Terreno', 'Plazo', 'Llegó por'] as const
const LINEA_RESUMEN = new RegExp(`^(${CAMPOS_RESUMEN.join('|')}):`, 'i')

/** Separa lo que escribió una persona de la conversación que se copiaba automáticamente. */
export function separarNotas(notas?: string | null) {
  const texto = String(notas || '')
  const conversacion = (texto.match(ENTRADA_AUTO) || []).map((x) => x.trim()).join('\n')
  const humanas = texto.replace(ENTRADA_AUTO, '')
    .split('\n').map((l) => l.trimEnd())
    .filter((l) => l.trim() && !LINEA_RESUMEN.test(l.trim()))
    .join('\n').trim()
  return { humanas, conversacion }
}

const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')

/** El resumen al estilo creator, solo con los datos que existen. Ninguno se inventa. */
export function resumenLead(l: Record<string, unknown>) {
  const lineas: string[] = []
  const interes = String(l.servicio_detalle || l.tipo_proyecto || '').replace(/^=/, '').trim()
  // «#ERROR!» y similares llegan de fórmulas rotas de la hoja de Google: no son un dato.
  if (interes && interes !== 'construccion_convencional' && !/^#[A-Z]/.test(interes)) lineas.push(`Interés: ${interes.slice(0, 120)}`)
  if (l.ubicacion_proyecto) lineas.push(`Ubicación: ${String(l.ubicacion_proyecto).slice(0, 80)}`)
  if (Number(l.metros_cuadrados) > 0) lineas.push(`Tamaño: ${Number(l.metros_cuadrados)} m²`)
  if (Number(l.presupuesto_estimado) > 0) lineas.push(`Presupuesto: ${usd(Number(l.presupuesto_estimado))}`)
  // Solo el «sí»: el campo vale «no» por defecto, así que un «no» no prueba que el cliente lo dijera.
  if (l.tiene_terreno === true) lineas.push('Terreno: sí tiene')
  const vinoDeAnuncio = (l.clasificacion as { vino_de_anuncio?: boolean } | null)?.vino_de_anuncio
  if (vinoDeAnuncio) lineas.push('Llegó por: anuncio de Meta')
  return lineas.join('\n')
}

const SUFIJO = /\s*\(actualizado [0-9/]+\)\s*$/
const campoDe = (l: string) => l.split(':')[0].trim().toLowerCase()
const valorDe = (l: string) => l.slice(l.indexOf(':') + 1).replace(SUFIJO, '').trim().toLowerCase()

/**
 * La ficha del lead (2026-10-22, Byron: «nunca se reescribe ni se quita información, se agrega»).
 * Lo que ya está escrito NO se toca: solo se agregan líneas «Campo: valor» nuevas. Si un dato cambió, se agrega la línea nueva
 * con «(actualizado dd/mm)» y la anterior queda como historia. Lo único que sale es la conversación copiada, que ya vive en Actividad.
 */
export function componerNotas(lead: Record<string, unknown>, notasActuales?: string | null, hoy = new Date()) {
  const actuales = String(notasActuales || '').replace(ENTRADA_AUTO, '').split('\n').map((l) => l.trimEnd()).filter((l) => l.trim())
  const ultimo = new Map<string, string>()   // último valor escrito de cada campo
  for (const l of actuales) if (LINEA_RESUMEN.test(l.trim())) ultimo.set(campoDe(l), valorDe(l))
  const dia = hoy.toLocaleDateString('es-EC', { day: '2-digit', month: '2-digit', timeZone: 'America/Guayaquil' })
  const nuevas: string[] = []
  const lineas = resumenLead(lead).split('\n').filter(Boolean)
  for (const l of lineas) {
    const previo = ultimo.get(campoDe(l))
    if (previo === valorDe(l)) continue
    nuevas.push(previo === undefined ? l : `${l} (actualizado ${dia})`)
    ultimo.set(campoDe(l), valorDe(l))
  }
  return [...actuales, ...nuevas].join('\n').trim() || null
}

/** «-> Arqui: {"respuesta_lead": "…", …}» → solo el texto que leyó el cliente. */
export function limpiarActividad(descripcion: string) {
  return descripcion.replace(/(->\s*Arqui:\s*)(\{[\s\S]*)$/, (_m, pre: string, json: string) => {
    try { return pre + (JSON.parse(json).respuesta_lead || json) } catch { /* viene cortado */ }
    const m = json.match(/"respuesta_lead"\s*:\s*"((?:[^"\\]|\\.)*)"?/)
    return pre + (m ? m[1].replace(/\\n/g, ' ').replace(/\\"/g, '"') : json)
  })
}

/** Para mostrar una actividad: limpia cada mensaje del agente aunque vengan varios en un mismo texto. */
export function textoActividad(descripcion?: string | null) {
  return String(descripcion || '')
    .split(/\n(?=\[[0-9/: -]{5,16}\]\s*(?:Cliente|Seguimiento):)/)
    .map(limpiarActividad)
    .join('\n')
}
