import { NextRequest, NextResponse } from 'next/server'
import { registrarEvento } from '@/lib/marketing/eventos'
import { verifyAuth } from '@/lib/auth-helpers'
import { promptDiseno } from '@/lib/vectorial/conocimiento'
import { EMPRESA } from '@/lib/empresa'
import { clienteDe } from '@/lib/cliente-empresa'

export const maxDuration = 60

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = await clienteDe(auth)

    // Get CRM properties
    const { data: properties } = await db
      .from('properties')
      .select('*')
      .order('created_at', { ascending: false })

    // Get Admin-Airbnb properties
    const { data: airbnbProps } = await db
      .from('propiedades_admin')
      .select('*')
      .eq('estado', 'activo')
      .order('created_at', { ascending: false })

    // Get Catálogo 321 products
    const { data: catalogoProducts } = await db
      .from('catalogo_321')
      .select('*')
      .eq('activo', true)
      .order('orden', { ascending: true })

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
      ...(catalogoProducts || []).map((p: any) => ({ ...p, source: 'catalogo_321' })),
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
      catalogo_products: catalogoProducts || [],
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
    const db = await clienteDe(auth)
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

    if (action === 'generate_caption') {
      const { property_data, content_type, tone } = body
      if (!property_data || !content_type) {
        return NextResponse.json({ error: 'property_data y content_type son requeridos' }, { status: 400 })
      }

      const OPENAI_API_KEY = process.env.OPENAI_API_KEY
      if (!OPENAI_API_KEY) {
        return NextResponse.json({ error: 'OPENAI_API_KEY no configurada' }, { status: 500 })
      }

      const lengthGuide: Record<string, string> = {
        post: '150-300 caracteres',
        carrusel: '100-200 caracteres',
        story: '50-100 caracteres',
        reel: '50-100 caracteres',
      }

      const propertyDetails = Object.entries(property_data)
        .filter(([, v]) => v !== null && v !== undefined && v !== '')
        .map(([k, v]) => `- ${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
        .join('\n')

      const userPrompt = `Genera exactamente 3 opciones de caption para una publicación de tipo "${content_type}" con tono "${tone || 'profesional'}" para la siguiente propiedad:

${propertyDetails}

Requisitos:
- Cada caption debe tener un ángulo diferente: informativo, emocional, urgente
- Incluye 5-8 hashtags relevantes por caption (inmobiliaria Ecuador, ciudad, tipo propiedad)
- Adapta la longitud al tipo de contenido: ${lengthGuide[content_type] || '150-300 caracteres'}
- Responde SOLO con un JSON array válido, sin markdown ni texto adicional
- Formato: [{"text": "caption aquí", "hashtags": ["#hashtag1", "#hashtag2"]}, ...]`

      const openaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-4.1-mini',
          messages: [
            {
              role: 'system',
              content: 'Eres un experto en marketing inmobiliario en Ecuador para ' + EMPRESA.nombre + '. Genera captions creativos para redes sociales (Instagram/Facebook/TikTok) en español.\n\n' + promptDiseno(),
            },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.8,
          max_tokens: 1500,
        }),
      })

      if (!openaiRes.ok) {
        const errData = await openaiRes.json().catch(() => ({}))
        throw new Error(errData.error?.message || `OpenAI API error: ${openaiRes.status}`)
      }

      const openaiData = await openaiRes.json()
      const rawContent = openaiData.choices?.[0]?.message?.content || '[]'

      let captions
      try {
        // Strip potential markdown code fences
        const cleaned = rawContent.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim()
        captions = JSON.parse(cleaned)
      } catch {
        captions = [{ text: rawContent, hashtags: [] }]
      }

      return NextResponse.json({ success: true, captions })
    }

    if (action === 'schedule_publication') {
      const { propiedad_source, propiedad_id, propiedad_nombre, tipo, caption, media_urls, plataformas, fecha_programada } = body
      if (!propiedad_id || !caption || !media_urls?.length || !fecha_programada) {
        return NextResponse.json({ error: 'Faltan datos requeridos para programar' }, { status: 400 })
      }

      // For reels/videos with Drive URLs, convert to Supabase Storage NOW (not at publish time)
      const isVideo = tipo === 'reel' || tipo === 'story'
      const processedUrls = [...media_urls]
      if (isVideo) {
        for (let i = 0; i < processedUrls.length; i++) {
          const url = processedUrls[i]
          const isDrive = /drive\.google\.com|lh3\.googleusercontent\.com/.test(url)
          if (isDrive) {
            let fileId = ''
            const m1 = url.match(/drive\.google\.com\/file\/d\/([^/]+)/)
            const m2 = url.match(/lh3\.googleusercontent\.com\/d\/([^?/]+)/)
            const m3 = url.match(/drive\.google\.com\/open\?id=([^&]+)/)
            if (m1) fileId = m1[1]
            else if (m2) fileId = m2[1]
            else if (m3) fileId = m3[1]
            if (fileId) {
              const downloadUrl = `https://drive.usercontent.google.com/download?id=${fileId}&export=download`
              console.log(`[Schedule] Pre-downloading video from Drive: ${downloadUrl}`)
              const response = await fetch(downloadUrl, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0' } })
              if (!response.ok) throw new Error(`Drive download failed: ${response.status}`)
              const buffer = Buffer.from(await response.arrayBuffer())
              if (buffer.length < 5000) throw new Error('Video too small or Drive requires confirmation. Make file publicly shared.')
              console.log(`[Schedule] Downloaded ${buffer.length} bytes, uploading to Storage...`)
              const storagePath = `temp/${Date.now()}-scheduled-video.mp4`
              const { error: upErr } = await db.storage.from('post-pro-temp').upload(storagePath, buffer, { contentType: 'video/mp4', upsert: true })
              if (upErr) throw new Error(`Storage upload: ${upErr.message}`)
              const { data: pubUrl } = db.storage.from('post-pro-temp').getPublicUrl(storagePath)
              processedUrls[i] = pubUrl.publicUrl
              console.log(`[Schedule] Video stored at: ${pubUrl.publicUrl}`)
            }
          }
        }
      }

      const { data, error } = await db.from('publicaciones_programadas').insert({
        propiedad_source, propiedad_id, propiedad_nombre, tipo: tipo || 'post',
        caption, media_urls: processedUrls, plataformas: plataformas || ['instagram'],
        fecha_programada, estado: 'pendiente', created_by: auth.agent.id,
        parametros: { origen: 'manual', herramienta: 'postpro' }, aprobado_por: auth.agent.id, aprobado_at: new Date().toISOString(),
      }).select().single()
      if (error) throw error
      // Trazabilidad (2026-10-30): la pieza manual queda con su ficha e historial como las de las fábricas
      await registrarEvento(db, data.id, 'creada', { herramienta: 'postpro', tipo: tipo || 'post' }, { id: auth.agent.id })
      await registrarEvento(db, data.id, 'programada', { cuando: fecha_programada }, { id: auth.agent.id })
      return NextResponse.json({ success: true, scheduled: data })
    }

    if (action === 'cancel_scheduled') {
      const { error } = await db.from('publicaciones_programadas')
        .update({ estado: 'cancelado' }).eq('id', body.id).neq('estado', 'publicado')
      if (error) throw error
      return NextResponse.json({ success: true })
    }

    if (action === 'delete_scheduled') {
      const { error } = await db.from('publicaciones_programadas')
        .delete().eq('id', body.id)
      if (error) throw error
      return NextResponse.json({ success: true })
    }

    if (action === 'get_scheduled') {
      const { data } = await db.from('publicaciones_programadas')
        .select('*').order('fecha_programada', { ascending: true })
      return NextResponse.json({ success: true, scheduled: data || [] })
    }

    return NextResponse.json({ error: 'Action not recognized' }, { status: 400 })
  } catch (error: any) {
    console.error('Error in post-pro action:', error)
    return NextResponse.json({ error: error.message || 'Error processing action' }, { status: 400 })
  }
}
