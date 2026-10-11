// Webhook de Hotmart: avisa cada vez que cambia una compra. Se valida con el «hottok» (variable HOTMART_HOTTOK). Al recibir un aviso de un producto vinculado,
// se vuelve a contar el mes en curso de esa publicación (idempotente: no importa el orden ni si el aviso llega repetido).
import { NextRequest, NextResponse } from 'next/server'
import { hotmartConfigurado } from '@/lib/ebook/hotmart'
import { detectarYEmparejar } from '@/lib/ebook/hotmart-match'
import { leerVinculos, mesesAtras, sincronizarPublicacion } from '@/lib/ebook/hotmart-sync'

export const maxDuration = 60

export async function POST(request: NextRequest) {
  const esperado = process.env.HOTMART_HOTTOK
  if (!esperado) return NextResponse.json({ error: 'Webhook sin configurar' }, { status: 503 })
  const body = await request.json().catch(() => null)
  const hottok = request.headers.get('x-hotmart-hottok') || (body as { hottok?: string } | null)?.hottok
  if (hottok !== esperado) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!hotmartConfigurado()) return NextResponse.json({ ok: true, ignorado: 'sin credenciales' })
  const productId = Number((body as { data?: { product?: { id?: number } } })?.data?.product?.id)
  if (!Number.isFinite(productId)) return NextResponse.json({ ok: true, ignorado: 'sin producto' })
  try {
    let v = await leerVinculos()
    // Producto que subiste a mano y todavía no está emparejado: se detecta y se empareja con su ebook antes de contar la venta.
    if (!Object.values(v).some((x) => x.product_id === productId)) { await detectarYEmparejar().catch(() => undefined); v = await leerVinculos() }
    const ids = Object.entries(v).filter(([, x]) => x.product_id === productId).map(([id]) => id)
    for (const id of ids) await sincronizarPublicacion(id, productId, mesesAtras(1))
    return NextResponse.json({ ok: true, publicaciones: ids.length })
  } catch (e) {
    // Hotmart desactiva el webhook si falla: se responde 200 y se deja el aviso en el registro.
    console.error('hotmart webhook', e instanceof Error ? e.message : e)
    return NextResponse.json({ ok: true, error: 'no se pudo sincronizar ahora' })
  }
}
