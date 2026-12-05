// Cómo arranca la secuencia cuando se mueve una tarjeta del Pipeline, mirando el historial del lead (cuentas puras, sin IA).
//  · Le escribimos hace menos de 3 días  → nada sale antes de que pasen 3 días desde ese envío (no se repite el saludo).
//  · Sin contacto hace más de 30 días     → arranca con la plantilla de reactivación.
//  · Si no, la secuencia de la etapa arranca normal.
export type OpcionesSecuencia = { reactivar?: boolean; corrimientoDias?: number }

export function opcionesPorHistorial(h: { ultimoEnvio?: string | null; ultimoContacto?: string | null }, ahora = new Date()): OpcionesSecuencia {
  const dias = (iso?: string | null) => (iso ? (ahora.getTime() - new Date(iso).getTime()) / 86400e3 : Infinity)
  const desdeEnvio = dias(h.ultimoEnvio)
  if (desdeEnvio < 3) return { corrimientoDias: Math.max(1, Math.ceil(3 - desdeEnvio)) }
  if (h.ultimoContacto && dias(h.ultimoContacto) > 30) return { reactivar: true }
  return {}
}
