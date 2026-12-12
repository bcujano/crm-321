import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { cuentaValida } from '@/lib/meta-cuentas'
import { metaDe } from '@/lib/meta-empresa'

// Administrador de anuncios de AdsBoom: lee en vivo la cuenta publicitaria elegida en el CRM (?cuenta=act_…; sin ella, la predeterminada). No guarda nada.
const GRAPH = 'https://graph.facebook.com/v22.0'
const RANGOS = ['today', 'yesterday', 'last_7d', 'last_30d', 'last_90d', 'this_month', 'last_month', 'maximum']
const NIVELES = ['campaign', 'adset', 'ad']
const CAMPOS = 'spend,impressions,reach,clicks,inline_link_clicks,ctr,cpc,cpm,frequency,actions,cost_per_action_type'

// Qué cuenta como "resultado" (lead) según el objetivo: mensajes iniciados, formularios o clics.
const RESULTADOS = [
  'onsite_conversion.messaging_conversation_started_7d',
  'lead', 'onsite_conversion.lead_grouped', 'offsite_conversion.fb_pixel_lead',
]

async function graph(ruta: string, params: Record<string, string>, token: string) {
  const qs = new URLSearchParams({ ...params, access_token: token })
  const res = await fetch(`${GRAPH}/${ruta}?${qs}`, { cache: 'no-store' })
  const datos = await res.json()
  if (datos.error) throw new Error(datos.error.error_user_msg || datos.error.message)
  return datos
}

async function todas(ruta: string, params: Record<string, string>, token: string) {
  const filas: any[] = []
  let pagina = await graph(ruta, { ...params, limit: '200' }, token)
  filas.push(...(pagina.data || []))
  while (pagina.paging?.next && filas.length < 1000) {
    pagina = await (await fetch(pagina.paging.next, { cache: 'no-store' })).json()
    filas.push(...(pagina.data || []))
  }
  return filas
}

const num = (v: any) => (v === undefined || v === null || v === '' ? 0 : Number(v))
const accion = (lista: any[] | undefined, tipo: string) => num(lista?.find((a) => a.action_type === tipo)?.value)

function resumir(fila: any) {
  const resultados = RESULTADOS.reduce((t, tipo) => t + accion(fila.actions, tipo), 0)
  const vistas3s = accion(fila.actions, 'video_view')
  const impresiones = num(fila.impressions)
  const gasto = num(fila.spend)
  return {
    gasto, impresiones, alcance: num(fila.reach), clics: num(fila.inline_link_clicks || fila.clicks),
    ctr: num(fila.ctr), cpc: num(fila.cpc), cpm: num(fila.cpm), frecuencia: num(fila.frequency),
    mensajes: accion(fila.actions, 'onsite_conversion.messaging_conversation_started_7d'),
    resultados, costo_resultado: resultados ? gasto / resultados : null,
    hook_rate: impresiones && vistas3s ? vistas3s / impresiones : null,
  }
}

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const cred = await metaDe(auth.agent.empresa_id)
  const token = cred.token
  const sp = new URL(request.url).searchParams
  let cuenta: string
  try { cuenta = await cuentaValida(sp.get('cuenta'), cred) } catch (e: any) { return NextResponse.json({ error: e.message }, { status: 400 }) }
  if (!token || cuenta === 'act_') return NextResponse.json({ error: cred.propia ? 'Conecta tu Meta en Mi suscripción → Conexión con Meta.' : 'Meta Ads no configurado (token o cuenta publicitaria)' }, { status: 400 })

  const rango = RANGOS.includes(sp.get('rango') || '') ? sp.get('rango')! : 'last_30d'
  const nivel = NIVELES.includes(sp.get('nivel') || '') ? sp.get('nivel')! : 'campaign'
  const padre = sp.get('padre') // id de campaña (para conjuntos) o de conjunto (para anuncios)

  try {
    const filtro: Record<string, string> = padre
      ? { filtering: JSON.stringify([{ field: nivel === 'adset' ? 'campaign.id' : 'adset.id', operator: 'EQUAL', value: padre }]) }
      : {}
    const base = { date_preset: rango }

    const [cuentaInfo, total, diario, insights, objetos] = await Promise.all([
      graph(cuenta, { fields: 'name,currency,account_status,amount_spent,balance' }, token),
      padre ? Promise.resolve(null) : graph(`${cuenta}/insights`, { ...base, fields: CAMPOS }, token),
      padre ? Promise.resolve(null) : todas(`${cuenta}/insights`, { ...base, fields: 'spend,impressions,clicks,actions', time_increment: '1' }, token),
      todas(`${cuenta}/insights`, { ...base, ...filtro, level: nivel, fields: `${nivel}_id,${nivel}_name,${CAMPOS}` }, token),
      nivel === 'campaign'
        ? todas(`${cuenta}/campaigns`, { fields: 'id,name,status,effective_status,objective,daily_budget,lifetime_budget,start_time,stop_time' }, token)
        : nivel === 'adset'
          ? todas(padre ? `${padre}/adsets` : `${cuenta}/adsets`, { fields: 'id,name,status,effective_status,daily_budget,optimization_goal,targeting' }, token)
          : todas(padre ? `${padre}/ads` : `${cuenta}/ads`, { fields: 'id,name,status,effective_status,creative{thumbnail_url,image_url,body,title,video_id}' }, token),
    ])

    const porId: Record<string, any> = Object.fromEntries(insights.map((f: any) => [f[`${nivel}_id`], f]))
    const filas = objetos.map((o: any) => ({
      id: o.id, nombre: o.name, estado: o.status, estado_efectivo: o.effective_status,
      objetivo: o.objective || o.optimization_goal || null,
      presupuesto_diario: o.daily_budget ? Number(o.daily_budget) / 100 : null,
      inicio: o.start_time || null, fin: o.stop_time || null,
      miniatura: o.creative?.thumbnail_url || o.creative?.image_url || null,
      texto: o.creative?.body || null, titular: o.creative?.title || null,
      edades: o.targeting ? `${o.targeting.age_min ?? 18}-${o.targeting.age_max ?? 65}` : null,
      metricas: resumir(porId[o.id] || {}),
    })).sort((a: any, b: any) => b.metricas.gasto - a.metricas.gasto || a.nombre.localeCompare(b.nombre))

    return NextResponse.json({
      cuenta: { id: cuenta, nombre: cuentaInfo.name, moneda: cuentaInfo.currency, estado: cuentaInfo.account_status,
        gastado_historico: num(cuentaInfo.amount_spent) / 100 },
      rango, nivel,
      total: total ? resumir(total.data?.[0] || {}) : null,
      diario: (diario || []).map((d: any) => ({
        fecha: d.date_start, gasto: num(d.spend), impresiones: num(d.impressions), clics: num(d.clicks),
        resultados: RESULTADOS.reduce((t, tipo) => t + accion(d.actions, tipo), 0),
      })),
      filas,
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Error leyendo Meta' }, { status: 502 })
  }
}

// Pausar o reactivar una campaña, conjunto o anuncio (el CRM pide confirmación antes de llamar aquí).
export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Solo un administrador puede hacer esto (gasta dinero o créditos)' }, { status: 403 })
  const token = (await metaDe(auth.agent.empresa_id)).token
  const body = await request.json()
  if (!/^\d+$/.test(body.id || '') || !['ACTIVE', 'PAUSED'].includes(body.estado)) {
    return NextResponse.json({ error: 'id o estado inválido' }, { status: 400 })
  }
  const res = await fetch(`${GRAPH}/${body.id}`, {
    method: 'POST', body: new URLSearchParams({ status: body.estado, access_token: token }),
  })
  const datos = await res.json()
  if (datos.error) return NextResponse.json({ error: datos.error.error_user_msg || datos.error.message }, { status: 400 })
  return NextResponse.json({ ok: true })
}
