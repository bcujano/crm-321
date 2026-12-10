// Lectura diaria de la pauta (antes: tarea programada de Claude «anuncios-lectura-diaria»; Byron, 2026-11-19: lo automático corre en el
// sistema y se ve en el dashboard). Lee de Meta, por cuenta y por anuncio, ayer y los últimos 7 días; lo cruza con los leads que llegaron
// por anuncio y con los eventos enviados a Meta; y PROPONE por regla fija qué apagar. No cambia nada en Meta (nada sin el «dale» de Byron).
// Regla C: todo número sale de Meta o del CRM; las reglas y el techo de gasto viven en la configuración de la automatización.
import { getServiceClient } from '@/lib/supabase'
import { cuentasEnUso, cuentasMeta } from '@/lib/meta-cuentas'
import { config } from '@/lib/automatizaciones'
import { REGLAS_POR_DEFECTO, metricas, proponer, r2, sumar, vacia, type AnuncioLeido, type CuentaLeida, type Lectura, type Reglas } from './lectura-anuncios-reglas'
import { clienteDeEmpresa } from '@/lib/cliente-empresa'
import { EMPRESA_321 } from '@/lib/empresa-solicitud'
export * from './lectura-anuncios-reglas'

const GRAPH = 'https://graph.facebook.com/v22.0'
const DIA = 864e5

async function graph(path: string, q: Record<string, string>) {
  const d = await (await fetch(`${GRAPH}/${path}?${new URLSearchParams({ ...q, access_token: process.env.META_PAGE_ACCESS_TOKEN || '' })}`, { cache: 'no-store' })).json()
  if (d?.error) throw new Error(d.error.message)
  return d
}
const CAMPOS = 'ad_id,ad_name,campaign_name,spend,impressions,reach,frequency,clicks,actions'

async function leerCuenta(id: string, nombre: string): Promise<CuentaLeida> {
  try {
    const [info, ayer, semana, ads] = await Promise.all([
      graph(id, { fields: 'name,account_status' }),
      graph(`${id}/insights`, { level: 'ad', date_preset: 'yesterday', fields: CAMPOS, limit: '200' }),
      graph(`${id}/insights`, { level: 'ad', date_preset: 'last_7d', fields: CAMPOS, limit: '200' }),
      graph(`${id}/ads`, { fields: 'id,name,effective_status,ad_review_feedback,issues_info,campaign{name}', limit: '200',
        effective_status: JSON.stringify(['ACTIVE', 'PENDING_REVIEW', 'DISAPPROVED', 'WITH_ISSUES']) }),
    ])
    const porId = new Map<string, AnuncioLeido>()
    const nuevo = (aid: string, n: string, camp: string): AnuncioLeido => ({ id: aid, nombre: n, campana: camp, estado: null, motivo_rechazo: null,
      ayer: vacia(), semana: vacia(), leads_7d: 0, calificados_7d: 0, videollamadas_7d: 0 })
    for (const f of semana.data || []) porId.set(f.ad_id, { ...nuevo(f.ad_id, f.ad_name, f.campaign_name), semana: metricas(f) })
    for (const f of ayer.data || []) { const a = porId.get(f.ad_id) || nuevo(f.ad_id, f.ad_name, f.campaign_name); a.ayer = metricas(f); porId.set(f.ad_id, a) }
    for (const a of ads.data || []) {
      const x = porId.get(a.id) || nuevo(a.id, a.name, a.campaign?.name || '')
      x.estado = a.effective_status || null
      const fb = a.ad_review_feedback?.global
      const problemas = (a.issues_info || []).map((i: any) => i.error_message || i.error_summary).filter(Boolean)
      x.motivo_rechazo = fb ? Object.values(fb).join(' ').slice(0, 300) : problemas.length ? problemas.join(' ').slice(0, 300) : null
      porId.set(a.id, x)
    }
    const anuncios = [...porId.values()]
    return { id, nombre: info.name || nombre, saldo_pendiente: info.account_status === 3, error: null,
      ayer: sumar(anuncios.map((a) => a.ayer)), semana: sumar(anuncios.map((a) => a.semana)), anuncios }
  } catch (e) {
    return { id, nombre, saldo_pendiente: false, error: (e as Error).message.slice(0, 200), ayer: vacia(), semana: vacia(), anuncios: [] }
  }
}

/** Cuentas a leer: las en uso (predeterminada + donde el CRM creó campañas) más las que diga la configuración. */
async function cuentasALeer(extra: string[]): Promise<{ id: string; nombre: string }[]> {
  const ids = new Set([...(await cuentasEnUso()), ...extra.map((x) => (x.startsWith('act_') ? x : `act_${x}`))])
  const nombres = new Map((await cuentasMeta().catch(() => [])).map((c) => [c.id, c.nombre]))
  return [...ids].map((id) => ({ id, nombre: nombres.get(id) || id }))
}

export async function leerPauta(ahora = Date.now(), cfgPrueba?: { cuentas?: string[]; reglas?: Partial<Reglas> }): Promise<Lectura> {
  const cfg = cfgPrueba || (await config('lectura_anuncios'))
  const reglas: Reglas = { ...REGLAS_POR_DEFECTO, ...(cfg.reglas || {}) }
  const cuentas = await Promise.all((await cuentasALeer(cfg.cuentas || [])).map((c) => leerCuenta(c.id, c.nombre)))

  // Cruce con el CRM: leads que llegaron por anuncio en 7 días y eventos enviados a Meta.
  const db = (await clienteDeEmpresa(EMPRESA_321))
  const desde = new Date(ahora - 7 * DIA).toISOString()
  const [{ data: leads }, { data: eventos }] = await Promise.all([
    db.from('leads').select('anuncio_id,stage,es_prueba').not('anuncio_id', 'is', null).gte('created_at', desde).limit(2000),
    db.from('meta_eventos').select('evento,enviado,intentos').gte('created_at', desde).limit(2000),
  ])
  const porAnuncio = new Map<string, { n: number; cal: number; vid: number }>()
  for (const l of leads || []) {
    if (l.es_prueba) continue
    const x = porAnuncio.get(String(l.anuncio_id)) || { n: 0, cal: 0, vid: 0 }
    x.n++
    if (/calificado|cotizado|videollamada|negociacion|cerrado_ganado/.test(l.stage || '')) x.cal++
    if (/videollamada|negociacion|cerrado_ganado/.test(l.stage || '')) x.vid++
    porAnuncio.set(String(l.anuncio_id), x)
  }
  for (const c of cuentas) for (const a of c.anuncios) {
    const x = porAnuncio.get(a.id); if (x) { a.leads_7d = x.n; a.calificados_7d = x.cal; a.videollamadas_7d = x.vid }
  }
  const ev: Lectura['eventos_meta_7d'] = {}
  for (const e of eventos || []) { const x = (ev[e.evento] ||= { enviados: 0, fallidos: 0 }); if (e.enviado) x.enviados++; else if (Number(e.intentos) > 0) x.fallidos++ }

  // Solo se guardan las cuentas con algo que mirar (gasto, anuncios encendidos o con problemas, o error de lectura).
  const conAlgo = cuentas.filter((c) => c.error || c.semana.gasto > 0 || c.anuncios.length)
  for (const c of conAlgo) c.anuncios.sort((a, b) => b.semana.gasto - a.semana.gasto)
  const conv = conAlgo.reduce((t, c) => t + c.semana.conversaciones, 0)
  return {
    generado: new Date(ahora).toISOString(), cuentas: conAlgo, propuestas: proponer(conAlgo, reglas), eventos_meta_7d: ev,
    techo_diario: reglas.techo_diario, gasto_ayer: r2(conAlgo.reduce((t, c) => t + c.ayer.gasto, 0)),
    conversaciones_7d: conv, pocos_datos: conv < reglas.minimo_conversaciones,
  }
}
