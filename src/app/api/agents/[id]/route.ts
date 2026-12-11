import { NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import type { Agent } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { esPlataforma } from '@/lib/ia-llaves'

interface RouteContext {
  params: Promise<{ id: string }>
}

export async function GET(request: Request, context: RouteContext) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })

  const { id } = await context.params
  const db = await clienteDe(auth)

  const { data: agent, error } = await db.from('agents').select('*').eq('id', id).single()
  if (error || !agent) return NextResponse.json({ error: 'Agente no encontrado' }, { status: 404 })

  const { count } = await db.from('leads').select('*', { count: 'exact', head: true }).eq('agent_id', id)

  return NextResponse.json({ agent: agent as Agent, stats: { leadsCount: count ?? 0 } })
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await verifyAuth(request)
  if (!auth) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }
  if (!auth.isAdmin) {
    return NextResponse.json({ error: 'Acceso denegado. Se requiere rol de administrador.' }, { status: 403 })
  }

  const { id } = await context.params

  let body: { nombre?: string; role?: string; active?: boolean; email?: string; telefono?: string; avatar_url?: string; bio?: string; acceso_inmo?: boolean; acceso_academy?: boolean; academy_rol?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Body inválido' }, { status: 400 })
  }

  const db = await clienteDe(auth)

  // Un admin no puede modificar (degradar, desactivar, cambiar email) a un superadmin.
  if (auth.agent.role !== 'superadmin') {
    const { data: objetivo } = await db.from('agents').select('role').eq('id', id).single()
    if (objetivo?.role === 'superadmin') {
      return NextResponse.json({ error: 'Solo un superadmin puede modificar a otro superadmin' }, { status: 403 })
    }
  }

  // Build update payload - only allow specific fields
  const updates: Record<string, unknown> = {}
  if (body.nombre !== undefined) updates.nombre = body.nombre
  if (body.active !== undefined) updates.active = body.active
  if (body.telefono !== undefined) updates.telefono = body.telefono
  if (body.avatar_url !== undefined) updates.avatar_url = body.avatar_url
  if (body.bio !== undefined) updates.bio = body.bio
  // Acceso por sistema: un usuario puede tener INMO, Academy o los dos. Quitar INMO es decisión del superadmin.
  // Academy es de la plataforma: una empresa suscrita no puede dar ese acceso a nadie.
  const deLaPlataforma = esPlataforma(auth.agent.empresa_id)
  if (deLaPlataforma && body.acceso_academy !== undefined) updates.acceso_academy = !!body.acceso_academy
  if (deLaPlataforma && body.academy_rol !== undefined && ['admin', 'asesor', 'facilitador'].includes(body.academy_rol)) updates.academy_rol = body.academy_rol
  if (body.acceso_inmo !== undefined) {
    if (auth.agent.role !== 'superadmin') return NextResponse.json({ error: 'Solo un superadmin decide el acceso a INMO' }, { status: 403 })
    updates.acceso_inmo = !!body.acceso_inmo
  }

  // Handle email change (requires Supabase Auth update)
  if (body.email !== undefined) {
    const { data: agentRecord } = await db.from('agents').select('auth_user_id').eq('id', id).single()
    if (agentRecord?.auth_user_id) {
      const { error: authErr } = await db.auth.admin.updateUserById(agentRecord.auth_user_id, {
        email: body.email,
        email_confirm: true,
      })
      if (authErr) {
        return NextResponse.json({ error: 'Error al actualizar email: ' + authErr.message }, { status: 400 })
      }
    }
    updates.email = body.email
  }

  // Validate role if provided
  if (body.role !== undefined) {
    const validRoles = ['superadmin', 'admin', 'agent']
    if (!validRoles.includes(body.role)) {
      return NextResponse.json({ error: 'Rol inválido' }, { status: 400 })
    }
    if (body.role === 'superadmin' && auth.agent.role !== 'superadmin') {
      return NextResponse.json(
        { error: 'Solo un superadmin puede asignar el rol superadmin' },
        { status: 403 },
      )
    }
    updates.role = body.role
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'No hay campos para actualizar' }, { status: 400 })
  }
  const { data: agent, error } = await db
    .from('agents')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  if (!agent) {
    return NextResponse.json({ error: 'Agente no encontrado' }, { status: 404 })
  }

  return NextResponse.json({ agent: agent as Agent })
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await verifyAuth(request)
  if (!auth) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }
  if (!auth.isAdmin) {
    return NextResponse.json({ error: 'Acceso denegado. Se requiere rol de administrador.' }, { status: 403 })
  }

  const { id } = await context.params

  // Prevent deleting yourself
  if (id === auth.agent.id) {
    return NextResponse.json(
      { error: 'No puedes eliminar tu propia cuenta' },
      { status: 400 },
    )
  }

  const db = await clienteDe(auth)
  const url = new URL(request.url)
  const permanent = url.searchParams.get('permanent') === 'true'

  if (auth.agent.role !== 'superadmin') {
    const { data: objetivo } = await db.from('agents').select('role').eq('id', id).single()
    if (objetivo?.role === 'superadmin') {
      return NextResponse.json({ error: 'Solo un superadmin puede desactivar a otro superadmin' }, { status: 403 })
    }
  }

  if (permanent) {
    // Only superadmin can permanently delete
    if (auth.agent.role !== 'superadmin') {
      return NextResponse.json(
        { error: 'Solo un superadmin puede eliminar agentes permanentemente' },
        { status: 403 },
      )
    }

    // Get agent record to find auth_user_id
    const { data: agentRecord } = await db
      .from('agents')
      .select('auth_user_id')
      .eq('id', id)
      .single()

    if (!agentRecord) {
      return NextResponse.json({ error: 'Agente no encontrado' }, { status: 404 })
    }

    // Unassign leads from this agent
    await db
      .from('leads')
      .update({ agent_id: null })
      .eq('agent_id', id)

    // Delete agent record
    const { error: deleteErr } = await db
      .from('agents')
      .delete()
      .eq('id', id)

    if (deleteErr) {
      return NextResponse.json({ error: deleteErr.message }, { status: 500 })
    }

    // Delete Supabase Auth user
    if (agentRecord.auth_user_id) {
      await db.auth.admin.deleteUser(agentRecord.auth_user_id)
    }

    return NextResponse.json({ deleted: true })
  }

  // Soft-delete (deactivate)
  const { data: agent, error } = await db
    .from('agents')
    .update({ active: false })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  if (!agent) {
    return NextResponse.json({ error: 'Agente no encontrado' }, { status: 404 })
  }

  return NextResponse.json({ agent: agent as Agent })
}
