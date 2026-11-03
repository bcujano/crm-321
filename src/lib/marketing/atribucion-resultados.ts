// Qué piezas traen clientes (Fase 2–3 de la atribución, 2026-11-02): cuentas sobre los leads que guardan su pieza de origen y sobre las
// piezas con su código. Todo es conteo y suma de datos del CRM; ningún número lo escribe un modelo (regla C). Plan: docs/handoff/marketing-atribucion-plan.md.

export const DIAS_ATRIBUCION = 90
/** Con menos leads trazados que esto, un grupo no se compara con otro (sería azar). Igual que canales y anuncios. */
export const MIN_LEADS_GRUPO = 10

const AVANZO = ['calificado', 'cotizado', 'videollamada', 'negociacion', 'cerrado_ganado']
const COTIZADO = ['cotizado', 'videollamada', 'negociacion', 'cerrado_ganado']

export interface LeadAtr { id: string; pieza_codigo: string | null; pieza_via: string | null; stage: string; monto_cerrado: number | null; created_at: string }
export interface PiezaAtr { id: string; codigo: string; tipo: 'reel' | 'carrusel' | 'post'; tema: string; estilo: string | null; marca: string | null; fecha: string }

export interface GrupoAtr { clave: string; leads: number; avanzaron: number; cotizados: number; ventas: number; ventasSinMonto: number; dolares: number }
export interface FilaPieza extends GrupoAtr { pieza: PiezaAtr | null }
export interface Atribucion {
  dias: number
  leadsTotales: number
  leadsTrazados: number
  /** Trazados cuyo código no corresponde a ninguna pieza que el CRM conozca (publicada fuera, o código mal copiado). */
  trazadosSinPieza: number
  porVia: Record<string, number>
  porPieza: FilaPieza[]
  porMarca: GrupoAtr[]
  porEstilo: GrupoAtr[]
  porTipo: GrupoAtr[]
  /** Piezas con código publicadas hace más de 72 h y sin ningún lead trazado. */
  piezasSinLeads: number
  piezasConCodigo: number
  ventasTotales: number
  dolaresTotales: number
}

function vacio(clave: string): GrupoAtr { return { clave, leads: 0, avanzaron: 0, cotizados: 0, ventas: 0, ventasSinMonto: 0, dolares: 0 } }
function sumar(g: GrupoAtr, l: LeadAtr) {
  g.leads++
  if (AVANZO.includes(l.stage)) g.avanzaron++
  if (COTIZADO.includes(l.stage)) g.cotizados++
  if (l.stage === 'cerrado_ganado') {
    g.ventas++
    const m = Number(l.monto_cerrado) || 0
    if (m > 0) g.dolares += m; else g.ventasSinMonto++
  }
}
function agrupar(pares: { clave: string | null; lead: LeadAtr }[]): GrupoAtr[] {
  const m = new Map<string, GrupoAtr>()
  for (const { clave, lead } of pares) { if (!clave) continue; const g = m.get(clave) || vacio(clave); sumar(g, lead); m.set(clave, g) }
  return [...m.values()].sort((a, b) => b.dolares - a.dolares || b.leads - a.leads)
}

export function calcularAtribucion(leads: LeadAtr[], piezas: PiezaAtr[], ahora = Date.now()): Atribucion {
  const porCodigo = new Map(piezas.map((p) => [p.codigo, p]))
  const trazados = leads.filter((l) => l.pieza_codigo)
  const porVia: Record<string, number> = {}
  const porPiezaMapa = new Map<string, FilaPieza>()
  const pares: { marca: string | null; estilo: string | null; tipo: string | null; lead: LeadAtr }[] = []
  let trazadosSinPieza = 0
  for (const l of trazados) {
    porVia[l.pieza_via || 'sin dato'] = (porVia[l.pieza_via || 'sin dato'] || 0) + 1
    const p = porCodigo.get(l.pieza_codigo!) || null
    if (!p) trazadosSinPieza++
    const f = porPiezaMapa.get(l.pieza_codigo!) || { ...vacio(l.pieza_codigo!), pieza: p }
    sumar(f, l); porPiezaMapa.set(l.pieza_codigo!, f)
    if (p) pares.push({ marca: p.marca, estilo: p.estilo, tipo: p.tipo, lead: l })
  }
  const conLeads = new Set(porPiezaMapa.keys())
  const viejas = piezas.filter((p) => ahora - new Date(p.fecha).getTime() > 72 * 3600e3)
  const ganados = trazados.filter((l) => l.stage === 'cerrado_ganado')
  return {
    dias: DIAS_ATRIBUCION, leadsTotales: leads.length, leadsTrazados: trazados.length, trazadosSinPieza, porVia,
    porPieza: [...porPiezaMapa.values()].sort((a, b) => b.dolares - a.dolares || b.leads - a.leads),
    porMarca: agrupar(pares.map((x) => ({ clave: x.marca, lead: x.lead }))),
    porEstilo: agrupar(pares.map((x) => ({ clave: x.estilo, lead: x.lead }))),
    porTipo: agrupar(pares.map((x) => ({ clave: x.tipo, lead: x.lead }))),
    piezasSinLeads: viejas.filter((p) => !conLeads.has(p.codigo)).length, piezasConCodigo: piezas.length,
    ventasTotales: ganados.length,
    dolaresTotales: ganados.reduce((s, l) => s + (Number(l.monto_cerrado) || 0), 0),
  }
}
