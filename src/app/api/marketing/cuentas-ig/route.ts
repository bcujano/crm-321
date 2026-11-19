// Cuentas de Instagram a las que se puede publicar: las que tienen vinculada las páginas de Facebook a las que accede el token de Meta del CRM.
// Se piden a Meta en vivo (no se guardan): si vinculas o desvinculas una cuenta en Meta, aquí cambia sola (lib/marketing/cuentas-instagram.ts).
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { cuentasInstagram } from '@/lib/marketing/cuentas-instagram'

export const maxDuration = 30

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  try {
    return NextResponse.json({ cuentas: await cuentasInstagram() })
  } catch (e) {
    const m = e instanceof Error ? e.message : String(e)
    return NextResponse.json({ error: m.startsWith('Falta') || m.startsWith('Meta:') ? m : `No se pudo consultar a Meta: ${m}` }, { status: m.startsWith('Falta') ? 500 : 502 })
  }
}
