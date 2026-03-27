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
    const tipo = searchParams.get('tipo')

    const db = getServiceClient()
    let query = db
      .from('obra_documentos')
      .select('*')
      .eq('obra_id', obra_id)
      .order('created_at', { ascending: false })

    if (tipo) {
      query = query.eq('tipo', tipo)
    }

    const { data: documentos, error } = await query
    if (error) throw error

    return NextResponse.json({ success: true, documentos: documentos || [] })
  } catch (error) {
    console.error('Error fetching documentos:', error)
    return NextResponse.json({ error: 'Error al obtener documentos' }, { status: 500 })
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

    const { data: documento, error } = await db
      .from('obra_documentos')
      .insert({
        obra_id,
        nombre: body.nombre,
        tipo: body.tipo || null,
        url: body.url || null,
        canvas_data: body.canvas_data || null,
        fase_id: body.fase_id || null,
        version: body.version || 1,
        notas: body.notas || null,
        autor: auth.agent.nombre,
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, documento }, { status: 201 })
  } catch (error) {
    console.error('Error creating documento:', error)
    return NextResponse.json({ error: 'Error al crear documento' }, { status: 400 })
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
    const { searchParams } = new URL(request.url)
    let docId = searchParams.get('id')

    if (!docId) {
      const body = await request.json()
      docId = body.id
    }

    if (!docId) return NextResponse.json({ error: 'ID de documento requerido' }, { status: 400 })

    const db = getServiceClient()
    const { error } = await db.from('obra_documentos').delete().eq('id', docId)
    if (error) throw error

    return NextResponse.json({ success: true, message: 'Documento eliminado' })
  } catch (error) {
    console.error('Error deleting documento:', error)
    return NextResponse.json({ error: 'Error al eliminar documento' }, { status: 400 })
  }
}
