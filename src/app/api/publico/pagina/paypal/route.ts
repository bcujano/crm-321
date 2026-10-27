// Vuelta de PayPal: cobra la orden aprobada, la verifica contra la compra y regresa a la página.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { capturarPaypal } from '@/lib/pagina/compras'
import { landingsUrl } from '@/lib/empresa'

export const maxDuration = 300 // la entrega puede generar una lista de 1000 lotes o buscar comparables

export async function GET(request: NextRequest) {
  const id = String(new URL(request.url).searchParams.get('compra') || '')
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.redirect(landingsUrl())
  const { data: c } = await getServiceClient().from('pagina_compras').select('id, pagina_visitantes(pagina_slug)').eq('id', id).maybeSingle()
  const slug = (c?.pagina_visitantes as { pagina_slug?: string } | null)?.pagina_slug || ''
  await capturarPaypal(id).catch((e) => console.error('[pagina] paypal', e))
  return NextResponse.redirect(`${landingsUrl()}/${slug}?compra=${id}`)
}
