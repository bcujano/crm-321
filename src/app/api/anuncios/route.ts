// Catálogo de anuncios: listar, sincronizar con Meta y confirmar producto y precio de cada anuncio.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { sincronizarAnuncios } from '@/lib/anuncios'
import { clienteDe } from '@/lib/cliente-empresa'

export const maxDuration = 60

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const s = await clienteDe(auth)
  const [{ data: anuncios, error }, { data: productos }] = await Promise.all([
    s.from('anuncios').select('*').order('creado_en', { ascending: false }),
    s.from('catalogo_321').select('id,nombre,precio,precio_desde,metros_cuadrados,categoria').eq('activo', true).order('orden'),
  ])
  if (error) return NextResponse.json({ error: 'Falta aplicar la migración 040 en Supabase', falta_sql: true }, { status: 500 })
  return NextResponse.json({ anuncios: anuncios || [], productos: productos || [] })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  try {
    return NextResponse.json(await sincronizarAnuncios())
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo sincronizar' }, { status: 500 })
  }
}

/** Una persona confirma de qué producto habla el anuncio y a qué precio. */
export async function PATCH(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const b = await request.json().catch(() => ({}))
  if (!b.id) return NextResponse.json({ error: 'Falta el anuncio' }, { status: 400 })
  const s = await clienteDe(auth)
  const precio = b.precio_anuncio === null || b.precio_anuncio === '' ? null : Number(b.precio_anuncio)
  let es_promo: boolean | null = null
  if (b.producto_id && precio) {
    const { data: p } = await s.from('catalogo_321').select('precio').eq('id', b.producto_id).maybeSingle()
    // Promoción = el anuncio muestra menos que el catálogo. Se calcula, no se escribe a mano.
    if (p?.precio) es_promo = precio < Number(p.precio)
  }
  const { data, error } = await s.from('anuncios').update({
    producto_id: b.producto_id || null, precio_anuncio: precio, es_promo,
    promo_hasta: b.promo_hasta || null, revisado: true, updated_at: new Date().toISOString(),
  }).eq('id', b.id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ anuncio: data })
}
