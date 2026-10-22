import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { id: obra_id } = await params
    const body = await request.json()
    const db = await clienteDe(auth)

    const registroId = body.id
    if (!registroId) return NextResponse.json({ error: 'ID de registro requerido' }, { status: 400 })

    const updates: Record<string, unknown> = {}
    const allowedFields = ['tipo', 'descripcion', 'foto_url', 'monto', 'fecha', 'fase_id']
    for (const field of allowedFields) {
      if (body[field] !== undefined) updates[field] = body[field]
    }

    const { data: registro, error } = await db
      .from('obra_registros')
      .update(updates)
      .eq('id', registroId)
      .eq('obra_id', obra_id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, registro })
  } catch (error) {
    console.error('Error updating registro:', error)
    return NextResponse.json({ error: 'Error al actualizar registro' }, { status: 400 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { id: obra_id } = await params
    const body = await request.json()
    const registroId = body.id

    if (!registroId) return NextResponse.json({ error: 'ID de registro requerido' }, { status: 400 })

    const db = await clienteDe(auth)
    const { error } = await db
      .from('obra_registros')
      .delete()
      .eq('id', registroId)
      .eq('obra_id', obra_id)

    if (error) throw error

    return NextResponse.json({ success: true, message: 'Registro eliminado' })
  } catch (error) {
    console.error('Error deleting registro:', error)
    return NextResponse.json({ error: 'Error al eliminar registro' }, { status: 400 })
  }
}
