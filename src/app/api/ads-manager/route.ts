import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { getServiceClient } from '@/lib/supabase'

const META_ADS_API = 'https://graph.facebook.com/v22.0'

// Valid Meta Ads API CTA types (verified against official docs)
const VALID_CTAS = [
  'LEARN_MORE', 'CONTACT_US', 'WHATSAPP_MESSAGE', 'SHOP_NOW', 'GET_QUOTE',
  'SIGN_UP', 'SUBSCRIBE', 'ORDER_NOW', 'BUY_NOW', 'APPLY_NOW', 'BOOK_TRAVEL',
  'WATCH_MORE', 'GET_DIRECTIONS', 'CALL_NOW', 'MESSAGE_PAGE', 'DOWNLOAD',
]

function getEnv() {
  return {
    token: process.env.META_PAGE_ACCESS_TOKEN || '',
    adAccount: process.env.META_AD_ACCOUNT_ID || '',
    pageId: process.env.META_PAGE_ID || '',
    openaiKey: process.env.OPENAI_API_KEY || '',
  }
}

// GET - list campaigns with ad sets and ads
export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const db = getServiceClient()
  const { data: campaigns } = await db
    .from('campanas_meta')
    .select('*')
    .order('created_at', { ascending: false })

  const { data: adsets } = await db.from('ad_sets').select('*').order('created_at')
  const { data: ads } = await db.from('ads_meta').select('*').order('created_at')

  const result = (campaigns || []).map((c: any) => ({
    ...c,
    adsets: (adsets || [])
      .filter((s: any) => s.campaign_id === c.id)
      .map((s: any) => ({
        ...s,
        ads: (ads || []).filter((a: any) => a.adset_id === s.id),
      })),
  }))

  return NextResponse.json({ success: true, campaigns: result })
}

// POST - all actions
export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const db = getServiceClient()
  const body = await request.json()
  const { action } = body
  const env = getEnv()

  // ===== SEARCH INTERESTS via Meta Targeting Search API =====
  if (action === 'search_interests') {
    const { query } = body
    if (!query || query.length < 2 || !env.token) {
      return NextResponse.json({ success: true, interests: [] })
    }
    try {
      const res = await fetch(
        `${META_ADS_API}/search?type=adinterest&q=${encodeURIComponent(query)}&limit=15&locale=es_LA&access_token=${env.token}`
      )
      const data = await res.json()
      if (data.error) throw new Error(data.error.message)
      return NextResponse.json({
        success: true,
        interests: (data.data || []).map((i: any) => ({
          id: i.id,
          name: i.name,
          audience_size: i.audience_size_lower_bound || 0,
          path: i.path || [],
        })),
      })
    } catch (e: any) {
      return NextResponse.json({ success: true, interests: [], error: e.message })
    }
  }

  // ===== GET INSTAGRAM ACCOUNT linked to page =====
  if (action === 'get_instagram_account') {
    if (!env.token || !env.pageId) {
      return NextResponse.json({ success: true, instagram_account: null })
    }
    try {
      const res = await fetch(
        `${META_ADS_API}/${env.pageId}?fields=instagram_business_account{id,name,username,profile_picture_url}&access_token=${env.token}`
      )
      const data = await res.json()
      return NextResponse.json({
        success: true,
        instagram_account: data.instagram_business_account || null,
      })
    } catch {
      return NextResponse.json({ success: true, instagram_account: null })
    }
  }

  // ===== CAMPAIGN ACTIONS =====
  if (action === 'create_campaign') {
    const { nombre, objetivo, presupuesto_diario, fecha_inicio, fecha_fin, special_ad_category, budget_type } = body
    const isCBO = budget_type === 'cbo'
    if (!nombre || !fecha_inicio) return NextResponse.json({ error: 'nombre and fecha_inicio required' }, { status: 400 })

    let meta_campaign_id = null
    let estado = 'borrador'
    let error_mensaje = null

    if (env.token && env.adAccount) {
      try {
        const campPayload: any = {
          name: nombre,
          objective: objetivo || 'OUTCOME_AWARENESS',
          status: 'PAUSED',
          special_ad_categories: special_ad_category ? [special_ad_category] : [],
          is_adset_budget_sharing_enabled: isCBO ? 'true' : 'false',
          access_token: env.token,
        }
        if (isCBO) {
          campPayload.daily_budget = Math.round((presupuesto_diario || 5) * 100)
        }
        const res = await fetch(`${META_ADS_API}/${env.adAccount}/campaigns`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(campPayload),
        })
        const data = await res.json()
        if (data.error) throw new Error(data.error.error_user_msg || data.error.message)
        meta_campaign_id = data.id
        estado = 'pausada'
      } catch (e: any) {
        error_mensaje = e.message
        estado = 'error'
      }
    }

    const { data, error } = await db.from('campanas_meta').insert({
      nombre,
      objetivo: objetivo || 'OUTCOME_AWARENESS',
      presupuesto_diario: presupuesto_diario || 5,
      fecha_inicio,
      fecha_fin: fecha_fin || null,
      audiencia: { budget_type: budget_type || 'abo' },
      meta_campaign_id,
      estado,
      error_mensaje,
      created_by: auth.agent.id,
    }).select().single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ success: true, campaign: data })
  }

  // ===== ADSET ACTIONS =====
  if (action === 'create_adset') {
    const { campaign_id, nombre, presupuesto_diario, targeting, fecha_inicio } = body

    const { data: campaign } = await db.from('campanas_meta').select('*').eq('id', campaign_id).single()
    if (!campaign) return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })

    let meta_adset_id = null
    let estado = 'borrador'

    if (env.token && env.adAccount && campaign.meta_campaign_id) {
      try {
        const tgt = targeting || {}
        const metaTargeting: any = {
          age_min: tgt.age_min || 25,
          age_max: tgt.age_max || 55,
        }

        // Geo targeting — use countries for broader reach
        if (tgt.cities?.length > 0) {
          metaTargeting.geo_locations = {
            cities: tgt.cities.map((c: any) => ({ key: c.key, name: c.name })),
          }
        } else {
          metaTargeting.geo_locations = { countries: ['EC'] }
        }

        // Gender targeting: 0=all, 1=male, 2=female
        if (tgt.gender && tgt.gender !== 0) {
          metaTargeting.genders = [tgt.gender]
        }

        // Interest-based targeting — only pass interests with valid IDs from search API
        if (tgt.interests?.length > 0) {
          const validInterests = tgt.interests.filter((i: any) => i.id && i.name)
          if (validInterests.length > 0) {
            metaTargeting.flexible_spec = [{ interests: validInterests.map((i: any) => ({ id: String(i.id), name: i.name })) }]
          }
        }

        // Advantage audience (required in v22.0)
        metaTargeting.targeting_automation = { advantage_audience: 0 }

        // Manual placements
        const placementMode = tgt.placements || 'advantage'
        if (placementMode === 'manual' && tgt.publisher_platforms?.length > 0) {
          metaTargeting.publisher_platforms = tgt.publisher_platforms
          if (tgt.publisher_platforms.includes('instagram') && tgt.instagram_positions?.length > 0) {
            metaTargeting.instagram_positions = tgt.instagram_positions
          }
          if (tgt.publisher_platforms.includes('facebook') && tgt.facebook_positions?.length > 0) {
            metaTargeting.facebook_positions = tgt.facebook_positions
          }
        }

        const optGoalMap: Record<string, string> = {
          OUTCOME_AWARENESS: 'REACH',
          OUTCOME_ENGAGEMENT: 'REACH',
          OUTCOME_TRAFFIC: 'LINK_CLICKS',
          OUTCOME_LEADS: 'LEAD_GENERATION',
          OUTCOME_SALES: 'OFFSITE_CONVERSIONS',
        }

        const startTime = fecha_inicio
          ? new Date(fecha_inicio).toISOString()
          : new Date(campaign.fecha_inicio).toISOString()

        // Promoted object per objective
        let promoted_object: any = undefined
        if (['OUTCOME_AWARENESS', 'OUTCOME_TRAFFIC', 'OUTCOME_LEADS'].includes(campaign.objetivo)) {
          promoted_object = { page_id: env.pageId }
        } else if (campaign.objetivo === 'OUTCOME_SALES') {
          promoted_object = { pixel_id: '698958766431367', custom_event_type: 'PURCHASE' }
        }

        const isCBO = campaign.audiencia?.budget_type === 'cbo'
        const adsetPayload: any = {
          name: nombre,
          campaign_id: campaign.meta_campaign_id,
          billing_event: 'IMPRESSIONS',
          optimization_goal: optGoalMap[campaign.objetivo] || 'REACH',
          bid_strategy: 'LOWEST_COST_WITHOUT_CAP',
          start_time: startTime,
          targeting: metaTargeting,
          status: 'PAUSED',
          access_token: env.token,
        }
        if (!isCBO) {
          adsetPayload.daily_budget = Math.round((presupuesto_diario || 5) * 100)
        }
        if (promoted_object) adsetPayload.promoted_object = promoted_object
        if (campaign.fecha_fin) adsetPayload.end_time = new Date(campaign.fecha_fin).toISOString()

        console.log('[AdsBoom] AdSet payload:', JSON.stringify({ ...adsetPayload, access_token: '***' }))

        const res = await fetch(`${META_ADS_API}/${env.adAccount}/adsets`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(adsetPayload),
        })
        const data = await res.json()
        if (data.error) throw new Error(data.error.error_user_msg || data.error.message)
        meta_adset_id = data.id
        estado = 'pausada'
      } catch (e: any) {
        return NextResponse.json({ error: e.message }, { status: 400 })
      }
    }

    const fullTargeting = {
      ...(targeting || {}),
      gender: targeting?.gender || 0,
      placements: targeting?.placements || 'advantage',
    }
    const { data, error } = await db.from('ad_sets').insert({
      campaign_id,
      meta_adset_id,
      nombre,
      presupuesto_diario: presupuesto_diario || 5,
      targeting: fullTargeting,
      optimization_goal: body.optimization_goal || 'REACH',
      estado,
    }).select().single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ success: true, adset: data })
  }

  // ===== AD ACTIONS =====
  if (action === 'create_ad') {
    const { adset_id, campaign_id, nombre, copy_text, headline, image_url, link_destino, cta_type,
      fuente_tipo, fuente_id, fuente_nombre, media_type, carousel_urls, video_url,
      conversion_destination, link_description, reel_images, reel_duration_ms } = body

    const safeCta = VALID_CTAS.includes(cta_type) ? cta_type : 'LEARN_MORE'
    // WhatsApp: use normal link + WHATSAPP_MESSAGE CTA (Meta routes via Page's WhatsApp account)
    const isWhatsApp = conversion_destination === 'whatsapp'
    const effectiveCta = isWhatsApp ? 'WHATSAPP_MESSAGE' : safeCta
    const effectiveLink = conversion_destination === 'form'
      ? `https://crm.321archlab.com/contacto${fuente_id ? '?ref=' + fuente_id : ''}`
      : link_destino || 'https://crm.321archlab.com/catalogo-publico'

    // Build CTA object — WhatsApp needs app_destination
    function buildCTA(forVideo = false) {
      if (isWhatsApp) {
        return forVideo
          ? { type: 'WHATSAPP_MESSAGE', value: { link: effectiveLink, app_destination: 'WHATSAPP' } }
          : { type: 'WHATSAPP_MESSAGE', value: { app_destination: 'WHATSAPP' } }
      }
      return forVideo
        ? { type: effectiveCta, value: { link: effectiveLink } }
        : { type: effectiveCta }
    }

    let meta_ad_id = null
    let image_hash = null
    let estado = 'borrador'

    const { data: adset } = await db.from('ad_sets').select('*').eq('id', adset_id).single()

    // Helper: upload a single image and return its hash
    async function uploadImageHash(url: string): Promise<string> {
      const imgRes = await fetch(url)
      const imgBuffer = Buffer.from(await imgRes.arrayBuffer())
      const formData = new FormData()
      formData.append('filename', 'ad_image.jpg')
      formData.append('bytes', imgBuffer.toString('base64'))
      formData.append('access_token', env.token)
      const uploadRes = await fetch(`${META_ADS_API}/${env.adAccount}/adimages`, { method: 'POST', body: formData })
      const uploadData = await uploadRes.json()
      if (uploadData.error) throw new Error(uploadData.error.message)
      const images = uploadData.images || {}
      const hash = Object.values(images)[0] && (Object.values(images)[0] as any).hash
      if (!hash) throw new Error('No image_hash returned')
      return hash
    }

    if (env.token && env.adAccount && adset?.meta_adset_id) {
      try {
        let creative: any = null

        // === REEL / SLIDESHOW AD (min 3 images required by Meta) ===
        if (media_type === 'reel' && reel_images?.length >= 3) {
          const slideshowRes = await fetch(`${META_ADS_API}/${env.adAccount}/advideos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              slideshow_spec: {
                images_urls: reel_images.slice(0, 10),
                duration_ms: reel_duration_ms || 2000,
                transition_ms: 200,
              },
              access_token: env.token,
            }),
          })
          const slideshowData = await slideshowRes.json()
          if (slideshowData.error) throw new Error(slideshowData.error.error_user_msg || slideshowData.error.message)
          const reelVideoId = slideshowData.id
          if (!reelVideoId) throw new Error('No video_id returned from slideshow')

          creative = {
            object_story_spec: {
              page_id: env.pageId,
              video_data: {
                video_id: reelVideoId,
                message: copy_text || '',
                title: headline || '',
                call_to_action: buildCTA(true),
              },
            },
          }

        // === CAROUSEL AD ===
        } else if (media_type === 'carousel' && carousel_urls?.length >= 2) {
          const childAttachments = []
          for (const url of carousel_urls.slice(0, 10)) {
            const hash = await uploadImageHash(url)
            childAttachments.push({
              link: effectiveLink,
              image_hash: hash,
              name: headline || '',
              description: link_description || '',
              call_to_action: buildCTA(false),
            })
          }
          image_hash = childAttachments[0]?.image_hash || null
          creative = {
            object_story_spec: {
              page_id: env.pageId,
              link_data: {
                message: copy_text || '',
                link: effectiveLink,
                child_attachments: childAttachments,
                multi_share_optimized: true,
              },
            },
          }

        // === VIDEO AD (external URL) ===
        } else if (media_type === 'video' && (video_url || image_url)) {
          const vidUrl = video_url || image_url
          const vidRes = await fetch(vidUrl)
          const vidBuffer = Buffer.from(await vidRes.arrayBuffer())
          const vidForm = new FormData()
          vidForm.append('title', nombre || 'Video Ad')
          vidForm.append('source', new Blob([vidBuffer], { type: 'video/mp4' }), 'video.mp4')
          vidForm.append('access_token', env.token)
          const vidUpload = await fetch(`${META_ADS_API}/${env.adAccount}/advideos`, { method: 'POST', body: vidForm })
          const vidData = await vidUpload.json()
          if (vidData.error) throw new Error(vidData.error.message)
          const videoId = vidData.id
          if (!videoId) throw new Error('No video_id returned')

          let thumbnailHash = null
          if (image_url && image_url !== vidUrl) {
            try { thumbnailHash = await uploadImageHash(image_url) } catch {}
          }

          creative = {
            object_story_spec: {
              page_id: env.pageId,
              video_data: {
                video_id: videoId,
                message: copy_text || '',
                title: headline || '',
                link_description: link_description || headline || '',
                call_to_action: buildCTA(true),
                ...(thumbnailHash ? { image_hash: thumbnailHash } : {}),
              },
            },
          }

        // === SINGLE IMAGE AD (default) ===
        } else if (image_url) {
          image_hash = await uploadImageHash(image_url)
          creative = {
            object_story_spec: {
              page_id: env.pageId,
              link_data: {
                message: copy_text || '',
                link: effectiveLink,
                image_hash,
                name: headline || '',
                description: link_description || '',
                call_to_action: buildCTA(false),
              },
            },
          }
        }

        if (creative) {
          const adRes = await fetch(`${META_ADS_API}/${env.adAccount}/ads`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: nombre,
              adset_id: adset.meta_adset_id,
              status: 'PAUSED',
              creative,
              access_token: env.token,
            }),
          })
          const adData = await adRes.json()
          if (adData.error) throw new Error(adData.error.error_user_msg || adData.error.message)
          meta_ad_id = adData.id
          estado = 'pausada'
        }
      } catch (e: any) {
        return NextResponse.json({ error: e.message }, { status: 400 })
      }
    }

    const { data, error } = await db.from('ads_meta').insert({
      adset_id,
      campaign_id,
      meta_ad_id,
      nombre,
      copy_text,
      headline,
      image_url: media_type === 'carousel' ? (carousel_urls?.[0] || image_url) : (media_type === 'reel' ? (reel_images?.[0] || image_url) : image_url),
      image_hash,
      link_destino: effectiveLink,
      cta_type: effectiveCta,
      fuente_tipo,
      fuente_id,
      fuente_nombre,
      estado,
    }).select().single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ success: true, ad: data })
  }

  // ===== AI GENERATE CAMPAIGN =====
  if (action === 'ai_generate') {
    const { fuente_tipo, fuente_id, objetivo } = body
    if (!fuente_tipo || !fuente_id) return NextResponse.json({ error: 'fuente_tipo and fuente_id required' }, { status: 400 })

    let sourceData: any = null
    if (fuente_tipo === 'properties') {
      const { data } = await db.from('properties').select('*').eq('id', fuente_id).single()
      sourceData = data
    } else if (fuente_tipo === 'admin_airbnb') {
      const { data } = await db.from('propiedades_admin').select('*').eq('id', fuente_id).single()
      sourceData = data
    } else if (fuente_tipo === 'catalogo_321') {
      const { data } = await db.from('catalogo_321').select('*').eq('id', fuente_id).single()
      sourceData = data
    }
    if (!sourceData) return NextResponse.json({ error: 'Source not found' }, { status: 404 })

    const sourceName = sourceData.titulo || sourceData.nombre || 'Sin nombre'
    const galeria = sourceData.galeria || []
    const images = galeria.filter((g: any) => g.tipo === 'foto' || !g.tipo).map((g: any) => g.url).slice(0, 10)

    const objLabel: Record<string, string> = {
      OUTCOME_AWARENESS: 'reconocimiento de marca',
      OUTCOME_ENGAGEMENT: 'interaccion',
      OUTCOME_TRAFFIC: 'trafico al sitio',
      OUTCOME_LEADS: 'generacion de leads',
      OUTCOME_SALES: 'ventas',
    }

    const sourceInfo = JSON.stringify({
      nombre: sourceName,
      tipo: sourceData.tipo || sourceData.tipo_admin || sourceData.categoria,
      operacion: sourceData.operacion,
      precio: sourceData.precio_venta || sourceData.precio || sourceData.renta_mensual,
      ciudad: sourceData.ciudad,
      descripcion: (sourceData.descripcion || '').substring(0, 500),
      amenidades: sourceData.amenidades || sourceData.amenities || [],
      dormitorios: sourceData.dormitorios || sourceData.num_habitaciones,
      banos: sourceData.banos || sourceData.num_banos,
      metros: sourceData.metros_utiles || sourceData.metros_construidos,
    })

    const numImages = images.length

    // CTA list varies by objective
    const ctasByObj: Record<string, string> = {
      OUTCOME_AWARENESS: 'LEARN_MORE, WATCH_MORE, GET_DIRECTIONS, CALL_NOW, WHATSAPP_MESSAGE',
      OUTCOME_ENGAGEMENT: 'LEARN_MORE, WATCH_MORE, MESSAGE_PAGE, CALL_NOW, WHATSAPP_MESSAGE',
      OUTCOME_TRAFFIC: 'LEARN_MORE, SHOP_NOW, SIGN_UP, ORDER_NOW, WATCH_MORE, CONTACT_US, APPLY_NOW, DOWNLOAD',
      OUTCOME_LEADS: 'SIGN_UP, GET_QUOTE, LEARN_MORE, CONTACT_US, SUBSCRIBE, APPLY_NOW, WHATSAPP_MESSAGE, CALL_NOW',
      OUTCOME_SALES: 'SHOP_NOW, BUY_NOW, ORDER_NOW, LEARN_MORE, SIGN_UP, SUBSCRIBE, WHATSAPP_MESSAGE, CONTACT_US, CALL_NOW, GET_QUOTE',
    }

    const aiRes = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.openaiKey}` },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        messages: [
          {
            role: 'system',
            content: `Eres un EXPERTO MUNDIAL en neuromarketing y publicidad digital de ALTO RENDIMIENTO para el mercado inmobiliario ecuatoriano. Empresa: 321 Soluciones Inmobiliarias, Quito, Ecuador.

PRINCIPIOS DE NEUROMARKETING:
- HOOK IRRESISTIBLE: Primera linea SIEMPRE detiene el scroll. Usa pregunta provocadora, dato impactante, o beneficio emocional directo
- GATILLOS MENTALES: escasez ("Solo quedan 2"), urgencia ("Esta semana"), prueba social ("200+ familias confian"), autoridad, exclusividad, reciprocidad
- DOLOR → SOLUCION: Identifica el dolor del buyer persona y presenta la propiedad como la solucion
- SENSORIAL: Usa palabras que activen los sentidos: "imagina despertar con vista panoramica", "siente la brisa"
- PRECIO ANCLA: Siempre incluye el precio — es el #1 driver de clicks en real estate
- EMOJIS ESTRATEGICOS: Max 3 por copy, solo para destacar beneficios clave (no decorativos)
- URGENCIA REAL: "Agenda tu visita hoy", "Disponibilidad inmediata", "Precio de preventa"
- CTA DIRECTO: El copy debe fluir naturalmente hacia la accion

CTAs VALIDOS para objetivo "${objetivo}": ${ctasByObj[objetivo as string] || 'LEARN_MORE, CONTACT_US'}
IMPORTANTE: Usa SOLO estos CTAs exactos. NO uses SEE_DETAILS, BOOK_NOW, GET_OFFER.`
          },
          {
            role: 'user',
            content: `Genera un plan de campana Meta Ads de ALTA CONVERSION con objetivo "${objLabel[objetivo as string] || 'reconocimiento'}".

PROPIEDAD/PRODUCTO:
${sourceInfo}

Material audiovisual: ${numImages} fotos.

Genera este JSON con 2 conjuntos y ${Math.min(Math.max(numImages, 5), 10)} anuncios variados:
{
  "campaign_name": "nombre creativo",
  "strategy": {
    "conversion_location": "web|whatsapp",
    "audience_suggestion": "descripcion de publico recomendado",
    "key_selling_points": ["punto 1", "punto 2", "punto 3"]
  },
  "adsets": [
    { "name": "nombre conjunto 1", "audience_description": "publico especifico", "age_min": 25, "age_max": 55 },
    { "name": "nombre conjunto 2", "audience_description": "publico complementario", "age_min": 28, "age_max": 50 }
  ],
  "ads": [
    { "headline": "hook corto max 40 chars", "copy": "texto alta conversion (3-4 lineas)", "cta": "LEARN_MORE", "media_type": "image", "media_index": 0 },
    { "headline": "...", "copy": "...", "cta": "WHATSAPP_MESSAGE", "media_type": "carousel", "media_index": 0 },
    { "headline": "...", "copy": "...", "cta": "CONTACT_US", "media_type": "reel", "media_index": 0 }
  ]
}

REGLAS OBLIGATORIAS:
- media_type: "image" o "carousel" (min 1 carousel).${numImages >= 3 ? ' Incluir 1 "reel" (slideshow, necesita 3+ fotos).' : ' NO usar "reel" porque solo hay ' + numImages + ' fotos (necesita minimo 3).'}
- media_index: indice de la foto (0 a ${numImages - 1}). Para carousel indica primera imagen (se usan 3-5 consecutivas).
- Cada ad DEBE atacar un dolor/beneficio DIFERENTE con angulo unico.
- conversion_location: "whatsapp" es altamente efectivo para inmobiliaria Ecuador.
- Copies DEBEN usar neuromarketing: hooks irresistibles, gatillos mentales, palabras sensoriales.
- NO repitas el mismo hook en diferentes ads. Varia: pregunta, dato, beneficio, testimonio, escasez.
Responde SOLO con el JSON, sin markdown.`
          }
        ],
        temperature: 0.85,
      }),
    })
    const aiData = await aiRes.json()
    let plan
    try {
      const raw = aiData.choices[0].message.content.replace(/```json?\n?/g, '').replace(/```/g, '').trim()
      plan = JSON.parse(raw)
    } catch {
      return NextResponse.json({ error: 'AI generation failed', raw: aiData.choices?.[0]?.message?.content }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      plan,
      source: { tipo: fuente_tipo, id: fuente_id, nombre: sourceName, images },
    })
  }

  // ===== CONTROL ACTIONS =====
  if (action === 'pause' || action === 'resume' || action === 'delete') {
    const { type, id } = body
    const table = type === 'campaign' ? 'campanas_meta' : type === 'adset' ? 'ad_sets' : 'ads_meta'
    const metaIdField = type === 'campaign' ? 'meta_campaign_id' : type === 'adset' ? 'meta_adset_id' : 'meta_ad_id'

    if (action === 'delete') {
      await db.from(table).delete().eq('id', id)
      return NextResponse.json({ success: true })
    }

    const newStatus = action === 'pause' ? 'PAUSED' : 'ACTIVE'
    const newEstado = action === 'pause' ? 'pausada' : 'activa'

    const { data: item } = await db.from(table).select(metaIdField).eq('id', id).single()
    const metaId = item ? (item as any)[metaIdField] : null
    if (metaId && env.token) {
      await fetch(`${META_ADS_API}/${metaId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, access_token: env.token }),
      }).catch(() => {})
    }

    await db.from(table).update({ estado: newEstado }).eq('id', id)
    return NextResponse.json({ success: true })
  }

  // ===== SYNC METRICS =====
  if (action === 'sync_metrics') {
    const { campaign_id } = body
    if (!env.token) return NextResponse.json({ error: 'No token' }, { status: 400 })

    const fields = 'reach,impressions,clicks,spend,cpc,cpm,ctr'
    const { data: camp } = await db.from('campanas_meta').select('meta_campaign_id').eq('id', campaign_id).single()
    if (camp?.meta_campaign_id) {
      const res = await fetch(`${META_ADS_API}/${camp.meta_campaign_id}/insights?fields=${fields}&access_token=${env.token}`)
      const data = await res.json()
      if (data.data?.[0]) {
        await db.from('campanas_meta').update({ metricas: data.data[0] }).eq('id', campaign_id)
      }
    }

    return NextResponse.json({ success: true })
  }

  // ===== GET SOURCES =====
  if (action === 'get_sources') {
    const { data: properties, error: e1 } = await db.from('properties').select('id, titulo, tipo, operacion, precio_venta, ciudad, galeria, descripcion, dormitorios, banos, metros_utiles, metros_construidos, metros_terreno').order('created_at', { ascending: false })
    const { data: airbnb, error: e2 } = await db.from('propiedades_admin').select('id, nombre, tipo_admin, ciudad, galeria, renta_mensual').eq('estado', 'activo')
    const { data: catalogo, error: e3 } = await db.from('catalogo_321').select('id, nombre, categoria, precio, galeria, descripcion').eq('activo', true)

    return NextResponse.json({
      success: true,
      sources: [
        ...(properties || []).map((p: any) => ({ ...p, source: 'properties', source_label: 'Propiedad', display_name: p.titulo || p.tipo || 'Sin nombre', display_price: p.precio_venta })),
        ...(airbnb || []).map((p: any) => ({ ...p, source: 'admin_airbnb', source_label: 'Airbnb', display_name: p.nombre || 'Sin nombre', display_price: p.renta_mensual })),
        ...(catalogo || []).map((p: any) => ({ ...p, source: 'catalogo_321', source_label: 'Catalogo', display_name: p.nombre || 'Sin nombre', display_price: p.precio })),
      ],
    })
  }

  return NextResponse.json({ error: 'Action not recognized' }, { status: 400 })
}

export const maxDuration = 60
