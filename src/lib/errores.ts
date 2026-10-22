// Aviso de errores del servidor sin depender de un servicio externo: si existe ERROR_WEBHOOK_URL (n8n, Slack, Discord…)
// se le manda un resumen; siempre queda el registro en consola (Vercel Logs). Nunca se envían cuerpos de peticiones ni claves.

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

export async function avisarError(r: ErrorServidor) {
  console.error('[error-servidor]', JSON.stringify(r))
  const url = process.env.ERROR_WEBHOOK_URL
  if (!url || !debeAvisar(r)) return
  try {
    await fetch(url, {
      method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(4000),
      body: JSON.stringify({ text: `⚠️ Error en ${r.metodo} ${r.ruta}: ${r.mensaje}`, ...r }),
    })
  } catch { /* el aviso nunca debe romper la respuesta */ }
}
