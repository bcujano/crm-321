// Métricas de cada pieza publicada (Byron, 2026-11-11: «guarda las métricas de cada pieza --- métricas de historias debe existir de ley»).
// Lee de Meta (Graph v22.0, token de la página) los reels, carruseles e imágenes de los últimos DIAS días y las historias vivas de cada cuenta de
// marca, y guarda la foto más reciente (metricas_piezas, SQL 108) más una fila por día (metricas_piezas_dia). Números tal cual los da Meta.
// Las historias solo tienen métricas mientras están vivas (24 h) y si las vieron al menos 5 personas: si Meta no las da, se guarda la historia
// sin cifras y con el motivo en `datos.aviso` (nunca se estima). Escrituras en lote (regla H).
const G = 'https://graph.facebook.com/v22.0'
const DIAS = 45
const M_REEL = 'reach,views,saved,shares,likes,comments,total_interactions,ig_reels_avg_watch_time,reels_skip_rate'
const M_POST = 'reach,views,saved,shares,likes,comments,total_interactions,follows,profile_visits'
const M_HISTORIA = 'reach,views,replies,shares,total_interactions,follows,profile_visits'

type Db = { from: (t: string) => any }   // cliente de Supabase (de servicio en el cron)

async function graph(path: string, params: Record<string, string> = {}): Promise<any> {
  const token = process.env.META_PAGE_ACCESS_TOKEN
  if (!token) throw new Error('Falta la conexión con Meta')
  const r = await fetch(`${G}/${path}?${new URLSearchParams({ ...params, access_token: token })}`, { cache: 'no-store', signal: AbortSignal.timeout(25000) })
  return r.json()
}

const valores = (ins: { data?: { name: string; values?: { value: unknown }[]; total_value?: { value?: unknown; breakdowns?: unknown } }[] } | undefined) =>
  Object.fromEntries((ins?.data || []).map((i) => [i.name, i.values?.[0]?.value ?? i.total_value?.value ?? null]))
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : null)

export interface FilaMetricas { media_id: string; cuenta_ig: string; tipo: string; pieza_id: string | null; publicado_at: string | null; enlace: string | null; texto: string | null
  alcance: number | null; vistas: number | null; me_gusta: number | null; comentarios: number | null; guardados: number | null; compartidos: number | null; interacciones: number | null
  seg_promedio: number | null; salto_pct: number | null; respuestas: number | null; toques_adelante: number | null; toques_atras: number | null; salidas: number | null; siguiente: number | null
  visitas_perfil: number | null; seguidores_nuevos: number | null; datos: Record<string, unknown>; medido_at: string }

/** Las publicaciones de una cuenta (últimos DIAS días) y sus historias vivas, con sus métricas. */
export async function medirCuenta(ig: string): Promise<{ filas: Omit<FilaMetricas, 'pieza_id'>[]; avisos: string[] }> {
  const ahora = new Date().toISOString(), desde = Date.now() - DIAS * 86400e3, avisos: string[] = []
  const media: { id: string; media_product_type?: string; media_type?: string; timestamp: string; permalink?: string; caption?: string }[] = []
  let despues = ''
  for (let i = 0; i < 4; i++) {
    const d = await graph(`${ig}/media`, { fields: 'id,media_product_type,media_type,timestamp,permalink,caption', limit: '50', ...(despues ? { after: despues } : {}) })
    if (d.error) { avisos.push(`${ig}: ${String(d.error.message).slice(0, 120)}`); break }
    media.push(...(d.data || []))
    despues = d.paging?.next && d.paging?.cursors?.after ? d.paging.cursors.after : ''
    if (!despues || Date.parse(media[media.length - 1].timestamp) < desde) break
  }
  const recientes = media.filter((m) => Date.parse(m.timestamp) >= desde)
  const filas: Omit<FilaMetricas, 'pieza_id'>[] = []
  // Métricas por lotes de 50 con ?ids= (un pedido por tipo)
  for (const [esReel, metricas] of [[true, M_REEL], [false, M_POST]] as const) {
    const grupo = recientes.filter((m) => (m.media_product_type === 'REELS') === esReel)
    for (let i = 0; i < grupo.length; i += 50) {
      const lote = grupo.slice(i, i + 50)
      const d = await graph('', { ids: lote.map((m) => m.id).join(','), fields: `insights.metric(${metricas})` })
      if (d.error) { avisos.push(`${ig} ${esReel ? 'reels' : 'publicaciones'}: ${String(d.error.message).slice(0, 120)}`); continue }
      for (const m of lote) {
        const v = valores(d[m.id]?.insights)
        filas.push({ media_id: m.id, cuenta_ig: ig, tipo: esReel ? 'reel' : m.media_type === 'CAROUSEL_ALBUM' ? 'carrusel' : 'imagen', publicado_at: m.timestamp, enlace: m.permalink || null,
          texto: (m.caption || '').slice(0, 500) || null, alcance: num(v.reach), vistas: num(v.views), me_gusta: num(v.likes), comentarios: num(v.comments), guardados: num(v.saved),
          compartidos: num(v.shares), interacciones: num(v.total_interactions), seg_promedio: typeof v.ig_reels_avg_watch_time === 'number' ? Math.round(v.ig_reels_avg_watch_time / 100) / 10 : null,
          salto_pct: typeof v.reels_skip_rate === 'number' ? v.reels_skip_rate : null, respuestas: null, toques_adelante: null, toques_atras: null, salidas: null, siguiente: null,
          visitas_perfil: num(v.profile_visits), seguidores_nuevos: num(v.follows), datos: v, medido_at: ahora })
      }
    }
  }
  // Historias vivas: métricas una por una (Meta no las da por lote) y la navegación por separado
  const st = await graph(`${ig}/stories`, { fields: 'id,timestamp,permalink,caption,media_type' })
  if (st.error) avisos.push(`${ig} historias: ${String(st.error.message).slice(0, 120)}`)
  for (const s of (st.data || []) as { id: string; timestamp: string; permalink?: string; caption?: string }[]) {
    const d = await graph(`${s.id}/insights`, { metric: M_HISTORIA })
    const n = d.error ? null : await graph(`${s.id}/insights`, { metric: 'navigation', breakdown: 'story_navigation_action_type' })
    const v = d.error ? {} : valores(d)
    const nav: Record<string, number> = {}
    for (const r of n?.data?.[0]?.total_value?.breakdowns?.[0]?.results || []) nav[String(r.dimension_values?.[0] || '')] = Number(r.value) || 0
    const aviso = d.error ? (/Not enough viewers/i.test(d.error.message) ? 'Meta no da métricas: la vieron menos de 5 personas' : String(d.error.message).slice(0, 120)) : null
    filas.push({ media_id: s.id, cuenta_ig: ig, tipo: 'historia', publicado_at: s.timestamp, enlace: s.permalink || null, texto: (s.caption || '').slice(0, 500) || null,
      alcance: num(v.reach), vistas: num(v.views), me_gusta: null, comentarios: null, guardados: null, compartidos: num(v.shares), interacciones: num(v.total_interactions),
      seg_promedio: null, salto_pct: null, respuestas: num(v.replies), toques_adelante: nav.TAP_FORWARD ?? null, toques_atras: nav.TAP_BACK ?? null, salidas: nav.TAP_EXIT ?? null,
      siguiente: nav.SWIPE_FORWARD ?? null, visitas_perfil: num(v.profile_visits), seguidores_nuevos: num(v.follows), datos: { ...v, navegacion: nav, ...(aviso ? { aviso } : {}) }, medido_at: ahora })
  }
  return { filas, avisos }
}

/** Mide las cuentas de todas las marcas con producción o redes y guarda. Una historia ya medida con cifras no se pisa con una lectura vacía. */
export async function medirYGuardar(db: Db): Promise<{ cuentas: number; piezas: number; historias: number; avisos: string[] }> {
  const { data: ms } = await db.from('estudio_biblioteca').select('nombre,contenido').eq('tipo', 'marca')
  const cuentas = [...new Set(((ms || []) as { contenido?: { redes?: { ig_id?: string } } }[]).map((m) => m.contenido?.redes?.ig_id).filter((x): x is string => !!x))]
  // Pieza del CRM de cada publicación (publicaciones_programadas.resultado guarda el media_id de Instagram)
  const { data: pubs } = await db.from('publicaciones_programadas').select('id,resultado').eq('estado', 'publicado')
    .gte('fecha_programada', new Date(Date.now() - (DIAS + 5) * 86400e3).toISOString()).limit(1000)
  const piezaDe = new Map<string, string>()
  for (const p of (pubs || []) as { id: string; resultado: unknown }[]) for (const r of (Array.isArray(p.resultado) ? p.resultado : []) as { media_id?: string }[]) if (r?.media_id) piezaDe.set(String(r.media_id), p.id)
  const avisos: string[] = [], todas: FilaMetricas[] = []
  for (const ig of cuentas) {
    const r = await medirCuenta(ig).catch((e) => ({ filas: [], avisos: [`${ig}: ${(e as Error).message}`] }))
    avisos.push(...r.avisos)
    todas.push(...r.filas.map((f) => ({ ...f, pieza_id: piezaDe.get(f.media_id) || null })))
  }
  // Historias sin cifras ahora pero ya medidas antes: se conservan las cifras de antes
  const vacias = todas.filter((f) => f.tipo === 'historia' && f.alcance == null).map((f) => f.media_id)
  if (vacias.length) {
    const { data: previas } = await db.from('metricas_piezas').select('media_id,alcance').in('media_id', vacias)
    const conCifras = new Set(((previas || []) as { media_id: string; alcance: number | null }[]).filter((p) => p.alcance != null).map((p) => p.media_id))
    for (let i = todas.length - 1; i >= 0; i--) if (conCifras.has(todas[i].media_id) && todas[i].alcance == null) todas.splice(i, 1)
  }
  for (let i = 0; i < todas.length; i += 100) {
    const { error } = await db.from('metricas_piezas').upsert(todas.slice(i, i + 100), { onConflict: 'media_id' })
    if (error) { avisos.push(`guardar: ${error.message}`); break }
    await new Promise((s) => setTimeout(s, 300))
  }
  const dia = new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10)   // día de Ecuador
  const porDia = todas.filter((f) => f.alcance != null).map((f) => ({ media_id: f.media_id, dia, alcance: f.alcance, vistas: f.vistas, guardados: f.guardados, compartidos: f.compartidos, interacciones: f.interacciones, medido_at: f.medido_at }))
  for (let i = 0; i < porDia.length; i += 100) {
    const { error } = await db.from('metricas_piezas_dia').upsert(porDia.slice(i, i + 100), { onConflict: 'media_id,dia' })
    if (error) { avisos.push(`guardar por día: ${error.message}`); break }
    await new Promise((s) => setTimeout(s, 300))
  }
  return { cuentas: cuentas.length, piezas: todas.filter((f) => f.tipo !== 'historia').length, historias: todas.filter((f) => f.tipo === 'historia').length, avisos }
}
