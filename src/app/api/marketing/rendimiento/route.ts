// Qué está funcionando (mejora continua, 2026-10-30): rendimiento por estilo y etiqueta y veredicto de los «Ads» (lib/marketing/rendimiento.ts).
// Leer todas las métricas tarda ~40 s: se guarda 30 min por empresa; «refrescar=1» lo recalcula.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { calcularRendimiento, type Rendimiento } from '@/lib/marketing/rendimiento'

export const maxDuration = 120
const cache = new Map<string, { t: number; v: Rendimiento }>()

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'Inicia sesión' }, { status: 401 })
  const clave = String((auth.agent as { empresa_id?: string }).empresa_id || 'empresa')
  const c = cache.get(clave)
  if (c && Date.now() - c.t < 30 * 60e3 && request.nextUrl.searchParams.get('refrescar') !== '1') return NextResponse.json(c.v)
  try {
    const db = await clienteDe(auth)
    const v = await calcularRendimiento(db)
    cache.set(clave, { t: Date.now(), v })
    // El orden de los estilos queda guardado para el plan del mes (rota según lo que rinde sin volver a leer Instagram)
    await db.from('estudio_estado').upsert({ clave: 'ranking_estilos', valor: { ...v.ranking, calculado: v.calculado }, updated_at: new Date().toISOString() }, { onConflict: 'clave' }).then(() => undefined, () => undefined)
    return NextResponse.json(v)
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
