// Etiquetas de una pieza de contenido (Byron, 2026-10-30: «debo poder añadir etiqueta ads, orgánico y a qué cuenta pertenece el contenido»).
// Un solo lugar: el formulario de encargo, la tarjeta del reel y la API leen de aquí. Se guardan en parametros.etiquetas.
//   ads      = prueba orgánica de una oferta que puede pasar a anuncio de Meta; se publica apenas el estudio la termina (aprobación previa).
//   organico = contenido para la cuenta, sin intención de pauta; sigue la agenda normal (un reel por estilo al día).
export const ETIQUETAS_CONTENIDO = [
  { id: 'ads', nombre: 'Ads', clase: 'bg-violet-600 text-white border-violet-600' },
  { id: 'organico', nombre: 'Orgánico', clase: 'bg-emerald-600 text-white border-emerald-600' },
] as const

export type EtiquetaContenido = (typeof ETIQUETAS_CONTENIDO)[number]['id']

/** Solo etiquetas conocidas y una sola a la vez: una pieza es «ads» u «orgánico», no las dos. */
export function limpiarEtiquetas(x: unknown): EtiquetaContenido[] {
  const ids = ETIQUETAS_CONTENIDO.map((e) => e.id) as string[]
  const v = (Array.isArray(x) ? x : []).map((e) => String(e).toLowerCase().trim()).filter((e) => ids.includes(e)) as EtiquetaContenido[]
  return v.length ? [v[v.length - 1]] : []
}

/** Id de cuenta de Instagram o página de Facebook (solo dígitos). */
export const idCuentaValido = (x: unknown) => /^\d{8,25}$/.test(String(x || ''))
