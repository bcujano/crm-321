// Al arrancar el servidor (traído de montestechec, 2026-11): avisa en el registro si faltan variables sin las que el sistema no
// funciona. En 321 solo avisa (no detiene el arranque) para no tumbar producción por una variable opcional mal nombrada.
export const OBLIGATORIAS = ['NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'CRON_SECRET'] as const
export function faltantes(env: Record<string, string | undefined> = process.env): string[] {
  return OBLIGATORIAS.filter((k) => !(env[k] || '').trim())
}
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const f = faltantes()
  if (f.length) console.error(`[arranque] Faltan variables de entorno obligatorias: ${f.join(', ')}. Ver docs/08-mapa-del-sistema.`)
}

// Next llama a esto con cada error no controlado del servidor (rutas API, páginas, acciones).
export async function onRequestError(err: unknown, request: { path: string; method: string }) {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const { avisarError, resumirError } = await import('@/lib/errores')
  await avisarError(resumirError(err, request.path, request.method))
}
