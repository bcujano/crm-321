import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { refrescarPrecios } from '@/lib/precios/servidor'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const db = await clienteDe(auth)
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  const categoria = searchParams.get('categoria')

  if (id) {
    const { data, error } = await db.from('catalogo_321').select('*').eq('id', id).single()
    if (error) return NextResponse.json({ error: error.message }, { status: 404 })
    return NextResponse.json({ success: true, product: data })
  }

  let query = db.from('catalogo_321').select('*').order('orden', { ascending: true }).order('created_at', { ascending: false })
  if (categoria) query = query.eq('categoria', categoria)
  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, products: data || [] })
}

// Un precio es oficial (y el agente de WhatsApp lo puede dar) cuando alguien lo fijó aquí: se guarda
// quién y cuándo. Así el catálogo del CRM es la única fuente de precios, sin hojas paralelas.
function marcarPrecio(datos: Record<string, unknown>, quien: string) {
  if (['precio', 'precio_desde', 'precio_hasta'].some((k) => k in datos) && !datos.precio_fuente) {
    datos.precio_fuente = `Fijado en el Catálogo 321 por ${quien}`
    datos.precio_actualizado_at = new Date().toISOString()
  }
  return datos
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const db = await clienteDe(auth)
  const body = marcarPrecio(await request.json(), auth.agent.nombre || 'el equipo')
  const { data, error } = await db.from('catalogo_321').insert(body).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  refrescarPrecios()
  return NextResponse.json({ success: true, product: data })
}

export async function PATCH(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const db = await clienteDe(auth)
  const body = await request.json()
  const { id, ...resto } = body
  // La cargotectura no se edita a mano: su precio sale del cálculo y se publica con el script (un precio, un lugar).
  const { data: actual } = await db.from('catalogo_321').select('especificaciones').eq('id', id).maybeSingle()
  if ((actual?.especificaciones as Record<string, unknown> | null)?.origen === 'cargotectura.py') {
    for (const k of ['precio', 'precio_desde', 'precio_hasta', 'precio_fuente', 'especificaciones', 'metros_cuadrados']) delete resto[k]
  }
  const updates = marcarPrecio(resto, auth.agent.nombre || 'el equipo')
  updates.updated_at = new Date().toISOString()
  const { data, error } = await db.from('catalogo_321').update(updates).eq('id', id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  refrescarPrecios()
  return NextResponse.json({ success: true, product: data })
}

export async function DELETE(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const db = await clienteDe(auth)
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id requerido' }, { status: 400 })
  await db.from('catalogo_321').delete().eq('id', id)
  refrescarPrecios()
  return NextResponse.json({ success: true })
}
