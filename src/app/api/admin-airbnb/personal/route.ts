import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

const TABLE = 'personal_admin'

// Columnas reales de personal_admin (sql/015_admin_airbnb_pro.sql).
// No es por propiedad: la relación va en propiedades_asignadas (uuid[])
const COLUMNAS = [
  'nombre', 'rol', 'telefono', 'cedula', 'propiedades_asignadas', 'tipo_operacion',
  'servicios', 'horario', 'sueldo_mensual', 'estado', 'disponibilidad',
  'calificacion', 'fecha_ingreso', 'notas',
]

function aColumnas(body: any): Record<string, unknown> {
  const data: Record<string, unknown> = {}
  for (const col of COLUMNAS) {
    if (body[col] !== undefined) data[col] = body[col]
  }
  if (body.sueldo !== undefined && data.sueldo_mensual === undefined) data.sueldo_mensual = body.sueldo
  return data
}

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = await clienteDe(auth)
    const { searchParams } = new URL(request.url)
    const propiedad_id = searchParams.get('propiedad_id')
    const rol = searchParams.get('rol')
    const estado = searchParams.get('estado')

    let query = db.from(TABLE).select('*').order('created_at', { ascending: false })
    if (rol) query = query.eq('rol', rol)
    if (estado) query = query.eq('estado', estado)
    // Personal asignado a la propiedad: propiedad_id dentro de propiedades_asignadas
    if (propiedad_id) query = query.contains('propiedades_asignadas', [propiedad_id])

    const { data: personal, error } = await query
    if (error) throw error

    const items = personal || []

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
    const db = await clienteDe(auth)
    const body = await request.json()
    const data = aColumnas(body)

    // Si viene desde el detalle de una propiedad, queda asignado a esa propiedad
    if (body.propiedad_id) {
      const asignadas = Array.isArray(data.propiedades_asignadas) ? (data.propiedades_asignadas as string[]) : []
      data.propiedades_asignadas = asignadas.includes(body.propiedad_id) ? asignadas : [...asignadas, body.propiedad_id]
    }

    const { data: persona, error } = await db
      .from(TABLE)
      .insert(data)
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
    const db = await clienteDe(auth)
    const { id, ...updates } = await request.json()
    if (!id) return NextResponse.json({ error: 'ID requerido' }, { status: 400 })

    const { data: persona, error } = await db
      .from(TABLE)
      .update(aColumnas(updates))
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
    const db = await clienteDe(auth)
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
