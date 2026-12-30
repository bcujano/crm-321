// Compra suelta desde la página personal (informe del predio, visita y los productos con formulario). Requiere el pase del registro.
// accion «revisar»: confirma que el pedido se puede entregar y devuelve el precio, sin cobrar nada.
import { NextRequest, NextResponse } from 'next/server'
import { limitar } from '@/lib/limite-peticiones'
import { visitanteDelPase } from '@/lib/pagina/acceso'
import { crearCompra, formasDisponibles, revisarPedido, type Forma } from '@/lib/pagina/compras'
import { PRODUCTOS } from '@/lib/pagina/pedidos'
import { limpiarDetalle } from '@/lib/pagina/pedidos-servidor'
import { PAQUETE } from '@/lib/pagina/diagnostico'
import { esMercadoUsa } from '@/lib/pagina/precio-pais'

export async function GET() {
  // Todo se puede pagar por transferencia: con el aviso del banco se confirma sola (doc 35 §20), sin él la confirma Byron.
  return NextResponse.json({ formas: formasDisponibles() })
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
    : PRODUCTOS[codigo] ? limpiarDetalle(codigo, d)
    // El anticipo de un paquete del diagnóstico: solo cuál; el precio se calcula en el servidor (doc 35 §21).
    : codigo === PAQUETE ? { nivel: String(d.nivel || '').slice(0, 20) } : {}
  if (codigo === 'INFORME_LOTE' && !detalle.clave && (detalle.lat == null || detalle.lon == null)) return NextResponse.json({ error: 'Primero consulta el predio.' }, { status: 400 })
  // El precio de EE. UU. es el de la página de reels (la única que lo muestra).
  const usa = (b.origen === 'reels' || codigo.startsWith('REELS_')) && esMercadoUsa(request.headers)
  try {
    if (b.accion === 'revisar') {
      const r = await revisarPedido(v, codigo, detalle, usa)
      return NextResponse.json({ precio: r.precio, resumen: r.resumen })
    }
    // Datos para unir el pago con el anuncio (API de Conversiones de Meta).
    const m = (b.meta && typeof b.meta === 'object' ? b.meta : {}) as Record<string, unknown>
    const meta = { fbp: String(m.fbp || '').slice(0, 120), fbc: String(m.fbc || '').slice(0, 250), ip: (request.headers.get('x-forwarded-for') || '').split(',')[0].trim(),
      ua: (request.headers.get('user-agent') || '').slice(0, 300), ic: String(b.event_id || '').slice(0, 80) }
    return NextResponse.json(await crearCompra(v, codigo, detalle, forma, b.origen === 'reels', usa, meta))
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo iniciar la compra.' }, { status: 400 })
  }
}
