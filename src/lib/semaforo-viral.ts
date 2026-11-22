// Semáforo de viralidad (Byron, 2026-10-26: «debe tener un medidor/semáforo de viralidad, pero con estándares ya probados, no vamos a
// inventar nada»). Estándar: las señales que Instagram dice que más pesan (Mosseri, ene-2025: tiempo de visualización, likes y envíos por
// alcance) y la tasa de salto de los primeros 3 s (ago-2025), cada una contra la MEDIANA DE LOS ÚLTIMOS 10 REELS DE LA MISMA CUENTA.
// Sin umbrales inventados; no se juzga antes de 48 h ni con alcance < 100. Fuentes en docs/36-viralidad.md.
import { GRAPH } from '@/lib/radar'

export interface MetricasReel {
  media_id: string; cuenta: string; fecha: string; enlace?: string
  alcance: number | null; vistas: number | null; likes: number | null; comentarios: number | null
  guardados: number | null; envios: number | null; tiempo_medio_s: number | null; salto_pct: number | null
}
export interface Senal { id: string; nombre: string; valor: number; mediana: number; mejor: boolean; unidad: string }
export interface Semaforo {
  color: 'verde' | 'amarillo' | 'rojo' | 'gris'
  motivo: string                     // en gris: por qué todavía no se juzga
  senales: Senal[]
  comparado_con: number              // cuántos reels anteriores de la cuenta entran en la mediana
  metricas: MetricasReel
}

export const MIN_HORAS = 48, MIN_ALCANCE = 100, VENTANA = 10, MIN_COMPARABLES = 3

const mediana = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const por = (a: number | null, b: number | null) => (a == null || !b ? null : a / b)

// Las señales, en el orden de peso que da Instagram. «menor» = mejor cuanto más baja (la tasa de salto).
const SENALES: { id: string; nombre: string; unidad: string; menor?: boolean; de: (m: MetricasReel) => number | null }[] = [
  { id: 'tiempo', nombre: 'Tiempo medio que lo miran', unidad: 's', de: (m) => m.tiempo_medio_s },
  { id: 'envios', nombre: 'Envíos por cada 100 de alcance', unidad: '', de: (m) => { const x = por(m.envios, m.alcance); return x == null ? null : x * 100 } },
  { id: 'likes', nombre: 'Likes por cada 100 de alcance', unidad: '', de: (m) => { const x = por(m.likes, m.alcance); return x == null ? null : x * 100 } },
  { id: 'salto', nombre: 'Saltaron en los primeros 3 s', unidad: '%', menor: true, de: (m) => m.salto_pct },
]

// Carruseles (Fábrica de carruseles, 2026-10-28): se miden en guardados, envíos y likes por cada 100 de alcance, contra la mediana de los
// últimos carruseles de la misma cuenta. La llegada a la última lámina Instagram no la entrega por su API: no se inventa.
const SENALES_CARRUSEL: typeof SENALES = [
  { id: 'guardados', nombre: 'Guardados por cada 100 de alcance', unidad: '', de: (m) => { const x = por(m.guardados, m.alcance); return x == null ? null : x * 100 } },
  { id: 'envios', nombre: 'Envíos por cada 100 de alcance', unidad: '', de: (m) => { const x = por(m.envios, m.alcance); return x == null ? null : x * 100 } },
  { id: 'likes', nombre: 'Likes por cada 100 de alcance', unidad: '', de: (m) => { const x = por(m.likes, m.alcance); return x == null ? null : x * 100 } },
]

/** El semáforo de un reel (o de un carrusel, con sus señales) contra las piezas anteriores del mismo tipo en su cuenta. */
export function semaforo(reel: MetricasReel, cuentaReels: MetricasReel[], ahora = Date.now(), senalesDe: typeof SENALES = SENALES, nombre = 'reels'): Semaforo {
  const base = { senales: [] as Senal[], comparado_con: 0, metricas: reel }
  const horas = (ahora - new Date(reel.fecha).getTime()) / 3600e3
  if (horas < MIN_HORAS) return { ...base, color: 'gris', motivo: `Lleva ${Math.max(0, Math.floor(horas))} h publicado: se juzga a las ${MIN_HORAS} h.` }
  if ((reel.alcance ?? 0) < MIN_ALCANCE) return { ...base, color: 'gris', motivo: `Alcance de ${reel.alcance ?? 0}: con menos de ${MIN_ALCANCE} personas el resultado es azar.` }
  const previos = cuentaReels.filter((r) => r.media_id !== reel.media_id && r.fecha < reel.fecha && (r.alcance ?? 0) >= MIN_ALCANCE)
    .sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, VENTANA)
  if (previos.length < MIN_COMPARABLES) return { ...base, color: 'gris', comparado_con: previos.length, motivo: `Hay ${previos.length} ${nombre} anteriores con alcance suficiente; hacen falta ${MIN_COMPARABLES} para comparar.` }
  const senales: Senal[] = []
  for (const s of senalesDe) {
    const v = s.de(reel), hist = previos.map(s.de).filter((x): x is number => x != null)
    if (v == null || hist.length < MIN_COMPARABLES) continue
    const med = mediana(hist)
    senales.push({ id: s.id, nombre: s.nombre, valor: v, mediana: med, mejor: s.menor ? v <= med : v >= med, unidad: s.unidad })
  }
  if (!senales.length) return { ...base, color: 'gris', comparado_con: previos.length, motivo: 'Instagram no entregó las métricas de esta pieza.' }
  const buenas = senales.filter((s) => s.mejor).length / senales.length
  return { ...base, senales, comparado_con: previos.length, color: buenas >= 0.75 ? 'verde' : buenas >= 0.5 ? 'amarillo' : 'rojo',
    motivo: `${senales.filter((s) => s.mejor).length} de ${senales.length} señales igual o mejor que la mediana de sus últimos ${previos.length} ${nombre}.` }
}

const METRICAS = 'reach,views,saved,shares,likes,comments,ig_reels_avg_watch_time,reels_skip_rate'

function leerInsights(id: string, cuenta: string, m: { timestamp: string; permalink?: string; insights?: { data?: { name: string; values?: { value: number }[] }[] } }): MetricasReel {
  const v = Object.fromEntries((m.insights?.data || []).map((i) => [i.name, Number(i.values?.[0]?.value)]))
  const n = (k: string) => (Number.isFinite(v[k]) ? v[k] : null)
  return { media_id: id, cuenta, fecha: new Date(m.timestamp).toISOString(), enlace: m.permalink, alcance: n('reach'), vistas: n('views'), likes: n('likes'),
    comentarios: n('comments'), guardados: n('saved'), envios: n('shares'), tiempo_medio_s: n('ig_reels_avg_watch_time') == null ? null : n('ig_reels_avg_watch_time')! / 1000,
    salto_pct: n('reels_skip_rate') }
}

async function graph(path: string, params: Record<string, string>) {
  const token = process.env.META_PAGE_ACCESS_TOKEN
  if (!token) throw new Error('Falta la conexión con Meta')
  const d = await (await fetch(`${GRAPH}/${path}?${new URLSearchParams({ ...params, access_token: token })}`, { cache: 'no-store', signal: AbortSignal.timeout(25000) })).json()
  if (d?.error) throw new Error(d.error.message || 'Meta no respondió')
  return d
}

/** Semáforo de cada reel publicado (por su id de Instagram). Una consulta por reel para saber su cuenta y una por cuenta para su historial. */
export async function semaforosDe(mediaIds: string[]): Promise<Record<string, Semaforo | { error: string }>> {
  const salida: Record<string, Semaforo | { error: string }> = {}
  const cuentaDe: Record<string, string> = {}
  for (const id of mediaIds) {
    try { cuentaDe[id] = (await graph(id, { fields: 'owner' })).owner?.id } catch (e) { salida[id] = { error: (e as Error).message } }
  }
  for (const cuenta of [...new Set(Object.values(cuentaDe).filter(Boolean))]) {
    let reels: MetricasReel[] = []
    try {
      const d = await graph(`${cuenta}/media`, { fields: `timestamp,media_product_type,permalink,insights.metric(${METRICAS})`, limit: '40' })
      reels = (d.data || []).filter((m: { media_product_type?: string }) => m.media_product_type === 'REELS').map((m: { id: string; timestamp: string }) => leerInsights(m.id, cuenta, m as never))
    } catch (e) {
      for (const id of mediaIds) if (cuentaDe[id] === cuenta) salida[id] = { error: (e as Error).message }
      continue
    }
    for (const id of mediaIds) {
      if (cuentaDe[id] !== cuenta) continue
      const r = reels.find((x) => x.media_id === id)
      salida[id] = r ? semaforo(r, reels) : { error: 'El reel no aparece entre los últimos 40 de la cuenta' }
    }
  }
  return salida
}

/** Las métricas de un reel por su id (también un reel de prueba, que no siempre sale en la lista de la cuenta). Si Instagram no da la tasa
 *  de salto de ese reel, se piden las demás sin ella. */
export async function metricasDeReel(mediaId: string, cuenta = ''): Promise<MetricasReel> {
  const base = await graph(mediaId, { fields: 'timestamp,permalink' })
  const ins = await graph(`${mediaId}/insights`, { metric: METRICAS }).catch(() => graph(`${mediaId}/insights`, { metric: METRICAS.replace(',reels_skip_rate', '') }))
  return leerInsights(mediaId, cuenta, { timestamp: base.timestamp, permalink: base.permalink, insights: ins })
}

const METRICAS_CARRUSEL = 'reach,saved,shares,likes,comments,views'

/** Los reels de una cuenta con sus métricas, paginados hasta `maximo` (rendimiento por estilo, 2026-10-30). Una consulta por página de 50. */
export async function reelsDeCuenta(cuenta: string, maximo = 150): Promise<MetricasReel[]> {
  const salida: MetricasReel[] = []
  let despues = ''
  while (salida.length < maximo) {
    const d = await graph(`${cuenta}/media`, { fields: `timestamp,media_product_type,permalink,insights.metric(${METRICAS})`, limit: '50', ...(despues ? { after: despues } : {}) })
    for (const m of d.data || []) if (m.media_product_type === 'REELS') salida.push(leerInsights(m.id, cuenta, m))
    despues = d.paging?.cursors?.after && d.paging?.next ? d.paging.cursors.after : ''
    if (!despues) break
  }
  return salida
}

/** Semáforo de cada carrusel publicado. Instagram no deja pedir las métricas de un carrusel junto con la lista de la cuenta: se piden una por
 *  una, solo para los últimos 12 carruseles de cada cuenta (alcanza para la mediana de 10). */
export async function semaforosCarruselDe(mediaIds: string[]): Promise<Record<string, Semaforo | { error: string }>> {
  const salida: Record<string, Semaforo | { error: string }> = {}
  const cuentaDe: Record<string, string> = {}
  for (const id of mediaIds) {
    try { cuentaDe[id] = (await graph(id, { fields: 'owner' })).owner?.id } catch (e) { salida[id] = { error: (e as Error).message } }
  }
  for (const cuenta of [...new Set(Object.values(cuentaDe).filter(Boolean))]) {
    let piezas: MetricasReel[] = []
    try {
      const d = await graph(`${cuenta}/media`, { fields: 'timestamp,media_type,permalink', limit: '60' })
      const carruseles = (d.data || []).filter((m: { media_type?: string }) => m.media_type === 'CAROUSEL_ALBUM').slice(0, 12)
      for (const id of mediaIds) if (cuentaDe[id] === cuenta && !carruseles.some((m: { id: string }) => m.id === id)) carruseles.push({ id } as never)
      piezas = await Promise.all(carruseles.map(async (m: { id: string; timestamp?: string; permalink?: string }) => {
        const ins = await graph(`${m.id}/insights`, { metric: METRICAS_CARRUSEL }).catch(() => ({ data: [] }))
        const base = m.timestamp ? m : await graph(m.id, { fields: 'timestamp,permalink' })
        return leerInsights(m.id, cuenta, { timestamp: base.timestamp, permalink: base.permalink, insights: ins })
      }))
    } catch (e) {
      for (const id of mediaIds) if (cuentaDe[id] === cuenta) salida[id] = { error: (e as Error).message }
      continue
    }
    for (const id of mediaIds) {
      if (cuentaDe[id] !== cuenta) continue
      const r = piezas.find((x) => x.media_id === id)
      salida[id] = r ? semaforo(r, piezas, Date.now(), SENALES_CARRUSEL, 'carruseles') : { error: 'El carrusel no aparece en la cuenta' }
    }
  }
  return salida
}
