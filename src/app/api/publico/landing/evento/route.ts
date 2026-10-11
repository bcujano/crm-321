// Contadores de una landing de 321: vistas y clics (un renglón por día y titular, no uno por visita: la base es de plan gratis, regla H).
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { sumarMetrica } from '@/lib/landings321/servidor'

const ventana = new Map<string, number>()

export async function POST(request: NextRequest) {
  const b = await request.json().catch(() => ({}))
  if (b.vp || !['vista', 'clic'].includes(b.evento)) return NextResponse.json({ ok: true })
  // Una misma persona no suma más de un evento igual por landing cada 30 segundos.
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'x'
  const k = `${ip}|${b.slug}|${b.evento}`, ahora = Date.now()
  if (ahora - (ventana.get(k) || 0) < 30000) return NextResponse.json({ ok: true })
  ventana.set(k, ahora)
  if (ventana.size > 5000) ventana.clear()
  const { data } = await getServiceClient().from('landings_321').select('id,estado').eq('slug', String(b.slug || '').slice(0, 80)).maybeSingle()
  if (!data || data.estado !== 'publicado') return NextResponse.json({ ok: true })
  await sumarMetrica(data.id, Math.max(0, Math.min(3, Number(b.titular_idx) || 0)), b.evento === 'vista' ? 'vistas' : 'clics')
  return NextResponse.json({ ok: true })
}
