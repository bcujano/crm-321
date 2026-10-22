import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = await clienteDe(auth)
    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || 'month'
    const customFrom = searchParams.get('from')
    const customTo = searchParams.get('to')

    // Calculate date range (Ecuador UTC-5)
    const now = new Date()
    let fromDate: string
    let toDate: string = now.toISOString()

    if (period === 'week') {
      const d = new Date(now)
      d.setDate(d.getDate() - 7)
      fromDate = d.toISOString()
    } else if (period === 'month') {
      const d = new Date(now)
      d.setMonth(d.getMonth() - 1)
      fromDate = d.toISOString()
    } else if (period === 'custom' && customFrom && customTo) {
      fromDate = new Date(customFrom).toISOString()
      toDate = new Date(customTo + 'T23:59:59').toISOString()
    } else {
      const d = new Date(now)
      d.setDate(d.getDate() - 30)
      fromDate = d.toISOString()
    }

    // Fetch all publications in range
    const { data: pubs } = await db
      .from('publicaciones_postpro')
      .select('*')
      .gte('created_at', fromDate)
      .lte('created_at', toDate)
      .order('created_at', { ascending: false })

    // Fetch scheduled posts
    const { data: scheduled } = await db
      .from('publicaciones_programadas')
      .select('*')
      .order('fecha_programada', { ascending: true })

    // Fetch all properties for context
    const { data: properties } = await db.from('properties').select('id, titulo, ref, tipo, operacion, ciudad')
    const { data: airbnbProps } = await db.from('propiedades_admin').select('id, nombre, tipo_admin, ciudad').eq('estado', 'activo')

    // Fetch campaigns
    const { data: campaigns } = await db.from('campanas_meta').select('*').order('created_at', { ascending: false })

    const allPubs = pubs || []
    const allScheduled = (scheduled || []).filter((s: any) => s.estado === 'pendiente')
    const allCampaigns = campaigns || []

    // KPIs
    const totalPubs = allPubs.length
    const igPubs = allPubs.filter((p: any) => p.publicado_instagram).length
    const byType: Record<string, number> = {}
    allPubs.forEach((p: any) => { byType[p.tipo] = (byType[p.tipo] || 0) + 1 })

    // Daily breakdown
    const dailyMap: Record<string, number> = {}
    allPubs.forEach((p: any) => {
      const d = (p.fecha_publicacion || p.created_at)?.substring(0, 10)
      if (d) dailyMap[d] = (dailyMap[d] || 0) + 1
    })
    const dailyBreakdown = Object.entries(dailyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({ date, count }))

    // By property
    const propMap: Record<string, any> = {}
    allPubs.forEach((p: any) => {
      const key = `${p.propiedad_source}-${p.propiedad_id}`
      if (!propMap[key]) {
        propMap[key] = {
          id: p.propiedad_id,
          source: p.propiedad_source,
          nombre: p.propiedad_nombre,
          total: 0,
          instagram: 0,
          tipos: {} as Record<string, number>,
          last_date: null as string | null,
          first_date: null as string | null,
        }
      }
      propMap[key].total++
      if (p.publicado_instagram) propMap[key].instagram++
      propMap[key].tipos[p.tipo] = (propMap[key].tipos[p.tipo] || 0) + 1
      const d = p.fecha_publicacion || p.created_at
      if (!propMap[key].last_date || d > propMap[key].last_date) propMap[key].last_date = d
      if (!propMap[key].first_date || d < propMap[key].first_date) propMap[key].first_date = d
    })
    const byProperty = Object.values(propMap).sort((a: any, b: any) => b.total - a.total)

    // Properties without content
    const allPropsList = [
      ...(properties || []).map((p: any) => ({ id: p.id, source: 'properties', nombre: p.titulo || p.ref || 'Sin nombre', ciudad: p.ciudad })),
      ...(airbnbProps || []).map((p: any) => ({ id: p.id, source: 'admin_airbnb', nombre: p.nombre, ciudad: p.ciudad })),
    ]
    const withContent = new Set(Object.keys(propMap))
    const withoutContent = allPropsList.filter(p => !withContent.has(`${p.source}-${p.id}`))

    // Campaign KPIs
    const activeCampaigns = allCampaigns.filter((c: any) => c.estado === 'activa').length
    const totalSpend = allCampaigns.reduce((sum: number, c: any) => sum + (c.metricas?.spend || 0), 0)
    const totalReach = allCampaigns.reduce((sum: number, c: any) => sum + (c.metricas?.reach || 0), 0)

    return NextResponse.json({
      success: true,
      period: { from: fromDate, to: toDate, label: period },
      kpis: {
        total_publicaciones: totalPubs,
        publicadas_instagram: igPubs,
        publicadas_facebook: allPubs.filter((p: any) => !p.publicado_instagram).length,
        borradores: allPubs.filter((p: any) => !p.publicado_instagram && !p.fecha_publicacion).length,
        programadas: allScheduled.length,
        propiedades_activas: byProperty.length,
        propiedades_sin_contenido: withoutContent.length,
      },
      by_type: byType,
      daily_breakdown: dailyBreakdown,
      by_property: byProperty,
      without_content: withoutContent,
      top_property: byProperty[0] || null,
      campaigns: {
        total: allCampaigns.length,
        active: activeCampaigns,
        total_spend: totalSpend,
        total_reach: totalReach,
        list: allCampaigns,
      },
      scheduled: allScheduled,
    })
  } catch (error: any) {
    console.error('Report error:', error)
    return NextResponse.json({ error: error.message || 'Error generando reporte' }, { status: 500 })
  }
}
