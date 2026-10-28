// Compra suelta desde la página personal (informe del lote, visita y los productos con formulario). Requiere el pase del registro.
// accion «revisar»: confirma que el pedido se puede entregar y devuelve el precio, sin cobrar nada.
import { NextRequest, NextResponse } from 'next/server'
import { limitar } from '@/lib/limite-peticiones'
import { visitanteDelPase } from '@/lib/pagina/acceso'
import { crearCompra, formasDisponibles, revisarPedido, type Forma } from '@/lib/pagina/compras'
import { PRODUCTOS } from '@/lib/pagina/pedidos'
import { limpiarDetalle } from '@/lib/pagina/pedidos-servidor'
import { AGENDABLES } from '@/lib/pagina/agenda'

export async function GET(request: NextRequest) {
  // Lo que se agenda solo se paga con tarjeta (PayPhone o PayPal): la transferencia necesita que alguien la confirme a mano.
  const codigo = String(request.nextUrl.searchParams.get('codigo') || '').toUpperCase()
  const formas = formasDisponibles()
  return NextResponse.json({ formas: AGENDABLES[codigo] && formas.some((f) => f !== 'transferencia') ? formas.filter((f) => f !== 'transferencia') : formas })
}

export const maxDuration = 120

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'pagina-comprar', 20, 10 * 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  const v = await visitanteDelPase(b.pase)
  if (!v) return NextResponse.json({ error: 'Regístrate para comprar.', registro: true }, { status: 401 })
  const codigo = String(b.codigo || '').toUpperCase().slice(0, 40)
  const forma = String(b.forma || '') as Forma
  const d = (b.detalle && typeof b.detalle === 'object' ? b.detalle : {}) as Record<string, unknown>
  // Lista blanca del detalle: solo lo que identifica el predio.
  const detalle: Record<string, unknown> = codigo === 'INFORME_LOTE'
    ? { clave: String(d.clave || '').replace(/\D/g, '').slice(0, 20) || undefined, lat: Number.isFinite(Number(d.lat)) ? Number(d.lat) : undefined, lon: Number.isFinite(Number(d.lon)) ? Number(d.lon) : undefined }
    : PRODUCTOS[codigo] ? limpiarDetalle(codigo, d) : {}
  if (codigo === 'INFORME_LOTE' && !detalle.clave && (detalle.lat == null || detalle.lon == null)) return NextResponse.json({ error: 'Primero consulta el predio.' }, { status: 400 })
  try {
    if (b.accion === 'revisar') {
      const r = await revisarPedido(v, codigo, detalle)
      return NextResponse.json({ precio: r.precio, resumen: r.resumen })
    }
    return NextResponse.json(await crearCompra(v, codigo, detalle, forma))
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo iniciar la compra.' }, { status: 400 })
  }
}
