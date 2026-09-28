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

/** Las líneas que arma el sistema. Se reemplazan en cada actualización; lo demás es de una persona. */
export const CAMPOS_RESUMEN = ['Interés', 'Ubicación', 'Tamaño', 'Presupuesto', 'Terreno', 'Plazo', 'Llegó por'] as const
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

/** Notas finales: lo que escribió una persona, más el resumen al día. */
export function componerNotas(lead: Record<string, unknown>, notasActuales?: string | null) {
  const { humanas } = separarNotas(notasActuales)
  return [humanas, resumenLead(lead)].filter(Boolean).join('\n').trim() || null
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
