import { NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'

export async function POST(request: Request) {
  const db = getServiceClient()

  // Check if any agents already exist
  const { count, error: countError } = await db
    .from('agents')
    .select('*', { count: 'exact', head: true })

  if (countError) {
    return NextResponse.json({ error: 'Error al verificar agentes' }, { status: 500 })
  }

  if (count && count > 0) {
    return NextResponse.json(
      { error: 'El sistema ya fue configurado. Ya existen agentes.' },
      { status: 400 },
    )
  }

  // Parse body
  let body: { email?: string; password?: string; nombre?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Body inválido' }, { status: 400 })
  }

  const { email, password, nombre } = body
  if (!email || !password || !nombre) {
    return NextResponse.json(
      { error: 'Se requieren email, password y nombre' },
      { status: 400 },
    )
  }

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

  // Create agent record as superadmin
  const { data: agent, error: agentError } = await db
    .from('agents')
    .insert({
      auth_user_id: authData.user.id,
      nombre,
      email,
      role: 'superadmin',
      active: true,
    })
    .select()
    .single()

  if (agentError || !agent) {
    // Attempt to clean up the auth user if agent creation fails
    await db.auth.admin.deleteUser(authData.user.id)
    return NextResponse.json(
      { error: agentError?.message || 'Error al crear perfil de agente' },
      { status: 500 },
    )
  }

  return NextResponse.json({ success: true, agent })
}
