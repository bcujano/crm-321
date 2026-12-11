import { NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import type { Agent } from '@/lib/auth-helpers'
import { cuentaDe, modulosDe } from '@/lib/suscripciones/cuenta'
import { EMPRESA_DEMO_ID, MODULOS } from '@/lib/suscripciones/reglas'

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }

  const token = authHeader.slice(7)
  const db = getServiceClient()

  // Verify the token with Supabase Auth
  const { data: { user }, error } = await db.auth.getUser(token)
  if (error || !user) {
    return NextResponse.json({ error: 'Token inválido' }, { status: 401 })
  }

  // Fetch agent profile
  const { data: agent, error: agentError } = await db
    .from('agents')
    .select('*')
    .eq('auth_user_id', user.id)
    .single()

  if (agentError || !agent) {
    return NextResponse.json({ error: 'Perfil de agente no encontrado' }, { status: 401 })
  }

  if (!agent.active) {
    return NextResponse.json({ error: 'Cuenta desactivada' }, { status: 401 })
  }

  const cuenta_estado = agent.role === 'superadmin' ? 'activa' : await cuentaDe(agent.empresa_id)
  const demo_visita = agent.role !== 'superadmin' && agent.empresa_id === EMPRESA_DEMO_ID
  // El visitante del demo ve todos los módulos abiertos (para explorar); el servidor solo le deja leer.
  const modulos = agent.role === 'superadmin' ? null : demo_visita ? [...MODULOS] : await modulosDe(agent.empresa_id)
  return NextResponse.json({ agent: { ...(agent as Agent), cuenta_estado, modulos, demo_visita } })
}
