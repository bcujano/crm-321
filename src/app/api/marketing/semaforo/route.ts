// Semáforo de viralidad de los reels publicados (src/lib/semaforo-viral.ts): cada reel contra la mediana de los últimos 10 de su cuenta.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { semaforosCarruselDe, semaforosDe } from '@/lib/semaforo-viral'

export const maxDuration = 120
const cache = new Map<string, { t: number; v: Awaited<ReturnType<typeof semaforosDe>> }>()   // Instagram actualiza las métricas con retraso: 15 min basta

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'Inicia sesión' }, { status: 401 })
  const ids = String(request.nextUrl.searchParams.get('ids') || '').split(',').map((x) => x.trim()).filter((x) => /^\d{5,30}$/.test(x)).slice(0, 30)
  if (!ids.length) return NextResponse.json({ semaforos: {} })
  const carrusel = request.nextUrl.searchParams.get('tipo') === 'carrusel'   // carruseles: guardados, envíos y likes (2026-10-28)
  const clave = (carrusel ? 'c:' : '') + [...ids].sort().join(',')
  const c = cache.get(clave)
  if (c && Date.now() - c.t < 15 * 60e3) return NextResponse.json({ semaforos: c.v })
  const v = await (carrusel ? semaforosCarruselDe(ids) : semaforosDe(ids))
  for (const [id, s] of Object.entries(v)) if ('error' in s && /does not exist/.test(s.error)) v[id] = { error: 'Ya no está en Instagram (lo borraron o se archivó)' }
  cache.set(clave, { t: Date.now(), v })
  return NextResponse.json({ semaforos: v })
}
