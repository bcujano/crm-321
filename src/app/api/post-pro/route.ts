import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { verifyAuth } from '@/lib/auth-helpers'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = getServiceClient()

    // Get CRM properties
    const { data: properties } = await db
      .from('properties')
      .select('id, nombre, direccion, precio, tipo, ciudad, habitaciones, banos, parqueaderos, metros_construccion, amenidades')
      .order('created_at', { ascending: false })

    // Get Admin-Airbnb properties
    const { data: airbnbProps } = await db
      .from('propiedades_admin')
      .select('id, nombre, direccion, ciudad, tipo_admin, num_habitaciones, num_banos, capacidad_huespedes, amenities, estado')
      .eq('estado', 'activo')
      .order('created_at', { ascending: false })

    // Get all publications
    const { data: publicaciones } = await db
      .from('publicaciones_postpro')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200)

    // Compute stats
    const pubs = publicaciones || []
    const now = new Date()
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    const pubsThisMonth = pubs.filter((p: any) => p.created_at?.startsWith(thisMonth))
    const publishedIG = pubs.filter((p: any) => p.publicado_instagram)

    // Properties that have never been published or last published > 30 days ago
    const allProps = [
      ...(properties || []).map((p: any) => ({ ...p, source: 'properties' })),
      ...(airbnbProps || []).map((p: any) => ({ ...p, source: 'admin_airbnb' })),
    ]

    const alertas: any[] = []
    for (const prop of allProps) {
      const propPubs = pubs.filter(
        (p: any) => p.propiedad_id === prop.id && p.propiedad_source === prop.source
      )
      if (propPubs.length === 0) {
        alertas.push({ ...prop, alerta: 'Sin contenido generado', dias: null })
      } else {
        const lastPub = propPubs[0]
        const daysSince = Math.floor((now.getTime() - new Date(lastPub.created_at).getTime()) / (1000 * 60 * 60 * 24))
        if (daysSince > 30) {
          alertas.push({ ...prop, alerta: `${daysSince} días sin contenido nuevo`, dias: daysSince })
        }
      }
    }

    return NextResponse.json({
      success: true,
      properties: properties || [],
      airbnb_properties: airbnbProps || [],
      publicaciones: pubs,
      stats: {
        total_publicaciones: pubs.length,
        publicaciones_mes: pubsThisMonth.length,
        publicadas_instagram: publishedIG.length,
        propiedades_con_contenido: new Set(pubs.map((p: any) => `${p.propiedad_source}-${p.propiedad_id}`)).size,
      },
      alertas,
    })
  } catch (error) {
    console.error('Error fetching post-pro data:', error)
    return NextResponse.json({ error: 'Error fetching data' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = getServiceClient()
    const body = await request.json()
    const { action } = body

    if (action === 'register_publication') {
      const { data, error } = await db
        .from('publicaciones_postpro')
        .insert({
          propiedad_source: body.propiedad_source,
          propiedad_id: body.propiedad_id,
          propiedad_nombre: body.propiedad_nombre,
          tipo: body.tipo || 'post',
          listing_id_postpro: body.listing_id_postpro || null,
          caption: body.caption || null,
          publicado_instagram: body.publicado_instagram || false,
          fecha_publicacion: body.publicado_instagram ? new Date().toISOString() : null,
          postpro_url: body.postpro_url || null,
          created_by: auth.agent.id,
        })
        .select()
        .single()
      if (error) throw error
      return NextResponse.json({ success: true, publicacion: data })
    }

    if (action === 'mark_published') {
      const { data, error } = await db
        .from('publicaciones_postpro')
        .update({ publicado_instagram: true, fecha_publicacion: new Date().toISOString() })
        .eq('id', body.id)
        .select()
        .single()
      if (error) throw error
      return NextResponse.json({ success: true, publicacion: data })
    }

    if (action === 'delete') {
      const { error } = await db
        .from('publicaciones_postpro')
        .delete()
        .eq('id', body.id)
      if (error) throw error
      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: 'Action not recognized' }, { status: 400 })
  } catch (error) {
    console.error('Error in post-pro action:', error)
    return NextResponse.json({ error: 'Error processing action' }, { status: 400 })
  }
}
