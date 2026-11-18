// Medición de la página personal (doc 35 §14): utilidades puras que comparten el servidor, el panel y las pruebas.

/** Dispositivo, navegador y sistema a partir del user agent (sin librerías: lo justo para el panel). */
export function leerAgente(ua: string): { dispositivo: string; navegador: string; sistema: string } {
  const u = ua || ''
  const tablet = /iPad|Tablet|PlayBook|Silk|Android(?!.*Mobile)/i.test(u)
  const movil = !tablet && /Mobi|iPhone|iPod|Android.*Mobile|Windows Phone/i.test(u)
  const navegador = /Edg\//.test(u) ? 'Edge' : /OPR\/|Opera/.test(u) ? 'Opera' : /SamsungBrowser/.test(u) ? 'Samsung'
    : /FBAN|FBAV|FB_IAB/.test(u) ? 'Facebook' : /Instagram/.test(u) ? 'Instagram' : /TikTok|musical_ly|BytedanceWebview/i.test(u) ? 'TikTok'
    : /LinkedInApp/.test(u) ? 'LinkedIn' : /CriOS|Chrome\//.test(u) ? 'Chrome' : /FxiOS|Firefox\//.test(u) ? 'Firefox' : /Safari\//.test(u) ? 'Safari' : 'Otro'
  const sistema = /iPhone|iPad|iPod/.test(u) ? 'iOS' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac OS X|Macintosh/.test(u) ? 'macOS' : /Linux/.test(u) ? 'Linux' : 'Otro'
  return { dispositivo: tablet ? 'tablet' : movil ? 'celular' : 'escritorio', navegador, sistema }
}

/** Ciudad que manda Vercel en la cabecera (viene codificada: «Quito», «San%20Rafael»). */
export const ciudadDe = (v: string | null) => { try { return v ? decodeURIComponent(v).slice(0, 80) : null } catch { return v?.slice(0, 80) || null } }

export interface EventoSesion { s: number; e: string; d?: string }

/** Lo que llega del navegador, limpio: eventos conocidos, detalle corto, máximo 40 por latido. */
const EVENTOS = new Set(['seccion', 'clic', 'clic_whatsapp', 'clic_registro', 'registro', 'clic_link', 'clic_academy', 'clic_regalo', 'lo_quiero', 'pedido', 'compra', 'idioma', 'menu', 'producto', 'salida', 'regalo', 'descarga_cotizacion'])
export function limpiarEventos(v: unknown): EventoSesion[] {
  if (!Array.isArray(v)) return []
  return v.slice(0, 40).map((x) => ({ s: Math.max(0, Math.min(86400, Math.round(Number(x?.s) || 0))), e: String(x?.e || ''), d: x?.d == null ? undefined : String(x.d).slice(0, 80) }))
    .filter((x) => EVENTOS.has(x.e))
}

/** Conversiones que salen de los eventos (lo que dejó plata o un contacto). */
export function conversiones(ev: EventoSesion[]): string[] {
  const c = new Set<string>()
  for (const x of ev) {
    if (x.e === 'registro') c.add('registro')
    if (x.e === 'clic_whatsapp') c.add('whatsapp')
    if (x.e === 'pedido') c.add('pedido')
    if (x.e === 'compra') c.add('compra')
  }
  return [...c]
}
