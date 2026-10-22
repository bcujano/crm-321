import { avisarError, resumirError } from '@/lib/errores'

// Next llama a esto con cada error no controlado del servidor (rutas API, páginas, acciones).
export async function onRequestError(err: unknown, request: { path: string; method: string }) {
  await avisarError(resumirError(err, request.path, request.method))
}
