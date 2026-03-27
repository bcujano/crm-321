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
    const db = getServiceClient()

    const { data: personal, error } = await db
      .from('obra_personal')
      .select('*, obra_asistencia(id, fecha, horas, estado)')
      .eq('obra_id', obra_id)
      .order('created_at', { ascending: false })

    if (error) throw error

    // Calculate attendance summary per worker
    const personalConResumen = (personal || []).map((p: any) => {
      const asistencias = p.obra_asistencia || []
      const total_dias = asistencias.filter((a: any) => a.estado === 'presente').length
      const total_horas = asistencias
        .filter((a: any) => a.estado === 'presente')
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
    const db = getServiceClient()

    const { data: trabajador, error } = await db
      .from('obra_personal')
      .insert({
        obra_id,
        nombre: body.nombre,
        cedula: body.cedula || null,
        cargo: body.cargo || null,
        telefono: body.telefono || null,
        salario_diario: body.salario_diario || null,
        fecha_ingreso: body.fecha_ingreso || new Date().toISOString().split('T')[0],
        estado: body.estado || 'activo',
        notas: body.notas || null,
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

    const db = getServiceClient()
    const updates: Record<string, unknown> = {}
    const allowedFields = [
      'nombre', 'cedula', 'cargo', 'telefono', 'salario_diario',
      'fecha_ingreso', 'fecha_salida', 'estado', 'notas',
    ]
    for (const field of allowedFields) {
      if (body[field] !== undefined) updates[field] = body[field]
    }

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

    const db = getServiceClient()
    const { error } = await db.from('obra_personal').delete().eq('id', body.id)
    if (error) throw error

    return NextResponse.json({ success: true, message: 'Trabajador eliminado' })
  } catch (error) {
    console.error('Error deleting personal:', error)
    return NextResponse.json({ error: 'Error al eliminar trabajador' }, { status: 400 })
  }
}
