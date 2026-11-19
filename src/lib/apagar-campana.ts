// Apagado programado de una campaña de temporada (antes: scripts/redes/black-friday-2026/apagar.py, corrido por una tarea programada de
// Claude). Byron, 2026-11-19: lo automático corre en el sistema. Byron ordenó apagar todo lo de Black Friday de cargotectura el sábado
// 28-nov 00:00 de Ecuador: «se borra, y nada de promos ni nada».
// Qué hace a la hora (y nunca antes): cancela las piezas de la campaña que no se publicaron, marca vencidos sus creativos de la
// Biblioteca y pausa en Meta las campañas activas cuyo nombre coincide (pausar no borra y se puede deshacer). Lo que la API de Instagram
// no permite (archivar posts, borrar historias, quitar la destacada, desfijar) queda en una lista para Byron, con enlaces.
// La campaña, la hora y el patrón viven en la configuración de la automatización «apagar_campana» (SQL 111), no en el código.
import type { getServiceClient } from '@/lib/supabase'

type Db = ReturnType<typeof getServiceClient>
const GRAPH = 'https://graph.facebook.com/v22.0'
const VIVAS = ['por_aprobar', 'pendiente', 'por_generar', 'propuesta', 'generando', 'publicando', 'error']

export interface ConfigApagado { campana: string; fin: string; patron_meta: string; nombre?: string }
export interface ResultadoApagado { campana: string; aplicado: boolean; hora: string; piezas_canceladas: number; creativos_vencidos: number
  campanas_pausadas: string[]; campanas_sin_pausar: string[]; manual: { posts: { dia: string; tipo: string; nombre: string; enlace: string }[]
  historias_vivas: { dia: string; nombre: string }[]; historias_total: number }; errores: string[] }

const token = () => process.env.META_PAGE_ACCESS_TOKEN || ''
async function graph(path: string, q: Record<string, string> = {}) {
  const d = await (await fetch(`${GRAPH}/${path}?${new URLSearchParams({ ...q, access_token: token() })}`, { cache: 'no-store' })).json()
  if (d?.error) throw new Error(d.error.message)
  return d
}
const hEc = (iso: string) => new Date(iso).toLocaleString('es-EC', { timeZone: 'America/Guayaquil', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

/** `aplicar` solo cambia algo si ya pasó la hora de fin. Sin `aplicar`, muestra lo que haría. */
export async function apagarCampana(db: Db, cfg: ConfigApagado, aplicar: boolean, ahora = Date.now()): Promise<ResultadoApagado> {
  const fin = Date.parse(cfg.fin)
  if (Number.isNaN(fin)) throw new Error(`Hora de fin inválida: ${cfg.fin}`)
  const toca = aplicar && ahora >= fin
  const errores: string[] = []

  // 1. Piezas sin publicar: se cancelan en una sola escritura (regla H).
  const { data: filas, error: e1 } = await db.from('publicaciones_programadas').select('id,tipo,estado,fecha_programada,propiedad_nombre,resultado')
    .eq('parametros->>campana', cfg.campana).order('fecha_programada').limit(2000)
  if (e1) throw new Error(`publicaciones: ${e1.message}`)
  const vivas = (filas || []).filter((f) => VIVAS.includes(f.estado))
  if (toca && vivas.length) {
    const { error } = await db.from('publicaciones_programadas').update({ estado: 'cancelado', updated_at: new Date(ahora).toISOString() }).in('id', vivas.map((f) => f.id))
    if (error) errores.push(`No se pudieron cancelar las piezas: ${error.message}`)
  }

  // 2. Creativos de la Biblioteca con la etiqueta de la campaña → vencidos.
  const { data: bib } = await db.from('estudio_biblioteca').select('id,tags,contenido').contains('tags', [cfg.campana]).limit(500)
  if (toca) for (const b of bib || []) {
    const tags = [...new Set([...(b.tags || []).filter((t: string) => t !== 'por-aprobar'), 'vencido'])].sort()
    const { error } = await db.from('estudio_biblioteca').update({ tags, contenido: { ...(b.contenido || {}), estado: 'vencido' } }).eq('id', b.id)
    if (error) { errores.push(`Biblioteca: ${error.message}`); break }
  }

  // 3. Campañas activas de Meta cuyo nombre coincide con el patrón: se pausan.
  const activas: { id: string; nombre: string }[] = [], pausadas: string[] = []
  const patron = new RegExp(cfg.patron_meta, 'i')
  if (token()) {
    try {
      const cuentas = (await graph('me/adaccounts', { fields: 'name', limit: '100' })).data || []
      for (const cu of cuentas) {
        const camps = (await graph(`${cu.id}/campaigns`, { fields: 'name,effective_status', limit: '200' }).catch(() => ({ data: [] }))).data || []
        for (const cp of camps) if (patron.test(cp.name || '') && cp.effective_status === 'ACTIVE') activas.push({ id: cp.id, nombre: `${cp.name} (${cu.name})` })
      }
    } catch (e) { errores.push(`Meta: ${(e as Error).message}`) }
    if (toca) for (const cp of activas) {
      const r = await (await fetch(`${GRAPH}/${cp.id}`, { method: 'POST', body: new URLSearchParams({ status: 'PAUSED', access_token: token() }) })).json().catch(() => ({}))
      if (r?.success) pausadas.push(cp.nombre)
    }
  } else errores.push('Falta el token de Meta: las campañas no se pudieron revisar.')

  // 4. Lo publicado en Instagram: la API no archiva ni borra; va a la lista de Byron con su enlace.
  const posts: ResultadoApagado['manual']['posts'] = [], historias: { ms: number; nombre: string }[] = []
  for (const f of (filas || []).filter((x) => x.estado === 'publicado')) {
    for (const r of (f.resultado as any[]) || []) {
      if (r?.platform !== 'instagram' || !r.media_id) continue
      if (f.tipo === 'story') { historias.push({ ms: Date.parse(f.fecha_programada), nombre: f.propiedad_nombre || '' }); continue }
      const enlace = token() ? (await graph(String(r.media_id), { fields: 'permalink' }).catch(() => ({}))).permalink || '' : ''
      posts.push({ dia: hEc(f.fecha_programada), tipo: f.tipo || '', nombre: f.propiedad_nombre || '', enlace })
    }
  }
  const vivasH = historias.filter((x) => x.ms >= fin - 864e5).map((x) => ({ dia: hEc(new Date(x.ms).toISOString()), nombre: x.nombre }))

  return {
    campana: cfg.campana, aplicado: toca, hora: new Date(ahora).toISOString(),
    piezas_canceladas: vivas.length, creativos_vencidos: (bib || []).length,
    campanas_pausadas: toca ? pausadas : activas.map((a) => a.nombre),
    campanas_sin_pausar: toca ? activas.map((a) => a.nombre).filter((n) => !pausadas.includes(n)) : [],
    manual: { posts, historias_vivas: vivasH, historias_total: historias.length }, errores,
  }
}
