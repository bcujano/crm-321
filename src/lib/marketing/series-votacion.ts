// Series con votación (Byron, 2026-11-01: «Sí, constrúyelo»; referencias @cronicas_stickman y @nohagasruido1: «comenta A o B, lo que más
// votéis, pasa»). Solo se encarga la parte 1. Cuando una parte lleva VOTO_H horas publicada, se cuentan los comentarios de Instagram
// (una persona = un voto, el último que dejó) y la opción ganadora se le pasa a la parte siguiente, que se encarga sola y llega a «Por aprobar».
// Las opciones las declara el agente de cada parte (motor/agente.py → generacion.estudio.votacion); sin ellas se cuenta «A» o «B».
import { registrarEventos } from '@/lib/marketing/eventos'

type Db = { from: (t: string) => any }
export const VOTO_H = 12           // horas de votación antes de contar
export const VOTO_MAX_H = 48       // si a las 48 h sigue empatado o sin votos, la historia sigue por la opción A
const G = 'https://graph.facebook.com/v22.0/'

export interface Opciones { pregunta?: string; A?: string; B?: string }
export interface Conteo { A: number; B: number; votantes: number; comentarios: number }
export interface SerieVoto { id: string; nombre?: string; total: number; parte: number; votacion?: boolean; voto?: VotoGanador }
export interface VotoGanador { ganadora: 'A' | 'B'; texto?: string; conteo: Conteo; motivo: string; de_parte: number }

const normal = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

/** La opción de un comentario: «A», «la B», «opción a», 🅰️, o el texto de la opción («abrir la puerta»). Nada si no se entiende o nombra las dos. */
export function votoDe(texto: string, op: Opciones = {}): 'A' | 'B' | null {
  const t = normal(texto.replace(/🅰️?/gu, ' a ').replace(/🅱️?/gu, ' b '))
  const m = t.match(/^(?:(?:la|el|opcion|voto|yo)\s+)*([ab])(?![a-z0-9])/)
  if (m) return m[1] === 'a' ? 'A' : 'B'
  const a = op.A && normal(op.A).length >= 4 && t.includes(normal(op.A)), b = op.B && normal(op.B).length >= 4 && t.includes(normal(op.B))
  return a && !b ? 'A' : b && !a ? 'B' : null
}

/** Cuenta los votos: una persona = un voto (el último que dejó). Los comentarios de la propia cuenta no votan. */
export function contarVotos(comentarios: { usuario?: string; texto: string; cuando?: string }[], op: Opciones = {}, propias: string[] = []): Conteo {
  const porPersona = new Map<string, 'A' | 'B'>()
  const orden = [...comentarios].sort((x, y) => String(x.cuando || '').localeCompare(String(y.cuando || '')))
  orden.forEach((c, i) => {
    if (c.usuario && propias.includes(c.usuario.toLowerCase())) return
    const v = votoDe(c.texto, op)
    if (v) porPersona.set(c.usuario?.toLowerCase() || `#${i}`, v)
  })
  const votos = [...porPersona.values()]
  return { A: votos.filter((v) => v === 'A').length, B: votos.filter((v) => v === 'B').length, votantes: votos.length, comentarios: comentarios.length }
}

/** La ganadora, o null si hay empate o nadie votó (se espera hasta VOTO_MAX_H). */
export const ganadora = (c: Conteo): 'A' | 'B' | null => (c.A > c.B ? 'A' : c.B > c.A ? 'B' : null)

async function comentariosDe(mediaId: string, token: string) {
  const out: { usuario?: string; texto: string; cuando?: string }[] = []
  let url: string | null = `${G}${mediaId}/comments?fields=text,username,timestamp&limit=100&access_token=${token}`
  for (let p = 0; p < 10 && url; p++) {
    const r: Response = await fetch(url, { signal: AbortSignal.timeout(15000) })
    const j = await r.json()
    if (!r.ok) throw new Error(j.error?.message || `Instagram ${r.status}`)
    for (const c of j.data || []) out.push({ usuario: c.username, texto: String(c.text || ''), cuando: c.timestamp })
    url = j.paging?.next || null
  }
  return out
}

// Lo que el estudio escribió al hacer la parte anterior y no se copia a la siguiente (cada parte tiene su palabra, su DM y su portada)
const NO_SE_HEREDA = ['palabra_clave', 'respuesta_comentario', 'mensaje_dm', 'entregable', 'rehacer_indicaciones', 'publicar_al_terminar', 'portada', 'portada_url', 'colaboradores', 'personas_etiquetadas']

export interface ResultadoSeries { creadas: { id: string; serie: string; parte: number; ganadora: string; conteo: Conteo }[]; esperando: string[]; omitidos: string[] }

/** Revisa las series con votación publicadas y encarga la parte siguiente de las que ya cerraron su votación. */
export async function siguientesPartes(db: Db, op: { ahora?: number; simular?: boolean; leerComentarios?: (mediaId: string) => Promise<{ usuario?: string; texto: string; cuando?: string }[]> } = {}): Promise<ResultadoSeries> {
  const ahora = op.ahora ?? Date.now(), res: ResultadoSeries = { creadas: [], esperando: [], omitidos: [] }
  const { data } = await db.from('publicaciones_programadas').select('id,tipo,fecha_programada,parametros,resultado,generacion,linea,plataformas,propiedad_source,propiedad_id,propiedad_nombre,empresa_id,created_by')
    .eq('estado', 'publicado').eq('parametros->serie->>votacion', 'true').limit(50)
  const partes = (data || []) as { id: string; tipo: string; fecha_programada: string; parametros: Record<string, unknown> & { serie: SerieVoto }; resultado: { platform?: string; media_id?: string }[] | null;
    generacion: { estudio?: { votacion?: Opciones } } | null; [k: string]: unknown }[]
  const vivas = partes.filter((p) => p.parametros.serie.parte < p.parametros.serie.total)
  if (!vivas.length) return res
  // ¿Ya existe la parte siguiente? (una sola consulta para todas las series)
  const { data: sig } = await db.from('publicaciones_programadas').select('serie:parametros->serie->>id,parte:parametros->serie->>parte').in('parametros->serie->>id', vivas.map((p) => p.parametros.serie.id)).neq('estado', 'cancelado')
  const hay = new Set(((sig || []) as { serie: string; parte: string }[]).map((x) => `${x.serie}:${x.parte}`))
  const { data: ev } = await db.from('publicaciones_eventos').select('pieza_id,created_at').eq('tipo', 'publicada').in('pieza_id', vivas.map((p) => p.id))
  const publicadaEn = new Map(((ev || []) as { pieza_id: string; created_at: string }[]).map((e) => [e.pieza_id, Date.parse(e.created_at)]))
  const { data: marcas } = await db.from('estudio_biblioteca').select('contenido').eq('tipo', 'marca')
  const propias = ((marcas || []) as { contenido: { cuenta?: string } }[]).map((m) => String(m.contenido?.cuenta || '').replace('@', '').toLowerCase()).filter(Boolean)
  const token = process.env.META_PAGE_ACCESS_TOKEN || ''
  const leer = op.leerComentarios || ((m: string) => comentariosDe(m, token))
  const filas: Record<string, unknown>[] = [], votos: VotoGanador[] = []
  for (const p of vivas) {
    const s = p.parametros.serie, nombre = `${s.nombre || 'Serie'} · parte ${s.parte}`
    if (hay.has(`${s.id}:${s.parte + 1}`)) continue
    const desde = publicadaEn.get(p.id) ?? Date.parse(p.fecha_programada)
    const horas = (ahora - desde) / 3600e3
    if (horas < VOTO_H) { res.esperando.push(`${nombre}: votación abierta (${Math.floor(horas)} de ${VOTO_H} h)`); continue }
    const media = (p.resultado || []).find((r) => r.platform === 'instagram' && r.media_id)?.media_id
    if (!media) { res.omitidos.push(`${nombre}: no tiene la publicación de Instagram para leer los votos`); continue }
    let comentarios
    try { comentarios = await leer(media) } catch (e) { res.omitidos.push(`${nombre}: ${(e as Error).message}`); continue }
    const opciones = p.generacion?.estudio?.votacion || {}
    const conteo = contarVotos(comentarios, opciones, propias)
    let g = ganadora(conteo), motivo = `Ganó con ${Math.max(conteo.A, conteo.B)} de ${conteo.votantes} votos`
    if (!g) {
      if (horas < VOTO_MAX_H) { res.esperando.push(`${nombre}: ${conteo.votantes ? `empate ${conteo.A}–${conteo.B}` : 'sin votos todavía'}; se espera hasta las ${VOTO_MAX_H} h`); continue }
      g = 'A'; motivo = conteo.votantes ? `Empate ${conteo.A}–${conteo.B} a las ${VOTO_MAX_H} h: sigue la opción A` : `Nadie votó en ${VOTO_MAX_H} h: sigue la opción A`
    }
    const voto: VotoGanador = { ganadora: g, ...(opciones[g] ? { texto: opciones[g] } : {}), conteo, motivo, de_parte: s.parte }
    const par = { ...p.parametros }
    for (const k of NO_SE_HEREDA) delete par[k]
    // Sale un día después que la anterior, a la misma hora; si eso ya pasó o está muy cerca, en 6 h (tiempo de hacerla y aprobarla)
    let cuando = Date.parse(p.fecha_programada) + 86400e3
    if (cuando < ahora + 6 * 3600e3) cuando = ahora + 6 * 3600e3
    filas.push({ origen: 'ia', estado: 'por_generar', tipo: p.tipo, linea: p.linea, plataformas: p.plataformas, propiedad_source: p.propiedad_source, propiedad_id: p.propiedad_id,
      propiedad_nombre: p.propiedad_nombre, fecha_programada: new Date(cuando).toISOString(), requiere_aprobacion: true, ...(p.empresa_id ? { empresa_id: p.empresa_id } : {}),
      ...(p.created_by ? { created_by: p.created_by } : {}), parametros: { ...par, serie: { ...s, parte: s.parte + 1, voto } } })
    votos.push(voto)
  }
  if (!filas.length) return res
  const resumen = (x: Record<string, unknown>, i: number) => ({ serie: String(((x.parametros as { serie: SerieVoto }).serie).nombre || ''), parte: (x.parametros as { serie: SerieVoto }).serie.parte,
    ganadora: votos[i].ganadora, conteo: votos[i].conteo })
  if (op.simular) { res.creadas = filas.map((x, i) => ({ id: '(simulación)', ...resumen(x, i) })); return res }
  const { data: ins, error } = await db.from('publicaciones_programadas').insert(filas).select('id')
  if (error) throw error
  res.creadas = ((ins || []) as { id: string }[]).map((x, i) => ({ id: x.id, ...resumen(filas[i], i) }))
  await registrarEventos(db, res.creadas.map((c, i) => ({ pieza_id: c.id, tipo: 'creada' as const, actor: 'serie con votación',
    detalle: { herramienta: 'serie', parte: c.parte, voto: votos[i] } })))
  return res
}
