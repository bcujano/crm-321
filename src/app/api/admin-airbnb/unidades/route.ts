import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

const TABLE = 'unidades_vivienda'

// Columnas reales de unidades_vivienda (sql/015_admin_airbnb_pro.sql)
const COLUMNAS = [
  'propiedad_id', 'codigo', 'tipo', 'metros_cuadrados', 'ocupante_nombre',
  'ocupante_telefono', 'ocupante_email', 'tipo_contrato', 'fecha_inicio_contrato',
  'fecha_fin_contrato', 'renta_mensual', 'alicuota_mensual', 'estado', 'notas',
]
const TIPOS = ['departamento', 'suite', 'habitacion', 'local_comercial', 'oficina', 'bodega', 'parqueadero']
const TIPOS_CONTRATO = ['arriendo_largo', 'airbnb', 'vacio', 'comodato']
const ESTADOS = ['ocupada', 'disponible', 'mantenimiento', 'reservada']

// Traduce lo que envía la interfaz (metros, renta, alicuota) a las columnas reales
// y descarta valores que violarían los CHECK de la tabla
function aColumnas(body: any): Record<string, unknown> {
  const src: any = { ...body }
  if (src.metros !== undefined && src.metros_cuadrados === undefined) src.metros_cuadrados = src.metros
  if (src.renta !== undefined && src.renta_mensual === undefined) src.renta_mensual = src.renta
  if (src.alicuota !== undefined && src.alicuota_mensual === undefined) src.alicuota_mensual = src.alicuota
  if (src.tipo === 'local') src.tipo = 'local_comercial'
  if (src.tipo_contrato === 'arriendo') src.tipo_contrato = 'arriendo_largo'

  const data: Record<string, unknown> = {}
  for (const col of COLUMNAS) {
    if (src[col] !== undefined) data[col] = src[col]
  }
  if (data.tipo !== undefined && !TIPOS.includes(data.tipo as string)) delete data.tipo
  if (data.tipo_contrato !== undefined && data.tipo_contrato !== null && !TIPOS_CONTRATO.includes(data.tipo_contrato as string)) data.tipo_contrato = null
  if (data.estado !== undefined && !ESTADOS.includes(data.estado as string)) delete data.estado
  return data
}

// Alias de lectura para la interfaz (u.metros, u.renta, u.alicuota)
function conAlias(u: any) {
  return { ...u, metros: u.metros_cuadrados, renta: u.renta_mensual, alicuota: u.alicuota_mensual }
}

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = await clienteDe(auth)
    const { searchParams } = new URL(request.url)
    const propiedad_id = searchParams.get('propiedad_id')
    const estado = searchParams.get('estado')

    let query = db.from(TABLE).select('*').order('created_at', { ascending: false })
    if (propiedad_id) query = query.eq('propiedad_id', propiedad_id)
    if (estado) query = query.eq('estado', estado)

    const { data: unidades, error } = await query
    if (error) throw error

    const items = (unidades || []).map(conAlias)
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
    const db = await clienteDe(auth)
    const body = await request.json()

    const { data: unidad, error } = await db
      .from(TABLE)
      .insert(aColumnas(body))
      .select()
      .single()
    if (error) throw error

    return NextResponse.json({ success: true, unidad: conAlias(unidad) }, { status: 201 })
  } catch (error) {
    console.error('Error creating unidad:', error)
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

    const { data: unidad, error } = await db
      .from(TABLE)
      .update({ ...aColumnas(updates), updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error

    return NextResponse.json({ success: true, unidad: conAlias(unidad) })
  } catch (error) {
    console.error('Error updating unidad:', error)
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
    console.error('Error deleting unidad:', error)
    return NextResponse.json({ error: 'Error deleting record' }, { status: 400 })
  }
}
