// Resultados por intención de pieza (decisión de Byron, 2026-11-20 noche, docs/handoff/direccion-general.md): cada pieza trae en
// `parametros.intencion` para qué se hizo (Captar, Conversar, Guardar, Compartir, Seguir) y se mide con SU métrica por 1.000 de alcance.
// Por cuenta e intención: piezas, mediana, mejor y peor; semana actual contra la anterior. Todo es cuenta sobre `metricas_piezas`
// y el CRM; ningún número lo escribe un modelo. Instagram no da seguidores por pieza: «Seguir» usa los seguidores nuevos de la cuenta el día de la pieza.

export const INTENCIONES = ['captar', 'conversar', 'guardar', 'compartir', 'seguir'] as const
export type Intencion = (typeof INTENCIONES)[number] | 'sin_intencion'

export const NOMBRE_INTENCION: Record<Intencion, string> = {
  captar: 'Captar', conversar: 'Conversar', guardar: 'Guardar', compartir: 'Compartir', seguir: 'Seguir', sin_intencion: 'Sin intención',
}
export const METRICA_INTENCION: Record<Intencion, string> = {
  captar: 'comentarios con palabra', conversar: 'comentarios', guardar: 'guardados', compartir: 'compartidos', seguir: 'seguidores nuevos de la cuenta ese día', sin_intencion: '—',
}

/** Con menos piezas medidas que esto no se saca mediana, mejor ni peor (sería azar). */
export const MIN_PIEZAS_MEDIANA = 3
/** Igual que el semáforo de rendimiento: una pieza se mide con 48 h y con alcance suficiente. */
export const MIN_HORAS = 48
export const MIN_ALCANCE = 100
const DIA = 86400e3

export interface PiezaInt { linea?: string | null; oferta?: string | null; id: string; codigo: string | null; cuenta: string | null; tema: string; intencion: string | null; publicado: string }
export interface MetricaInt { pieza_id: string; alcance: number | null; comentarios: number | null; guardados: number | null; compartidos: number | null }
export interface ActividadInt { pieza: string; dm: boolean }
export interface LeadInt { pieza_codigo: string; id: string }
export interface CobroInt { pieza_codigo: string; monto: number }
/** Seguidores nuevos por día de cada cuenta: cuenta → { AAAA-MM-DD → valor }. */
export type SeguidoresDia = Record<string, Record<string, number>>

export interface Extremo { codigo: string | null; tema: string; valor: number }
export interface GrupoInt {
  piezas: number
  medidas: number
  /** Mediana de la métrica por 1.000 de alcance; null si hay menos de MIN_PIEZAS_MEDIANA piezas medidas. */
  mediana: number | null
  mejor: Extremo | null
  peor: Extremo | null
  /** Solo Captar: lo que dejaron las piezas del grupo en el CRM. */
  comentariosConPalabra: number
  dms: number
  leads: number
  cobrado: number
}
export interface FilaIntencion { cuenta: string; intencion: Intencion; actual: GrupoInt; anterior: GrupoInt }

export const normalizarIntencion = (x: unknown): Intencion => {
  const s = String(x ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
  return (INTENCIONES as readonly string[]).includes(s) ? (s as Intencion) : 'sin_intencion'
}

const orden = (i: Intencion) => { const n = (INTENCIONES as readonly string[]).indexOf(i); return n < 0 ? 99 : n }
const diaQuito = (t: number | string) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
const mediana = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const vacio = (): GrupoInt => ({ piezas: 0, medidas: 0, mediana: null, mejor: null, peor: null, comentariosConPalabra: 0, dms: 0, leads: 0, cobrado: 0 })

export function calcularPorIntencion(
  d: { piezas: PiezaInt[]; metricas: MetricaInt[]; actividades: ActividadInt[]; leads: LeadInt[]; cobros: CobroInt[]; seguidores: SeguidoresDia },
  ahora = Date.now(),
): { filas: FilaIntencion[]; sinIntencion: number } {
  const metricaDe = new Map(d.metricas.map((m) => [m.pieza_id, m]))
  const actual = new Set(Array.from({ length: 7 }, (_, i) => diaQuito(ahora - i * DIA)))
  const anterior = new Set(Array.from({ length: 7 }, (_, i) => diaQuito(ahora - (7 + i) * DIA)))
  const conteo = <T,>(xs: T[], clave: (x: T) => string | undefined) => { const m = new Map<string, T[]>(); for (const x of xs) { const k = clave(x); if (k) (m.get(k) || m.set(k, []).get(k)!).push(x) } return m }
  const actPor = conteo(d.actividades, (a) => a.pieza), leadsPor = conteo(d.leads, (l) => l.pieza_codigo), cobPor = conteo(d.cobros, (c) => c.pieza_codigo)

  const valorDe = (p: PiezaInt, i: Intencion): number | null => {
    const m = metricaDe.get(p.id)
    if (!m || m.alcance == null || m.alcance < MIN_ALCANCE || ahora - Date.parse(p.publicado) < MIN_HORAS * 3600e3) return null
    const por1000 = (n: number | null | undefined) => (n == null ? null : (n / m.alcance!) * 1000)
    if (i === 'conversar') return por1000(m.comentarios)
    if (i === 'guardar') return por1000(m.guardados)
    if (i === 'compartir') return por1000(m.compartidos)
    if (i === 'captar') return por1000((actPor.get(p.codigo || '') || []).length)
    if (i === 'seguir') { const v = d.seguidores[p.cuenta || '']?.[diaQuito(p.publicado)]; return v == null ? null : por1000(v) }
    return null
  }

  const grupos = new Map<string, { cuenta: string; intencion: Intencion; a: PiezaInt[]; b: PiezaInt[] }>()
  let sinIntencion = 0
  for (const p of d.piezas) {
    const k = diaQuito(p.publicado), semana = actual.has(k) ? 'a' : anterior.has(k) ? 'b' : null
    if (!semana) continue
    const intencion = normalizarIntencion(p.intencion)
    if (intencion === 'sin_intencion') sinIntencion++
    const cuenta = p.cuenta || 'sin dato', clave = `${cuenta}|${intencion}`
    const g = grupos.get(clave) || { cuenta, intencion, a: [], b: [] }
    g[semana].push(p); grupos.set(clave, g)
  }
  const armar = (ps: PiezaInt[], i: Intencion): GrupoInt => {
    if (!ps.length) return vacio()
    const medidos = ps.map((p) => ({ p, v: valorDe(p, i) })).filter((x): x is { p: PiezaInt; v: number } => x.v != null)
    const g: GrupoInt = { ...vacio(), piezas: ps.length, medidas: medidos.length }
    if (medidos.length >= MIN_PIEZAS_MEDIANA) {
      g.mediana = mediana(medidos.map((x) => x.v))
      const orden = [...medidos].sort((x, y) => y.v - x.v), ext = (x: { p: PiezaInt; v: number }): Extremo => ({ codigo: x.p.codigo, tema: x.p.tema, valor: x.v })
      g.mejor = ext(orden[0]); g.peor = ext(orden[orden.length - 1])
    }
    if (i === 'captar') {
      for (const p of ps) {
        const acts = actPor.get(p.codigo || '') || []
        g.comentariosConPalabra += acts.length; g.dms += acts.filter((a) => a.dm).length
        g.leads += new Set((leadsPor.get(p.codigo || '') || []).map((l) => l.id)).size
        g.cobrado += (cobPor.get(p.codigo || '') || []).reduce((s, c) => s + (Number(c.monto) || 0), 0)
      }
    }
    return g
  }
  const filas = [...grupos.values()].map((g) => ({ cuenta: g.cuenta, intencion: g.intencion, actual: armar(g.a, g.intencion), anterior: armar(g.b, g.intencion) }))
    .sort((x, y) => x.cuenta.localeCompare(y.cuenta) || orden(x.intencion) - orden(y.intencion))
  return { filas, sinIntencion }
}

/** El mismo cálculo por cada línea de negocio (`parametros.linea_negocio`) y por cada oferta (la palabra clave, `parametros.palabra_clave`) además del total:
 *  la mediana de una línea u oferta no se puede sacar de las medianas del total. */
export function calcularPorIntencionConLineas(d: Parameters<typeof calcularPorIntencion>[0], ahora = Date.now()) {
  const ofe = (x?: string | null) => (x && x.trim() ? x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim() : '')
  const nombres = [...new Set(d.piezas.map((p) => (p.linea && p.linea.trim()) || '').filter(Boolean))].sort()
  const nombresOfertas = [...new Set(d.piezas.map((p) => ofe(p.oferta)).filter(Boolean))].sort()
  const lineas: Record<string, ReturnType<typeof calcularPorIntencion>> = {}
  const ofertas: Record<string, ReturnType<typeof calcularPorIntencion>> = {}
  for (const n of nombres) lineas[n] = calcularPorIntencion({ ...d, piezas: d.piezas.filter((p) => (p.linea || '').trim() === n) }, ahora)
  for (const n of nombresOfertas) ofertas[n] = calcularPorIntencion({ ...d, piezas: d.piezas.filter((p) => ofe(p.oferta) === n) }, ahora)
  return { ...calcularPorIntencion(d, ahora), lineas, nombres, ofertas, nombresOfertas }
}
