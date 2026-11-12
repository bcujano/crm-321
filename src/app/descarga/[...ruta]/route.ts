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
  // Primero Cloudflare R2 (2026-11-11: los archivos pesados salen de Supabase; clave R2 = <bucket>/<ruta>); si no está, Supabase
  const camino = `${bucket}/${ruta.split('/').map(encodeURIComponent).join('/')}`
  const r2 = (process.env.R2_PUBLIC_URL || '').replace(/\/$/, ''), sb = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '')
  const leer = (url: string) => fetch(url, { signal: AbortSignal.timeout(50000) }).then((x) => (x.ok && x.body ? x : null)).catch(() => null)
  const r = (r2 ? await leer(`${r2}/${camino}`) : null) || (sb ? await leer(`${sb}/storage/v1/object/public/${camino}`) : null)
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
