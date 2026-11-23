// Panel de recursos (Marketing → Recursos): por cada recurso del catálogo, cuántas piezas lo piden, cuántos comentarios trajo su palabra,
// cuántas personas, cuántas dejaron WhatsApp, cuántas tuvieron reunión y cuántos dólares pagaron. Y el mapa de palabras viejas: a qué
// recurso responde cada una, o si va al asesor de su marca. Son cuentas sobre la base (regla C): ningún número lo escribe un modelo.
import { normalPalabra, resolverRecurso, type Recurso, type Via } from '@/lib/marketing/recursos'

export interface PiezaPanel { codigo: string | null; palabra: string; entregable_id: string | null; recurso_id: string | null; marca_id: string | null
  /** Línea de la pieza (parametros.linea_negocio), si la tiene. */
  linea?: string | null; publicada?: boolean; alcance?: number | null }
export interface ComentarioPanel { lead_id: string; palabra: string; pieza: string | null; recurso: string | null }
export interface LeadPanel { id: string; telefono: string | null }
export interface CitaPanel { lead_id: string }
export interface CobroPanel { lead_id: string; monto: number }

/** Clave de la fila: el id del recurso, o «asesor:<marca>» para lo que no tiene recurso. */
export interface FilaRecurso {
  clave: string; palabra: string | null; nombre: string; estado: Recurso['estado'] | 'asesor'
  piezas: number; publicadas: number; alcance: number; comentarios: number; personas: number; conWhatsapp: number; conReunion: number; pagaron: number; dolares: number
}
/** Resultado de una línea («marca:clave»): suma de sus piezas (por su línea o por la línea de su oferta). */
export type FilaLinea = Omit<FilaRecurso, 'palabra' | 'estado' | 'nombre'>
export interface PalabraVieja { palabra: string; piezas: number; recurso: string | null; via: Via | 'asesor de su marca'; marcas: string[] }

export function calcularPanelRecursos(a: {
  recursos: Recurso[]; marcas: { id: string; nombre: string }[]
  piezas: PiezaPanel[]; comentarios: ComentarioPanel[]; leads: LeadPanel[]; citas: CitaPanel[]; cobros: CobroPanel[]
  /** Línea de cada oferta: id del recurso → «marca:clave» («Líneas y ofertas»). */
  lineaDeRecurso?: Map<string, string>
}) {
  const nombreMarca = new Map(a.marcas.map((m) => [m.id, m.nombre]))
  const filas = new Map<string, FilaRecurso & { _p: Set<string> }>()
  const nueva = (clave: string, palabra: string | null, nombre: string, estado: FilaRecurso['estado']) =>
    ({ clave, palabra, nombre, estado, piezas: 0, publicadas: 0, alcance: 0, comentarios: 0, personas: 0, conWhatsapp: 0, conReunion: 0, pagaron: 0, dolares: 0, _p: new Set<string>() })
  for (const r of a.recursos) filas.set(r.id, nueva(r.id, r.palabra, r.nombre, r.estado))
  const fila = (clave: string, marcaId: string | null) => {
    let f = filas.get(clave)
    if (!f) { f = nueva(clave, null, marcaId ? `Asesor de ${nombreMarca.get(marcaId) || 'su marca'}` : 'Asesor (pieza sin marca)', 'asesor'); filas.set(clave, f) }
    return f
  }
  const claveDe = (q: { recursoId?: string | null; palabra?: string | null; entregableId?: string | null; marcaId?: string | null }) => {
    const r = resolverRecurso(a.recursos, q)
    return { r, clave: r ? r.recurso.id : `asesor:${q.marcaId || '-'}` }
  }

  // Resultado por línea
  const lineas = new Map<string, FilaLinea & { _p: Set<string> }>()
  const filaL = (k: string) => { let f = lineas.get(k); if (!f) { f = { clave: k, piezas: 0, publicadas: 0, alcance: 0, comentarios: 0, personas: 0, conWhatsapp: 0, conReunion: 0, pagaron: 0, dolares: 0, _p: new Set<string>() }; lineas.set(k, f) } return f }
  const lineaDe = (p: PiezaPanel | undefined, recursoId: string | null) => (p?.linea && p.marca_id ? `${p.marca_id}:${p.linea}` : recursoId ? a.lineaDeRecurso?.get(recursoId) || null : null)

  // Piezas y mapa de palabras viejas
  const porCodigo = new Map<string, PiezaPanel>()
  const viejas = new Map<string, PalabraVieja & { _m: Set<string> }>()
  for (const p of a.piezas) {
    if (p.codigo) porCodigo.set(p.codigo, p)
    const { r, clave } = claveDe({ recursoId: p.recurso_id, palabra: p.palabra, entregableId: p.entregable_id, marcaId: p.marca_id })
    const f = fila(clave, p.marca_id), lk = lineaDe(p, r?.recurso.id || null), fl = lk ? filaL(lk) : null
    for (const x of [f, fl]) if (x) { x.piezas++; if (p.publicada) x.publicadas++; x.alcance += Number(p.alcance) || 0 }
    const w = normalPalabra(p.palabra)
    if (!w) continue
    const v = viejas.get(w) || { palabra: w, piezas: 0, recurso: null, via: 'asesor de su marca' as PalabraVieja['via'], marcas: [], _m: new Set<string>() }
    v.piezas++
    if (r && (!v.recurso || v.via === 'asesor de su marca')) { v.recurso = r.recurso.palabra; v.via = r.via }
    if (p.marca_id) v._m.add(nombreMarca.get(p.marca_id) || p.marca_id)
    viejas.set(w, v)
  }

  // Comentarios → personas → WhatsApp, reunión y pago
  const lead = new Map(a.leads.map((l) => [l.id, l]))
  const conCita = new Set(a.citas.map((c) => c.lead_id))
  const pagado = new Map<string, number>()
  for (const c of a.cobros) pagado.set(c.lead_id, (pagado.get(c.lead_id) || 0) + (Number(c.monto) || 0))
  for (const c of a.comentarios) {
    const l = lead.get(c.lead_id)
    if (!l) continue   // lead de prueba o borrado
    const pz = c.pieza ? porCodigo.get(c.pieza) : undefined
    const porRecurso = c.recurso ? a.recursos.find((r) => r.palabra === normalPalabra(c.recurso)) : undefined
    const clave = porRecurso ? porRecurso.id : claveDe({ recursoId: pz?.recurso_id, palabra: c.palabra, entregableId: pz?.entregable_id, marcaId: pz?.marca_id }).clave
    const lk = lineaDe(pz, filas.has(clave) && !clave.startsWith('asesor:') ? clave : null)
    for (const f of [fila(clave, pz?.marca_id || null), lk ? filaL(lk) : null]) {
      if (!f) continue
      f.comentarios++
      if (f._p.has(c.lead_id)) continue
      f._p.add(c.lead_id); f.personas++
      if (l.telefono) f.conWhatsapp++
      if (conCita.has(c.lead_id)) f.conReunion++
      if (pagado.has(c.lead_id)) { f.pagaron++; f.dolares += pagado.get(c.lead_id)! }
    }
  }

  const lista = [...filas.values()].map(({ _p, ...f }) => f)
  const orden = (f: FilaRecurso) => (f.estado === 'asesor' ? 1 : 0)
  return {
    filas: lista.sort((x, y) => orden(x) - orden(y) || y.dolares - x.dolares || y.personas - x.personas || y.piezas - x.piezas),
    porLinea: Object.fromEntries([...lineas.values()].map(({ _p, ...f }) => [f.clave, f])) as Record<string, FilaLinea>,
    viejas: [...viejas.values()].map(({ _m, ...v }) => ({ ...v, marcas: [..._m] })).sort((x, y) => y.piezas - x.piezas || x.palabra.localeCompare(y.palabra)),
    totales: { piezas: a.piezas.length, palabras: viejas.size, comentarios: lista.reduce((s, f) => s + f.comentarios, 0), personas: lista.reduce((s, f) => s + f.personas, 0),
      conRecurso: lista.filter((f) => f.estado !== 'asesor').reduce((s, f) => s + f.piezas, 0) },
  }
}
export type PanelRecursos = ReturnType<typeof calcularPanelRecursos>
