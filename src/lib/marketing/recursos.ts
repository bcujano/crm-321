// Catálogo de recursos (Byron, 2026-11-19: «para cada recurso, regalo o lo que sea, una sola palabra clave: ebook de prompting comenta
// PROMPTING, sistema IA comenta SISTEMA»). Un solo lugar (tabla `marketing_recursos`, SQL 114), editable en Marketing → Recursos:
//   · cada recurso tiene UNA palabra que no se repite (ni como palabra ni como palabra vieja de otro recurso);
//   · dice qué se entrega (entregable de lib/entregables.ts o enlace propio), a qué marcas pertenece y qué producto vende al final;
//   · trae la respuesta pública, el privado y 1–2 preguntas de calificación.
// Solo los recursos «aprobado» cambian lo que reciben los clientes y lo que piden las fábricas (nada sale sin el «dale» de Byron).
// Una palabra vieja se resuelve por: el recurso que eligió la pieza → su palabra → sus palabras viejas → el mismo entregable que la pieza
// prometía. Si nada coincide, la persona va a la conversación con el asesor de su marca (lo de siempre).
import { appUrl } from '@/lib/empresa'
import type { Entregable } from '@/lib/entregables'
import type { PalabraDestino } from '@/lib/marketing/produccion-continua'

export const TIPOS_RECURSO = ['ebook', 'curso', 'landing', 'archivo', 'diagnostico', 'reunion'] as const
export type TipoRecurso = typeof TIPOS_RECURSO[number]
export const NOMBRE_TIPO: Record<TipoRecurso, string> = { ebook: 'Ebook', curso: 'Curso', landing: 'Página de regalo', archivo: 'Archivo', diagnostico: 'Diagnóstico', reunion: 'Reunión' }
/** Tipos que entregan algo con enlace: sin entregable ni enlace no se pueden aprobar. */
export const CON_ENLACE: TipoRecurso[] = ['ebook', 'curso', 'landing', 'archivo']
export const TABLAS_PRODUCTO = ['catalogo_aiuda', 'catalogo_321', 'academy_cursos'] as const
export type TablaProducto = typeof TABLAS_PRODUCTO[number]

export interface Recurso {
  id: string; palabra: string; nombre: string; tipo: TipoRecurso
  entregable_id: string | null; url: string | null; marcas: string[]
  producto_tabla: TablaProducto | null; producto_id: string | null
  respuesta_publica: string | null; mensaje_privado: string | null; preguntas: string[]; entrega_tras_preguntas: boolean
  alias: string[]; estado: 'propuesta' | 'aprobado' | 'archivado'; nota: string | null; orden: number
  aprobado_por?: string | null; aprobado_en?: string | null; empresa_id?: string
  /** Línea de negocio de la oferta («Líneas y ofertas», SQL 116). */
  linea_id?: string | null
}

type Db = { from: (t: string) => any }   // cliente de Supabase (con sesión o de servicio)

/** Palabra como se guarda y se compara: mayúsculas, sin tildes ni signos («Guía» → GUIA, «baño» → BANO). */
export const normalPalabra = (s: unknown) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '')

/** Lee el catálogo. Sin la tabla (migración 114 sin pegar) devuelve [] y todo sigue como antes. */
export async function listarRecursos(db: Db, op: { soloAprobados?: boolean } = {}): Promise<Recurso[]> {
  try {   // nunca frena a quien la llama (respuesta a comentarios, fábricas, publicador): sin catálogo, todo sigue como antes
    let q = db.from('marketing_recursos').select('*').order('orden', { ascending: true }).limit(500)
    q = op.soloAprobados ? q.eq('estado', 'aprobado') : q.neq('estado', 'archivado')
    const { data, error } = await q
    if (error) return []
    return ((data || []) as Recurso[]).map((r) => ({ ...r, marcas: r.marcas || [], preguntas: r.preguntas || [], alias: r.alias || [] }))
  } catch { return [] }
}
/** ¿Existe la tabla? (para decirle a la pantalla que falta pegar la migración, en vez de mostrar un catálogo vacío). */
export async function hayCatalogo(db: Db): Promise<boolean> {
  const { error } = await db.from('marketing_recursos').select('id', { head: true, count: 'exact' }).limit(1)
  return !error
}

export type Via = 'elegido' | 'palabra' | 'palabra vieja' | 'mismo entregable'
export interface Resuelto { recurso: Recurso; via: Via }

/** El recurso que corresponde a una pieza o a una palabra. `marcaId`: solo recursos de esa marca (sin marca, todos). null = asesor de su marca. */
export function resolverRecurso(recursos: Recurso[], q: { recursoId?: string | null; palabra?: string | null; entregableId?: string | null; marcaId?: string | null }): Resuelto | null {
  const deMarca = recursos.filter((r) => r.estado !== 'archivado' && (!q.marcaId || !r.marcas.length || r.marcas.includes(q.marcaId)))
  if (q.recursoId) { const r = deMarca.find((x) => x.id === q.recursoId); if (r) return { recurso: r, via: 'elegido' } }
  const p = normalPalabra(q.palabra)
  if (p) {
    const r = deMarca.find((x) => x.palabra === p)
    if (r) return { recurso: r, via: 'palabra' }
    const a = deMarca.find((x) => x.alias.map(normalPalabra).includes(p))
    if (a) return { recurso: a, via: 'palabra vieja' }
  }
  if (q.entregableId && q.entregableId !== 'whatsapp' && !q.entregableId.startsWith('whatsapp:')) {
    // Los regalos de la página personal se guardaron en las piezas como «landing:byroncujano-regalo-x» (su ruta /byroncujano/regalo-x)
    const e = deMarca.find((x) => x.entregable_id === q.entregableId || (!!x.url && x.url.startsWith('/') && q.entregableId === `landing:${x.url.slice(1).replace(/\//g, '-')}`))
    if (e) return { recurso: e, via: 'mismo entregable' }
  }
  return null
}

/** Enlace propio: «/ruta» va en el dominio del CRM; un enlace completo queda igual. */
export const urlDeRecurso = (u: string | null | undefined) => !u ? '' : u.startsWith('/') ? `${appUrl()}${u}` : u

/** Lo que se entrega: el entregable listado (con su enlace vivo) o el enlace propio del recurso. Sin ninguno: null (reunión o diagnóstico sin página). */
export function entregableDeRecurso(r: Recurso, lista: Entregable[]): Entregable | null {
  if (r.entregable_id) { const e = lista.find((x) => x.id === r.entregable_id); if (e) return e }
  const url = urlDeRecurso(r.url)
  if (!url) return null
  const tipo: Entregable['tipo'] = r.tipo === 'ebook' ? 'ebook' : r.tipo === 'curso' ? 'curso' : r.tipo === 'archivo' ? 'archivo' : 'landing'
  return { id: r.entregable_id || `recurso:${r.palabra}`, tipo, nombre: r.nombre, url }
}

/** Palabras que una marca puede pedir (las fábricas eligen una de estas). Solo recursos aprobados. */
export function palabrasDeMarca(recursos: Recurso[], marcaId: string | null | undefined): PalabraDestino[] {
  return recursos.filter((r) => r.estado === 'aprobado' && (!marcaId || r.marcas.includes(marcaId)))
    .map((r) => ({ palabra: r.palabra, destino: r.nombre, entregable: r.nombre, recurso_id: r.id }))
}

/**
 * Las palabras que una pieza de fábrica puede pedir según el catálogo aprobado, o null = no se toca lo que trae la pieza.
 *  · Una pieza con intención que no es «captar» no lleva palabra (dirección 2026-11-20): null.
 *  · Con un recurso elegido: solo esa palabra (si está aprobado).
 *  · Con una palabra ya asignada por su línea (`palabra_asignada`, producción continua): solo esa, si es de una oferta aprobada; si no, null
 *    (la producción decide, como hasta hoy).
 *  · Sin nada de eso: las aprobadas de su marca (o null si no hay).
 * El motor (postpro motor/estudio_local._palabras_del_catalogo) aplica la misma regla al hacer la pieza.
 */
export function palabrasParaPieza(recursos: Recurso[], p: { intencion?: unknown; recurso_id?: unknown; palabra_asignada?: unknown; marca_id?: unknown }): PalabraDestino[] | null {
  if (typeof p.intencion === 'string' && p.intencion && p.intencion !== 'captar') return null
  const aprobados = recursos.filter((r) => r.estado === 'aprobado')
  if (p.recurso_id) { const r = aprobados.find((x) => x.id === p.recurso_id); return r ? palabrasDeMarca([r], null) : null }
  if (p.palabra_asignada) {
    const r = resolverRecurso(aprobados, { palabra: String(p.palabra_asignada), marcaId: p.marca_id ? String(p.marca_id) : null })
    return r && r.via !== 'mismo entregable' ? palabrasDeMarca([r.recurso], null) : null
  }
  const deMarca = palabrasDeMarca(aprobados, p.marca_id ? String(p.marca_id) : null)
  return deMarca.length ? deMarca : null
}

/** Lo que falta para usar el recurso (aprobar) y los choques con otros. Vacío = se puede aprobar. */
export function problemasDe(r: Partial<Recurso>, todos: Recurso[], op: { paraAprobar?: boolean } = {}): string[] {
  const out: string[] = []
  const p = normalPalabra(r.palabra)
  if (!/^[A-Z0-9]{2,20}$/.test(p)) out.push('La palabra tiene que ser una sola, de 2 a 20 letras o números.')
  if (!String(r.nombre || '').trim()) out.push('Falta el nombre del recurso.')
  if (!TIPOS_RECURSO.includes(r.tipo as TipoRecurso)) out.push('Falta qué se entrega (ebook, curso, página, archivo, diagnóstico o reunión).')
  const otros = todos.filter((x) => x.id !== r.id && x.estado !== 'archivado')
  const alias = (r.alias || []).map(normalPalabra).filter(Boolean)
  for (const o of otros) {
    if (o.palabra === p) out.push(`La palabra ${p} ya es de «${o.nombre}».`)
    else if (o.alias.map(normalPalabra).includes(p)) out.push(`${p} ya es palabra vieja de «${o.nombre}» (${o.palabra}).`)
    for (const a of alias) if (o.palabra === a || o.alias.map(normalPalabra).includes(a)) out.push(`La palabra vieja ${a} ya responde con «${o.nombre}» (${o.palabra}).`)
  }
  if (alias.includes(p)) out.push('Una palabra vieja no puede ser la misma palabra del recurso.')
  if ((r.preguntas || []).filter((x) => String(x).trim()).length > 2) out.push('Máximo 2 preguntas de calificación.')
  // Una palabra = un regalo = una línea = una marca (dirección 2026-11-22 (3))
  if ((r.marcas || []).length > 1) out.push('Una oferta es de una sola marca: crea otra oferta, con otra palabra, para la otra marca.')
  if (op.paraAprobar) {
    if (!(r.marcas || []).length) out.push('Falta a qué marca pertenece.')
    if (CON_ENLACE.includes(r.tipo as TipoRecurso) && !r.entregable_id && !r.url) out.push('Falta el entregable o el enlace: no se promete algo que no existe.')
    if (!r.producto_tabla || !r.producto_id) out.push('Falta el producto que vende al final (su fila del catálogo de precios).')
    if (!String(r.mensaje_privado || '').trim()) out.push('Falta el texto del privado.')
    if (!(r.preguntas || []).filter((x) => String(x).trim()).length) out.push('Falta al menos una pregunta de calificación.')
  }
  return [...new Set(out)]
}

/** Lo que el recurso le dice al agente de redes: qué pidió la persona, qué preguntar y qué enlace mandar después. */
export function bloqueRecursoAgente(r: Recurso, enlace: string | null): string {
  return [`RECURSO QUE PIDIÓ (${r.palabra}): ${r.nombre}.`,
    r.preguntas.length ? `PREGUNTAS DE CALIFICACIÓN (hazlas antes de entregar, una por mensaje, sin repetir lo que ya respondió): ${r.preguntas.map((x, i) => `${i + 1}) ${x}`).join(' ')}` : '',
    enlace ? `ENTREGA: cuando haya respondido${r.preguntas.length ? ' las preguntas' : ''}, mándale este enlace tal cual → ${enlace}` : 'ENTREGA: no hay enlace; el siguiente paso es la videollamada de 20 minutos.'].filter(Boolean).join('\n')
}

/** Las fichas de marca con sus palabras del catálogo aprobado en `produccion.palabras_clave` (si la marca tiene alguna aprobada). Así las
 *  fábricas, la producción continua, clipping y yapping leen el catálogo sin cambiar su código; sin catálogo queda lo de la ficha. */
export function conPalabrasDelCatalogo<T extends { id: string; contenido: { produccion?: unknown } }>(fichas: T[], recursos: Recurso[]): T[] {
  return fichas.map((m) => {
    const pal = palabrasDeMarca(recursos, m.id)
    if (!pal.length || !m.contenido?.produccion) return m
    return { ...m, contenido: { ...m.contenido, produccion: { ...(m.contenido.produccion as object), palabras_clave: pal } } }
  })
}
