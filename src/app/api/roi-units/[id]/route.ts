import { NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { aProducto, aUnidad, camposUnidad, TABLA } from '@/lib/unidades'
import { clienteDe, clienteDeOServicio } from '@/lib/cliente-empresa'

// Una unidad del simulador = un producto del Catálogo 321 (lib/unidades.ts).
interface RouteContext { params: Promise<{ id: string }> }

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params
  // Con sesión: solo las unidades de su empresa. Sin sesión (la calculadora pública abre una unidad por su enlace): como siempre.
  const { data, error } = await (await clienteDeOServicio(await verifyAuth(_request))).from(TABLA).select(camposUnidad).eq('id', id).maybeSingle()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!data) return NextResponse.json({ error: 'Unidad no encontrada' }, { status: 404 })
  return NextResponse.json({ unit: aUnidad(data) })
}

export async function PUT(request: Request, context: RouteContext) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Acceso denegado. Se requiere rol de administrador.' }, { status: 403 })
  const { id } = await context.params
  let body: Record<string, unknown>
  try { body = await request.json() } catch { return NextResponse.json({ error: 'Body inválido' }, { status: 400 }) }
  const updates = aProducto(body)
  if (!Object.keys(updates).length) return NextResponse.json({ error: 'Nada que actualizar' }, { status: 400 })
  const { data, error } = await (await clienteDe(auth)).from(TABLA)
    .update({ ...updates, updated_at: new Date().toISOString() }).eq('id', id).select(camposUnidad).single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ unit: aUnidad(data) })
}

// Borrar una unidad la desactiva: el producto puede tener anuncios o cálculos que lo citan.
export async function DELETE(request: Request, context: RouteContext) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Acceso denegado. Se requiere rol de administrador.' }, { status: 403 })
  const { id } = await context.params
  const { error } = await (await clienteDe(auth)).from(TABLA).update({ activo: false, updated_at: new Date().toISOString() }).eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
