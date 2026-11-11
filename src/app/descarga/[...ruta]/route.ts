// Descarga de regalos desde nuestro dominio (Byron, 2026-11-11): la persona nunca ve la dirección del proveedor de almacenamiento.
// Solo archivos públicos de las carpetas permitidas (lib/enlace-propio.ts); el archivo se pasa tal cual, sin guardarlo aquí.
import { NextRequest, NextResponse } from 'next/server'
import { DESCARGAS_PERMITIDAS } from '@/lib/enlace-propio'

export const maxDuration = 60

export async function GET(_req: NextRequest, ctx: { params: Promise<{ ruta: string[] }> }) {
  const [bucket, ...resto] = (await ctx.params).ruta || []
  const ruta = resto.map((s) => decodeURIComponent(s)).join('/')
  const ok = !!bucket && !!ruta && !ruta.includes('..') && DESCARGAS_PERMITIDAS.some((d) => d.bucket === bucket && d.prefijos.some((p) => ruta.startsWith(p)))
  if (!ok) return new NextResponse('No encontrado', { status: 404 })
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '')
  const r = await fetch(`${base}/storage/v1/object/public/${bucket}/${ruta.split('/').map(encodeURIComponent).join('/')}`, { signal: AbortSignal.timeout(50000) }).catch(() => null)
  if (!r || !r.ok || !r.body) return new NextResponse('No encontrado', { status: 404 })
  const nombre = ruta.split('/').pop() || 'archivo'
  const tipo = r.headers.get('content-type') || 'application/octet-stream'
  // PDF e imágenes se abren en el navegador; lo demás (zip, xlsx…) se descarga con su nombre
  const enLinea = /^(application\/pdf|image\/)/.test(tipo)
  return new NextResponse(r.body, { headers: {
    'Content-Type': tipo,
    ...(r.headers.get('content-length') ? { 'Content-Length': r.headers.get('content-length')! } : {}),
    'Content-Disposition': `${enLinea ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(nombre)}`,
    'Cache-Control': 'public, max-age=3600',
  } })
}
