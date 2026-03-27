import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { verifyAuth } from '@/lib/auth-helpers'

const TABLE = 'mantenimiento_propiedad'

function calcularProximaFecha(fechaBase: string, frecuencia: string): string {
  const fecha = new Date(fechaBase)
  switch (frecuencia) {
    case 'semanal': fecha.setDate(fecha.getDate() + 7); break
    case 'quincenal': fecha.setDate(fecha.getDate() + 15); break
    case 'mensual': fecha.setMonth(fecha.getMonth() + 1); break
    case 'bimestral': fecha.setMonth(fecha.getMonth() + 2); break
    case 'trimestral': fecha.setMonth(fecha.getMonth() + 3); break
    case 'semestral': fecha.setMonth(fecha.getMonth() + 6); break
    case 'anual': fecha.setFullYear(fecha.getFullYear() + 1); break
    default: fecha.setMonth(fecha.getMonth() + 1); break
  }
  return fecha.toISOString().split('T')[0]
}

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = getServiceClient()
    const { searchParams } = new URL(request.url)
    const propiedad_id = searchParams.get('propiedad_id')
    const tipo = searchParams.get('tipo')
    const estado = searchParams.get('estado')

    let query = db.from(TABLE).select('*').order('fecha_programada', { ascending: true })
    if (propiedad_id) query = query.eq('propiedad_id', propiedad_id)
    if (tipo) query = query.eq('tipo', tipo)
    if (estado) query = query.eq('estado', estado)

    const { data: mantenimientos, error } = await query
    if (error) throw error

    const items = mantenimientos || []
    const hoy = new Date()
    const en30dias = new Date()
    en30dias.setDate(en30dias.getDate() + 30)
    const hoyStr = hoy.toISOString().split('T')[0]
    const en30Str = en30dias.toISOString().split('T')[0]

    const proximos = items.filter((m: any) =>
      m.estado !== 'completado' &&
      m.fecha_programada >= hoyStr &&
      m.fecha_programada <= en30Str
    )

    return NextResponse.json({ success: true, mantenimientos: items, proximos })
  } catch (error) {
    console.error('Error fetching mantenimiento:', error)
    return NextResponse.json({ error: 'Error fetching data' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = getServiceClient()
    const body = await request.json()

    // Auto-calculate proxima_fecha for recurring maintenance
    if (body.recurrente && body.frecuencia && body.fecha_programada && !body.proxima_fecha) {
      body.proxima_fecha = calcularProximaFecha(body.fecha_programada, body.frecuencia)
    }

    const { data: mantenimiento, error } = await db
      .from(TABLE)
      .insert(body)
      .select()
      .single()
    if (error) throw error

    return NextResponse.json({ success: true, mantenimiento }, { status: 201 })
  } catch (error) {
    console.error('Error creating mantenimiento:', error)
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

    // If marking as completado and it's recurrente, auto-calculate next proxima_fecha
    if (updates.estado === 'completado') {
      const { data: existing } = await db
        .from(TABLE)
        .select('recurrente, frecuencia, fecha_programada')
        .eq('id', id)
        .single()

      if (existing?.recurrente && existing.frecuencia) {
        const baseDate = updates.fecha_programada || existing.fecha_programada
        updates.proxima_fecha = calcularProximaFecha(baseDate, existing.frecuencia)
      }
    }

    const { data: mantenimiento, error } = await db
      .from(TABLE)
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error

    return NextResponse.json({ success: true, mantenimiento })
  } catch (error) {
    console.error('Error updating mantenimiento:', error)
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
    console.error('Error deleting mantenimiento:', error)
    return NextResponse.json({ error: 'Error deleting record' }, { status: 400 })
  }
}
