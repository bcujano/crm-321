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
    const { id: obra_id } = await params
    const { searchParams } = new URL(request.url)
    const estado = searchParams.get('estado')
    const proveedor_id = searchParams.get('proveedor_id')

    const db = await clienteDe(auth)
    let query = db
      .from('obra_pagos')
      .select('*, obra_proveedores(id, nombre)')
      .eq('obra_id', obra_id)
      .order('fecha_vencimiento', { ascending: true })

    if (estado) query = query.eq('estado', estado)
    if (proveedor_id) query = query.eq('proveedor_id', proveedor_id)

    const { data: pagos, error } = await query
    if (error) throw error

    // Calculate summary
    const hoy = new Date().toISOString().split('T')[0]
    const allPagos = pagos || []
    const total_pagado = allPagos
      .filter((p: any) => p.estado === 'pagado')
      .reduce((sum: number, p: any) => sum + Number(p.monto || 0), 0)
    const total_pendiente = allPagos
      .filter((p: any) => p.estado === 'pendiente')
      .reduce((sum: number, p: any) => sum + Number(p.monto || 0), 0)
    const total_vencido = allPagos
      .filter((p: any) => p.estado === 'pendiente' && p.fecha_vencimiento && p.fecha_vencimiento < hoy)
      .reduce((sum: number, p: any) => sum + Number(p.monto || 0), 0)

    return NextResponse.json({
      success: true,
      pagos: allPagos,
      summary: { total_pagado, total_pendiente, total_vencido },
    })
  } catch (error) {
    console.error('Error fetching pagos:', error)
    return NextResponse.json({ error: 'Error al obtener pagos' }, { status: 500 })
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

    // Solo columnas reales de obra_pagos; si no llega fecha, la BD pone CURRENT_DATE
    const { data: pago, error } = await db
      .from('obra_pagos')
      .insert({
        obra_id,
        proveedor_id: body.proveedor_id || null,
        concepto: body.concepto,
        monto: Number(body.monto) || 0,
        ...(body.fecha ? { fecha: body.fecha } : {}),
        fecha_vencimiento: body.fecha_vencimiento || null,
        metodo_pago: body.metodo_pago || null,
        nro_factura: body.nro_factura || null,
        comprobante_url: body.comprobante_url || null,
        estado: body.estado || 'pendiente',
        notas: body.notas || null,
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, pago }, { status: 201 })
  } catch (error) {
    console.error('Error creating pago:', error)
    return NextResponse.json({ error: 'Error al crear pago' }, { status: 400 })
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
    if (!body.id) return NextResponse.json({ error: 'ID de pago requerido' }, { status: 400 })

    const db = await clienteDe(auth)
    const updates: Record<string, unknown> = {}
    const allowedFields = [
      'proveedor_id', 'concepto', 'monto', 'fecha', 'fecha_vencimiento',
      'metodo_pago', 'nro_factura', 'comprobante_url', 'estado', 'notas',
    ]
    for (const field of allowedFields) {
      if (body[field] !== undefined) updates[field] = body[field]
    }

    const { data: pago, error } = await db
      .from('obra_pagos')
      .update(updates)
      .eq('id', body.id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, pago })
  } catch (error) {
    console.error('Error updating pago:', error)
    return NextResponse.json({ error: 'Error al actualizar pago' }, { status: 400 })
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
    if (!body.id) return NextResponse.json({ error: 'ID de pago requerido' }, { status: 400 })

    const db = await clienteDe(auth)
    const { error } = await db.from('obra_pagos').delete().eq('id', body.id)
    if (error) throw error

    return NextResponse.json({ success: true, message: 'Pago eliminado' })
  } catch (error) {
    console.error('Error deleting pago:', error)
    return NextResponse.json({ error: 'Error al eliminar pago' }, { status: 400 })
  }
}
