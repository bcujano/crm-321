// Aviso de errores del servidor. Tres destinos, de más a menos inmediato:
//   1) campana del CRM + WhatsApp a dirección (sistema de notificaciones de siempre, nivel «importante»), con tope por hora;
//   2) ERROR_WEBHOOK_URL si existe (n8n, Slack, Discord…);
//   3) registro en consola (Vercel Logs).
// Nunca se envían cuerpos de peticiones ni claves: solo método, ruta (sin parámetros) y el mensaje recortado.

export type ErrorServidor = { mensaje: string; ruta: string; metodo: string; digest?: string }

export function resumirError(err: unknown, ruta: string, metodo: string): ErrorServidor {
  const e = err as { message?: string; digest?: string } | null
  return {
    mensaje: String(e?.message || err || 'error desconocido').slice(0, 300),
    ruta: String(ruta || '').split('?')[0].slice(0, 200),
    metodo: String(metodo || '').slice(0, 10),
    digest: e?.digest,
  }
}

const avisados = new Map<string, number>()
const ENTRE_AVISOS_MS = 10 * 60 * 1000

/** Evita inundar el aviso: el mismo error en la misma ruta se avisa una vez cada 10 minutos. */
export function debeAvisar(r: ErrorServidor, ahora = Date.now()) {
  const clave = `${r.metodo} ${r.ruta} ${r.mensaje}`
  const ultimo = avisados.get(clave)
  if (ultimo !== undefined && ahora - ultimo < ENTRE_AVISOS_MS) return false
  if (avisados.size > 500) avisados.clear()
  avisados.set(clave, ahora)
  return true
}

const WHATSAPP_POR_HORA = 5
const enviados: number[] = []

/** Tope de WhatsApp por hora: pasado el tope el aviso queda solo en la campana, para no inundar a dirección en una caída grande. */
export function cupoWhatsApp(ahora = Date.now()) {
  while (enviados.length && ahora - enviados[0] > 3600_000) enviados.shift()
  if (enviados.length >= WHATSAPP_POR_HORA) return false
  enviados.push(ahora)
  return true
}

/** Clave única por error y por hora: la tabla de notificaciones no repite avisos con la misma clave. */
export function claveDeAviso(r: ErrorServidor, ahora = new Date()) {
  const base = `${r.metodo} ${r.ruta} ${r.mensaje}`
  let h = 0
  for (let i = 0; i < base.length; i++) h = (h * 31 + base.charCodeAt(i)) | 0
  return `error:${ahora.toISOString().slice(0, 13)}:${(h >>> 0).toString(36)}`
}

async function avisarEnElCrm(r: ErrorServidor) {
  const { notificar } = await import('@/lib/notificar')
  await notificar({
    nivel: cupoWhatsApp() ? 'importante' : 'info',
    departamento: 'general',
    titulo: `Error del sistema: ${r.metodo} ${r.ruta}`,
    detalle: r.mensaje,
    clave: claveDeAviso(r),
  })
}

export async function avisarError(r: ErrorServidor) {
  console.error('[error-servidor]', JSON.stringify(r))
  if (!debeAvisar(r)) return
  try { await avisarEnElCrm(r) } catch (e) { console.error('[error-servidor] no se pudo avisar en el CRM', e) }
  const url = process.env.ERROR_WEBHOOK_URL
  if (!url) return
  try {
    await fetch(url, {
      method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(4000),
      body: JSON.stringify({ text: `⚠️ Error en ${r.metodo} ${r.ruta}: ${r.mensaje}`, ...r }),
    })
  } catch { /* el aviso nunca debe romper la respuesta */ }
}
