import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

const TABLE = 'pagos_servicios'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = await clienteDe(auth)
    const { searchParams } = new URL(request.url)
    const propiedad_id = searchParams.get('propiedad_id')
    const servicio = searchParams.get('servicio')
    const estado = searchParams.get('estado')
    const periodo = searchParams.get('periodo')

    let query = db.from(TABLE).select('*').order('fecha_vencimiento', { ascending: false })
    if (propiedad_id) query = query.eq('propiedad_id', propiedad_id)
    if (servicio) query = query.eq('servicio', servicio)
    if (periodo) query = query.eq('periodo', periodo)

    const { data: pagos, error } = await query
    if (error) throw error

    const hoy = new Date().toISOString().split('T')[0]

    // Auto-calculate: treat pendiente + past due as vencido
    const items = (pagos || []).map((p: any) => ({
      ...p,
      estado_calculado: (p.estado === 'pendiente' && p.fecha_vencimiento && p.fecha_vencimiento < hoy)
        ? 'vencido'
        : p.estado,
    }))

    // Filter by estado if requested (uses calculated estado)
    const filtered = estado ? items.filter((p: any) => p.estado_calculado === estado) : items

    const summary = {
      total_pagado: filtered
        .filter((p: any) => p.estado_calculado === 'pagado')
        .reduce((sum: number, p: any) => sum + (parseFloat(p.monto) || 0), 0),
      total_pendiente: filtered
        .filter((p: any) => p.estado_calculado === 'pendiente')
        .reduce((sum: number, p: any) => sum + (parseFloat(p.monto) || 0), 0),
      total_vencido: filtered
        .filter((p: any) => p.estado_calculado === 'vencido')
        .reduce((sum: number, p: any) => sum + (parseFloat(p.monto) || 0), 0),
    }

    return NextResponse.json({ success: true, pagos: filtered, summary })
  } catch (error) {
    console.error('Error fetching pagos-servicios:', error)
    return NextResponse.json({ error: 'Error fetching data' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = await clienteDe(auth)
    const body = await request.json()

    const { data: pago, error } = await db
      .from(TABLE)
      .insert(body)
      .select()
      .single()
    if (error) throw error

    return NextResponse.json({ success: true, pago }, { status: 201 })
  } catch (error) {
    console.error('Error creating pago-servicio:', error)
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

    const { data: pago, error } = await db
      .from(TABLE)
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error

    return NextResponse.json({ success: true, pago })
  } catch (error) {
    console.error('Error updating pago-servicio:', error)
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
    console.error('Error deleting pago-servicio:', error)
    return NextResponse.json({ error: 'Error deleting record' }, { status: 400 })
  }
}
