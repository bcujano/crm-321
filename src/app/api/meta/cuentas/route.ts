import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { activosCuenta, cuentasMeta } from '@/lib/meta-cuentas'
import { metaDe } from '@/lib/meta-empresa'

// Cuentas publicitarias de Meta a las que llega el CRM (selector «Cuenta publicitaria»). Con ?cuenta=act_… devuelve las páginas,
// cuentas de Instagram y píxeles que esa cuenta puede usar.
export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Solo un administrador maneja las cuentas publicitarias' }, { status: 403 })
  try {
    const cred = await metaDe(auth.agent.empresa_id)
    const cuenta = new URL(request.url).searchParams.get('cuenta')
    if (cuenta) return NextResponse.json({ cuenta, ...(await activosCuenta(cuenta, cred)) })
    return NextResponse.json({ cuentas: await cuentasMeta(cred) })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Meta no respondió' }, { status: 502 })
  }
}
