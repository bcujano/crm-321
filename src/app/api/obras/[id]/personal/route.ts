import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

// Valores permitidos por el CHECK de obra_personal.rol (sql/013_obras_pro.sql)
const ROLES_VALIDOS = [
  'maestro_obra', 'albanil', 'electricista', 'plomero', 'pintor',
  'carpintero', 'fierrero', 'ayudante', 'otro',
]

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { id: obra_id } = await params
    const db = await clienteDe(auth)

    const { data: personal, error } = await db
      .from('obra_personal')
      .select('*, obra_asistencia(id, fecha, horas)')
      .eq('obra_id', obra_id)
      .order('created_at', { ascending: false })

    if (error) throw error

    // Resumen de asistencia por trabajador (presente = horas > 0; la tabla no tiene columna estado)
    const personalConResumen = (personal || []).map((p: any) => {
      const asistencias = (p.obra_asistencia || []).filter((a: any) => Number(a.horas || 0) > 0)
      const total_dias = asistencias.length
      const total_horas = asistencias
        .reduce((sum: number, a: any) => sum + Number(a.horas || 0), 0)

      const { obra_asistencia, ...worker } = p
      return { ...worker, resumen: { total_dias, total_horas } }
    })

    return NextResponse.json({ success: true, personal: personalConResumen })
  } catch (error) {
    console.error('Error fetching personal:', error)
    return NextResponse.json({ error: 'Error al obtener personal' }, { status: 500 })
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

    // Solo columnas reales de obra_personal; rol es NOT NULL con CHECK
    const { data: trabajador, error } = await db
      .from('obra_personal')
      .insert({
        obra_id,
        nombre: body.nombre,
        rol: ROLES_VALIDOS.includes(body.rol) ? body.rol : 'otro',
        cedula: body.cedula || null,
        telefono: body.telefono || null,
        costo_diario: body.costo_diario != null && body.costo_diario !== '' ? Number(body.costo_diario) : null,
        estado: body.estado || 'activo',
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, trabajador }, { status: 201 })
  } catch (error) {
    console.error('Error creating personal:', error)
    return NextResponse.json({ error: 'Error al crear trabajador' }, { status: 400 })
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
    if (!body.id) return NextResponse.json({ error: 'ID de trabajador requerido' }, { status: 400 })

    const db = await clienteDe(auth)
    const updates: Record<string, unknown> = {}
    const allowedFields = [
      'nombre', 'rol', 'cedula', 'telefono', 'costo_diario', 'estado',
    ]
    for (const field of allowedFields) {
      if (body[field] !== undefined) updates[field] = body[field]
    }
    if (updates.rol !== undefined && !ROLES_VALIDOS.includes(updates.rol as string)) updates.rol = 'otro'

    const { data: trabajador, error } = await db
      .from('obra_personal')
      .update(updates)
      .eq('id', body.id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, trabajador })
  } catch (error) {
    console.error('Error updating personal:', error)
    return NextResponse.json({ error: 'Error al actualizar trabajador' }, { status: 400 })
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
    if (!body.id) return NextResponse.json({ error: 'ID de trabajador requerido' }, { status: 400 })

    const db = await clienteDe(auth)
    const { error } = await db.from('obra_personal').delete().eq('id', body.id)
    if (error) throw error

    return NextResponse.json({ success: true, message: 'Trabajador eliminado' })
  } catch (error) {
    console.error('Error deleting personal:', error)
    return NextResponse.json({ error: 'Error al eliminar trabajador' }, { status: 400 })
  }
}
