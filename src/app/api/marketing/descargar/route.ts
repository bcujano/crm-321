// Respaldo de la descarga de piezas: si el navegador no puede pedir el archivo directo al almacenamiento (CORS), lo pide el servidor y lo
// entrega como adjunto. Solo acepta direcciones del almacenamiento de la empresa (R2 y Supabase): nunca una dirección cualquiera.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { direccionPermitida } from '@/lib/descarga-permitida'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const url = new URL(request.url).searchParams.get('url') || ''
  if (!direccionPermitida(url, process.env)) return NextResponse.json({ error: 'Esa dirección no es del almacenamiento de la empresa' }, { status: 400 })
  const res = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(55_000) }).catch(() => null)
  if (!res?.ok || !res.body) return NextResponse.json({ error: 'No se pudo bajar el archivo' }, { status: 502 })
  const nombre = decodeURIComponent(new URL(url).pathname.split('/').pop() || 'archivo').replace(/[^\w.\-]+/g, '_').slice(0, 80)
  return new Response(res.body, { headers: { 'Content-Type': res.headers.get('content-type') || 'application/octet-stream', 'Content-Disposition': `attachment; filename="${nombre}"`, 'Cache-Control': 'private, no-store' } })
}

export const maxDuration = 60
