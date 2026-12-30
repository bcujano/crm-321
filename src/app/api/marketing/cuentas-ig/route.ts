// Cuentas de Instagram a las que se puede publicar: las que tienen vinculada las páginas de Facebook a las que accede el token de Meta del CRM.
// Se piden a Meta en vivo (no se guardan): si vinculas o desvinculas una cuenta en Meta, aquí cambia sola (lib/marketing/cuentas-instagram.ts).
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { cuentasInstagram } from '@/lib/marketing/cuentas-instagram'
import { clienteDe } from '@/lib/cliente-empresa'
import { fichaPorCuenta, fichasDeMarca } from '@/lib/marketing/marcas'

export const maxDuration = 30

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  try {
    const cuentas = await cuentasInstagram()
    // Cada cuenta dice si ya tiene su ficha de marca en la Biblioteca: sin ficha no puede ser principal ni adicional de un reel.
    // Si la lectura de fichas falla, no se marca nada (la lista de cuentas sigue saliendo y el servidor valida al guardar).
    let fichas: Awaited<ReturnType<typeof fichasDeMarca>> | null = null
    try { fichas = await fichasDeMarca(await clienteDe(auth)) } catch { fichas = null }
    return NextResponse.json({ cuentas: cuentas.map((c) => ({ ...c, ...(fichas ? { con_ficha: !!fichaPorCuenta(fichas, c.ig_id) } : {}) })) })
  } catch (e) {
    const m = e instanceof Error ? e.message : String(e)
    return NextResponse.json({ error: m.startsWith('Falta') || m.startsWith('Meta:') ? m : `No se pudo consultar a Meta: ${m}` }, { status: m.startsWith('Falta') ? 500 : 502 })
  }
}
