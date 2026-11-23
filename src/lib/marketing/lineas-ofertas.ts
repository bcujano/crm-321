// «Líneas y ofertas»: la matriz única de la fábrica (dirección general 2026-11-22 (3); Byron: «quiero que sea utilidad para toda la fábrica
// de contenido, y que pueda editar para agregar o eliminar líneas, ofertas, etc., y con eso trabaja la fábrica»).
//   marca → líneas (público, peso %, encuesta, estado) → ofertas (filas de marketing_recursos: palabra, regalo, privado, preguntas, producto)
//   marca → mezcla de intenciones (captar, guardar, conversar, compartir, seguir).
// Una palabra = un regalo = una línea = una marca: la unicidad de palabras y palabras viejas la controla `problemasDe` (lib/marketing/recursos.ts)
// sobre las tres marcas. La fábrica, la producción continua y las historias leen de aquí con `lineasYOfertas` (orden 2 de dirección).
// Sin la migración 116, las líneas se leen de la ficha de cada marca (produccion.lineas_negocio) para no dejar ciega a la fábrica.
import { listarRecursos, normalPalabra, type Recurso } from '@/lib/marketing/recursos'
import { INTENCIONES, type Intencion } from '@/lib/marketing/intencion'

type Db = { from: (t: string) => any }   // cliente de Supabase (con sesión o de servicio)

export const ESTADOS_LINEA = ['activa', 'propuesta', 'archivada'] as const
export type EstadoLinea = typeof ESTADOS_LINEA[number]
export const TOPE_LINEA = 40   // una línea no pasa del 40 % de las piezas de su marca (dirección 2026-11-22)

export interface Linea {
  id: string | null; marca_id: string; clave: string; nombre: string; publico: string | null; peso: number; encuesta: string | null
  estado: EstadoLinea; nota: string | null; orden: number
}
export interface LineaConOfertas extends Linea {
  ofertas: Recurso[]
  /** Las aprobadas: las únicas que pueden pedir palabra en una pieza. */
  activas: Recurso[]
}
export type Mezcla = Record<Intencion, number> & { id?: string; marca_id: string; estado: 'propuesta' | 'aprobada'; nota?: string | null }
export interface MatrizMarca {
  marca_id: string; marca: string; cuenta: string | null; ig_id: string | null
  lineas: LineaConOfertas[]
  /** Ofertas de la marca que todavía no cuelgan de ninguna línea. */
  sinLinea: Recurso[]
  mezcla: Mezcla | null
  fuente: 'matriz' | 'ficha'
  avisos: string[]
}

type Ficha = { id: string; nombre: string; contenido: { cuenta?: string; redes?: { ig_id?: string }; produccion?: { lineas_negocio?: { id: string; nombre: string; publico: string; palabras: string[]; encuesta?: string; activa: boolean }[] } } }

export async function listarLineas(db: Db): Promise<Linea[] | null> {
  try {
    const { data, error } = await db.from('marketing_lineas').select('*').order('orden', { ascending: true }).limit(500)
    if (error) return null
    return ((data || []) as Linea[]).map((l) => ({ ...l, peso: Number(l.peso) || 0 }))
  } catch { return null }
}
export async function listarMezclas(db: Db): Promise<Mezcla[]> {
  try {
    const { data, error } = await db.from('marketing_mezcla').select('*').limit(50)
    if (error) return []
    return ((data || []) as Mezcla[]).map((m) => ({ ...m, ...Object.fromEntries(INTENCIONES.map((i) => [i, Number(m[i]) || 0])) }))
  } catch { return [] }
}

/** Avisos de una marca: pesos que no suman 100 %, una línea sobre el tope, mezcla que no suma 100 %, línea activa sin oferta aprobada. */
export function avisosDe(lineas: LineaConOfertas[], mezcla: Mezcla | null, conPesos = true): string[] {
  const out: string[] = []
  const vivas = lineas.filter((l) => l.estado !== 'archivada')
  if (conPesos) {
  const suma = Math.round(vivas.reduce((s, l) => s + l.peso, 0) * 100) / 100
  if (vivas.length && suma !== 100) out.push(`Los pesos de las líneas suman ${suma} %, no 100 %.`)
  for (const l of vivas) if (l.peso > TOPE_LINEA) out.push(`${l.nombre} pesa ${l.peso} %: pasa del tope de ${TOPE_LINEA} %.`)
  }
  for (const l of vivas) if (l.estado === 'activa' && !l.activas.length) out.push(`${l.nombre} está activa pero no tiene ninguna oferta aprobada: sus piezas no pueden pedir palabra.`)
  if (mezcla) { const m = INTENCIONES.reduce((s, i) => s + (Number(mezcla[i]) || 0), 0); if (Math.round(m) !== 100) out.push(`La mezcla de intenciones suma ${Math.round(m)} %, no 100 %.`) }
  return out
}

/** Arma la matriz con datos ya leídos (pura, para pruebas). */
export function armarMatriz(fichas: Ficha[], lineas: Linea[] | null, recursos: Recurso[], mezclas: Mezcla[]): MatrizMarca[] {
  const vivos = recursos.filter((r) => r.estado !== 'archivado')
  return fichas.filter((f) => f.contenido?.redes?.ig_id).map((f) => {
    const deMarca = vivos.filter((r) => r.marcas.includes(f.id))
    let ls: LineaConOfertas[]
    let fuente: MatrizMarca['fuente'] = 'matriz'
    if (lineas) {
      ls = lineas.filter((l) => l.marca_id === f.id).map((l) => {
        const ofertas = vivos.filter((r) => r.linea_id === l.id)
        return { ...l, ofertas, activas: l.estado === 'archivada' ? [] : ofertas.filter((r) => r.estado === 'aprobado') }
      })
    } else {
      // Respaldo: líneas de la ficha; sus ofertas son las del catálogo cuya palabra (o palabra vieja) es una de las de la línea
      fuente = 'ficha'
      ls = (f.contenido.produccion?.lineas_negocio || []).map((l, i) => {
        const ps = l.palabras.map(normalPalabra)
        const ofertas = deMarca.filter((r) => ps.includes(r.palabra) || r.alias.some((a) => ps.includes(normalPalabra(a))))
        return { id: null, marca_id: f.id, clave: l.id, nombre: l.nombre, publico: l.publico, peso: 0, encuesta: l.encuesta || null, estado: l.activa ? 'activa' as const : 'propuesta' as const, nota: null, orden: i,
          ofertas, activas: ofertas.filter((r) => r.estado === 'aprobado') }
      })
    }
    const enLinea = new Set(ls.flatMap((l) => l.ofertas.map((o) => o.id)))
    const mezcla = mezclas.find((m) => m.marca_id === f.id) || null
    return { marca_id: f.id, marca: f.nombre, cuenta: f.contenido.cuenta || null, ig_id: f.contenido.redes?.ig_id || null, lineas: ls,
      sinLinea: deMarca.filter((r) => !enLinea.has(r.id)), mezcla, fuente, avisos: avisosDe(ls, mezcla, fuente === 'matriz') }
  })
}

/**
 * La matriz de líneas y ofertas de cada marca (o de una). Es la lectura que usan la fábrica, la producción continua y las historias.
 * Una pieza «captar» de una línea pide la palabra de una de sus `activas`; una línea sin ofertas activas no pide palabra.
 */
export async function lineasYOfertas(db: Db, marcaId?: string): Promise<MatrizMarca[]> {
  const [{ data: fichas }, lineas, recursos, mezclas] = await Promise.all([
    db.from('estudio_biblioteca').select('id,nombre,contenido').eq('tipo', 'marca'),
    listarLineas(db), listarRecursos(db), listarMezclas(db),
  ])
  return armarMatriz(((fichas || []) as Ficha[]).filter((f) => !marcaId || f.id === marcaId), lineas, recursos, mezclas)
}

/** La línea de una pieza por su clave (parametros.linea_negocio) dentro de la matriz de su marca. */
export const lineaPorClave = (m: MatrizMarca | undefined, clave: string | null | undefined) => (m && clave ? m.lineas.find((l) => l.clave === clave) || null : null)
