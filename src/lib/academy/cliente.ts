// Llamadas del navegador a la API de Academy (con la sesión del usuario).
import { getAuthHeaders } from '@/lib/auth-context'

export async function acaFetch<T = unknown>(url: string, opciones: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(url, {
    method: opciones.method || (opciones.body !== undefined ? 'POST' : 'GET'),
    headers: { ...(await getAuthHeaders()), ...(opciones.body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
    body: opciones.body !== undefined ? JSON.stringify(opciones.body) : undefined,
  })
  const j = await res.json().catch(() => ({}))
  if (!res.ok) { const e = new Error(j.error || `Error ${res.status}`) as Error & { faltan?: string[] }; e.faltan = j.faltan; throw e }
  return j as T
}

export const fechaCorta = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString('es-EC', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Guayaquil' }) : '—'
export const fechaHora = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('es-EC', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Guayaquil' }) : '—'

/** Convierte un ISO a lo que entiende <input type="datetime-local"> (hora de Ecuador) y de vuelta. */
export const aLocal = (iso: string | null | undefined) => {
  if (!iso) return ''
  const d = new Date(new Date(iso).getTime() - 5 * 3600000)
  return d.toISOString().slice(0, 16)
}
export const deLocal = (v: string) => (v ? new Date(v + ':00-05:00').toISOString() : null)
