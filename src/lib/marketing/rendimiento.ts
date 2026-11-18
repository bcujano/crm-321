// Qué está funcionando (mejora continua, Byron 2026-10-30): el rendimiento real de lo publicado por las fábricas, por estilo y por etiqueta,
// y el veredicto de cada «Ads» a las 72 h. Todo sale de las métricas de Instagram y del mismo semáforo de las tarjetas (semaforo-viral.ts);
// ningún número lo escribe un modelo. Lo usan la pantalla de Resultados y el plan del mes (que rota los estilos según esto).
import { reelsDeCuenta, semaforo, semaforosCarruselDe, type MetricasReel, type Semaforo } from '@/lib/semaforo-viral'

export const DIAS_RENDIMIENTO = 90
export const HORAS_ADS = 72
const MIN_PIEZAS_ESTILO = 3   // con menos piezas medidas, un estilo no se ordena (sería azar)

export interface PiezaMedida {
  id: string; tipo: 'reel' | 'carrusel'; tema: string; estilo: string | null; etiqueta: 'ads' | 'organico' | null; fecha: string
  metricas: MetricasReel | null; semaforo: Semaforo | null; horas: number
}
export interface GrupoRendimiento {
  clave: string; tipo: 'reel' | 'carrusel'; piezas: number; medidas: number
  vistas: number | null; alcance: number | null; guardados100: number | null; envios100: number | null; tiempo_s: number | null; verdes: number; rojos: number
}
export interface Rendimiento {
  piezas: PiezaMedida[]; porEstilo: GrupoRendimiento[]; porEtiqueta: GrupoRendimiento[]
  ads: { pieza: PiezaMedida; veredicto: 'ganó' | 'no ganó' | 'empate' | 'esperando' | 'sin datos'; faltan_h: number }[]
  ranking: { reel: string[]; carrusel: string[] }   // estilos ordenados por lo que rinden (solo los que tienen datos suficientes)
  errores: string[]; calculado: string
}

const mediana = (xs: number[]) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b), m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const por100 = (a: number | null, b: number | null) => (a == null || !b ? null : (a / b) * 100)

type Db = { from: (t: string) => any }   // cliente de Supabase (clienteDe): aquí solo se lee

function agrupar(piezas: PiezaMedida[], clave: (p: PiezaMedida) => string | null): GrupoRendimiento[] {
  const grupos = new Map<string, PiezaMedida[]>()
  for (const p of piezas) { const k = clave(p); if (k) grupos.set(`${p.tipo}|${k}`, [...(grupos.get(`${p.tipo}|${k}`) || []), p]) }
  return [...grupos.entries()].map(([k, ps]) => {
    // Solo cuenta lo que ya tiene 48 h y alcance suficiente (lo mismo que exige el semáforo): lo nuevo engaña
    const ms = ps.filter((p) => p.metricas && p.horas >= 48 && (p.metricas.alcance ?? 0) >= 100).map((p) => p.metricas!)
    const [tipo, nombre] = k.split('|') as ['reel' | 'carrusel', string]
    return { clave: nombre, tipo, piezas: ps.length, medidas: ms.length,
      vistas: mediana(ms.map((m) => m.vistas).filter((x): x is number => x != null)), alcance: mediana(ms.map((m) => m.alcance).filter((x): x is number => x != null)),
      guardados100: mediana(ms.map((m) => por100(m.guardados, m.alcance)).filter((x): x is number => x != null)),
      envios100: mediana(ms.map((m) => por100(m.envios, m.alcance)).filter((x): x is number => x != null)),
      tiempo_s: mediana(ms.map((m) => m.tiempo_medio_s).filter((x): x is number => x != null)),
      verdes: ps.filter((p) => p.semaforo?.color === 'verde').length, rojos: ps.filter((p) => p.semaforo?.color === 'rojo').length }
  })
}

export async function calcularRendimiento(db: Db, cuentaPorDefecto = process.env.META_INSTAGRAM_USER_ID || ''): Promise<Rendimiento> {
  const ahora = Date.now(), errores: string[] = []
  const { data } = await db.from('publicaciones_programadas').select('id,tipo,resultado,fecha_programada,updated_at,parametros')
    .eq('estado', 'publicado').in('tipo', ['reel', 'carrusel']).gte('fecha_programada', new Date(ahora - DIAS_RENDIMIENTO * 86400e3).toISOString())
  const filas = ((data || []) as { id: string; tipo: 'reel' | 'carrusel'; resultado: unknown; fecha_programada: string; parametros: Record<string, unknown> | null }[])
    .map((f) => ({ f, ig: ((Array.isArray(f.resultado) ? f.resultado : []) as { platform?: string; media_id?: string; tipo?: string }[]).find((r) => r.platform === 'instagram' && r.media_id && r.tipo !== 'story')?.media_id }))
    .filter((x): x is typeof x & { ig: string } => !!x.ig)
  // Reels: la lista de cada cuenta una sola vez (paginada), y cada reel contra los anteriores de su cuenta
  const metricas = new Map<string, { m: MetricasReel; s: Semaforo }>()
  const cuentas = [...new Set(filas.filter((x) => x.f.tipo === 'reel').map((x) => String(x.f.parametros?.cuenta_ig || cuentaPorDefecto)).filter(Boolean))]
  for (const c of cuentas) {
    try {
      const lista = await reelsDeCuenta(c)
      for (const m of lista) metricas.set(m.media_id, { m, s: semaforo(m, lista, ahora) })
    } catch (e) { errores.push(`Instagram (reels de ${c}): ${(e as Error).message}`) }
  }
  // Carruseles: Instagram los mide uno por uno (función del semáforo de carruseles)
  const idsCarr = filas.filter((x) => x.f.tipo === 'carrusel').map((x) => x.ig)
  if (idsCarr.length) {
    try {
      const sc = await semaforosCarruselDe(idsCarr.slice(0, 30))
      for (const [id, s] of Object.entries(sc)) if (!('error' in s)) metricas.set(id, { m: s.metricas, s })
    } catch (e) { errores.push(`Instagram (carruseles): ${(e as Error).message}`) }
  }
  const piezas: PiezaMedida[] = filas.map(({ f, ig }) => {
    const x = metricas.get(ig), et = (f.parametros?.etiquetas as string[] | undefined) || []
    const fecha = x?.m.fecha || f.fecha_programada
    return { id: f.id, tipo: f.tipo, tema: String(f.parametros?.tema || '').slice(0, 140), estilo: (f.parametros?.estilo as string) || (f.parametros?.motor_imagen ? null : 'anterior'),
      etiqueta: et.includes('ads') ? 'ads' : et.includes('organico') ? 'organico' : null, fecha, metricas: x?.m || null, semaforo: x?.s || null, horas: (ahora - new Date(fecha).getTime()) / 3600e3 }
  })
  const porEstilo = agrupar(piezas, (p) => p.estilo).sort((a, b) => (b.vistas ?? -1) - (a.vistas ?? -1))
  const porEtiqueta = agrupar(piezas, (p) => p.etiqueta || 'sin etiqueta')
  const ads = piezas.filter((p) => p.etiqueta === 'ads').map((p) => {
    const faltan = Math.max(0, Math.ceil(HORAS_ADS - p.horas))
    const veredicto = !p.metricas ? 'sin datos' as const : faltan > 0 ? 'esperando' as const
      : p.semaforo?.color === 'verde' ? 'ganó' as const : p.semaforo?.color === 'rojo' ? 'no ganó' as const : 'empate' as const
    return { pieza: p, veredicto, faltan_h: faltan }
  }).sort((a, b) => a.pieza.fecha.localeCompare(b.pieza.fecha))
  const rankingDe = (tipo: 'reel' | 'carrusel') => porEstilo.filter((g) => g.tipo === tipo && g.medidas >= MIN_PIEZAS_ESTILO && g.clave !== 'anterior')
    .sort((a, b) => (b.vistas ?? b.alcance ?? 0) - (a.vistas ?? a.alcance ?? 0)).map((g) => g.clave)
  return { piezas, porEstilo, porEtiqueta, ads, ranking: { reel: rankingDe('reel'), carrusel: rankingDe('carrusel') }, errores, calculado: new Date(ahora).toISOString() }
}
