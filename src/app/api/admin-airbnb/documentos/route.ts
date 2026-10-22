import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

const TABLE = 'documentos_admin'

// Columnas reales de documentos_admin (sql/015_admin_airbnb_pro.sql)
const COLUMNAS = [
  'propiedad_id', 'unidad_id', 'tipo', 'nombre', 'url', 'fecha_documento',
  'fecha_vencimiento', 'estado', 'visible_propietario', 'notas',
]

function aColumnas(body: any): Record<string, unknown> {
  const data: Record<string, unknown> = {}
  for (const col of COLUMNAS) {
    if (body[col] !== undefined) data[col] = body[col]
  }
  return data
}

function calcularEstadoDoc(doc: any): string {
  if (!doc.fecha_vencimiento) return doc.estado || 'vigente'
  const hoy = new Date()
  const vencimiento = new Date(doc.fecha_vencimiento)
  if (vencimiento < hoy) return 'vencido'
  const en30dias = new Date()
  en30dias.setDate(en30dias.getDate() + 30)
  if (vencimiento <= en30dias) return 'por_vencer'
  return 'vigente'
}

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = await clienteDe(auth)
    const { searchParams } = new URL(request.url)
    const propiedad_id = searchParams.get('propiedad_id')
    const tipo = searchParams.get('tipo')
    const estado = searchParams.get('estado')

    let query = db.from(TABLE).select('*').order('created_at', { ascending: false })
    if (propiedad_id) query = query.eq('propiedad_id', propiedad_id)
    if (tipo) query = query.eq('tipo', tipo)

    const { data: documentos, error } = await query
    if (error) throw error

    // Auto-calculate estado based on fecha_vencimiento
    let items = (documentos || []).map((doc: any) => ({
      ...doc,
      estado_calculado: calcularEstadoDoc(doc),
    }))

    // Filter by estado if requested (uses calculated estado)
    if (estado) {
      items = items.filter((d: any) => d.estado_calculado === estado)
    }

    return NextResponse.json({ success: true, documentos: items })
  } catch (error) {
    console.error('Error fetching documentos:', error)
    return NextResponse.json({ error: 'Error fetching data' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = await clienteDe(auth)
    const body = await request.json()

    const { data: documento, error } = await db
      .from(TABLE)
      .insert(aColumnas(body))
      .select()
      .single()
    if (error) throw error

    return NextResponse.json({ success: true, documento }, { status: 201 })
  } catch (error) {
    console.error('Error creating documento:', error)
    return NextResponse.json({ error: 'Error creating record' }, { status: 400 })
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = await clienteDe(auth)
    const { id, ...updates } = await request.json()
    if (!id) return NextResponse.json({ error: 'ID requerido' }, { status: 400 })

    const { data: documento, error } = await db
      .from(TABLE)
      .update(aColumnas(updates))
      .eq('id', id)
      .select()
      .single()
    if (error) throw error

    return NextResponse.json({ success: true, documento })
  } catch (error) {
    console.error('Error updating documento:', error)
    return NextResponse.json({ error: 'Error updating record' }, { status: 400 })
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = await clienteDe(auth)
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'ID requerido' }, { status: 400 })

    const { error } = await db.from(TABLE).delete().eq('id', id)
    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting documento:', error)
    return NextResponse.json({ error: 'Error deleting record' }, { status: 400 })
  }
}
