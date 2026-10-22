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
    const { id } = await params
    const db = await clienteDe(auth)

    const { data: obra, error } = await db
      .from('obras')
      .select('*, obra_fases(*, obra_registros:obra_registros(id, tipo, descripcion, foto_url, monto, fecha, autor, created_at)), obra_registros(id, tipo, descripcion, foto_url, monto, fecha, autor, fase_id, created_at)')
      .eq('id', id)
      .order('orden', { referencedTable: 'obra_fases', ascending: true })
      .order('created_at', { referencedTable: 'obra_registros', ascending: false })
      .single()

    if (error) throw error

    // Non-admin can only see their own assigned obras
    if (!auth.isAdmin && obra.agent_id !== auth.agent.id) {
      return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
    }

    // Calculate stats
    const registros = obra.obra_registros || []
    const totalGastos = registros
      .filter((r: any) => r.tipo === 'gasto' && r.monto)
      .reduce((sum: number, r: any) => sum + Number(r.monto), 0)
    const totalFotos = registros.filter((r: any) => r.foto_url).length

    return NextResponse.json({
      success: true,
      obra,
      stats: {
        total_gastos: totalGastos,
        total_fotos: totalFotos,
        total_registros: registros.length,
      },
    })
  } catch (error) {
    console.error('Error fetching obra:', error)
    return NextResponse.json({ error: 'Obra no encontrada' }, { status: 404 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { id } = await params
    const body = await request.json()
    const db = await clienteDe(auth)

    // Verify ownership for non-admins
    if (!auth.isAdmin) {
      const { data: existing } = await db.from('obras').select('agent_id').eq('id', id).single()
      if (existing?.agent_id !== auth.agent.id) {
        return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
      }
    }

    // If updating a phase
    if (body.fase_id) {
      const faseUpdates: Record<string, unknown> = {}
      if (body.fase_avance !== undefined) faseUpdates.avance = body.fase_avance
      if (body.fase_estado !== undefined) faseUpdates.estado = body.fase_estado
      if (body.fase_fecha_inicio !== undefined) faseUpdates.fecha_inicio = body.fase_fecha_inicio
      if (body.fase_fecha_fin_estimada !== undefined) faseUpdates.fecha_fin_estimada = body.fase_fecha_fin_estimada
      if (body.fase_fecha_fin_real !== undefined) faseUpdates.fecha_fin_real = body.fase_fecha_fin_real
      if (body.fase_notas !== undefined) faseUpdates.notas = body.fase_notas

      const { error: faseError } = await db
        .from('obra_fases')
        .update(faseUpdates)
        .eq('id', body.fase_id)

      if (faseError) throw faseError

      // Recalculate global avance as average of all phase avances
      const { data: fases } = await db
        .from('obra_fases')
        .select('avance')
        .eq('obra_id', id)

      if (fases && fases.length > 0) {
        const avgAvance = fases.reduce((sum: number, f: any) => sum + Number(f.avance), 0) / fases.length
        await db.from('obras').update({
          avance_global: Math.round(avgAvance * 100) / 100,
          updated_at: new Date().toISOString(),
        }).eq('id', id)
      }

      // Return updated obra
      const { data: obra } = await db
        .from('obras')
        .select('*, obra_fases(id, nombre, orden, avance, estado, fecha_inicio, fecha_fin_estimada, fecha_fin_real, notas)')
        .eq('id', id)
        .order('orden', { referencedTable: 'obra_fases', ascending: true })
        .single()

      return NextResponse.json({ success: true, obra })
    }

    // Update obra fields
    const obraUpdates: Record<string, unknown> = { updated_at: new Date().toISOString() }
    const allowedFields = [
      'nombre', 'descripcion', 'ubicacion', 'metros_cuadrados',
      'presupuesto_preliminar', 'presupuesto_definitivo', 'cotizacion_id',
      'fecha_inicio', 'fecha_fin_estimada', 'fecha_fin_real',
      'estado', 'agent_id', 'lead_id', 'notas',
    ]
    for (const field of allowedFields) {
      if (body[field] !== undefined) obraUpdates[field] = body[field]
    }
    // Only admins can reassign obras
    if (body.agent_id && !auth.isAdmin) {
      obraUpdates.agent_id = auth.agent.id
    }

    const { data: obra, error } = await db
      .from('obras')
      .update(obraUpdates)
      .eq('id', id)
      .select('*, obra_fases(id, nombre, orden, avance, estado, fecha_inicio, fecha_fin_estimada, fecha_fin_real, notas)')
      .order('orden', { referencedTable: 'obra_fases', ascending: true })
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, obra })
  } catch (error) {
    console.error('Error updating obra:', error)
    return NextResponse.json({ error: 'Error al actualizar obra' }, { status: 400 })
  }
}

// POST: Add a registro (bitacora entry)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { id } = await params
    const body = await request.json()
    const db = await clienteDe(auth)

    // Verify ownership for non-admins
    if (!auth.isAdmin) {
      const { data: existing } = await db.from('obras').select('agent_id').eq('id', id).single()
      if (existing?.agent_id !== auth.agent.id) {
        return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
      }
    }

    const { data: registro, error } = await db
      .from('obra_registros')
      .insert({
        obra_id: id,
        fase_id: body.fase_id || null,
        tipo: body.tipo || 'nota',
        descripcion: body.descripcion,
        foto_url: body.foto_url || null,
        monto: body.monto || null,
        fecha: body.fecha || new Date().toISOString().split('T')[0],
        autor: auth.agent.nombre,
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, registro }, { status: 201 })
  } catch (error) {
    console.error('Error creating registro:', error)
    return NextResponse.json({ error: 'Error al crear registro' }, { status: 400 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Solo admins pueden eliminar obras' }, { status: 403 })

  try {
    const { id } = await params
    const db = await clienteDe(auth)

    const { error } = await db.from('obras').delete().eq('id', id)
    if (error) throw error

    return NextResponse.json({ success: true, message: 'Obra eliminada' })
  } catch (error) {
    console.error('Error deleting obra:', error)
    return NextResponse.json({ error: 'Error al eliminar obra' }, { status: 400 })
  }
}
