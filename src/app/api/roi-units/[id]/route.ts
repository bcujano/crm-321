import { NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { verifyAuth } from '@/lib/auth-helpers'

interface RouteContext {
  params: Promise<{ id: string }>
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params

  const db = getServiceClient()
  const { data: unit, error } = await db
    .from('roi_unit_types')
    .select('*')
    .eq('id', id)
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  if (!unit) {
    return NextResponse.json({ error: 'Unidad no encontrada' }, { status: 404 })
  }

  return NextResponse.json({ unit })
}

export async function PUT(request: Request, context: RouteContext) {
  const auth = await verifyAuth(request)
  if (!auth) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }
  if (!auth.isAdmin) {
    return NextResponse.json({ error: 'Acceso denegado. Se requiere rol de administrador.' }, { status: 403 })
  }

  const { id } = await context.params

  let body: {
    nombre?: string
    precio?: number
    metros_cuadrados?: number
    tarifa_noche_sugerida?: number
    orden?: number
    activo?: boolean
    image_url?: string | null
  }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Body inválido' }, { status: 400 })
  }

  // Build update payload - only allow specific fields
  const updates: Record<string, unknown> = {}
  if (body.nombre !== undefined) updates.nombre = body.nombre
  if (body.precio !== undefined) updates.precio = body.precio
  if (body.metros_cuadrados !== undefined) updates.metros_cuadrados = body.metros_cuadrados
  if (body.tarifa_noche_sugerida !== undefined) updates.tarifa_noche_sugerida = body.tarifa_noche_sugerida
  if (body.orden !== undefined) updates.orden = body.orden
  if (body.activo !== undefined) updates.activo = body.activo
  if (body.image_url !== undefined) updates.image_url = body.image_url

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'No hay campos para actualizar' }, { status: 400 })
  }

  const db = getServiceClient()
  const { data: unit, error } = await db
    .from('roi_unit_types')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  if (!unit) {
    return NextResponse.json({ error: 'Unidad no encontrada' }, { status: 404 })
  }

  return NextResponse.json({ unit })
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

  const db = getServiceClient()
  const { error } = await db
    .from('roi_unit_types')
    .delete()
    .eq('id', id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
