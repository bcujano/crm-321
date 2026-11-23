// Refresca la caché de precios en producción tras publicar la cargotectura desde el script
// (scripts/presupuesto/publicar-cargotectura.mjs). Solo con CRON_SECRET.
import { esCron } from '@/lib/auth-sistema'
import { NextRequest, NextResponse } from 'next/server'
import { refrescarPrecios } from '@/lib/precios/servidor'

export async function POST(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace('Bearer ', '')
  if (!esCron(bearer)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  refrescarPrecios()
  return NextResponse.json({ ok: true })
}
