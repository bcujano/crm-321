import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

// GET - search catalog
export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { searchParams } = new URL(request.url)
    const q = searchParams.get('q') || ''
    const categoria = searchParams.get('categoria') || null
    const limit = Math.min(Number(searchParams.get('limit') || '50'), 1000)

    const db = await clienteDe(auth)

    if (q.trim()) {
      // Use the search function
      const { data, error } = await db.rpc('search_catalogo', {
        search_query: q.trim(),
        cat_filter: categoria,
        lim: limit,
      })
      if (error) throw error
      return NextResponse.json({ success: true, items: data || [] })
    }

    // No search query — list by category
    let query = db
      .from('catalogo_rubros')
      .select('id, codigo, categoria, subcategoria, descripcion, unidad, costo_materiales, costo_mano_obra, costo_equipo, costo_directo, precio_desde, precio_hasta')
      .order('ref', { ascending: true })
      .limit(limit)

    if (categoria) {
      query = query.eq('categoria', categoria)
    }

    const { data, error } = await query
    if (error) throw error

    return NextResponse.json({ success: true, items: data || [] })
  } catch (error) {
    console.error('Error searching catalog:', error)
    return NextResponse.json({ error: 'Error en búsqueda de catálogo' }, { status: 500 })
  }
}

// GET categories list
export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { action } = await request.json()

    if (action === 'categories') {
      const db = await clienteDe(auth)
      const { data, error } = await db
        .from('catalogo_rubros')
        .select('categoria')
        .order('categoria')

      if (error) throw error

      // Unique categories with count
      const catMap = new Map<string, number>()
      for (const row of data || []) {
        catMap.set(row.categoria, (catMap.get(row.categoria) || 0) + 1)
      }
      const categories = Array.from(catMap.entries()).map(([name, count]) => ({ name, count }))

      return NextResponse.json({ success: true, categories })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    console.error('Error in catalog action:', error)
    return NextResponse.json({ error: 'Error en catálogo' }, { status: 500 })
  }
}
