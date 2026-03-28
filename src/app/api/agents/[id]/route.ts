import { NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { verifyAuth } from '@/lib/auth-helpers'
import type { Agent } from '@/lib/auth-helpers'

interface RouteContext {
  params: Promise<{ id: string }>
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

  let body: { nombre?: string; role?: string; active?: boolean }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Body inválido' }, { status: 400 })
  }

  // Build update payload - only allow specific fields
  const updates: Record<string, unknown> = {}
  if (body.nombre !== undefined) updates.nombre = body.nombre
  if (body.active !== undefined) updates.active = body.active

  // Validate role if provided
  if (body.role !== undefined) {
    const validRoles = ['superadmin', 'admin', 'agent']
    if (!validRoles.includes(body.role)) {
      return NextResponse.json({ error: 'Rol inválido' }, { status: 400 })
    }
    // Prevent non-superadmin from assigning superadmin role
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

  const db = getServiceClient()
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

  const db = getServiceClient()
  const url = new URL(request.url)
  const permanent = url.searchParams.get('permanent') === 'true'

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
      .update({ assigned_to: null })
      .eq('assigned_to', id)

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
