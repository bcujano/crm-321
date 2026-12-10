import { NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import type { Agent } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { cupoDeUsuarios } from '@/lib/suscripciones/servidor'

export async function GET(request: Request) {
  const auth = await verifyAuth(request)
  if (!auth) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }
  if (!auth.isAdmin) {
    return NextResponse.json({ error: 'Acceso denegado. Se requiere rol de administrador.' }, { status: 403 })
  }

  const db = await clienteDe(auth)
  const { data: agents, error } = await db
    .from('agents')
    .select('*')
    .order('created_at', { ascending: true })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ agents: agents as Agent[] })
}

export async function POST(request: Request) {
  const auth = await verifyAuth(request)
  if (!auth) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }
  if (!auth.isAdmin) {
    return NextResponse.json({ error: 'Acceso denegado. Se requiere rol de administrador.' }, { status: 403 })
  }

  // Parse body
  let body: { email?: string; password?: string; nombre?: string; role?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Body inválido' }, { status: 400 })
  }

  const { email, password, nombre, role } = body
  if (!email || !password || !nombre) {
    return NextResponse.json(
      { error: 'Se requieren email, password y nombre' },
      { status: 400 },
    )
  }

  // Validate role
  const validRoles = ['superadmin', 'admin', 'agent']
  const agentRole = role && validRoles.includes(role) ? role : 'agent'

  // Prevent non-superadmin from creating superadmin accounts
  if (agentRole === 'superadmin' && auth.agent.role !== 'superadmin') {
    return NextResponse.json(
      { error: 'Solo un superadmin puede crear otros superadmins' },
      { status: 403 },
    )
  }

  // Tope de usuarios del plan contratado (suscripción): al llegar al límite se pide subir de plan.
  if (auth.agent.empresa_id) {
    const cupo = await cupoDeUsuarios(auth.agent.empresa_id).catch(() => null)
    if (cupo?.max != null && cupo.usados >= cupo.max) {
      return NextResponse.json({ error: `Tu plan permite hasta ${cupo.max} usuarios y ya tienes ${cupo.usados}. Escríbenos para subir de plan.` }, { status: 403 })
    }
  }

  const db = await clienteDe(auth)

  // Create Supabase Auth user
  const { data: authData, error: authError } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })

  if (authError || !authData.user) {
    return NextResponse.json(
      { error: authError?.message || 'Error al crear usuario de autenticación' },
      { status: 500 },
    )
  }

  // Create agent record
  const { data: agent, error: agentError } = await db
    .from('agents')
    .insert({
      auth_user_id: authData.user.id,
      nombre,
      email,
      role: agentRole,
      active: true,
    })
    .select()
    .single()

  if (agentError || !agent) {
    // Clean up auth user on failure
    await db.auth.admin.deleteUser(authData.user.id)
    return NextResponse.json(
      { error: agentError?.message || 'Error al crear perfil de agente' },
      { status: 500 },
    )
  }

  return NextResponse.json({ agent: agent as Agent })
}
