import { NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { verifyAuth } from '@/lib/auth-helpers'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const includeInactive = url.searchParams.get('include_inactive') === 'true'

  const db = getServiceClient()
  let query = db.from('roi_unit_types').select('*')

  if (includeInactive) {
    // Require admin auth to see inactive units
    const auth = await verifyAuth(request)
    if (!auth || !auth.isAdmin) {
      return NextResponse.json({ error: 'Se requiere autenticación de administrador para ver unidades inactivas' }, { status: 403 })
    }
    // No filter — return all
  } else {
    query = query.eq('activo', true)
  }

  const { data: units, error } = await query.order('orden', { ascending: true })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ units })
}

export async function POST(request: Request) {
  const auth = await verifyAuth(request)
  if (!auth) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }
  if (!auth.isAdmin) {
    return NextResponse.json({ error: 'Acceso denegado. Se requiere rol de administrador.' }, { status: 403 })
  }

  // Parse body
  let body: {
    nombre?: string
    precio?: number
    metros_cuadrados?: number
    tarifa_noche_sugerida?: number
    orden?: number
    activo?: boolean
    image_url?: string | null
  }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Body inválido' }, { status: 400 })
  }

  const { nombre, precio, metros_cuadrados, tarifa_noche_sugerida, orden, activo, image_url } = body
  if (!nombre || precio === undefined || metros_cuadrados === undefined) {
    return NextResponse.json(
      { error: 'Se requieren nombre, precio y metros_cuadrados' },
      { status: 400 },
    )
  }

  const db = getServiceClient()
  const { data: unit, error } = await db
    .from('roi_unit_types')
    .insert({
      nombre,
      precio,
      metros_cuadrados,
      tarifa_noche_sugerida: tarifa_noche_sugerida ?? null,
      orden: orden ?? 0,
      activo: activo ?? true,
      image_url: image_url ?? null,
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ unit })
}
