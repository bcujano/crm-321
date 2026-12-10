// Registro de accesos de soporte: qué hizo el equipo de la plataforma dentro de TU empresa (quién, cuándo, qué). Solo el administrador de la empresa.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { registroDeSoporte } from '@/lib/suscripciones/servidor'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Solo el administrador de la empresa.' }, { status: 403 })
  if (!auth.agent.empresa_id) return NextResponse.json({ registro: [] })
  return NextResponse.json({ registro: await registroDeSoporte(auth.agent.empresa_id) })
}
