import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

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

    const db = await clienteDe(auth)
    let query = db
      .from('obra_entregas')
      .select('*, obra_proveedores(id, nombre)')
      .eq('obra_id', obra_id)
      .order('fecha_programada', { ascending: true, nullsFirst: false })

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
    // material es NOT NULL en la tabla
    if (!body.material || !String(body.material).trim()) {
      return NextResponse.json({ error: 'El material es requerido' }, { status: 400 })
    }
    const db = await clienteDe(auth)

    // Solo columnas reales de obra_entregas (cantidad es TEXT)
    const { data: entrega, error } = await db
      .from('obra_entregas')
      .insert({
        obra_id,
        proveedor_id: body.proveedor_id || null,
        fase_id: body.fase_id || null,
        material: body.material,
        cantidad: body.cantidad != null && body.cantidad !== '' ? String(body.cantidad) : null,
        fecha_programada: body.fecha_programada || null,
        fecha_entrega: body.fecha_entrega || null,
        estado: body.estado || 'pendiente',
        notas: body.notas || null,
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

    const db = await clienteDe(auth)
    const updates: Record<string, unknown> = {}
    const allowedFields = [
      'proveedor_id', 'fase_id', 'material', 'cantidad',
      'fecha_programada', 'fecha_entrega', 'estado', 'notas',
    ]
    for (const field of allowedFields) {
      if (body[field] !== undefined) updates[field] = body[field]
    }
    if (updates.cantidad != null) updates.cantidad = String(updates.cantidad)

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

    const db = await clienteDe(auth)
    const { error } = await db.from('obra_entregas').delete().eq('id', body.id)
    if (error) throw error

    return NextResponse.json({ success: true, message: 'Entrega eliminada' })
  } catch (error) {
    console.error('Error deleting entrega:', error)
    return NextResponse.json({ error: 'Error al eliminar entrega' }, { status: 400 })
  }
}
