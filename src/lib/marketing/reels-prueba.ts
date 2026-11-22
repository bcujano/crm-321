// Reels de prueba (dirección general 2026-11-22, «dale» de Byron: «quiero reels de prueba… seguir inventando hasta encontrar el camino»).
// - Toda idea nueva de reel sale primero como «reel de prueba» de Instagram (solo lo ven quienes no siguen la cuenta), en 2–4 variantes con
//   arranques distintos hechos aparte (no copias: Instagram limita lo duplicado). El publicador manda `trial_params` con SS_PERFORMANCE: si
//   le va bien con quienes no siguen, Instagram lo pasa solo a los seguidores.
// - Entre 24 y 72 h después se elige la variante ganadora con las señales que Instagram dice que pesan: menor salto en los primeros 3 s,
//   mayor tiempo promedio y más envíos por alcance. Todo queda en parametros.prueba_reel (grupo, variante, ganador, puntos).
// - El ganador se replica (otro ambiente u otro caso, gancho del mismo tipo) en las ranuras de «variación» de la cartera (lib/marketing/cartera.ts).
// Fuentes: Instagram, reels de prueba (10-dic-2024); API trial_params (Meta, 3-dic-2025); señales de Mosseri (ene-2025). Ningún número lo
// escribe un modelo: el ganador es una cuenta sobre las métricas que da Instagram.
import { metricasDeReel, type MetricasReel } from '@/lib/semaforo-viral'
import { registrarEventos } from '@/lib/marketing/eventos'

type Db = { from: (t: string) => any }

export interface PruebaReel {
  grupo: string; variante: number; ranura?: 'rinde' | 'apuesta'
  estrategia?: 'SS_PERFORMANCE' | 'MANUAL'
  sin_prueba?: string          // Instagram no la aceptó como reel de prueba: salió normal (motivo)
  evaluado_at?: string; ganador?: boolean; puntos?: number; motivo?: string
  metricas?: { alcance: number | null; salto_pct: number | null; tiempo_medio_s: number | null; envios_por_100: number | null }
}
export const VARIANTES_DEFECTO = 2, VARIANTES_MAX = 4
export const EVALUAR_DESDE_H = 24, EVALUAR_HASTA_H = 72, MIN_ALCANCE_PRUEBA = 100
const ACTIVAS = ['por_generar', 'generando', 'por_aprobar', 'pendiente', 'publicando']

export function pruebaDe(par: unknown): PruebaReel | null {
  const p = (par as { prueba_reel?: PruebaReel } | null)?.prueba_reel
  return p?.grupo ? p : null
}

/** Lo que se agrega al contenedor del reel en Meta para que salga como reel de prueba (vacío si la pieza no es de prueba). */
export function paramsPrueba(par: unknown): Record<string, unknown> {
  const p = pruebaDe(par)
  return p && !p.sin_prueba ? { trial_params: { graduation_strategy: p.estrategia || 'SS_PERFORMANCE' } } : {}
}

/** ¿El error de Meta es porque la cuenta o el reel no pueden salir como prueba? Entonces se publica normal y se anota. */
export const errorDePrueba = (msg: string) => /trial/i.test(msg)

export interface Candidata { id: string; m: MetricasReel }
const envios = (m: MetricasReel) => (m.envios == null || !m.alcance ? null : (m.envios / m.alcance) * 100)
const SENALES: { de: (m: MetricasReel) => number | null; menor?: boolean }[] = [
  { de: (m) => m.salto_pct, menor: true }, { de: (m) => m.tiempo_medio_s }, { de: envios }]

/** La variante ganadora de un grupo: por cada señal que tienen TODAS las variantes, la mejor suma 0 puntos, la segunda 1, etc.; gana la de
 *  menos puntos (empate: más alcance). null si no hay al menos dos variantes con una señal en común. */
export function elegirGanador(cs: Candidata[]): { id: string; puntos: Record<string, number> } | null {
  if (cs.length < 2) return null
  const puntos: Record<string, number> = Object.fromEntries(cs.map((c) => [c.id, 0]))
  let usadas = 0
  for (const s of SENALES) {
    const vals = cs.map((c) => ({ id: c.id, v: s.de(c.m) }))
    if (vals.some((x) => x.v == null)) continue
    usadas++
    vals.sort((a, b) => (s.menor ? a.v! - b.v! : b.v! - a.v!)).forEach((x, i) => { puntos[x.id] += i })
  }
  if (!usadas) return null
  const orden = [...cs].sort((a, b) => puntos[a.id] - puntos[b.id] || (b.m.alcance ?? 0) - (a.m.alcance ?? 0))
  return { id: orden[0].id, puntos }
}

interface Fila { id: string; estado: string; fecha_programada: string; parametros: Record<string, unknown> & { prueba_reel: PruebaReel; cuenta_ig?: string }; resultado: { media_id?: string; platform?: string }[] | null }

/** Evalúa los grupos de prueba listos (todas sus variantes publicadas, la última hace 24 h o más; a las 72 h se evalúa con lo que haya).
 *  Corre cada hora en el publicador. Escritura por grupo, pocas filas (regla H). */
export async function evaluarPruebas(db: Db, ahora = Date.now()): Promise<{ evaluados: number; ganadores: string[]; esperando: number }> {
  const { data } = await db.from('publicaciones_programadas').select('id,estado,fecha_programada,parametros,resultado')
    .not('parametros->prueba_reel', 'is', null).is('parametros->prueba_reel->>evaluado_at', null).neq('estado', 'cancelado').limit(200)
  const grupos = new Map<string, Fila[]>()
  for (const f of (data || []) as Fila[]) { const g = f.parametros.prueba_reel.grupo; grupos.set(g, [...(grupos.get(g) || []), f]) }
  let evaluados = 0, esperando = 0
  const ganadores: string[] = []
  for (const [, filas] of grupos) {
    const publicadas = filas.filter((f) => f.estado === 'publicado')
    if (!publicadas.length) continue
    const ultima = Math.max(...publicadas.map((f) => Date.parse(f.fecha_programada)))
    const horas = (ahora - ultima) / 3600e3
    const faltan = filas.some((f) => ACTIVAS.includes(f.estado))
    if (horas < EVALUAR_DESDE_H || (faltan && horas < EVALUAR_HASTA_H)) { esperando++; continue }
    const cs: Candidata[] = []
    for (const f of publicadas) {
      const media = (f.resultado || []).find((r) => r.platform === 'instagram' && r.media_id)?.media_id
      if (!media) continue
      try { cs.push({ id: f.id, m: await metricasDeReel(media, f.parametros.cuenta_ig || '') }) } catch { /* sin métricas: no compite */ }
    }
    // Con poco alcance el resultado es azar: se espera hasta las 72 h
    if (horas < EVALUAR_HASTA_H && cs.some((c) => (c.m.alcance ?? 0) < MIN_ALCANCE_PRUEBA)) { esperando++; continue }
    const g = elegirGanador(cs)
    const at = new Date(ahora).toISOString()
    const motivo = g ? `Ganó por menor salto en 3 s, más tiempo promedio y más envíos por alcance (puntos: menos es mejor), entre ${cs.length} variantes.`
      : cs.length < 2 ? `Solo ${cs.length} variante con métricas: no hay con qué comparar.` : 'Instagram no dio señales comparables de las variantes.'
    for (const f of filas) {
      const c = cs.find((x) => x.id === f.id)
      const prueba: PruebaReel = { ...f.parametros.prueba_reel, evaluado_at: at, ganador: g?.id === f.id, motivo,
        ...(g ? { puntos: g.puntos[f.id] } : {}),
        ...(c ? { metricas: { alcance: c.m.alcance, salto_pct: c.m.salto_pct, tiempo_medio_s: c.m.tiempo_medio_s, envios_por_100: envios(c.m) } } : {}) }
      await db.from('publicaciones_programadas').update({ parametros: { ...f.parametros, prueba_reel: prueba } }).eq('id', f.id)
    }
    await registrarEventos(db, filas.map((f) => ({ pieza_id: f.id, tipo: 'editada' as const, actor: 'reels de prueba', detalle: { prueba_reel: true, ganador: g?.id === f.id, motivo } })))
    evaluados++
    if (g) ganadores.push(g.id)
  }
  return { evaluados, ganadores, esperando }
}

export interface Ganador { id: string; estilo: string; intencion?: string; guion: string; tipo_gancho?: string; replicas: number }

/** Los ganadores de prueba de una cuenta que todavía se pueden replicar (menos de `maxReplicas`), del más reciente al más viejo. */
export async function ganadoresDeCuenta(db: Db, ig: string, maxReplicas = 3): Promise<Ganador[]> {
  const { data } = await db.from('publicaciones_programadas').select('id,parametros,guion:generacion->estudio->>guion')
    .eq('parametros->>cuenta_ig', ig).eq('parametros->prueba_reel->>ganador', 'true').order('fecha_programada', { ascending: false }).limit(10)
  const gs = (data || []) as { id: string; parametros: Record<string, unknown>; guion: string | null }[]
  if (!gs.length) return []
  const { data: rep } = await db.from('publicaciones_programadas').select('de:parametros->>replica_de').in('parametros->>replica_de', gs.map((g) => g.id)).neq('estado', 'cancelado')
  const cuenta = new Map<string, number>()
  for (const r of (rep || []) as { de: string }[]) cuenta.set(r.de, (cuenta.get(r.de) || 0) + 1)
  return gs.map((g) => ({ id: g.id, estilo: String(g.parametros.estilo || ''), intencion: g.parametros.intencion as string | undefined, guion: g.guion || '',
    tipo_gancho: (g.parametros.gancho_prueba as string | undefined), replicas: cuenta.get(g.id) || 0 })).filter((g) => g.guion && g.replicas < maxReplicas)
}

/** Encargo de una variante k > 1: misma idea que la variante 1, otro arranque (el estudio le pasa el guion de la 1). */
export const textoVariante = (k: number, gancho?: string) =>
  `VARIANTE ${k} DE UN REEL DE PRUEBA: es la MISMA IDEA de la variante 1 del grupo (el estudio te pasa su guion). El cuerpo puede ser el mismo; ` +
  `lo que cambia son los PRIMEROS 3 SEGUNDOS: otra imagen de arranque, otra frase y otra forma de gancho${gancho ? ` (usa esta: ${gancho})` : ''}. ` +
  'Hazlo todo de nuevo (no copies cuadros ni el mismo arranque): Instagram limita el alcance de lo que parece repetido.'

/** Encargo de una réplica de un ganador. */
export const textoReplica = (g: Ganador) =>
  `RÉPLICA DE UN REEL GANADOR DE ESTA CUENTA (ganó su prueba con quienes no la siguen). Repite lo que lo hizo ganar —la estructura, el tipo de ` +
  `gancho${g.tipo_gancho ? ` («${g.tipo_gancho}»)` : ''} y el ritmo— pero en OTRO ambiente u otro caso, con un gancho nuevo del mismo tipo. No copies ` +
  `el texto. Guion del ganador: «${g.guion.slice(0, 1500)}»`
