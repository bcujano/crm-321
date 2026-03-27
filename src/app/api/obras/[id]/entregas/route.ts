import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { getServiceClient } from '@/lib/supabase'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { id: obra_id } = await params
    const { searchParams } = new URL(request.url)
    const estado = searchParams.get('estado')
    const proveedor_id = searchParams.get('proveedor_id')

    const db = getServiceClient()
    let query = db
      .from('obra_entregas')
      .select('*, obra_proveedores(id, nombre)')
      .eq('obra_id', obra_id)
      .order('fecha_esperada', { ascending: true })

    if (estado) query = query.eq('estado', estado)
    if (proveedor_id) query = query.eq('proveedor_id', proveedor_id)

    const { data: entregas, error } = await query
    if (error) throw error

    return NextResponse.json({ success: true, entregas: entregas || [] })
  } catch (error) {
    console.error('Error fetching entregas:', error)
    return NextResponse.json({ error: 'Error al obtener entregas' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { id: obra_id } = await params
    const body = await request.json()
    const db = getServiceClient()

    const { data: entrega, error } = await db
      .from('obra_entregas')
      .insert({
        obra_id,
        proveedor_id: body.proveedor_id || null,
        descripcion: body.descripcion,
        cantidad: body.cantidad || null,
        unidad: body.unidad || null,
        fecha_esperada: body.fecha_esperada || null,
        fecha_real: body.fecha_real || null,
        estado: body.estado || 'pendiente',
        notas: body.notas || null,
        recibido_por: body.recibido_por || null,
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, entrega }, { status: 201 })
  } catch (error) {
    console.error('Error creating entrega:', error)
    return NextResponse.json({ error: 'Error al crear entrega' }, { status: 400 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    await params
    const body = await request.json()
    if (!body.id) return NextResponse.json({ error: 'ID de entrega requerido' }, { status: 400 })

    const db = getServiceClient()
    const updates: Record<string, unknown> = {}
    const allowedFields = [
      'proveedor_id', 'descripcion', 'cantidad', 'unidad',
      'fecha_esperada', 'fecha_real', 'estado', 'notas', 'recibido_por',
    ]
    for (const field of allowedFields) {
      if (body[field] !== undefined) updates[field] = body[field]
    }

    const { data: entrega, error } = await db
      .from('obra_entregas')
      .update(updates)
      .eq('id', body.id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, entrega })
  } catch (error) {
    console.error('Error updating entrega:', error)
    return NextResponse.json({ error: 'Error al actualizar entrega' }, { status: 400 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    await params
    const body = await request.json()
    if (!body.id) return NextResponse.json({ error: 'ID de entrega requerido' }, { status: 400 })

    const db = getServiceClient()
    const { error } = await db.from('obra_entregas').delete().eq('id', body.id)
    if (error) throw error

    return NextResponse.json({ success: true, message: 'Entrega eliminada' })
  } catch (error) {
    console.error('Error deleting entrega:', error)
    return NextResponse.json({ error: 'Error al eliminar entrega' }, { status: 400 })
  }
}
