import { NextRequest, NextResponse } from 'next/server'

// Límite de frecuencia por IP para rutas públicas. Vive en memoria de cada instancia: frena ráfagas y bots simples,
// no es una garantía exacta (en serverless cada instancia lleva su cuenta). Para un tope duro, moverlo a la base o a un KV.
const cubetas = new Map<string, number[]>()
const MAX_CLAVES = 5000

export function ipDe(request: NextRequest) {
  return request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'desconocida'
}

/** true si todavía puede pasar; false si ya agotó su cupo en la ventana. */
export function permitir(clave: string, max: number, ventanaMs: number) {
  const ahora = Date.now()
  const recientes = (cubetas.get(clave) || []).filter((t) => ahora - t < ventanaMs)
  if (recientes.length >= max) { cubetas.set(clave, recientes); return false }
  if (cubetas.size >= MAX_CLAVES) cubetas.clear()
  cubetas.set(clave, [...recientes, ahora])
  return true
}

/** Devuelve la respuesta 429 si se pasó del límite, o null si puede seguir. */
export function limitar(request: NextRequest, ruta: string, max: number, ventanaMs = 60_000) {
  if (permitir(`${ruta}|${ipDe(request)}`, max, ventanaMs)) return null
  return NextResponse.json({ error: 'Demasiadas solicitudes. Intenta en unos minutos.' }, { status: 429, headers: { 'Retry-After': String(Math.ceil(ventanaMs / 1000)) } })
}
