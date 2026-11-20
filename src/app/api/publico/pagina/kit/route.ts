// Kit Reels Inmo IA: la persona elige su versión (A o B) después de pagar. Una sola vez; después se entrega esa versión.
import { NextRequest, NextResponse } from 'next/server'
import { limitar } from '@/lib/limite-peticiones'
import { visitanteDelPase } from '@/lib/pagina/acceso'
import { elegirVersionKit } from '@/lib/pagina/compras'
import { esVersionKit } from '@/lib/kit-reels/kit'

export const maxDuration = 60

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'pagina-kit', 10, 10 * 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  const v = await visitanteDelPase(b.pase)
  if (!v) return NextResponse.json({ error: 'Regístrate primero.', registro: true }, { status: 401 })
  if (!esVersionKit(b.version) || b.confirmo !== true) return NextResponse.json({ error: 'Elige la versión A o B y confirma.' }, { status: 400 })
  try {
    const c = await elegirVersionKit(v, String(b.compra || ''), b.version)
    return NextResponse.json({ ok: true, estado: c?.estado || null })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo guardar tu elección.' }, { status: 400 })
  }
}
