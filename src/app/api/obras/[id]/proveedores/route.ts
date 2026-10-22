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
    const db = await clienteDe(auth)

    const { data: proveedores, error } = await db
      .from('obra_proveedores')
      .select('*')
      .eq('obra_id', obra_id)
      .order('created_at', { ascending: false })

    if (error) throw error

    return NextResponse.json({ success: true, proveedores: proveedores || [] })
  } catch (error) {
    console.error('Error fetching proveedores:', error)
    return NextResponse.json({ error: 'Error al obtener proveedores' }, { status: 500 })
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
    const db = await clienteDe(auth)

    const { data: proveedor, error } = await db
      .from('obra_proveedores')
      .insert({
        obra_id,
        nombre: body.nombre,
        ruc: body.ruc || null,
        telefono: body.telefono || null,
        email: body.email || null,
        direccion: body.direccion || null,
        rubro: body.rubro || null,
        notas: body.notas || null,
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, proveedor }, { status: 201 })
  } catch (error) {
    console.error('Error creating proveedor:', error)
    return NextResponse.json({ error: 'Error al crear proveedor' }, { status: 400 })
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
    if (!body.id) return NextResponse.json({ error: 'ID de proveedor requerido' }, { status: 400 })

    const db = await clienteDe(auth)
    const updates: Record<string, unknown> = {}
    const allowedFields = ['nombre', 'ruc', 'telefono', 'email', 'direccion', 'rubro', 'notas', 'estado']
    for (const field of allowedFields) {
      if (body[field] !== undefined) updates[field] = body[field]
    }

    const { data: proveedor, error } = await db
      .from('obra_proveedores')
      .update(updates)
      .eq('id', body.id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, proveedor })
  } catch (error) {
    console.error('Error updating proveedor:', error)
    return NextResponse.json({ error: 'Error al actualizar proveedor' }, { status: 400 })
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
    if (!body.id) return NextResponse.json({ error: 'ID de proveedor requerido' }, { status: 400 })

    const db = await clienteDe(auth)
    const { error } = await db.from('obra_proveedores').delete().eq('id', body.id)
    if (error) throw error

    return NextResponse.json({ success: true, message: 'Proveedor eliminado' })
  } catch (error) {
    console.error('Error deleting proveedor:', error)
    return NextResponse.json({ error: 'Error al eliminar proveedor' }, { status: 400 })
  }
}
