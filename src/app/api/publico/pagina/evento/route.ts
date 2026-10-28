// Contadores de la página personal: vistas y clics por día y red (un renglón por día, no uno por visita: regla H).
import { NextRequest, NextResponse } from 'next/server'
import { permitir, ipDe } from '@/lib/limite-peticiones'
import { leerPagina, redDe, sumarEvento } from '@/lib/pagina/servidor'

const EVENTOS = new Set(['vista', 'clic_registro', 'clic_whatsapp', 'clic_academy', 'clic_regalo', 'vista_links', 'clic_link', 'vista_producto'])

export async function POST(request: NextRequest) {
  const b = await request.json().catch(() => ({}))
  const evento = String(b.evento || ''), slug = String(b.slug || '').toLowerCase().slice(0, 60)
  if (!EVENTOS.has(evento)) return NextResponse.json({ ok: true })
  // Una misma persona no suma más de un evento igual cada 30 segundos.
  if (!permitir(`pag-ev|${ipDe(request)}|${slug}|${evento}`, 1, 30_000)) return NextResponse.json({ ok: true })
  const { pagina } = await leerPagina(slug)
  if (!pagina?.publicada) return NextResponse.json({ ok: true })
  await sumarEvento(slug, redDe(String(b.utm_source || '').slice(0, 40), String(b.referer || '').slice(0, 300)), evento)
  return NextResponse.json({ ok: true })
}
