import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

const TABLE = 'mantenimientos'

// Columnas reales de mantenimientos (sql/015_admin_airbnb_pro.sql)
const COLUMNAS = [
  'propiedad_id', 'unidad_id', 'tipo', 'categoria', 'descripcion', 'asignado_a',
  'telefono_tecnico', 'fecha_programada', 'fecha_completada', 'costo', 'estado',
  'recurrente', 'frecuencia', 'proxima_fecha', 'notas',
]
// Valores permitidos por los CHECK de la tabla
const FRECUENCIAS = ['semanal', 'quincenal', 'mensual', 'trimestral', 'semestral', 'anual']
const CATEGORIAS = [
  'plomeria', 'electricidad', 'pintura', 'fumigacion', 'limpieza_profunda',
  'jardineria', 'piscina', 'cerrajeria', 'electrodomesticos', 'general',
]

function aColumnas(body: any): Record<string, unknown> {
  const data: Record<string, unknown> = {}
  for (const col of COLUMNAS) {
    if (body[col] !== undefined) data[col] = body[col]
  }
  // Compatibilidad: la columna real es fecha_completada y el estado inicial es 'programado'
  if (body.fecha_completado !== undefined && data.fecha_completada === undefined) data.fecha_completada = body.fecha_completado
  if (data.estado === 'pendiente') data.estado = 'programado'
  if (data.categoria !== undefined && !CATEGORIAS.includes(data.categoria as string)) data.categoria = 'general'
  if (data.frecuencia !== undefined && data.frecuencia !== null && !FRECUENCIAS.includes(data.frecuencia as string)) data.frecuencia = null
  return data
}

function calcularProximaFecha(fechaBase: string, frecuencia: string): string {
  const fecha = new Date(fechaBase)
  switch (frecuencia) {
    case 'semanal': fecha.setDate(fecha.getDate() + 7); break
    case 'quincenal': fecha.setDate(fecha.getDate() + 15); break
    case 'mensual': fecha.setMonth(fecha.getMonth() + 1); break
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
    const db = await clienteDe(auth)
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
    const db = await clienteDe(auth)
    const body = aColumnas(await request.json())
    if (!body.categoria) body.categoria = 'general' // categoria es NOT NULL
    if (body.estado === 'completado' && !body.fecha_completada) {
      body.fecha_completada = new Date().toISOString().split('T')[0]
    }

    // Auto-calculate proxima_fecha for recurring maintenance
    if (body.recurrente && body.frecuencia && body.fecha_programada && !body.proxima_fecha) {
      body.proxima_fecha = calcularProximaFecha(body.fecha_programada as string, body.frecuencia as string)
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
    const db = await clienteDe(auth)
    const { id, ...raw } = await request.json()
    if (!id) return NextResponse.json({ error: 'ID requerido' }, { status: 400 })
    const updates = aColumnas(raw)

    // If marking as completado and it's recurrente, auto-calculate next proxima_fecha
    if (updates.estado === 'completado') {
      const { data: existing } = await db
        .from(TABLE)
        .select('recurrente, frecuencia, fecha_programada, fecha_completada')
        .eq('id', id)
        .single()

      // Fecha de cierre: solo la primera vez que se marca como completado
      if (!updates.fecha_completada && !existing?.fecha_completada) {
        updates.fecha_completada = new Date().toISOString().split('T')[0]
      }

      if (existing?.recurrente && existing.frecuencia) {
        const baseDate = (updates.fecha_programada as string) || existing.fecha_programada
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
    const db = await clienteDe(auth)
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
