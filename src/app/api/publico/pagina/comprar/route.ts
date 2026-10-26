// Compra suelta desde la página personal (informe del lote, visita presencial). Requiere el pase del registro.
import { NextRequest, NextResponse } from 'next/server'
import { limitar } from '@/lib/limite-peticiones'
import { visitanteDelPase } from '@/lib/pagina/acceso'
import { crearCompra, formasDisponibles, type Forma } from '@/lib/pagina/compras'

export async function GET() {
  return NextResponse.json({ formas: formasDisponibles() })
}

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'pagina-comprar', 8, 10 * 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  const v = await visitanteDelPase(b.pase)
  if (!v) return NextResponse.json({ error: 'Regístrate para comprar.', registro: true }, { status: 401 })
  const codigo = String(b.codigo || '').toUpperCase().slice(0, 40)
  const forma = String(b.forma || '') as Forma
  const d = (b.detalle && typeof b.detalle === 'object' ? b.detalle : {}) as Record<string, unknown>
  // Lista blanca del detalle: solo lo que identifica el predio.
  const detalle = codigo === 'INFORME_LOTE'
    ? { clave: String(d.clave || '').replace(/\D/g, '').slice(0, 20) || undefined, lat: Number.isFinite(Number(d.lat)) ? Number(d.lat) : undefined, lon: Number.isFinite(Number(d.lon)) ? Number(d.lon) : undefined }
    : {}
  if (codigo === 'INFORME_LOTE' && !detalle.clave && (detalle.lat == null || detalle.lon == null)) return NextResponse.json({ error: 'Primero consulta el predio.' }, { status: 400 })
  try {
    return NextResponse.json(await crearCompra(v, codigo, detalle, forma))
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo iniciar la compra.' }, { status: 400 })
  }
}
