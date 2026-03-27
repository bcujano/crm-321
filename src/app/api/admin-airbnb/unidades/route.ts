import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { verifyAuth } from '@/lib/auth-helpers'

const TABLE = 'unidades_propiedad'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = getServiceClient()
    const { searchParams } = new URL(request.url)
    const propiedad_id = searchParams.get('propiedad_id')
    const estado = searchParams.get('estado')

    let query = db.from(TABLE).select('*').order('created_at', { ascending: false })
    if (propiedad_id) query = query.eq('propiedad_id', propiedad_id)
    if (estado) query = query.eq('estado', estado)

    const { data: unidades, error } = await query
    if (error) throw error

    const items = unidades || []
    const ocupadas = items.filter((u: any) => u.estado === 'ocupada').length
    const disponibles = items.filter((u: any) => u.estado === 'disponible').length
    const ingreso_mensual = items.reduce((sum: number, u: any) => sum + (parseFloat(u.renta_mensual) || 0), 0)

    const summary = {
      total: items.length,
      ocupadas,
      disponibles,
      ingreso_mensual: Math.round(ingreso_mensual * 100) / 100,
    }

    return NextResponse.json({ success: true, unidades: items, summary })
  } catch (error) {
    console.error('Error fetching unidades:', error)
    return NextResponse.json({ error: 'Error fetching data' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = getServiceClient()
    const body = await request.json()

    const { data: unidad, error } = await db
      .from(TABLE)
      .insert(body)
      .select()
      .single()
    if (error) throw error

    return NextResponse.json({ success: true, unidad }, { status: 201 })
  } catch (error) {
    console.error('Error creating unidad:', error)
    return NextResponse.json({ error: 'Error creating record' }, { status: 400 })
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = getServiceClient()
    const { id, ...updates } = await request.json()
    if (!id) return NextResponse.json({ error: 'ID requerido' }, { status: 400 })

    const { data: unidad, error } = await db
      .from(TABLE)
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error

    return NextResponse.json({ success: true, unidad })
  } catch (error) {
    console.error('Error updating unidad:', error)
    return NextResponse.json({ error: 'Error updating record' }, { status: 400 })
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = getServiceClient()
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'ID requerido' }, { status: 400 })

    const { error } = await db.from(TABLE).delete().eq('id', id)
    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting unidad:', error)
    return NextResponse.json({ error: 'Error deleting record' }, { status: 400 })
  }
}
