import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { verifyAuth } from '@/lib/auth-helpers'

const TABLE = 'personal_propiedad'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = getServiceClient()
    const { searchParams } = new URL(request.url)
    const propiedad_id = searchParams.get('propiedad_id')
    const rol = searchParams.get('rol')
    const estado = searchParams.get('estado')

    let query = db.from(TABLE).select('*').order('created_at', { ascending: false })
    if (rol) query = query.eq('rol', rol)
    if (estado) query = query.eq('estado', estado)

    const { data: personal, error } = await query
    if (error) throw error

    let items = personal || []

    // Filter by propiedad_id: check if propiedad_id is in propiedades_asignadas array
    if (propiedad_id) {
      items = items.filter((p: any) =>
        Array.isArray(p.propiedades_asignadas) && p.propiedades_asignadas.includes(propiedad_id)
      )
    }

    return NextResponse.json({ success: true, personal: items })
  } catch (error) {
    console.error('Error fetching personal:', error)
    return NextResponse.json({ error: 'Error fetching data' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = getServiceClient()
    const body = await request.json()

    const { data: persona, error } = await db
      .from(TABLE)
      .insert(body)
      .select()
      .single()
    if (error) throw error

    return NextResponse.json({ success: true, persona }, { status: 201 })
  } catch (error) {
    console.error('Error creating personal:', error)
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

    const { data: persona, error } = await db
      .from(TABLE)
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error

    return NextResponse.json({ success: true, persona })
  } catch (error) {
    console.error('Error updating personal:', error)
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
    console.error('Error deleting personal:', error)
    return NextResponse.json({ error: 'Error deleting record' }, { status: 400 })
  }
}
