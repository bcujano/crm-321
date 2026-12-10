// Vuelta desde PayPal tras aprobar la suscripción. Comprueba con PayPal (no confía en la dirección) y manda a iniciar sesión.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { appUrl } from '@/lib/empresa'
import { confirmarRetornoPaypal } from '@/lib/suscripciones/servidor'

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get('s') || ''
  let r: 'ok' | 'pendiente' = 'pendiente'
  if (/^[0-9a-f-]{36}$/i.test(id)) r = await confirmarRetornoPaypal(getServiceClient(), id).catch(() => 'pendiente' as const)
  return NextResponse.redirect(`${appUrl()}/login?suscripcion=${r}`)
}
