// Embudo diario de conversaciones (plan estratégico 2026-11-20): piezas publicadas → comentarios con palabra → conversaciones de WhatsApp con
// «(Ref: …)» → leads con pieza, por cuenta (marca) y por estilo, del día y de los últimos 7 días. Es cuenta pura sobre datos del CRM
// (ningún número lo escribe un modelo). La foto de las 18:00 la guarda el cron en rutinas_informes para comparar semana con semana.

import type { FilaSeguidores } from './seguidores-cuenta'

export interface PiezaEmb { id: string; codigo: string | null; marca: string | null; estilo: string | null; publicado: string }
export interface ComentEmb { lead_id: string; pieza: string | null; fecha: string }
export interface RefEmb { lead_id: string; pieza: string; fecha: string }
export interface LeadEmb { id: string; pieza_codigo: string | null; created_at: string }
export interface AlcanceEmb { pieza_id: string; alcance: number | null; publicado_at: string | null }

export interface Paso { piezas: number; comentarios: number; conversaciones: number; leads: number }
export interface FilaEmbudo2 { clave: string; hoy: Paso; semana: Paso }
export interface EmbudoDiario {
  dia: string // AAAA-MM-DD, día de Quito
  hoy: Paso
  semana: Paso
  porCuenta: FilaEmbudo2[]
  porEstilo: FilaEmbudo2[]
  alertas: AlertaCaida[]
  /** Seguidores nuevos por cuenta (follower_count por día de Instagram). null si no se pudo leer; `avisosSeguidores` dice por qué. Los pone la parte con base de datos. */
  seguidores?: FilaSeguidores[] | null
  avisosSeguidores?: string[]
  /** Lo que se compara para las alertas; null si falta la base (no se inventa). */
  comparacion: { conversaciones: { actual: number; previo: number }; alcance: { actual: number; previo: number } | null }
}
export interface AlertaCaida { tipo: 'alcance' | 'conversaciones'; cuenta: string; actual: number; previo: number; caida: number }

export const CAIDA_ALERTA = 0.3
/** Con menos que esto en la semana anterior no hay base para decir que algo cayó. */
export const MIN_BASE = { alcance: 1000, conversaciones: 5 }
const DIA = 86400e3
const SIN_DATO = 'sin dato'

export const diaQuito = (t: number | string) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
const vacio = (): Paso => ({ piezas: 0, comentarios: 0, conversaciones: 0, leads: 0 })
const dif = (a: number, b: number) => (b > 0 ? (b - a) / b : 0)

export function calcularEmbudoDiario(
  d: { piezas: PiezaEmb[]; comentarios: ComentEmb[]; refs: RefEmb[]; leads: LeadEmb[]; alcance: AlcanceEmb[] },
  ahora = Date.now(),
): EmbudoDiario {
  const dia = diaQuito(ahora)
  const dias7 = new Set(Array.from({ length: 7 }, (_, i) => diaQuito(ahora - i * DIA)))
  const previos7 = new Set(Array.from({ length: 7 }, (_, i) => diaQuito(ahora - (7 + i) * DIA)))
  const porCodigo = new Map(d.piezas.filter((p) => p.codigo).map((p) => [p.codigo!, p]))
  const filas = { cuenta: new Map<string, FilaEmbudo2>(), estilo: new Map<string, FilaEmbudo2>() }
  const hoy = vacio(), semana = vacio()
  const fila = (tipo: 'cuenta' | 'estilo', clave: string) => {
    let f = filas[tipo].get(clave)
    if (!f) { f = { clave, hoy: vacio(), semana: vacio() }; filas[tipo].set(clave, f) }
    return f
  }
  const sumar = (paso: keyof Paso, fecha: string, p: PiezaEmb | null | undefined) => {
    const k = diaQuito(fecha)
    if (!dias7.has(k)) return
    const esHoy = k === dia
    const cuenta = fila('cuenta', p?.marca || SIN_DATO), estilo = fila('estilo', p?.estilo || SIN_DATO)
    for (const [tot, a, b] of [[semana, cuenta.semana, estilo.semana], ...(esHoy ? [[hoy, cuenta.hoy, estilo.hoy]] : [])] as [Paso, Paso, Paso][]) { tot[paso]++; a[paso]++; b[paso]++ }
  }
  for (const p of d.piezas) sumar('piezas', p.publicado, p)
  for (const c of d.comentarios) sumar('comentarios', c.fecha, c.pieza ? porCodigo.get(c.pieza) : null)
  // Una conversación = una persona escribiendo desde una pieza en un día (no se cuenta dos veces si manda varios mensajes con el mismo código)
  const vistas = new Set<string>()
  for (const r of d.refs) {
    const k = `${r.lead_id}|${r.pieza}|${diaQuito(r.fecha)}`
    if (vistas.has(k)) continue
    vistas.add(k); sumar('conversaciones', r.fecha, porCodigo.get(r.pieza))
  }
  for (const l of d.leads) if (l.pieza_codigo) sumar('leads', l.created_at, porCodigo.get(l.pieza_codigo))

  // Alertas: 7 días contra los 7 anteriores, por cuenta. Alcance: solo piezas con ≥ 48 h, para no comparar una pieza nueva con una ya madura.
  const alertas: AlertaCaida[] = []
  const conv = new Map<string, { actual: number; previo: number }>()
  const convDe = (clave: string) => conv.get(clave) || (conv.set(clave, { actual: 0, previo: 0 }), conv.get(clave)!)
  const contar = (fecha: string, p: PiezaEmb | null | undefined) => {
    const k = diaQuito(fecha), c = convDe(p?.marca || SIN_DATO)
    if (dias7.has(k)) c.actual++; else if (previos7.has(k)) c.previo++
  }
  for (const c of d.comentarios) contar(c.fecha, c.pieza ? porCodigo.get(c.pieza) : null)
  const vistas2 = new Set<string>()
  for (const r of d.refs) { const k = `${r.lead_id}|${r.pieza}|${diaQuito(r.fecha)}`; if (!vistas2.has(k)) { vistas2.add(k); contar(r.fecha, porCodigo.get(r.pieza)) } }
  const totalConv = { actual: 0, previo: 0 }
  for (const [cuenta, c] of conv) {
    totalConv.actual += c.actual; totalConv.previo += c.previo
    if (cuenta !== SIN_DATO && c.previo >= MIN_BASE.conversaciones && dif(c.actual, c.previo) >= CAIDA_ALERTA) alertas.push({ tipo: 'conversaciones', cuenta, ...c, caida: dif(c.actual, c.previo) })
  }
  if (totalConv.previo >= MIN_BASE.conversaciones && dif(totalConv.actual, totalConv.previo) >= CAIDA_ALERTA && conv.size > 1) alertas.push({ tipo: 'conversaciones', cuenta: 'Todas las cuentas', ...totalConv, caida: dif(totalConv.actual, totalConv.previo) })

  const porId = new Map(d.piezas.map((p) => [p.id, p]))
  const alc = new Map<string, { actual: number; previo: number }>()
  const madura = ahora - 2 * DIA
  let alcance: { actual: number; previo: number } | null = null
  for (const a of d.alcance) {
    const p = porId.get(a.pieza_id)
    if (!p || a.alcance == null || !a.publicado_at || Date.parse(a.publicado_at) > madura) continue
    // Ventana de piezas maduras: publicadas entre 9 y 2 días atrás (actual) y entre 16 y 9 días atrás (previo)
    const edad = (ahora - Date.parse(a.publicado_at)) / DIA
    const c = alc.get(p.marca || SIN_DATO) || { actual: 0, previo: 0 }
    if (edad <= 9) c.actual += a.alcance; else if (edad <= 16) c.previo += a.alcance
    alc.set(p.marca || SIN_DATO, c)
  }
  if (alc.size) {
    alcance = { actual: 0, previo: 0 }
    for (const [cuenta, c] of alc) {
      alcance.actual += c.actual; alcance.previo += c.previo
      if (cuenta !== SIN_DATO && c.previo >= MIN_BASE.alcance && dif(c.actual, c.previo) >= CAIDA_ALERTA) alertas.push({ tipo: 'alcance', cuenta, ...c, caida: dif(c.actual, c.previo) })
    }
  }
  const ordenar = (m: Map<string, FilaEmbudo2>) => [...m.values()].sort((a, b) => b.semana.leads - a.semana.leads || b.semana.conversaciones - a.semana.conversaciones || b.semana.piezas - a.semana.piezas)
  return { dia, hoy, semana, porCuenta: ordenar(filas.cuenta), porEstilo: ordenar(filas.estilo), alertas, comparacion: { conversaciones: totalConv, alcance } }
}
