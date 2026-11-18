// Botón «Pagar con tarjeta» de /cobro/<token>: crea (o reutiliza, si tiene menos de 12 h) el link de PayPhone del cobro y redirige.
// Así el enlace que Byron manda por WhatsApp no vence aunque el link de PayPhone dure 24 h.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { limitar } from '@/lib/limite-peticiones'
import { renovarLink, enlaceCobro } from '@/lib/cobros/servidor'
import type { Cobro } from '@/lib/cobros/reglas'

export async function GET(request: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const limite = limitar(request, 'cobro-ir', 20, 10 * 60_000)
  if (limite) return limite
  const { token } = await ctx.params
  const db = getServiceClient()
  const { data } = await db.from('cobros').select('*').eq('token', token).maybeSingle()
  const c = data as Cobro | null
  if (!c) return NextResponse.json({ error: 'Enlace no encontrado' }, { status: 404 })
  if (c.estado !== 'pendiente' || c.forma !== 'payphone') return NextResponse.redirect(enlaceCobro(c))
  try {
    const r = await renovarLink(db, c)
    return NextResponse.redirect(r.link || enlaceCobro(c))
  } catch {
    return NextResponse.redirect(`${enlaceCobro(c)}?error=1`)
  }
}
