// Prueba de conexión con PayPhone (solo administradores). Crea un link de $1 que NO se cobra ni se guarda en la base:
// sirve para saber si PayPhone ya acepta crear links por API. Para quitar esta prueba: borrar esta carpeta y
// `components/academy/ProbarPayphone.tsx` (y su línea en Configuración). No toca pagos, inscripciones ni cursos.
import { NextRequest, NextResponse } from 'next/server'
import { sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { crearLinkPago, payphoneConfigurado } from '@/lib/academy/payphone'

export async function POST(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  if (!payphoneConfigurado()) return NextResponse.json({ ok: false, error: 'Falta el token o la tienda de PayPhone en el servidor.' })
  try {
    const url = await crearLinkPago({ referencia: `PRUEBA${Date.now().toString(36).toUpperCase()}`, precio: 1, ivaPct: 0, descripcion: 'Prueba de conexión del CRM (no pagar)' })
    return NextResponse.json({ ok: true, url })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return NextResponse.json({ ok: false, error: msg.slice(0, 400) })
  }
}
