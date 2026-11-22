// Panel de Control → Ejecución → Indicadores por cuenta y día (orden de Dirección general, 2026-11-22). Solo lee; el cálculo está en
// lib/marketing/indicadores.ts y la lectura de Instagram en indicadores-servidor.ts (se recuerda 20 min; ?forzar=1 la vuelve a pedir).
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { leerIndicadores } from '@/lib/marketing/indicadores-servidor'

export const maxDuration = 60

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo un administrador' }, { status: 403 })
  try {
    return NextResponse.json(await leerIndicadores(await clienteDe(auth), Date.now(), request.nextUrl.searchParams.get('forzar') === '1'))
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
