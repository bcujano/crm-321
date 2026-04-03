import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { getServiceClient } from '@/lib/supabase'

const META_ADS_API = 'https://graph.facebook.com/v22.0'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const db = getServiceClient()
  const { data: campaigns } = await db.from('campanas_meta').select('*').order('created_at', { ascending: false })
  return NextResponse.json({ success: true, campaigns: campaigns || [] })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const db = getServiceClient()
  const body = await request.json()
  const { action } = body

  const META_TOKEN = process.env.META_PAGE_ACCESS_TOKEN
  const AD_ACCOUNT_ID = process.env.META_AD_ACCOUNT_ID

  // Check if ads_management permission is available
  const adsConfigured = META_TOKEN && AD_ACCOUNT_ID

  if (action === 'create_campaign') {
    if (!adsConfigured) {
      // Save as draft locally even without Meta permissions
      const { data, error } = await db.from('campanas_meta').insert({
        publicacion_id: body.publicacion_id || null,
        nombre: body.nombre,
        objetivo: body.objetivo || 'OUTCOME_AWARENESS',
        presupuesto_diario: body.presupuesto_diario || 5,
        fecha_inicio: body.fecha_inicio,
        fecha_fin: body.fecha_fin,
        audiencia: body.audiencia || {},
        estado: 'borrador',
        error_mensaje: 'Campaña guardada como borrador. Se activará cuando Meta apruebe los permisos ads_management.',
        created_by: auth.agent.id,
      }).select().single()
      if (error) throw error
      return NextResponse.json({
        success: true,
        campaign: data,
        warning: 'Campaña guardada como borrador. Para activarla, Meta debe aprobar los permisos ads_management en tu app.',
      })
    }

    try {
      // 1. Create Campaign
      const campPayload = {
        name: body.nombre,
        objective: body.objetivo || 'OUTCOME_AWARENESS',
        status: 'PAUSED',
        special_ad_categories: [],
        is_campaign_budget_optimization: false,
        bid_strategy: 'LOWEST_COST_WITHOUT_CAP',
        access_token: META_TOKEN,
      }
      console.log('[Ads] Creating campaign:', JSON.stringify({ ...campPayload, access_token: '***' }))
      const campRes = await fetch(`${META_ADS_API}/${AD_ACCOUNT_ID}/campaigns`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(campPayload),
      })
      const campData = await campRes.json()
      console.log('[Ads] Campaign response:', JSON.stringify(campData))
      if (campData.error) throw new Error(campData.error.error_user_msg || campData.error.message)

      // 2. Create AdSet
      const audiencia = body.audiencia || {}
      const targeting: any = {
        geo_locations: { cities: audiencia.locations?.map((l: string) => ({ key: l })) || [{ key: '2454954', name: 'Quito' }] },
        age_min: audiencia.age_min || 25,
        age_max: audiencia.age_max || 55,
      }
      if (audiencia.interests?.length > 0) {
        targeting.flexible_spec = [{ interests: audiencia.interests.map((i: string) => ({ name: i })) }]
      }

      // Map objective to optimization_goal
      const optGoalMap: Record<string, string> = {
        OUTCOME_AWARENESS: 'REACH',
        OUTCOME_ENGAGEMENT: 'POST_ENGAGEMENT',
        OUTCOME_TRAFFIC: 'LINK_CLICKS',
        OUTCOME_LEADS: 'LEAD_GENERATION',
        OUTCOME_SALES: 'OFFSITE_CONVERSIONS',
      }
      const startTime = body.fecha_inicio ? new Date(body.fecha_inicio).toISOString() : new Date().toISOString()
      const adsetBody: any = {
        name: `${body.nombre} - AdSet`,
        campaign_id: campData.id,
        daily_budget: Math.round((body.presupuesto_diario || 5) * 100),
        billing_event: 'IMPRESSIONS',
        optimization_goal: optGoalMap[body.objetivo] || 'REACH',
        is_dynamic_creative: false,
        is_adset_budget_sharing_enabled: false,
        start_time: startTime,
        targeting,
        status: 'PAUSED',
        access_token: META_TOKEN,
      }
      if (body.fecha_fin) adsetBody.end_time = new Date(body.fecha_fin).toISOString()

      console.log('[Ads] Creating adset:', JSON.stringify({ ...adsetBody, access_token: '***' }))
      const adsetRes = await fetch(`${META_ADS_API}/${AD_ACCOUNT_ID}/adsets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(adsetBody),
      })
      const adsetData = await adsetRes.json()
      console.log('[Ads] AdSet response:', JSON.stringify(adsetData))
      if (adsetData.error) throw new Error(adsetData.error.error_user_msg || adsetData.error.message)

      // 3. Save to database
      const { data, error } = await db.from('campanas_meta').insert({
        publicacion_id: body.publicacion_id || null,
        meta_campaign_id: campData.id,
        meta_adset_id: adsetData.id,
        nombre: body.nombre,
        objetivo: body.objetivo || 'OUTCOME_AWARENESS',
        presupuesto_diario: body.presupuesto_diario || 5,
        fecha_inicio: body.fecha_inicio,
        fecha_fin: body.fecha_fin,
        audiencia: body.audiencia || {},
        estado: 'pausada',
        created_by: auth.agent.id,
      }).select().single()
      if (error) throw error

      return NextResponse.json({ success: true, campaign: data })
    } catch (err: any) {
      // If Meta API fails (likely permission issue), save as draft
      const { data } = await db.from('campanas_meta').insert({
        publicacion_id: body.publicacion_id || null,
        nombre: body.nombre,
        objetivo: body.objetivo || 'OUTCOME_AWARENESS',
        presupuesto_diario: body.presupuesto_diario || 5,
        fecha_inicio: body.fecha_inicio,
        fecha_fin: body.fecha_fin,
        audiencia: body.audiencia || {},
        estado: 'error',
        error_mensaje: err.message,
        created_by: auth.agent.id,
      }).select().single()
      return NextResponse.json({
        success: false,
        campaign: data,
        error: err.message,
        hint: 'Es probable que necesites permisos ads_management aprobados por Meta.',
      }, { status: 400 })
    }
  }

  if (action === 'pause_campaign') {
    const campaign = await db.from('campanas_meta').select('meta_campaign_id').eq('id', body.id).single()
    if (campaign.data?.meta_campaign_id && adsConfigured) {
      await fetch(`${META_ADS_API}/${campaign.data.meta_campaign_id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'PAUSED', access_token: META_TOKEN }),
      })
    }
    await db.from('campanas_meta').update({ estado: 'pausada' }).eq('id', body.id)
    return NextResponse.json({ success: true })
  }

  if (action === 'resume_campaign') {
    const campaign = await db.from('campanas_meta').select('meta_campaign_id').eq('id', body.id).single()
    if (campaign.data?.meta_campaign_id && adsConfigured) {
      await fetch(`${META_ADS_API}/${campaign.data.meta_campaign_id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'ACTIVE', access_token: META_TOKEN }),
      })
    }
    await db.from('campanas_meta').update({ estado: 'activa' }).eq('id', body.id)
    return NextResponse.json({ success: true })
  }

  if (action === 'delete_campaign') {
    await db.from('campanas_meta').delete().eq('id', body.id)
    return NextResponse.json({ success: true })
  }

  if (action === 'sync_metrics') {
    const { data: camps } = await db.from('campanas_meta').select('*').not('meta_campaign_id', 'is', null)
    if (camps && adsConfigured) {
      for (const camp of camps) {
        try {
          const insRes = await fetch(
            `${META_ADS_API}/${camp.meta_campaign_id}/insights?fields=reach,impressions,clicks,spend,cpc,cpm,ctr&access_token=${META_TOKEN}`
          )
          const insData = await insRes.json()
          if (insData.data?.[0]) {
            await db.from('campanas_meta').update({ metricas: insData.data[0] }).eq('id', camp.id)
          }
        } catch { /* skip if no data */ }
      }
    }
    return NextResponse.json({ success: true })
  }

  return NextResponse.json({ error: 'Action not recognized' }, { status: 400 })
}
