import { NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { aProducto, aUnidad, camposUnidad, consultaUnidades, TABLA } from '@/lib/unidades'
import { clienteDe } from '@/lib/cliente-empresa'

// Unidades del simulador. Leen y escriben en el Catálogo 321 (lib/unidades.ts): un solo lugar por precio.
export async function GET(request: Request) {
  const url = new URL(request.url)
  const includeInactive = url.searchParams.get('include_inactive') === 'true'
  let query = consultaUnidades()
  if (includeInactive) {
    const auth = await verifyAuth(request)
    if (!auth || !auth.isAdmin) {
      return NextResponse.json({ error: 'Se requiere autenticación de administrador para ver unidades inactivas' }, { status: 403 })
    }
  } else {
    query = query.eq('activo', true)
  }
  const { data, error } = await query.order('orden', { ascending: true })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ units: (data || []).map(aUnidad) })
}

export async function POST(request: Request) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Acceso denegado. Se requiere rol de administrador.' }, { status: 403 })
  let body: Record<string, unknown>
  try { body = await request.json() } catch { return NextResponse.json({ error: 'Body inválido' }, { status: 400 }) }
  if (!body.nombre || body.precio === undefined || body.metros_cuadrados === undefined) {
    return NextResponse.json({ error: 'Se requieren nombre, precio y metros_cuadrados' }, { status: 400 })
  }
  const { data, error } = await (await clienteDe(auth)).from(TABLA)
    .insert({ ...aProducto({ orden: 0, activo: true, imagenes: [], ...body }), categoria: 'cargotectura', moneda: 'USD' })
    .select(camposUnidad).single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ unit: aUnidad(data) })
}
