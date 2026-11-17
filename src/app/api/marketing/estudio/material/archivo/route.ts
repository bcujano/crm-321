// Banco de material propio: entrega un archivo procesado (foto, vista previa o video) leyéndolo de Google Drive.
// Byron, 2026-11-11: «banco de materiales no debe estar en supa cargado, debería jalar del drive». Supabase guarda solo la ficha.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { flujoPorNombre } from '@/lib/google-drive'
import { firmaMaterialValida } from '@/lib/material-firma'

export const maxDuration = 60

const TIPOS: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', mp4: 'video/mp4' }

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams
  const a = q.get('a') || ''
  // <img>/<video> no mandan la sesión: vale el enlace firmado que entregó la lista del banco; si no, la sesión de administrador.
  if (!firmaMaterialValida(a, q.get('v'), q.get('f'))) {
    const auth = await verifyAuth(request)
    if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  }
  const m = a.match(/^_procesado\/([\w.-]+\.(jpg|jpeg|png|webp|mp4))$/i)
  if (!m) return NextResponse.json({ error: 'Archivo no válido' }, { status: 400 })
  let r: Response | null
  try {
    r = await flujoPorNombre(m[1], request.headers.get('range'))
  } catch (e) {
    return NextResponse.json({ error: `Drive no respondió: ${(e as Error).message}` }, { status: 502 })
  }
  if (!r || !r.ok || !r.body) {
    return NextResponse.json({ error: 'Aún no está en Drive (se está sincronizando) o la carpeta «Material 321» no está compartida con la cuenta del CRM' }, { status: 404 })
  }
  const h = new Headers({ 'Content-Type': TIPOS[m[2].toLowerCase()], 'Cache-Control': 'private, max-age=31536000, immutable', 'Accept-Ranges': 'bytes' })
  for (const k of ['content-length', 'content-range']) {
    const v = r.headers.get(k)
    if (v) h.set(k, v)
  }
  return new Response(r.body, { status: r.status, headers: h })
}
