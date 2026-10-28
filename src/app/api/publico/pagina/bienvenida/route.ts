// Regalo de bienvenida de la página personal (doc 35 §16): el informe del predio gratis, una sola vez por persona.
// accion «estado»: si todavía lo puede pedir. accion «reclamar»: lo genera y lo entrega (queda en «Mis compras»). Requiere el pase.
import { NextRequest, NextResponse } from 'next/server'
import { limitar } from '@/lib/limite-peticiones'
import { visitanteDelPase } from '@/lib/pagina/acceso'
import { bienvenidaUsada, reclamarBienvenida } from '@/lib/pagina/compras'

export const maxDuration = 120

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'pagina-bienvenida', 10, 10 * 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  const v = await visitanteDelPase(b.pase)
  if (!v) return NextResponse.json({ disponible: true, registro: true })
  if (b.accion === 'estado') return NextResponse.json({ disponible: !(await bienvenidaUsada(v)) })
  const d = (b.detalle && typeof b.detalle === 'object' ? b.detalle : {}) as Record<string, unknown>
  const detalle = { clave: String(d.clave || '').replace(/\D/g, '').slice(0, 20) || undefined, lat: Number.isFinite(Number(d.lat)) ? Number(d.lat) : undefined, lon: Number.isFinite(Number(d.lon)) ? Number(d.lon) : undefined }
  if (!detalle.clave && (detalle.lat == null || detalle.lon == null)) return NextResponse.json({ error: 'Primero consulta tu lote.' }, { status: 400 })
  try {
    const c = await reclamarBienvenida(v, detalle)
    return NextResponse.json({ ok: true, compra: c?.id, estado: c?.estado })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo entregar tu regalo.' }, { status: 400 })
  }
}
