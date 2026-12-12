// Datos de Marketing → Resultados.
//
// Una sola llamada junta cuatro orígenes. Las cuentas y las lecturas se hacen en
// `lib/marketing-resultados.ts`; aquí solo se trae y se ordena.
//   · Meta Ads: gasto, alcance y conversaciones por mes, sumando las cuentas publicitarias en uso (lib/meta-cuentas.ts).
//   · Instagram: alcance, guardados y compartidos de las últimas publicaciones, y la cuenta en 28 días.
//   · CRM: leads por mes y por canal, y cómo avanzó cada canal.
//   · Director de marketing: el plan del mes, sus piezas y la medición de la competencia.
//
// Costo: $0. Todo es lectura de APIs ya pagadas (Meta) o de la base del CRM. Ninguna IA.
// Si Meta falla, la pantalla lo dice y sigue con lo demás: nunca rellena con ceros.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { SOURCE_LABELS, type Lead } from '@/types'
import { perfilDemanda } from '@/lib/demanda'
import { COLUMNAS_DEMANDA, contextoDemanda } from '@/lib/demanda-contexto'
import { sumarAvance, ultimosMeses, type Audiencia, type FilaAnuncio, type SegmentoPauta, type Canal, type CuentaIG, type MesLeads, type MesPauta, type PiezaOrganica, type PlanMes, type ResultadosMarketing } from '@/lib/marketing-resultados'
import { clienteDe } from '@/lib/cliente-empresa'
import { EMPRESA_PLATAFORMA_ID } from '@/lib/ia-llaves'
import { cuentasEnUso } from '@/lib/meta-cuentas'
import { metaDe, type CredMeta } from '@/lib/meta-empresa'

export const maxDuration = 60

const GRAPH = 'https://graph.facebook.com/v22.0'
const CUENTA_PROPIA = 'tresdosuno.inmo'
const MESES = 12

/** Todo lo que lee de Meta va con la conexión de la empresa (cred): nunca con la de otra. */
function conMeta(cred: CredMeta, empresaId: string) {
async function graph(path: string, params: Record<string, string>) {
  const token = cred.token
  if (!token) throw new Error(cred.propia ? 'Conecta tu Meta en Mi suscripción → Conexión con Meta para ver estos resultados.' : 'Falta la conexión con Meta')
  const res = await fetch(`${GRAPH}/${path}?${new URLSearchParams({ ...params, access_token: token })}`, { cache: 'no-store' })
  const d = await res.json()
  if (d?.error) throw new Error(d.error.message || 'Meta no respondió')
  return d
}

const accion = (acts: any[] | undefined, tipo: string) =>
  Number((acts || []).find((a) => a.action_type === tipo)?.value || 0)

/**
 * Las mismas insights en todas las cuentas en uso, juntas: las filas con la misma clave (mes, región, edad…) se suman.
 * Si una cuenta falla y otra no, se usa lo que respondió; si fallan todas, el error sube.
 */
async function insightsJuntas(params: Record<string, string>, clave: (r: any) => string) {
  const cuentas = await cuentasEnUso(cred, empresaId)
  const respuestas = await Promise.allSettled(cuentas.map((c) => graph(`${c}/insights`, params)))
  const ok = respuestas.filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled')
  if (!ok.length) throw (respuestas[0] as PromiseRejectedResult | undefined)?.reason || new Error('Sin cuenta publicitaria')
  const porClave = new Map<string, any>()
  for (const r of ok.flatMap((x) => x.value.data || [])) {
    const k = clave(r), previa = porClave.get(k)
    if (!previa) { porClave.set(k, { ...r, actions: [...(r.actions || [])].map((a: any) => ({ ...a })) }); continue }
    for (const campo of ['spend', 'reach', 'impressions', 'clicks']) previa[campo] = Number(previa[campo] || 0) + Number(r[campo] || 0)
    for (const a of r.actions || []) {
      const p = previa.actions.find((x: any) => x.action_type === a.action_type)
      if (p) p.value = Number(p.value) + Number(a.value); else previa.actions.push({ ...a })
    }
  }
  return { cuentas, data: [...porClave.values()] }
}

async function pauta(): Promise<ResultadosMarketing['pauta']> {
  let cuenta = cred.cuenta || ''
  const meses = ultimosMeses(MESES)
  const vacio = (mes: string): MesPauta => ({ mes, gasto: 0, alcance: 0, impresiones: 0, clics: 0, conversaciones: 0, formularios: 0 })
  try {
    // El alcance sumado entre cuentas puede contar dos veces a la misma persona: es un tope, no un conteo exacto.
    const d = await insightsJuntas({
      fields: 'spend,reach,impressions,clicks,actions',
      time_increment: 'monthly',
      time_range: JSON.stringify({ since: `${meses[0]}-01`, until: new Date().toISOString().slice(0, 10) }),
      limit: '50',
    }, (r) => String(r.date_start).slice(0, 7))
    cuenta = d.cuentas.join(', ')
    const porMes: Record<string, MesPauta> = {}
    for (const r of d.data || []) {
      const mes = String(r.date_start).slice(0, 7)
      porMes[mes] = {
        mes,
        gasto: Number(r.spend) || 0,
        alcance: Number(r.reach) || 0,
        impresiones: Number(r.impressions) || 0,
        clics: Number(r.clicks) || 0,
        conversaciones: accion(r.actions, 'onsite_conversion.messaging_conversation_started_7d'),
        formularios: accion(r.actions, 'lead'),
      }
    }
    // Meta no devuelve los meses sin gasto; aquí sí existen, y en cero: no pautar también es un dato.
    return { cuenta, meses: meses.map((m) => porMes[m] || vacio(m)) }
  } catch (e) {
    return { cuenta, meses: [], error: e instanceof Error ? e.message : 'Meta no respondió' }
  }
}

/** Gasto y conversaciones de toda la vida de cada anuncio, y el nombre que tiene en el catálogo de anuncios. */
async function gastoPorAnuncio(s: Awaited<ReturnType<typeof clienteDe>>): Promise<{
  porId: Record<string, { nombre: string | null; gasto: number; conversaciones: number }>
  nombres: Record<string, string>
  error?: string
}> {
  const { data: cat } = await s.from('anuncios').select('id,nombre')
  const nombres = Object.fromEntries((cat || []).filter((a) => a.nombre).map((a) => [a.id, a.nombre as string]))
  try {
    const porId: Record<string, { nombre: string | null; gasto: number; conversaciones: number }> = {}
    for (const cuenta of await cuentasEnUso(cred, empresaId)) {
      let after = ''
      for (let pagina = 0; pagina < 5; pagina++) {
        const d = await graph(`${cuenta}/insights`, {
          level: 'ad', date_preset: 'maximum', fields: 'ad_id,ad_name,spend,actions', limit: '200', ...(after ? { after } : {}),
        })
        for (const r of d.data || []) {
          porId[r.ad_id] = {
            nombre: r.ad_name || null,
            gasto: Number(r.spend) || 0,
            conversaciones: accion(r.actions, 'onsite_conversion.messaging_conversation_started_7d'),
          }
        }
        after = d.paging?.next ? d.paging?.cursors?.after || '' : ''
        if (!after) break
      }
    }
    return { porId, nombres }
  } catch (e) {
    return { porId: {}, nombres, error: e instanceof Error ? e.message : 'Meta no respondió' }
  }
}

async function organico(): Promise<ResultadosMarketing['organico']> {
  const ig = cred.instagram
  const cuenta28 = { alcance: null as number | null, visitas_perfil: null as number | null, clics_web: null as number | null }
  try {
    const [media, cuenta] = await Promise.all([
      graph(`${ig}/media`, {
        fields: 'timestamp,media_product_type,media_type,like_count,comments_count,permalink,insights.metric(reach,saved,shares)',
        limit: '25',
      }),
      graph(`${ig}/insights`, {
        metric: 'reach,profile_views,website_clicks',
        metric_type: 'total_value',
        period: 'day',
        since: String(Math.floor(Date.now() / 1000) - 28 * 86400),
        until: String(Math.floor(Date.now() / 1000)),
      }).catch(() => null),
    ])
    for (const m of cuenta?.data || []) {
      const v = m?.total_value?.value
      if (typeof v !== 'number') continue
      if (m.name === 'reach') cuenta28.alcance = v
      if (m.name === 'profile_views') cuenta28.visitas_perfil = v
      if (m.name === 'website_clicks') cuenta28.clics_web = v
    }
    const formato = (m: any) =>
      m.media_product_type === 'REELS' ? 'Reel'
        : m.media_product_type === 'STORY' ? 'Historia'
          : m.media_type === 'CAROUSEL_ALBUM' ? 'Carrusel' : 'Publicación'
    const piezas: PiezaOrganica[] = (media.data || []).map((m: any) => {
      const ins = Object.fromEntries((m.insights?.data || []).map((i: any) => [i.name, Number(i.values?.[0]?.value)]))
      return {
        fecha: m.timestamp,
        formato: formato(m),
        alcance: Number.isFinite(ins.reach) ? ins.reach : null,
        guardados: Number.isFinite(ins.saved) ? ins.saved : null,
        compartidos: Number.isFinite(ins.shares) ? ins.shares : null,
        me_gusta: typeof m.like_count === 'number' ? m.like_count : null,
        comentarios: typeof m.comments_count === 'number' ? m.comments_count : null,
        enlace: m.permalink,
      }
    })
    return { piezas, cuenta28 }
  } catch (e) {
    return { piezas: [], cuenta28, error: e instanceof Error ? e.message : 'Instagram no respondió' }
  }
}

// Audiencia: quién sigue a 321 (Instagram) y a quién le llega la pauta (cuenta de anuncios), en vivo.
// Meta no entrega conversaciones por región, solo gasto; por edad y género sí entrega las dos cosas.
async function audiencia(): Promise<Audiencia> {
  const ig = cred.instagram
  const pagina = cred.pagina
  const vacia: Audiencia = { seguidores_ig: null, seguidores_fb: null, ciudades: [], edades: [], generos: [], pauta_region: [], pauta_edad_genero: [] }
  const demografia = (breakdown: string) => graph(`${ig}/insights`, { metric: 'follower_demographics', period: 'lifetime', metric_type: 'total_value', breakdown })
    .then((d) => (d.data?.[0]?.total_value?.breakdowns?.[0]?.results || [])
      .map((r: any) => ({ etiqueta: String(r.dimension_values?.[0] || ''), valor: Number(r.value) || 0 }))
      .sort((a: any, b: any) => b.valor - a.valor))
    .catch(() => [])
  const desde = ultimosMeses(12)[0] + '-01'
  const rango = JSON.stringify({ since: desde, until: new Date().toISOString().slice(0, 10) })
  const pautaPor = (breakdowns: string) => insightsJuntas({ fields: 'spend,actions', breakdowns, time_range: rango, limit: '200' },
    (r) => breakdowns.split(',').map((b) => r[b]).join('|'))
    .then((d) => d.data as any[]).catch(() => [] as any[])
  try {
    const [cuentaIg, paginaFb, ciudades, edades, generos, region, edadGenero] = await Promise.all([
      graph(ig, { fields: 'followers_count' }).catch(() => null),
      graph(pagina, { fields: 'followers_count' }).catch(() => null),
      demografia('city'), demografia('age'), demografia('gender'),
      pautaPor('region'), pautaPor('age,gender'),
    ])
    const GENERO: Record<string, string> = { M: 'Hombres', F: 'Mujeres', U: 'Sin dato' }
    const conv = (r: any) => accion(r.actions, 'onsite_conversion.messaging_conversation_started_7d')
    const seg = (etiqueta: string, r: any, conConversaciones: boolean): SegmentoPauta =>
      ({ etiqueta, gasto: Number(r.spend) || 0, conversaciones: conConversaciones ? conv(r) : null })
    return {
      seguidores_ig: cuentaIg?.followers_count ?? null,
      seguidores_fb: paginaFb?.followers_count ?? null,
      ciudades: ciudades.slice(0, 10),
      edades,
      generos: generos.map((g: any) => ({ ...g, etiqueta: GENERO[g.etiqueta] || g.etiqueta })),
      pauta_region: region.map((r) => seg(String(r.region), r, false)).filter((x) => x.gasto > 0).sort((a, b) => b.gasto - a.gasto).slice(0, 12),
      pauta_edad_genero: edadGenero
        .map((r) => seg(`${r.gender === 'male' ? 'hombres' : r.gender === 'female' ? 'mujeres' : 'personas'} de ${r.age}`, r, true))
        .filter((x) => x.gasto > 0).sort((a, b) => b.gasto - a.gasto),
    }
  } catch (e) {
    return { ...vacia, error: e instanceof Error ? e.message : 'Meta no respondió' }
  }
}

return { pauta, organico, audiencia, gastoPorAnuncio }
}

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const s = await clienteDe(auth)
  const cred = await metaDe(auth.agent.empresa_id)
  const { pauta, organico, audiencia, gastoPorAnuncio } = conMeta(cred, auth.agent.empresa_id || EMPRESA_PLATAFORMA_ID)
  const hoy = new Date()
  const mesActual = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), 1)).toISOString().slice(0, 10)
  const mesAnterior = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth() - 1, 1)).toISOString().slice(0, 10)

  const [p, o, aud, gastoAd, { data: leads }, { data: planes }, { data: metricas }, { data: competidores }] = await Promise.all([
    pauta(),
    organico(),
    audiencia(),
    gastoPorAnuncio(s),
    s.from('leads').select(`${COLUMNAS_DEMANDA},anuncio_id`).limit(5000),
    s.from('marketing_planes').select('id,mes,estado,objetivos,piezas').gte('mes', mesAnterior).order('mes'),
    s.from('marketing_metricas').select('cuenta,fecha,seguidores,engagement_rate,error').order('fecha', { ascending: false }).limit(200),
    s.from('marketing_competidores').select('instagram,categoria'),
  ])

  // ── Leads por mes y por canal ──
  const todos = (leads || []) as unknown as Lead[]
  const porMes: Record<string, MesLeads> = {}
  const porCanal: Record<string, Canal> = {}
  for (const l of todos) {
    const mes = String(l.created_at).slice(0, 7)
    const canal = String(l.source || 'sin origen')
    porMes[mes] ||= { mes, total: 0, por_canal: {} }
    porMes[mes].total++
    porMes[mes].por_canal[canal] = (porMes[mes].por_canal[canal] || 0) + 1
    porCanal[canal] ||= {
      canal, etiqueta: SOURCE_LABELS[canal as keyof typeof SOURCE_LABELS] || 'Sin origen',
      leads: 0, avanzados: 0, cotizados: 0, ganados: 0, ingreso: 0,
    }
    sumarAvance(porCanal[canal], l)
  }
  // ── Leads por anuncio (E10): cada lead con el anuncio por el que llegó, contra el gasto de ese anuncio ──
  const reales = todos.filter((l) => !(l as Lead & { es_prueba?: boolean }).es_prueba)
  const porAnuncio: Record<string, FilaAnuncio> = {}
  for (const l of reales) {
    const id = (l as Lead & { anuncio_id?: string | null }).anuncio_id
    if (!id) continue
    const meta = gastoAd.porId[id]
    porAnuncio[id] ||= {
      anuncio_id: id, nombre: meta?.nombre ?? gastoAd.nombres[id] ?? null,
      gasto: gastoAd.error ? null : meta?.gasto ?? null, conversaciones: gastoAd.error ? null : meta?.conversaciones ?? null,
      leads: 0, avanzados: 0, cotizados: 0, ganados: 0, ingreso: 0,
    }
    sumarAvance(porAnuncio[id], l)
  }
  const filasAnuncio = Object.values(porAnuncio).sort((a, b) => b.leads - a.leads)

  const mesesLeads = Object.values(porMes).sort((a, b) => a.mes.localeCompare(b.mes))

  // ── Plan del mes contra lo ejecutado ──
  const ids = (planes || []).map((x) => x.id)
  const { data: pubs } = ids.length
    ? await s.from('publicaciones_programadas').select('plan_id,estado,fecha_programada').in('plan_id', ids)
    : { data: [] as any[] }
  const ahora = Date.now()
  const planesMes: PlanMes[] = (planes || [])
    .filter((x) => x.mes === mesActual || x.mes > mesActual || x.mes === mesAnterior)
    .map((x) => {
      const suyas = (pubs || []).filter((y) => y.plan_id === x.id)
      const por_estado: Record<string, number> = {}
      for (const y of suyas) por_estado[y.estado] = (por_estado[y.estado] || 0) + 1
      const pendientes = suyas.filter((y) => !['publicado', 'cancelado', 'fallido'].includes(y.estado))
      const futuras = pendientes.map((y) => y.fecha_programada).filter((f) => new Date(f).getTime() >= ahora).sort()
      return {
        id: x.id,
        mes: x.mes,
        estado: x.estado,
        objetivos: Array.isArray(x.objetivos) ? x.objetivos.map(String) : [],
        planeadas: Array.isArray(x.piezas) ? x.piezas.length : 0,
        por_estado,
        atrasadas: pendientes.filter((y) => new Date(y.fecha_programada).getTime() < ahora).length,
        proxima: futuras[0] || null,
      }
    })

  // ── Competencia: la última medición buena de cada cuenta ──
  const cat = Object.fromEntries((competidores || []).map((x) => [x.instagram, x.categoria]))
  const vistas = new Set<string>()
  const competencia: CuentaIG[] = []
  for (const m of metricas || []) {
    if (m.error || vistas.has(m.cuenta) || !(Number(m.seguidores) > 0)) continue
    vistas.add(m.cuenta)
    competencia.push({
      cuenta: m.cuenta,
      categoria: m.cuenta === CUENTA_PROPIA ? 'propia' : cat[m.cuenta] || 'otra',
      seguidores: Number(m.seguidores),
      tasa_interaccion: Number(m.engagement_rate) || 0,
      fecha: m.fecha,
      propia: m.cuenta === CUENTA_PROPIA,
    })
  }
  competencia.sort((a, b) => b.tasa_interaccion - a.tasa_interaccion)

  const r: ResultadosMarketing = {
    generado: new Date().toISOString(),
    pauta: p,
    organico: o,
    leads: {
      meses: mesesLeads,
      canales: Object.values(porCanal).sort((a, b) => b.leads - a.leads),
      primer_mes: mesesLeads[0]?.mes || null,
    },
    campana: perfilDemanda(todos, await contextoDemanda()).campana,
    planes: planesMes,
    competencia,
    audiencia: aud,
    anuncios: {
      filas: filasAnuncio,
      atribuidos: filasAnuncio.reduce((a, x) => a + x.leads, 0),
      total: reales.length,
      ...(gastoAd.error ? { error: gastoAd.error } : {}),
    },
  }
  return NextResponse.json(r)
}
