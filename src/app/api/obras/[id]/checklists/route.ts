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
    const fase_id = searchParams.get('fase_id')

    const db = await clienteDe(auth)
    let query = db
      .from('obra_checklists')
      .select('*')
      .eq('obra_id', obra_id)
      .order('created_at', { ascending: true })

    if (fase_id) query = query.eq('fase_id', fase_id)

    const { data: checklists, error } = await query
    if (error) throw error

    return NextResponse.json({ success: true, checklists: checklists || [] })
  } catch (error) {
    console.error('Error fetching checklists:', error)
    return NextResponse.json({ error: 'Error al obtener checklists' }, { status: 500 })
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
    // fase_id e item son NOT NULL en obra_checklists
    const texto = body.item || body.descripcion
    if (!body.fase_id || !texto) {
      return NextResponse.json({ error: 'fase_id e item son requeridos' }, { status: 400 })
    }
    const db = await clienteDe(auth)

    const { data: item, error } = await db
      .from('obra_checklists')
      .insert({
        obra_id,
        fase_id: body.fase_id,
        item: texto,
        completado: false,
        verificado_por: null,
        fecha_completado: null,
        notas: body.notas || null,
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, item, checklist: item }, { status: 201 })
  } catch (error) {
    console.error('Error creating checklist item:', error)
    return NextResponse.json({ error: 'Error al crear item de checklist' }, { status: 400 })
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
    if (!body.id) return NextResponse.json({ error: 'ID de checklist item requerido' }, { status: 400 })

    const db = await clienteDe(auth)
    const updates: Record<string, unknown> = {}

    // Toggle completado
    if (body.completado !== undefined) {
      updates.completado = body.completado
      if (body.completado) {
        updates.verificado_por = body.verificado_por || auth.agent.nombre
        updates.fecha_completado = new Date().toISOString().split('T')[0] // columna DATE
      } else {
        updates.verificado_por = null
        updates.fecha_completado = null
      }
    }

    // Allow updating other fields too
    const otherFields = ['item', 'fase_id', 'notas']
    for (const field of otherFields) {
      if (body[field] !== undefined) updates[field] = body[field]
    }
    if (body.item === undefined && body.descripcion !== undefined) updates.item = body.descripcion

    const { data: item, error } = await db
      .from('obra_checklists')
      .update(updates)
      .eq('id', body.id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, item, checklist: item })
  } catch (error) {
    console.error('Error updating checklist item:', error)
    return NextResponse.json({ error: 'Error al actualizar item de checklist' }, { status: 400 })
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
    if (!body.id) return NextResponse.json({ error: 'ID de checklist item requerido' }, { status: 400 })

    const db = await clienteDe(auth)
    const { error } = await db.from('obra_checklists').delete().eq('id', body.id)
    if (error) throw error

    return NextResponse.json({ success: true, message: 'Item de checklist eliminado' })
  } catch (error) {
    console.error('Error deleting checklist item:', error)
    return NextResponse.json({ error: 'Error al eliminar item de checklist' }, { status: 400 })
  }
}
