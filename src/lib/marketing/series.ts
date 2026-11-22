// Series completas (dirección general 2026-11-21, decisión de Byron: «quiero que las piezas que salen como parte 1 tengan continuación y
// final, no puede quedar parte 1 sueltas»).
// - Una serie se hace completa (parte 1 … final) antes de publicar: ninguna parte se aprueba ni sale si falta otra, si alguna no está hecha
//   o si entre dos partes hay más de 48 h.
// - Si se cancela o se rehace una parte, las demás que estaban en cola vuelven a «por aprobar».
// - Una pieza que no es serie no dice «parte 1», «continuará» ni «próxima parte». «Seguir» es solo para partes de una serie (no la final).
// El motor (postpro motor/revision.py revisar_partes) controla lo mismo al hacer la pieza.

type Db = { from: (t: string) => any }

export const MAX_ENTRE_PARTES_H = 48
const HECHAS = ['por_aprobar', 'pendiente', 'publicando', 'publicado']
const FUERA = ['cancelado', 'rechazado']
export const PARTES_RE = /\bpart(?:e)?\s+(?:\d+|uno|dos|tres|cuatro|cinco|final)\b|\bcontinuar[aá]\b|\b(?:pr[oó]xima|siguiente)\s+parte\b/i

export interface Serie { id: string; total: number; parte: number; nombre?: string; votacion?: boolean }
export interface ParteSerie { id: string; estado: string; fecha_programada: string | null; parte: number }

export function serieDe(par: unknown): Serie | null {
  const s = (par as { serie?: Partial<Serie> } | null)?.serie
  return s?.id && Number(s.total) > 1 ? { id: String(s.id), total: Number(s.total), parte: Number(s.parte) || 1, nombre: s.nombre, votacion: s.votacion } : null
}

/** Motivo por el que la pieza no se puede aprobar ni publicar por ser (o parecer) parte de una serie; null si está bien. `partes`: todas las
 *  filas de su serie (incluida ella). Cuenta pura: la usa `motivoSerie` con los datos de la base. */
export function motivoSerieCon(par: unknown, caption: string | null | undefined, partes: ParteSerie[]): string | null {
  const s = serieDe(par)
  const intencion = (par as { intencion?: string } | null)?.intencion
  if (!s) {
    const m = String(caption || '').match(PARTES_RE)
    if (m) return `Esta pieza dice «${m[0]}» y no es parte de una serie: no sale una parte suelta. Rehazla sin anunciar partes, o hazla serie completa (todas las partes y la final, con su fecha).`
    if (intencion === 'seguir') return 'La intención Seguir es solo para partes de una serie completa (la siguiente parte ya hecha y con fecha). Cambia la intención o hazla serie.'
    return null
  }
  const nombre = s.nombre ? ` «${s.nombre}»` : ''
  if (intencion === 'seguir' && s.parte === s.total) return `Es la parte final de la serie${nombre}: no cierra con Seguir (no hay parte siguiente). Rehazla con otra intención.`
  const activas = partes.filter((p) => !FUERA.includes(p.estado))
  const orden: ParteSerie[] = []
  for (let k = 1; k <= s.total; k++) {
    const p = activas.find((x) => x.parte === k)
    if (!p) return `Falta la parte ${k} de ${s.total} de la serie${nombre}: la serie sale completa (parte 1 … final) o no sale.`
    if (!HECHAS.includes(p.estado)) return `La parte ${k} de ${s.total} de la serie${nombre} todavía no está hecha: la serie se aprueba cuando están todas.`
    if (!p.fecha_programada) return `La parte ${k} de ${s.total} de la serie${nombre} no tiene fecha: cada parte va con su fecha en la cola.`
    orden.push(p)
  }
  for (let k = 1; k < orden.length; k++) {
    if (orden[k - 1].estado === 'publicado') continue   // parte anterior ya publicada (series de antes de la regla): no se le puede acercar la fecha
    const h = (Date.parse(orden[k].fecha_programada!) - Date.parse(orden[k - 1].fecha_programada!)) / 3600e3
    if (h <= 0) return `La parte ${k + 1} de la serie${nombre} sale antes que la parte ${k}: ordena las fechas.`
    if (h > MAX_ENTRE_PARTES_H) return `Entre la parte ${k} y la ${k + 1} de la serie${nombre} hay ${Math.round(h)} h: el máximo es ${MAX_ENTRE_PARTES_H} h. Acerca las fechas.`
  }
  return null
}

/** Las partes de una serie (todas sus filas). */
export async function partesDe(db: Db, serieId: string): Promise<ParteSerie[]> {
  const { data } = await db.from('publicaciones_programadas').select('id,estado,fecha_programada,parte:parametros->serie->>parte').eq('parametros->serie->>id', serieId)
  return ((data || []) as { id: string; estado: string; fecha_programada: string | null; parte: string | null }[]).map((p) => ({ ...p, parte: Number(p.parte) || 0 }))
}

/** Motivo de serie con los datos de la base (consulta las partes solo si la pieza es serie). */
export async function motivoSerie(db: Db, pieza: { parametros?: unknown; caption?: string | null }): Promise<string | null> {
  const s = serieDe(pieza.parametros)
  return motivoSerieCon(pieza.parametros, pieza.caption, s ? await partesDe(db, s.id) : [])
}

/** Se canceló o se rehace una parte: las otras partes que estaban en cola (aprobadas, sin publicar) vuelven a «por aprobar». Devuelve cuántas. */
export async function serieAPorAprobar(db: Db, par: unknown, salvo: string): Promise<number> {
  const s = serieDe(par)
  if (!s) return 0
  const { data } = await db.from('publicaciones_programadas').update({ estado: 'por_aprobar', aprobado_at: null, updated_at: new Date().toISOString() })
    .eq('parametros->serie->>id', s.id).eq('estado', 'pendiente').neq('id', salvo).select('id')
  return (data || []).length
}
