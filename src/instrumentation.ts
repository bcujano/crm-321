// Next llama a esto con cada error no controlado del servidor (rutas API, páginas, acciones).
export async function onRequestError(err: unknown, request: { path: string; method: string }) {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const { avisarError, resumirError } = await import('@/lib/errores')
  await avisarError(resumirError(err, request.path, request.method))
}
