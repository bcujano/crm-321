// Exportación de los datos de la empresa (portabilidad y baja): un archivo JSON con sus tablas. Solo administración de la empresa.
// Disponible también con la cuenta suspendida o cancelada: los datos son de la empresa, no se le retienen por falta de pago.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { exportarDatos } from '@/lib/suscripciones/servidor'

export const maxDuration = 120

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Solo el administrador de la empresa puede exportar.' }, { status: 403 })
  const empresaId = auth.agent.empresa_id
  if (!empresaId) return NextResponse.json({ error: 'Tu cuenta no tiene empresa.' }, { status: 400 })
  try {
    const datos = await exportarDatos(empresaId)
    return new NextResponse(JSON.stringify(datos), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': `attachment; filename="mis-datos-${new Date().toISOString().slice(0, 10)}.json"` } })
  } catch (e) {
    console.error('[suscripcion] exportar', e)
    return NextResponse.json({ error: 'No se pudo preparar la exportación' }, { status: 500 })
  }
}
