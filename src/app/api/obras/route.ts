import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

const FASES_DEFAULT = [
  'Preliminares',
  'Movimiento de Tierras',
  'Cimentación',
  'Estructura',
  'Mampostería',
  'Instalaciones Eléctricas',
  'Instalaciones Hidrosanitarias',
  'Cubierta/Techo',
  'Revestimientos',
  'Acabados',
  'Carpintería',
  'Pintura',
  'Limpieza Final',
  'Entrega',
]

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = await clienteDe(auth)
    let query = db
      .from('obras')
      .select('*, obra_fases(id, nombre, orden, avance, estado), obra_registros(id, tipo, descripcion, foto_url, fecha, created_at)')
      .order('created_at', { ascending: false })

    // Non-admin agents only see their assigned obras
    if (!auth.isAdmin) {
      query = query.eq('agent_id', auth.agent.id)
    }

    const { data: obras, error } = await query

    if (error) throw error

    return NextResponse.json({ success: true, obras: obras || [] })
  } catch (error) {
    console.error('Error fetching obras:', error)
    return NextResponse.json({ error: 'Error al obtener obras' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const body = await request.json()
    const db = await clienteDe(auth)

    // Auto-assign agent if not admin
    if (!body.agent_id && !auth.isAdmin) {
      body.agent_id = auth.agent.id
    }

    const { data: obra, error: obraError } = await db
      .from('obras')
      .insert({
        nombre: body.nombre,
        descripcion: body.descripcion || null,
        ubicacion: body.ubicacion || null,
        metros_cuadrados: body.metros_cuadrados || null,
        presupuesto_preliminar: body.presupuesto_preliminar || null,
        presupuesto_definitivo: body.presupuesto_definitivo || null,
        cotizacion_id: body.cotizacion_id || null,
        fecha_inicio: body.fecha_inicio || null,
        fecha_fin_estimada: body.fecha_fin_estimada || null,
        estado: body.estado || 'planificacion',
        agent_id: body.agent_id || null,
        lead_id: body.lead_id || null,
        notas: body.notas || null,
      })
      .select()
      .single()

    if (obraError) throw obraError

    // Auto-create the 14 phases
    const fases = FASES_DEFAULT.map((nombre, index) => ({
      obra_id: obra.id,
      nombre,
      orden: index + 1,
      avance: 0,
      estado: 'pendiente',
    }))

    const { error: fasesError } = await db.from('obra_fases').insert(fases)
    if (fasesError) throw fasesError

    // Fetch the complete obra with phases
    const { data: obraCompleta } = await db
      .from('obras')
      .select('*, obra_fases(id, nombre, orden, avance, estado)')
      .eq('id', obra.id)
      .single()

    return NextResponse.json({ success: true, obra: obraCompleta }, { status: 201 })
  } catch (error) {
    console.error('Error creating obra:', error)
    return NextResponse.json({ error: 'Error al crear obra' }, { status: 400 })
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Solo admins pueden eliminar obras' }, { status: 403 })

  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'ID requerido' }, { status: 400 })

    const db = await clienteDe(auth)
    const { error } = await db.from('obras').delete().eq('id', id)
    if (error) throw error

    return NextResponse.json({ success: true, message: 'Obra eliminada' })
  } catch (error) {
    console.error('Error deleting obra:', error)
    return NextResponse.json({ error: 'Error al eliminar obra' }, { status: 400 })
  }
}
