import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { limitar } from '@/lib/limite-peticiones'

// Public API — no auth required
export async function GET(request: NextRequest) {
  const limite = limitar(request, 'catalogo', 60, 60_000)
  if (limite) return limite
  const db = getServiceClient()
  const { searchParams } = new URL(request.url)
  const categoria = searchParams.get('categoria')

  let query = db.from('catalogo_321').select('id, nombre, categoria, subcategoria, descripcion_corta, precio, precio_desde, precio_hasta, moneda, galeria, video_url, dimensiones, materiales, tiempo_entrega, destacado, especificaciones')
    .eq('activo', true).order('destacado', { ascending: false }).order('orden', { ascending: true })
  if (categoria) query = query.eq('categoria', categoria)
  const { data } = await query
  return NextResponse.json({ success: true, products: data || [] })
}
