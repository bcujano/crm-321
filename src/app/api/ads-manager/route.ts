import { pronunciar } from '@/lib/pronunciar'
import { registrarEvento } from '@/lib/marketing/eventos'
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { generateSlideshowVideo } from '@/lib/video-generator'
import { EMPRESA, appUrl } from '@/lib/empresa'
import { clienteDe } from '@/lib/cliente-empresa'
import { cuentaValida, destinoDeCampana } from '@/lib/meta-cuentas'
import { chatIA } from '@/lib/ia-chat'
import { hayAlguna, llavesDe } from '@/lib/ia-llaves'
import { metaDe } from '@/lib/meta-empresa'

const META_ADS_API = 'https://graph.facebook.com/v22.0'

// Convert Google Drive URLs to direct download format
function toDirectUrl(url: string): string {
  const lh3Match = url.match(/lh3\.googleusercontent\.com\/d\/([^?/]+)/)
  if (lh3Match) return `https://drive.google.com/uc?export=download&id=${lh3Match[1]}`
  const driveMatch = url.match(/drive\.google\.com\/file\/d\/([^/]+)/)
  if (driveMatch) return `https://drive.google.com/uc?export=download&id=${driveMatch[1]}`
  return url
}

// Valid Meta Ads API CTA types (verified against official docs v22.0)
const VALID_CTAS = [
  'LEARN_MORE', 'CONTACT_US', 'WHATSAPP_MESSAGE', 'SHOP_NOW', 'GET_QUOTE',
  'SIGN_UP', 'SUBSCRIBE', 'ORDER_NOW', 'BUY_NOW', 'APPLY_NOW', 'BOOK_TRAVEL',
  'WATCH_MORE', 'GET_DIRECTIONS', 'CALL_NOW', 'MESSAGE_PAGE', 'DOWNLOAD',
]

// GET - list campaigns with ad sets and ads
export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const db = await clienteDe(auth)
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

  const db = await clienteDe(auth)
  const body = await request.json()
  const { action } = body
  // Cada empresa usa SU Meta y SUS APIs de IA; solo 321 usa las del servidor (lib/meta-empresa.ts, lib/ia-llaves.ts).
  const empresaId = auth.agent.empresa_id
  const cred = await metaDe(empresaId)
  const llaves = await llavesDe(empresaId)
  const env = { token: cred.token, adAccount: cred.cuenta, pageId: cred.pagina, openaiKey: llaves.openai || '', pixelId: cred.pixel, igUserId: cred.instagram }
  // Todo lo que crea, activa o gasta en Meta/APIs de pago es solo para administradores.
  const ACCIONES_LIBRES = ['search_interests', 'search_locations', 'get_instagram_account', 'get_sources', 'sync_metrics']
  if (!ACCIONES_LIBRES.includes(action) && !auth.isAdmin) return NextResponse.json({ error: 'Solo un administrador puede hacer esto (gasta dinero o créditos)' }, { status: 403 })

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

  // ===== SEARCH GEO LOCATIONS via Meta Targeting Search API =====
  if (action === 'search_locations') {
    const { query } = body
    if (!query || query.length < 2 || !env.token) {
      return NextResponse.json({ success: true, locations: [] })
    }
    try {
      const res = await fetch(
        `${META_ADS_API}/search?type=adgeolocation&q=${encodeURIComponent(query)}&location_types=["city","region"]&country_code=EC&limit=10&access_token=${env.token}`
      )
      const data = await res.json()
      if (data.error) throw new Error(data.error.message)
      return NextResponse.json({
        success: true,
        locations: (data.data || []).map((l: any) => ({
          key: l.key,
          name: l.name,
          type: l.type,
          region: l.region || '',
          country_code: l.country_code || 'EC',
        })),
      })
    } catch (e: any) {
      return NextResponse.json({ success: true, locations: [], error: e.message })
    }
  }

  // ===== GET INSTAGRAM ACCOUNT linked to page =====
  if (action === 'get_instagram_account') {
    const paginaIg = /^\d+$/.test(String(body.pagina_id || '')) ? String(body.pagina_id) : env.pageId
    if (!env.token || !paginaIg) {
      return NextResponse.json({ success: true, instagram_account: null })
    }
    try {
      const res = await fetch(
        `${META_ADS_API}/${paginaIg}?fields=instagram_business_account{id,name,username,profile_picture_url}&access_token=${env.token}`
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

  // ===== AI GENERATE IMAGE (OpenAI gpt-image-1 or Google Imagen via Gemini) =====
  if (action === 'ai_generate_image') {
    const { source_data, style = 'photo', hint = '', provider = 'openai' } = body
    const googleKey = llaves.google || ''

    if (provider === 'openai' && !env.openaiKey) return NextResponse.json({ error: 'No OpenAI key configured' }, { status: 400 })
    if (provider === 'google' && !googleKey) return NextResponse.json({ error: 'No GOOGLE_AI_API_KEY configured' }, { status: 400 })

    // Build specialized real estate prompt
    const stylePrompts: Record<string, string> = {
      photo: 'fotografía arquitectónica profesional, iluminación natural dorada, alta resolución, estilo editorial inmobiliario de lujo, sin texto ni marcas de agua',
      aerial: 'vista aérea de drone, fotografía arquitectónica cenital, cielo azul despejado, calidad premium, sin texto',
      lifestyle: 'personas felices disfrutando de un hogar moderno y luminoso, estilo de vida lujoso, familia, Ecuador, sin texto',
      modern: 'render arquitectónico fotorrealista 3D, diseño moderno minimalista, iluminación perfecta, sin texto ni marcas de agua',
    }

    const sourceInfo = source_data ? [
      source_data.titulo || source_data.nombre,
      source_data.tipo,
      source_data.ciudad && `en ${source_data.ciudad}`,
      source_data.dormitorios && `${source_data.dormitorios} dormitorios`,
      source_data.metros_utiles && `${source_data.metros_utiles}m2`,
    ].filter(Boolean).join(', ') : 'propiedad de lujo en Ecuador'

    const prompt = `${stylePrompts[style] || stylePrompts.photo}. Propiedad: ${sourceInfo}. ${hint ? 'Contexto adicional: ' + hint + '.' : ''} Imagen cuadrada 1:1, perfecta para anuncio de Instagram y Facebook.`

    try {
      let imgBuffer: Buffer

      if (provider === 'google') {
        // Google Imagen 3 via Gemini API
        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${googleKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              instances: [{ prompt }],
              parameters: {
                sampleCount: 1,
                aspectRatio: '1:1',
                personGeneration: 'ALLOW_ADULT',
              },
            }),
          }
        )
        const geminiData = await geminiRes.json()
        if (geminiData.error) throw new Error(geminiData.error.message || 'Google Imagen error')
        const b64 = geminiData.predictions?.[0]?.bytesBase64Encoded
        if (!b64) throw new Error('Google Imagen no devolvió imagen')
        imgBuffer = Buffer.from(b64, 'base64')
      } else {
        // OpenAI gpt-image-1 (NOT dall-e — uses native GPT image generation)
        const openaiRes = await fetch('https://api.openai.com/v1/images/generations', {
          method: 'POST',
          headers: { Authorization: `Bearer ${env.openaiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'gpt-image-1',
            prompt,
            size: '1024x1024',
            quality: 'medium',
            n: 1,
          }),
        })
        const openaiData = await openaiRes.json()
        if (openaiData.error) throw new Error(openaiData.error.message)

        // gpt-image-1 returns b64_json by default
        if (openaiData.data[0].b64_json) {
          imgBuffer = Buffer.from(openaiData.data[0].b64_json, 'base64')
        } else {
          // Fallback: download from URL if returned
          const imgRes = await fetch(openaiData.data[0].url)
          imgBuffer = Buffer.from(await imgRes.arrayBuffer())
        }
      }

      // Upload to Supabase Storage — temporary, deleted after Meta processes it
      const supabase = await clienteDe(auth)
      const filename = `temp/ai_${Date.now()}_${Math.random().toString(36).slice(2)}.jpg`
      const { error: uploadError } = await supabase.storage
        .from('ai-generated-ads')
        .upload(filename, imgBuffer, { contentType: 'image/jpeg', upsert: false })

      if (uploadError) throw new Error('Storage upload failed: ' + uploadError.message)

      const { data: publicUrlData } = supabase.storage.from('ai-generated-ads').getPublicUrl(filename)

      return NextResponse.json({
        success: true,
        image_url: publicUrlData.publicUrl,
        storage_path: filename,
        prompt_used: prompt,
        provider,
      })
    } catch (e: any) {
      return NextResponse.json({ error: e.message }, { status: 500 })
    }
  }

  // ===== DELETE AI GENERATED IMAGE from Supabase Storage =====
  if (action === 'delete_ai_image') {
    const { storage_path } = body
    if (storage_path?.startsWith('temp/')) {
      try {
        const supabase = await clienteDe(auth)
        await supabase.storage.from('ai-generated-ads').remove([storage_path])
      } catch {}
    }
    return NextResponse.json({ success: true })
  }

  // ===== AI GENERATE REEL SCRIPT (GPT-4.1-mini) =====
  if (action === 'ai_generate_reel_script') {
    const { source_data, num_slides = 5 } = body
    if (!hayAlguna(llaves)) return NextResponse.json({ error: 'Conecta tu API de IA en Configuración → Mis APIs de IA.' }, { status: 400 })

    const info = source_data || {}
    const sourceInfo = JSON.stringify({
      nombre: info.titulo || info.nombre || info.display_name || '',
      tipo: info.tipo || info.tipo_admin || info.categoria || '',
      operacion: info.operacion || '',
      precio: info.precio_venta || info.precio || info.renta_mensual || '',
      ciudad: info.ciudad || '',
      descripcion: (info.descripcion || '').substring(0, 400),
      amenidades: info.amenidades || info.amenities || [],
      dormitorios: info.dormitorios || info.num_habitaciones || '',
      banos: info.banos || info.num_banos || '',
      metros: info.metros_utiles || info.metros_construidos || '',
    })

    try {
      const ia = await chatIA({
        empresaId, modulo: 'ads_reel_guion', nivel: 'rapido', temperature: 0.8, maxTokens: 2000, openaiModelo: 'gpt-4.1-mini',
          mensajes: [
            {
              role: 'system',
              content: `Eres un experto en crear guiones para reels inmobiliarios virales en Ecuador. Empresa: ${EMPRESA.nombre}, Quito.

REGLAS para text_overlay:
- Maximo 3 lineas cortas por slide (separadas por \\n)
- Texto impactante, corto, que se lea rapido
- Incluir precio, datos clave, beneficios emocionales
- Ultimo slide siempre es CTA ("Agenda Tu Visita\\n321 Soluciones")

REGLAS para narration:
- Tono natural, conversacional, entusiasta pero profesional
- 1-2 oraciones por slide, como si hablaras a un amigo
- Incluir datos concretos: precio, ubicacion, metros, dormitorios
- Numeros escritos en palabras ("ciento cincuenta mil" no "150,000")
- No usar emojis ni caracteres especiales en narration

Responde SOLO con JSON valido, sin markdown.`
            },
            {
              role: 'user',
              content: `Genera un guion de reel de ${num_slides} slides para esta propiedad:
${sourceInfo}

JSON formato:
{
  "slides": [
    { "text_overlay": "Linea 1\\nLinea 2", "narration": "Texto para voz en off de este slide." }
  ]
}`
            }
          ],
      })
      const raw = ia.texto
      if (!raw) throw new Error('No se recibio respuesta de IA')
      const cleaned = raw.replace(/```json?\n?/g, '').replace(/```/g, '').trim()
      const parsed = JSON.parse(cleaned)
      return NextResponse.json({ success: true, slides: parsed.slides || [] })
    } catch (e: any) {
      console.error('[ads-manager] guion de reel:', e?.message)
      return NextResponse.json({ error: 'No se pudo generar el guion. Intenta de nuevo en unos minutos.' }, { status: 500 })
    }
  }

  // ===== GENERATE REEL FOR DOWNLOAD (no Meta upload) =====
  if (action === 'generate_reel_download') {
    const { reel_images, reel_duration_ms, reel_script, reel_voice } = body
    if (!reel_images?.length || reel_images.length < 3) {
      return NextResponse.json({ error: 'Mínimo 3 imágenes para reel' }, { status: 400 })
    }

    try {
      // Download images (supports data URIs from browser Canvas + regular URLs)
      const imageBuffers: Buffer[] = []
      for (const imgSrc of reel_images.slice(0, 8)) {
        if (imgSrc.startsWith('data:')) {
          // Base64 data URI from browser Canvas (text already baked in)
          const base64 = imgSrc.split(',')[1]
          imageBuffers.push(Buffer.from(base64, 'base64'))
        } else {
          const directUrl = toDirectUrl(imgSrc)
          const imgRes = await fetch(directUrl, { redirect: 'follow' })
          if (!imgRes.ok) throw new Error(`No se pudo descargar imagen: ${imgRes.status}`)
          imageBuffers.push(Buffer.from(await imgRes.arrayBuffer()))
        }
      }

      // TTS
      let audioBuffer: Buffer | undefined
      if (reel_script?.length && env.openaiKey) {
        const fullNarration = reel_script.map((s: any) => s.narration).filter(Boolean).join('. ')
        if (fullNarration) {
          const ttsRes = await fetch('https://api.openai.com/v1/audio/speech', {
            method: 'POST',
            headers: { Authorization: `Bearer ${env.openaiKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ model: 'tts-1', voice: reel_voice || 'onyx', input: pronunciar(fullNarration), response_format: 'mp3', speed: 0.95 }),
          })
          if (!ttsRes.ok) throw new Error('Error generando voiceover TTS')
          audioBuffer = Buffer.from(await ttsRes.arrayBuffer())
        }
      }

      // Generate video (images already have text baked in from browser)
      const durationPerSlide = Math.max(Math.round((reel_duration_ms || 5000) / 1000), 3)
      const videoBuffer = await generateSlideshowVideo(imageBuffers, durationPerSlide, undefined, audioBuffer)

      // Save to Supabase Storage
      const supabase = await clienteDe(auth)
      const filename = `reels/reel_${Date.now()}.mp4`
      const { error: uploadErr } = await supabase.storage.from('ai-generated-ads').upload(filename, videoBuffer, {
        contentType: 'video/mp4', upsert: true,
      })
      if (uploadErr) throw new Error('Error subiendo reel: ' + uploadErr.message)
      const { data: urlData } = supabase.storage.from('ai-generated-ads').getPublicUrl(filename)

      return NextResponse.json({ success: true, download_url: urlData.publicUrl })
    } catch (e: any) {
      return NextResponse.json({ error: e.message }, { status: 500 })
    }
  }

  // ===== CAMPAIGN ACTIONS =====
  if (action === 'create_campaign') {
    const { nombre, objetivo, presupuesto_diario, fecha_inicio, fecha_fin, special_ad_category, budget_type } = body
    const isCBO = budget_type === 'cbo'
    if (!nombre || !fecha_inicio) return NextResponse.json({ error: 'nombre y fecha_inicio son requeridos' }, { status: 400 })
    // Cuenta publicitaria elegida en el CRM (solo una a la que llega la conexión) y la página, Instagram y píxel con que se pauta.
    let cuenta: string
    try { cuenta = await cuentaValida(body.cuenta, cred) } catch (e: any) { return NextResponse.json({ error: e.message }, { status: 400 }) }
    const soloId = (v: unknown) => (/^\d+$/.test(String(v || '')) ? String(v) : undefined)
    const destino = { cuenta, pagina_id: soloId(body.pagina_id), instagram_id: soloId(body.instagram_id), pixel_id: soloId(body.pixel_id) }

    let meta_campaign_id = null
    let estado = 'borrador'
    let error_mensaje = null

    if (env.token && cuenta !== 'act_') {
      try {
        const campPayload: any = {
          name: nombre,
          objective: objetivo || 'OUTCOME_AWARENESS',
          status: 'PAUSED',
          special_ad_categories: special_ad_category ? [special_ad_category] : [],
          access_token: env.token,
        }
        // Budget optimization: CBO shares budget at campaign level, ABO at adset level
        if (isCBO) {
          campPayload.budget_rebalance_flag = true
          campPayload.daily_budget = Math.round((presupuesto_diario || 5) * 100)
          campPayload.is_adset_budget_sharing_enabled = true
        } else {
          // ABO: Meta REQUIRES this field explicitly set to false
          campPayload.is_adset_budget_sharing_enabled = false
        }
        const res = await fetch(`${META_ADS_API}/${cuenta}/campaigns`, {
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
      audiencia: { budget_type: budget_type || 'abo', ...destino },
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
    const { campaign_id, nombre, presupuesto_diario, targeting, fecha_inicio, destino_mensajes } = body

    const { data: campaign } = await db.from('campanas_meta').select('*').eq('id', campaign_id).single()
    if (!campaign) return NextResponse.json({ error: 'Campaña no encontrada' }, { status: 404 })
    // AdsBoom IA: campañas de mensajes optimizadas para CONVERSACIONES (la configuración que mejor rindió en la cuenta).
    // Sin destino_mensajes, el comportamiento anterior no cambia.
    const dst = destinoDeCampana(campaign.audiencia, cred)
    const conversaciones = campaign.objetivo === 'OUTCOME_ENGAGEMENT' && ['whatsapp', 'instagram_dm'].includes(destino_mensajes)

    let meta_adset_id = null
    let estado = 'borrador'

    if (env.token && campaign.meta_campaign_id) {
      try {
        const tgt = targeting || {}
        // Advantage+ audience constraints:
        // - age_min: max 25 (Meta rejects higher)
        // - age_max: must be 65 (Meta rejects lower)
        const rawAgeMin = tgt.age_min || 25
        const metaTargeting: any = {
          age_min: Math.min(rawAgeMin, 25),
          age_max: 65,
        }

        // Geo targeting — cities (key only) or country fallback
        if (tgt.cities?.length > 0) {
          metaTargeting.geo_locations = {
            cities: tgt.cities.map((c: any) => ({ key: String(c.key) })),
          }
        } else {
          metaTargeting.geo_locations = { countries: ['EC'] }
        }

        // Gender targeting: 1=male, 2=female (omit for all genders)
        if (tgt.gender && tgt.gender !== 0) {
          metaTargeting.genders = [tgt.gender]
        }

        // Interest-based targeting — only valid IDs from search API
        if (tgt.interests?.length > 0) {
          const validInterests = tgt.interests.filter((i: any) => i.id && i.name)
          if (validInterests.length > 0) {
            metaTargeting.flexible_spec = [{
              interests: validInterests.map((i: any) => ({ id: String(i.id), name: i.name })),
            }]
          }
        }

        // Meta v22.0 REQUIRES targeting_automation.advantage_audience
        metaTargeting.targeting_automation = { advantage_audience: 1 }

        // Manual placements — do NOT set publisher_platforms for advantage placements
        const placementMode = tgt.placements || 'advantage'
        if (placementMode === 'manual' && tgt.publisher_platforms?.length > 0) {
          metaTargeting.publisher_platforms = tgt.publisher_platforms
          if (tgt.publisher_platforms.includes('instagram') && tgt.instagram_positions?.length > 0) {
            metaTargeting.instagram_positions = tgt.instagram_positions.map((p: string) =>
              p === 'stream' ? 'feed' : p
            )
          }
          if (tgt.publisher_platforms.includes('facebook') && tgt.facebook_positions?.length > 0) {
            metaTargeting.facebook_positions = tgt.facebook_positions
          }
        }

        // Optimization goal per objective
        // LANDING_PAGE_VIEWS requires pixel; fallback to LINK_CLICKS if no pixel configured
        const optGoalMap: Record<string, string> = {
          OUTCOME_AWARENESS: 'REACH',
          OUTCOME_ENGAGEMENT: 'POST_ENGAGEMENT',
          OUTCOME_TRAFFIC: dst.pixel ? 'LANDING_PAGE_VIEWS' : 'LINK_CLICKS',
          OUTCOME_LEADS: 'LEAD_GENERATION',
          OUTCOME_SALES: 'OFFSITE_CONVERSIONS',
        }

        const startTime = fecha_inicio
          ? new Date(fecha_inicio).toISOString()
          : new Date(campaign.fecha_inicio).toISOString()

        // Promoted object per objective
        let promoted_object: any = undefined
        if (['OUTCOME_AWARENESS', 'OUTCOME_TRAFFIC', 'OUTCOME_LEADS', 'OUTCOME_ENGAGEMENT'].includes(campaign.objetivo)) {
          promoted_object = { page_id: dst.pagina }
        } else if (campaign.objetivo === 'OUTCOME_SALES' && dst.pixel) {
          promoted_object = { pixel_id: dst.pixel, custom_event_type: 'PURCHASE' }
        } else if (campaign.objetivo === 'OUTCOME_SALES') {
          promoted_object = { page_id: dst.pagina }
        }

        const isCBO = campaign.audiencia?.budget_type === 'cbo'
        if (conversaciones) {
          promoted_object = destino_mensajes === 'whatsapp'
            ? { page_id: dst.pagina, whatsapp_phone_number: cred.whatsapp }
            : { page_id: dst.pagina }
        }
        const adsetPayload: any = {
          name: nombre,
          campaign_id: campaign.meta_campaign_id,
          billing_event: 'IMPRESSIONS',
          optimization_goal: conversaciones ? 'CONVERSATIONS' : optGoalMap[campaign.objetivo] || 'REACH',
          ...(conversaciones ? { destination_type: destino_mensajes === 'whatsapp' ? 'WHATSAPP' : 'INSTAGRAM_DIRECT' } : {}),
          bid_strategy: 'LOWEST_COST_WITHOUT_CAP',
          start_time: startTime,
          targeting: metaTargeting,
          status: 'PAUSED',
          access_token: env.token,
        }
        // ABO: budget at adset level; CBO: no budget at adset level
        if (!isCBO) {
          adsetPayload.daily_budget = Math.round((presupuesto_diario || 5) * 100)
        }
        if (promoted_object) adsetPayload.promoted_object = promoted_object
        if (campaign.fecha_fin) adsetPayload.end_time = new Date(campaign.fecha_fin).toISOString()

        const res = await fetch(`${META_ADS_API}/${dst.cuenta}/adsets`, {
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
      optimization_goal: conversaciones ? 'CONVERSATIONS' : body.optimization_goal || 'REACH',
      instagram_user_id: dst.instagram || null,
      estado,
    }).select().single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ success: true, adset: data })
  }

  // ===== AD ACTIONS =====
  // Mensaje prellenado de un anuncio de Click-to-WhatsApp: lo que la persona ve ya escrito al abrir el chat. Lleva la referencia de lo que se anuncia
  // (ACA-<curso> o Ref: <propiedad>) para saber de qué anuncio y producto vino cada conversación.
  async function mensajeSugerido(fuenteTipo?: string, fuenteId?: string, nombre?: string): Promise<string> {
    try {
      if (fuenteTipo === 'curso' && fuenteId) {
        const { data: c } = await db.from('academy_cursos').select('titulo,slug').eq('id', fuenteId).maybeSingle()
        if (c) return `Hola, quiero info de ${c.titulo.split(':')[0].trim()} (ACA-${c.slug})`.slice(0, 250)
      }
      if (fuenteTipo === 'propiedad' && fuenteId) {
        const { data: p } = await db.from('properties').select('titulo,ref').eq('id', fuenteId).maybeSingle()
        if (p) return `Hola, quiero info de ${p.titulo || 'esta propiedad'}${p.ref ? ` (Ref: ${p.ref})` : ''}`.slice(0, 250)
      }
    } catch { /* se usa el texto general */ }
    return nombre ? `Hola, quiero información de ${nombre}`.slice(0, 250) : 'Hola, quiero más información'
  }
  if (action === 'mensaje_sugerido') {
    return NextResponse.json({ mensaje: await mensajeSugerido(body.fuente_tipo, body.fuente_id, body.fuente_nombre) })
  }

  if (action === 'create_ad') {
    const {
      adset_id, campaign_id, nombre, copy_text, headline, image_url, link_destino, cta_type,
      fuente_tipo, fuente_id, fuente_nombre, media_type, carousel_urls, video_url,
      conversion_destination, link_description, reel_images, reel_duration_ms,
      ai_image_storage_path, reel_script, reel_voice,
    } = body

    const safeCta = VALID_CTAS.includes(cta_type) ? cta_type : 'LEARN_MORE'
    const isWhatsApp = conversion_destination === 'whatsapp'
    const effectiveCta = isWhatsApp ? 'WHATSAPP_MESSAGE' : safeCta
    const effectiveLink = conversion_destination === 'form'
      ? `${appUrl()}/contacto${fuente_id ? '?ref=' + fuente_id : ''}`
      : link_destino || `${appUrl()}/catalogo-publico`

    // Build CTA object
    // WhatsApp: NO link field, only app_destination (Meta rejects link in WHATSAPP_MESSAGE)
    // All others: include link in value
    // Mensaje que aparece ya escrito al abrir WhatsApp (el que escribió la persona del equipo, o el sugerido por lo que se anuncia).
    const mensajePrellenado = isWhatsApp ? String(body.mensaje_prellenado || '').trim().slice(0, 250) || await mensajeSugerido(fuente_tipo, fuente_id, fuente_nombre) : ''
    const bienvenida = () => !mensajePrellenado ? {} : { page_welcome_message: JSON.stringify({
      type: 'VISUAL_EDITOR', version: 2, landing_screen_type: 'welcome_message', media_type: 'text',
      text_format: { customer_action_type: 'autofill_message', message: { autofill_message: { content: mensajePrellenado }, text: '¡Hola! ¿En qué podemos ayudarte?' } },
    }) }
    function buildCTA() {
      if (isWhatsApp) {
        return {
          type: 'WHATSAPP_MESSAGE',
          value: { app_destination: 'WHATSAPP' },
        }
      }
      return { type: effectiveCta, value: { link: effectiveLink } }
    }

    let meta_ad_id = null
    let image_hash_stored = null
    let estado = 'borrador'
    let reel_download_url: string | null = null

    const { data: adset } = await db.from('ad_sets').select('*').eq('id', adset_id).single()
    // La cuenta, página e Instagram del anuncio son los de su campaña (pueden no ser los predeterminados).
    const { data: campDelAd } = await db.from('campanas_meta').select('audiencia').eq('id', adset?.campaign_id || campaign_id).maybeSingle()
    const dst = destinoDeCampana(campDelAd?.audiencia, cred)
    // Anuncio con una publicación de las fábricas: su id de Instagram y su cuenta salen de la pieza (trazabilidad: el anuncio queda ligado a ella)
    let piezaFabrica: { id: string; ig?: string; cuenta?: string } | null = null
    if (media_type === 'publicacion') {
      const { data: pz } = await db.from('publicaciones_programadas').select('id,resultado,parametros').eq('id', String(body.pieza_id || '')).maybeSingle()
      if (!pz) return NextResponse.json({ error: 'No encontré esa pieza' }, { status: 404 })
      const ig = ((pz.resultado || []) as { platform?: string; media_id?: string; tipo?: string }[]).find((r) => r.platform === 'instagram' && r.media_id && r.tipo !== 'story')?.media_id
      piezaFabrica = { id: pz.id, ig, cuenta: (pz.parametros as { cuenta_ig?: string } | null)?.cuenta_ig }
    }

    // Helper: upload a single image URL and return its hash
    async function uploadImageHash(url: string): Promise<string> {
      const directUrl = toDirectUrl(url)
      const imgRes = await fetch(directUrl, { redirect: 'follow' })
      if (!imgRes.ok) throw new Error(`No se pudo descargar imagen (${imgRes.status}): ${directUrl}`)
      const imgBuffer = Buffer.from(await imgRes.arrayBuffer())
      const formData = new FormData()
      formData.append('filename', 'ad_image.jpg')
      formData.append('bytes', imgBuffer.toString('base64'))
      formData.append('access_token', env.token)
      const uploadRes = await fetch(`${META_ADS_API}/${dst.cuenta}/adimages`, { method: 'POST', body: formData })
      const uploadData = await uploadRes.json()
      if (uploadData.error) throw new Error(uploadData.error.error_user_msg || uploadData.error.message)
      const images = uploadData.images || {}
      const hash = Object.values(images)[0] && (Object.values(images)[0] as any).hash
      if (!hash) throw new Error('No se recibió image_hash de Meta')
      return hash
    }

    // Build object_story_spec base — include instagram_user_id if configured
    function buildStorySpec(mediaSpec: any) {
      const spec: any = { page_id: dst.pagina }
      if (dst.instagram) spec.instagram_user_id = dst.instagram
      return { ...spec, ...mediaSpec }
    }

    if (env.token && adset?.meta_adset_id) {
      try {
        let creative: any = null

        // === PUBLICACIÓN DE LAS FÁBRICAS (2026-10-30) ===
        // La misma publicación orgánica que ganó pasa a anuncio (conserva sus guardados y comentarios): creativo con source_instagram_media_id.
        if (media_type === 'publicacion') {
          if (!piezaFabrica?.ig) throw new Error('Esa pieza no tiene publicación de Instagram: publícala primero')
          creative = {
            name: nombre,
            object_id: dst.pagina,
            instagram_user_id: piezaFabrica.cuenta || dst.instagram,
            source_instagram_media_id: piezaFabrica.ig,
            call_to_action: buildCTA(),
          }
        } else
        // === REEL / VIDEO AD (real MP4 from images via ffmpeg) ===
        if (media_type === 'reel' && reel_images?.length >= 3) {
          // Step 1: Load images (data URIs from browser Canvas OR URLs)
          const imageBuffers: Buffer[] = []
          for (const imgSrc of reel_images.slice(0, 8)) {
            if (imgSrc.startsWith('data:')) {
              const base64 = imgSrc.split(',')[1]
              imageBuffers.push(Buffer.from(base64, 'base64'))
            } else {
              const directUrl = toDirectUrl(imgSrc)
              const imgRes = await fetch(directUrl, { redirect: 'follow' })
              if (!imgRes.ok) throw new Error(`No se pudo descargar imagen: ${imgRes.status}`)
              imageBuffers.push(Buffer.from(await imgRes.arrayBuffer()))
            }
          }

          // Step 2: Generate TTS voiceover if script provided (Reel Pro)
          let slideScripts: { overlay: string; narration: string }[] | undefined
          let audioBuffer: Buffer | undefined

          if (reel_script?.length && env.openaiKey) {
            slideScripts = reel_script.map((s: any) => ({
              overlay: s.text_overlay || '',
              narration: s.narration || '',
            }))

            const fullNarration = reel_script
              .map((s: any) => s.narration)
              .filter(Boolean)
              .join('. ')

            if (fullNarration) {
              const ttsRes = await fetch('https://api.openai.com/v1/audio/speech', {
                method: 'POST',
                headers: { Authorization: `Bearer ${env.openaiKey}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  model: 'tts-1',
                  voice: reel_voice || 'onyx',
                  input: pronunciar(fullNarration),
                  response_format: 'mp3',
                  speed: 0.95,
                }),
              })
              if (!ttsRes.ok) throw new Error('Error generando voiceover TTS')
              audioBuffer = Buffer.from(await ttsRes.arrayBuffer())
            }
          }

          // Step 3: Generate real MP4 video with ffmpeg (9:16, H.264, fade transitions, text, audio)
          const durationPerSlide = Math.max(Math.round((reel_duration_ms || 5000) / 1000), 3)
          // Text is already baked into images from browser Canvas — pass undefined for slideScripts
          const videoBuffer = await generateSlideshowVideo(imageBuffers, durationPerSlide, undefined, audioBuffer)

          // Step 3b: Save to Supabase Storage for download
          try {
            const supabase = await clienteDe(auth)
            const reelFilename = `reels/reel_${Date.now()}.mp4`
            await supabase.storage.from('ai-generated-ads').upload(reelFilename, videoBuffer, {
              contentType: 'video/mp4', upsert: true,
            })
            const { data: urlData } = supabase.storage.from('ai-generated-ads').getPublicUrl(reelFilename)
            reel_download_url = urlData.publicUrl
          } catch { /* download URL is optional — don't fail the ad */ }

          // Step 4: Upload MP4 to Meta as a real video
          const vidForm = new FormData()
          vidForm.append('title', nombre || 'Reel Ad')
          vidForm.append('source', new Blob([new Uint8Array(videoBuffer)], { type: 'video/mp4' }), 'reel.mp4')
          vidForm.append('access_token', env.token)
          const vidUpload = await fetch(`${META_ADS_API}/${dst.cuenta}/advideos`, { method: 'POST', body: vidForm })
          const vidData = await vidUpload.json()
          if (vidData.error) throw new Error(vidData.error.error_user_msg || vidData.error.message)
          const videoId = vidData.id
          if (!videoId) throw new Error('No se recibió video_id de Meta')

          // Step 5: Upload thumbnail
          const thumbHash = await uploadImageHash(reel_images[0])

          creative = {
            object_story_spec: buildStorySpec({
              video_data: {
                video_id: videoId,
                image_hash: thumbHash,
                message: copy_text || '',
                title: headline || '',
                ...bienvenida(),
                call_to_action: buildCTA(),
              },
            }),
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
              // Carousel items always need link in CTA value for proper routing
              call_to_action: buildCTA(),
            })
          }
          image_hash_stored = childAttachments[0]?.image_hash || null
          creative = {
            object_story_spec: buildStorySpec({
              link_data: {
                message: copy_text || '',
                link: effectiveLink,
                child_attachments: childAttachments,
                multi_share_optimized: true,
                ...bienvenida(),
              },
            }),
          }

        // === VIDEO AD (external URL) ===
        } else if (media_type === 'video' && (video_url || image_url)) {
          const vidUrl = video_url || image_url
          const vidRes = await fetch(vidUrl)
          if (!vidRes.ok) throw new Error('No se pudo descargar el video')
          const vidBuffer = Buffer.from(await vidRes.arrayBuffer())
          const vidForm = new FormData()
          vidForm.append('title', nombre || 'Video Ad')
          vidForm.append('source', new Blob([vidBuffer], { type: 'video/mp4' }), 'video.mp4')
          vidForm.append('access_token', env.token)
          const vidUpload = await fetch(`${META_ADS_API}/${dst.cuenta}/advideos`, { method: 'POST', body: vidForm })
          const vidData = await vidUpload.json()
          if (vidData.error) throw new Error(vidData.error.error_user_msg || vidData.error.message)
          const videoId = vidData.id
          if (!videoId) throw new Error('No se recibió video_id de Meta')

          // video_data REQUIRES image_hash or image_url for thumbnail
          let thumbnailField: any = {}
          if (image_url && image_url !== vidUrl) {
            try {
              const tHash = await uploadImageHash(image_url)
              thumbnailField = { image_hash: tHash }
            } catch {
              thumbnailField = { image_url: image_url }
            }
          } else {
            // No separate thumbnail — use first frame placeholder
            thumbnailField = { image_url: image_url || vidUrl }
          }

          creative = {
            object_story_spec: buildStorySpec({
              video_data: {
                video_id: videoId,
                ...thumbnailField,
                message: copy_text || '',
                title: headline || '',
                link_description: link_description || headline || '',
                ...bienvenida(),
                call_to_action: buildCTA(),
              },
            }),
          }

        // === SINGLE IMAGE AD (default) ===
        } else if (image_url) {
          image_hash_stored = await uploadImageHash(image_url)

          // After successful upload to Meta, clean up AI-generated image from Supabase Storage
          if (ai_image_storage_path?.startsWith('temp/')) {
            try {
              const supabase = await clienteDe(auth)
              await supabase.storage.from('ai-generated-ads').remove([ai_image_storage_path])
            } catch {}
          }

          creative = {
            object_story_spec: buildStorySpec({
              link_data: {
                message: copy_text || '',
                link: effectiveLink,
                image_hash: image_hash_stored,
                name: headline || '',
                description: link_description || '',
                ...bienvenida(),
                call_to_action: buildCTA(),
              },
            }),
          }
        }

        if (creative) {
          const adRes = await fetch(`${META_ADS_API}/${dst.cuenta}/ads`, {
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
      media_type: media_type || 'image',
      image_url: media_type === 'carousel' ? (carousel_urls?.[0] || image_url)
        : media_type === 'reel' ? (reel_images?.[0] || image_url)
        : image_url,
      image_hash: image_hash_stored,
      link_destino: effectiveLink,
      cta_type: effectiveCta,
      fuente_tipo: piezaFabrica ? 'pieza' : fuente_tipo,
      fuente_id: piezaFabrica ? piezaFabrica.id : fuente_id,
      fuente_nombre,
      estado,
    }).select().single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    if (piezaFabrica) await registrarEvento(db, piezaFabrica.id, 'anuncio', { ad_id: data?.id, meta_ad_id, adset: adset?.nombre || null, estado, campaign_id }, { id: auth.agent.id })

    return NextResponse.json({ success: true, ad: data, reel_download_url })
  }

  // ===== AI GENERATE CAMPAIGN =====
  if (action === 'ai_generate') {
    const { fuente_tipo, fuente_id, objetivo } = body
    if (!fuente_tipo || !fuente_id) return NextResponse.json({ error: 'fuente_tipo y fuente_id son requeridos' }, { status: 400 })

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
    if (!sourceData) return NextResponse.json({ error: 'Fuente no encontrada' }, { status: 404 })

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

    const ctasByObj: Record<string, string> = {
      OUTCOME_AWARENESS: 'LEARN_MORE, WATCH_MORE, GET_DIRECTIONS, CALL_NOW, WHATSAPP_MESSAGE',
      OUTCOME_ENGAGEMENT: 'LEARN_MORE, WATCH_MORE, MESSAGE_PAGE, CALL_NOW, WHATSAPP_MESSAGE',
      OUTCOME_TRAFFIC: 'LEARN_MORE, SHOP_NOW, SIGN_UP, ORDER_NOW, WATCH_MORE, CONTACT_US, APPLY_NOW, DOWNLOAD',
      OUTCOME_LEADS: 'SIGN_UP, GET_QUOTE, LEARN_MORE, CONTACT_US, SUBSCRIBE, APPLY_NOW, WHATSAPP_MESSAGE, CALL_NOW',
      OUTCOME_SALES: 'SHOP_NOW, BUY_NOW, ORDER_NOW, LEARN_MORE, SIGN_UP, SUBSCRIBE, WHATSAPP_MESSAGE, CONTACT_US, CALL_NOW, GET_QUOTE',
    }

    let texto = ''
    try {
      const ia = await chatIA({
        empresaId, modulo: 'ads_plan_campana', nivel: 'rapido', temperature: 0.85, maxTokens: 5000, openaiModelo: 'gpt-4.1-mini', timeoutMs: 55000,
        mensajes: [
          {
            role: 'system',
            content: `Eres un EXPERTO MUNDIAL en neuromarketing y publicidad digital de ALTO RENDIMIENTO para el mercado inmobiliario ecuatoriano. Empresa: ${EMPRESA.nombre}, Quito, Ecuador.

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
IMPORTANTE: Usa SOLO estos CTAs exactos.`
          },
          {
            role: 'user',
            content: `Genera un plan de campana Meta Ads de ALTA CONVERSION con objetivo "${objLabel[objetivo as string] || 'reconocimiento'}".

PROPIEDAD/PRODUCTO:
${sourceInfo}

Material audiovisual: ${numImages} fotos disponibles.

Genera este JSON con 2 conjuntos y ${Math.min(Math.max(numImages, 5), 10)} anuncios variados:
{
  "campaign_name": "nombre creativo y atractivo",
  "strategy": {
    "conversion_location": "web|whatsapp",
    "audience_suggestion": "descripcion del publico ideal",
    "key_selling_points": ["punto 1", "punto 2", "punto 3"]
  },
  "adsets": [
    {
      "name": "nombre conjunto 1",
      "audience_description": "publico especifico",
      "age_min": 25,
      "age_max": 55,
      "gender": 0,
      "suggested_interests": ["bienes raices", "inversion inmobiliaria", "hogares"]
    },
    {
      "name": "nombre conjunto 2",
      "audience_description": "publico complementario",
      "age_min": 28,
      "age_max": 50,
      "gender": 0,
      "suggested_interests": ["departamentos", "compra de casa", "credito hipotecario"]
    }
  ],
  "ads": [
    { "headline": "hook corto max 40 chars", "copy": "texto alta conversion 3-4 lineas con emojis estrategicos", "cta": "LEARN_MORE", "media_type": "image", "media_index": 0, "conversion_destination": "whatsapp" },
    { "headline": "...", "copy": "...", "cta": "WHATSAPP_MESSAGE", "media_type": "carousel", "media_index": 0, "conversion_destination": "whatsapp" },
    { "headline": "...", "copy": "...", "cta": "CONTACT_US", "media_type": "reel", "media_index": 0, "conversion_destination": "web" }
  ]
}

REGLAS OBLIGATORIAS:
- media_type: "image" o "carousel" (min 1 carousel). ${numImages >= 3 ? 'Incluir 1 "reel" (necesita 3+ fotos).' : 'NO usar "reel" porque solo hay ' + numImages + ' fotos.'}
- media_index: indice de foto (0 a ${numImages - 1}). Para carousel indica primera imagen (se usan 3-5 consecutivas).
- Cada ad DEBE atacar un dolor/beneficio DIFERENTE con angulo unico.
- conversion_destination por anuncio: "whatsapp" es altamente efectivo para inmobiliaria Ecuador.
- Copies DEBEN usar neuromarketing: hooks irresistibles, gatillos mentales, palabras sensoriales.
- NO repitas el mismo hook. Varia: pregunta, dato, beneficio, testimonio, escasez.
- suggested_interests: nombres de intereses REALES de Meta en español o ingles (para busqueda automatica).
Responde SOLO con el JSON, sin markdown.`
          }
        ],
      })
      texto = ia.texto
    } catch (e) {
      console.error('[ads-manager] plan de campaña:', (e as Error).message)
      return NextResponse.json({ error: 'No se pudo generar el plan con IA. Intenta de nuevo en unos minutos.' }, { status: 500 })
    }
    let plan
    try {
      const raw = texto.replace(/```json?\n?/g, '').replace(/```/g, '').trim()
      plan = JSON.parse(raw)
    } catch {
      return NextResponse.json({ error: 'La IA no devolvió el plan en el formato esperado. Inténtalo de nuevo.', raw: texto }, { status: 500 })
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

  // ===== SYNC METRICS (campaign + adsets) =====
  if (action === 'sync_metrics') {
    const { campaign_id } = body
    if (!env.token) return NextResponse.json({ error: 'No token configurado' }, { status: 400 })

    const fields = 'reach,impressions,clicks,spend,cpc,cpm,ctr'
    const now = new Date().toISOString()

    const { data: camp } = await db.from('campanas_meta').select('meta_campaign_id').eq('id', campaign_id).single()
    if (camp?.meta_campaign_id) {
      const res = await fetch(`${META_ADS_API}/${camp.meta_campaign_id}/insights?fields=${fields}&access_token=${env.token}`)
      const data = await res.json()
      if (data.data?.[0]) {
        await db.from('campanas_meta').update({
          metricas: data.data[0],
          metricas_updated_at: now,
        }).eq('id', campaign_id)
      }
    }

    // Also sync adsets within this campaign
    const { data: adsets } = await db.from('ad_sets').select('id,meta_adset_id').eq('campaign_id', campaign_id)
    for (const adset of adsets || []) {
      if (adset.meta_adset_id) {
        try {
          const res = await fetch(`${META_ADS_API}/${adset.meta_adset_id}/insights?fields=${fields}&access_token=${env.token}`)
          const data = await res.json()
          if (data.data?.[0]) {
            await db.from('ad_sets').update({
              metricas: data.data[0],
              metricas_updated_at: now,
            }).eq('id', adset.id)
          }
        } catch {}
      }
    }

    return NextResponse.json({ success: true })
  }

  // ===== GET SOURCES =====
  if (action === 'get_sources') {
    const { data: properties } = await db.from('properties')
      .select('id, titulo, tipo, operacion, precio_venta, ciudad, galeria, descripcion, dormitorios, banos, metros_utiles, metros_construidos, metros_terreno')
      .order('created_at', { ascending: false })
    const { data: airbnb } = await db.from('propiedades_admin')
      .select('id, nombre, tipo_admin, ciudad, galeria, renta_mensual')
      .eq('estado', 'activo')
    const { data: catalogo } = await db.from('catalogo_321')
      .select('id, nombre, categoria, precio, galeria, descripcion')
      .eq('activo', true)

    return NextResponse.json({
      success: true,
      sources: [
        ...(properties || []).map((p: any) => ({
          ...p, source: 'properties', source_label: 'Propiedad',
          display_name: p.titulo || p.tipo || 'Sin nombre', display_price: p.precio_venta,
        })),
        ...(airbnb || []).map((p: any) => ({
          ...p, source: 'admin_airbnb', source_label: 'Airbnb',
          display_name: p.nombre || 'Sin nombre', display_price: p.renta_mensual,
        })),
        ...(catalogo || []).map((p: any) => ({
          ...p, source: 'catalogo_321', source_label: 'Catalogo',
          display_name: p.nombre || 'Sin nombre', display_price: p.precio,
        })),
      ],
    })
  }

  return NextResponse.json({ error: 'Acción no reconocida' }, { status: 400 })
}

export const maxDuration = 60
