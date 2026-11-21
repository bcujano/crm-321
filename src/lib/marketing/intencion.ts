// Intención de cada pieza (dirección general 2026-11-20 noche, decisión de Byron: «quiero que sea obligatoria la palabra clave solo si el
// contenido amerita… palabras clave solo en piezas que regalan o entregan algo, todo debe tener intención planificada»).
// Ninguna pieza de fábrica se aprueba sin intención. La palabra clave va SOLO en «captar»; las otras cuatro no la llevan.
// El motor (postpro motor/agente.py CIERRES_INTENCION) escribe el cierre de cada una y lo guarda en parametros.cierre.

export const INTENCIONES = ['captar', 'conversar', 'guardar', 'compartir', 'seguir'] as const
export type Intencion = (typeof INTENCIONES)[number]

/** Para qué sirve, cómo cierra y con qué se mide cada intención (lo que ve el usuario). */
export const INTENCION_INFO: Record<Intencion, { nombre: string; para: string; cierre: string; mide: string }> = {
  captar: { nombre: 'Captar', para: 'conversación privada que termina en lead y venta', cierre: 'regala o entrega algo concreto y pide comentar su palabra clave («Comenta KIT y te lo mando»)', mide: 'comentarios con la palabra, privados enviados, leads y cobros' },
  conversar: { nombre: 'Conversar', para: 'que la gente opine y el algoritmo empuje la pieza (noticias, opinión)', cierre: 'una pregunta abierta: «¿Cómo te afecta?», «¿Tú qué harías?»', mide: 'comentarios' },
  guardar: { nombre: 'Guardar', para: 'contenido de referencia (plantas, medidas, guías)', cierre: '«Guárdalo para cuando diseñes tu casa»', mide: 'guardados' },
  compartir: { nombre: 'Compartir', para: 'llegar a gente nueva', cierre: '«Envíaselo a quien está por construir»', mide: 'compartidos' },
  seguir: { nombre: 'Seguir', para: 'audiencia propia (series, partes)', cierre: '«Sígueme para la parte 2»', mide: 'seguidores nuevos de la cuenta ese día' },
}

export const esIntencion = (x: unknown): x is Intencion => typeof x === 'string' && (INTENCIONES as readonly string[]).includes(x)

/** La intención guardada; una pieza vieja con palabra clave cuenta como «captar» (era la única que existía). */
export function intencionDe(par: { intencion?: unknown; palabra_clave?: unknown } | null | undefined, palabraTexto?: string | null): Intencion | null {
  if (esIntencion(par?.intencion)) return par!.intencion as Intencion
  return par?.palabra_clave || palabraTexto ? 'captar' : null
}

/** Motivo por el que una pieza NO se puede aprobar por su intención, o null si está bien. */
export function motivoIntencion(par: { intencion?: unknown; palabra_clave?: unknown } | null | undefined, palabraTexto?: string | null): string | null {
  const i = intencionDe(par, palabraTexto)
  const palabra = par?.palabra_clave || palabraTexto
  if (!i) return 'Esta pieza no tiene intención (Captar, Conversar, Guardar, Compartir o Seguir): rehazla con una; sin intención no sale.'
  if (i === 'captar' && !palabra) return 'Esta pieza es para Captar y no pide comentar ninguna palabra. Rehazla con su palabra clave en pantalla, en el cierre y en el texto.'
  if (i !== 'captar' && par?.palabra_clave) return `Esta pieza es para ${INTENCION_INFO[i].nombre}: no lleva palabra clave (solo las piezas que entregan algo la piden). Rehazla sin «${String(par.palabra_clave)}».`
  return null
}

/** Texto para el encargo de la pieza cuando la intención no es «captar» (reemplaza el bloque de la palabra clave). */
export const textoIntencion = (i: Intencion) =>
  `INTENCIÓN DE ESTA PIEZA: ${INTENCION_INFO[i].nombre.toUpperCase()} (sirve para ${INTENCION_INFO[i].para}). Cierra con ${INTENCION_INFO[i].cierre}. ` +
  'NO lleva palabra clave: no pidas comentar ninguna palabra, en pantalla ni en el texto (esto manda sobre cualquier regla de palabra clave de abajo).'
