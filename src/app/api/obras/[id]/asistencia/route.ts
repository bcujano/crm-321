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
    const fecha = searchParams.get('fecha')
    const personal_id = searchParams.get('personal_id')

    const db = getServiceClient()
    let query = db
      .from('obra_asistencia')
      .select('*, obra_personal(id, nombre, cargo)')
      .eq('obra_id', obra_id)
      .order('fecha', { ascending: false })

    if (fecha) query = query.eq('fecha', fecha)
    if (personal_id) query = query.eq('personal_id', personal_id)

    const { data: asistencia, error } = await query
    if (error) throw error

    return NextResponse.json({ success: true, asistencia: asistencia || [] })
  } catch (error) {
    console.error('Error fetching asistencia:', error)
    return NextResponse.json({ error: 'Error al obtener asistencia' }, { status: 500 })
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

    const fecha = body.fecha || new Date().toISOString().split('T')[0]

    const { data: asistencia, error } = await db
      .from('obra_asistencia')
      .upsert(
        {
          obra_id,
          personal_id: body.personal_id,
          fecha,
          horas: body.horas || null,
          estado: body.estado || 'presente',
          hora_entrada: body.hora_entrada || null,
          hora_salida: body.hora_salida || null,
          notas: body.notas || null,
          registrado_por: auth.agent.nombre,
        },
        { onConflict: 'personal_id,fecha' }
      )
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, asistencia }, { status: 201 })
  } catch (error) {
    console.error('Error creating/updating asistencia:', error)
    return NextResponse.json({ error: 'Error al registrar asistencia' }, { status: 400 })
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
    if (!body.id) return NextResponse.json({ error: 'ID de asistencia requerido' }, { status: 400 })

    const db = getServiceClient()
    const { error } = await db.from('obra_asistencia').delete().eq('id', body.id)
    if (error) throw error

    return NextResponse.json({ success: true, message: 'Registro de asistencia eliminado' })
  } catch (error) {
    console.error('Error deleting asistencia:', error)
    return NextResponse.json({ error: 'Error al eliminar asistencia' }, { status: 400 })
  }
}
