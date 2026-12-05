// Buscar y filtrar el tablero del Pipeline (reglas puras, sin red). Es solo una VISTA: filtrar no cambia ninguna etapa ni borra nada,
// y el arrastre sigue moviendo las tarjetas que se ven. Traído de montestechec (2026-12) y adaptado a 321.
//   Buscar: nombre, teléfono, lo que pide y la ubicación. Todas las palabras deben aparecer.
//   Filtros: asesor, canal (fuente) y etapa exacta.
import { SOURCE_LABELS, STAGE_CONFIG, STAGE_ORDER, type Lead } from '@/types'

export type FiltrosPipeline = { q: string; asesor: string; fuente: string; etapa: string }

export const SIN_FILTROS: FiltrosPipeline = { q: '', asesor: '', fuente: '', etapa: '' }
/** «Sin asesor»: valor especial del filtro de asesor. */
export const SIN_ASESOR = '__sin_asesor'

export const hayFiltros = (f: FiltrosPipeline): boolean => !!(f.q.trim() || f.asesor || f.fuente || f.etapa)
/** Cuántos filtros (sin contar la búsqueda) están puestos. */
export const contarFiltros = (f: FiltrosPipeline): number => [f.asesor, f.fuente, f.etapa].filter(Boolean).length

const sinTildes = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const digitos = (t: string) => t.replace(/\D/g, '')

/** ¿La búsqueda encuentra a este lead? Cada palabra debe estar en alguno de los datos; un número de 4 o más dígitos busca en el teléfono. */
export function coincideBusqueda(l: Lead, q: string): boolean {
  const consulta = sinTildes(q).trim()
  if (!consulta) return true
  const pajar = sinTildes([l.nombre, l.servicio_detalle, l.ubicacion_proyecto].filter(Boolean).join(' '))
  const tel = digitos(l.telefono || '')
  return consulta.split(/\s+/).every((p) => pajar.includes(p) || (digitos(p).length >= 4 && digitos(p) === p.replace(/[\s+()-]/g, '') && tel.includes(digitos(p))))
}

export function filtrarLeads<T extends Lead>(leads: T[], f: FiltrosPipeline): T[] {
  if (!hayFiltros(f)) return leads
  return leads.filter((l) => {
    if (!coincideBusqueda(l, f.q)) return false
    if (f.asesor && (f.asesor === SIN_ASESOR ? !!l.agent_id : l.agent_id !== f.asesor)) return false
    if (f.fuente && l.source !== f.fuente) return false
    if (f.etapa && l.stage !== f.etapa) return false
    return true
  })
}

export type OpcionFiltro = { valor: string; etiqueta: string; n: number }

/** Opciones de los filtros con cuántos leads tiene cada una (sobre TODOS los leads, para que el conteo no cambie al filtrar). */
export function opcionesDeFiltros(leads: Lead[], nombreAsesor: (id: string) => string | undefined) {
  const cuenta = (clave: (l: Lead) => string | null | undefined) => {
    const m = new Map<string, number>()
    for (const l of leads) { const k = clave(l); if (k) m.set(k, (m.get(k) || 0) + 1) }
    return m
  }
  const porAsesor = cuenta((l) => l.agent_id), porFuente = cuenta((l) => l.source), porEtapa = cuenta((l) => l.stage)
  const orden = (a: OpcionFiltro, b: OpcionFiltro) => a.etiqueta.localeCompare(b.etiqueta, 'es')
  const sinAsesor = leads.filter((l) => !l.agent_id).length
  return {
    asesores: [
      ...[...porAsesor].map(([valor, n]) => ({ valor, etiqueta: nombreAsesor(valor) || 'Asesor', n })).sort(orden),
      ...(sinAsesor ? [{ valor: SIN_ASESOR, etiqueta: 'Sin asesor', n: sinAsesor }] : []),
    ],
    fuentes: [...porFuente].map(([valor, n]) => ({ valor, etiqueta: SOURCE_LABELS[valor as keyof typeof SOURCE_LABELS] || valor, n })).sort(orden),
    etapas: STAGE_ORDER.filter((s) => porEtapa.has(s)).map((s) => ({ valor: s, etiqueta: STAGE_CONFIG[s].label, n: porEtapa.get(s) || 0 })),
  }
}
