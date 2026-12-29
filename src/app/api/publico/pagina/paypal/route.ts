// Vuelta de PayPal: cobra la orden aprobada, la verifica contra la compra y regresa a la página.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { capturarPaypal } from '@/lib/pagina/compras'
import { landingsUrl } from '@/lib/empresa'
import { confirmarPlanReels } from '@/lib/pagina/plan-reels'

export const maxDuration = 300 // la entrega puede generar una lista de 1000 lotes o buscar comparables

export async function GET(request: NextRequest) {
  const id = String(new URL(request.url).searchParams.get('compra') || '')
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.redirect(landingsUrl())
  // Plan mensual de reels: vuelve de aprobar la suscripción; se confirma consultando PayPal y se regresa a su página.
  if (new URL(request.url).searchParams.get('plan') === '1') {
    const r = await confirmarPlanReels(id).catch(() => 'pendiente' as const)
    return NextResponse.redirect(`${landingsUrl()}/reels-inmobiliarios?pago=${r === 'ok' ? 'listo' : 'pendiente'}`)
  }
  const { data: c } = await getServiceClient().from('pagina_compras').select('id, codigo, pagina_visitantes(pagina_slug)').eq('id', id).maybeSingle()
  const slug = (c?.pagina_visitantes as { pagina_slug?: string } | null)?.pagina_slug || ''
  await capturarPaypal(id).catch((e) => console.error('[pagina] paypal', e))
  // Las compras de reels (kit, pack, estilo) vuelven a su propia página, no a la personal.
  if (['KIT_REELS_INMO', 'REELS_PACK_PROPIEDAD', 'ESTILO_PROPIO'].includes(String(c?.codigo || ''))) return NextResponse.redirect(`${landingsUrl()}/reels-inmobiliarios?pago=listo`)
  return NextResponse.redirect(`${landingsUrl()}/${slug}?compra=${id}`)
}
