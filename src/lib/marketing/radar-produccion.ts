// El Radar alimenta la producción (Byron, 2026-11-11: «el radar debería tener más peso y tomarse en cuenta tanto como mis guardados, y más si yo
// meto un referente desde el radar»). En cada turno de producción continua se alterna la fuente de la idea: un turno un guardado, el siguiente
// una publicación del Radar de esa marca que pegó (≥ MULTIPLO_PEGA veces lo normal de su cuenta). Primero las de cuentas que se agregaron a mano
// (referentes y competencia), luego las descubiertas y los temas; dentro de cada grupo, los virales comprobados y las que más pegaron.
// La pieza toma la IDEA (problema, ángulo, promesa) y la hace con el estilo y la voz de su turno: no copia el texto ni el dibujo de la cuenta.
// Los números son conteos de Meta sobre likes y comentarios (radar.ts); ningún modelo los escribe.
import { leerPublicaciones, MULTIPLO_PEGA, type Cuenta, type Publicacion, type PublicacionLeida } from '@/lib/radar'

type Db = { from: (t: string) => any }   // cliente de Supabase (con sesión o de servicio)

/** Antigüedad máxima de una publicación del Radar para usarla como idea. */
const DIAS_IDEA = 180

export interface IdeaRadar extends PublicacionLeida { origen: string | null }

/** Ids de publicaciones del Radar que ya usó alguna pieza (no se repiten). */
export async function ideasRadarUsadas(db: Db): Promise<Set<string>> {
  const { data } = await db.from('publicaciones_programadas').select('radar:parametros->>radar_pub').not('parametros->>radar_pub', 'is', null).limit(2000)
  return new Set(((data || []) as { radar: string | null }[]).map((x) => x.radar).filter((x): x is string => !!x))
}

/** Las ideas del Radar de una marca, en orden de prioridad. Se lee una vez por llenado. */
export async function ideasRadarDeMarca(db: Db, marca: string): Promise<IdeaRadar[]> {
  const { data: cs } = await db.from('radar_cuentas').select('*').eq('marca', marca).eq('activa', true)
  const cuentas = (cs || []) as (Cuenta & { origen?: string | null })[]
  if (!cuentas.length) return []
  const { data: ps } = await db.from('radar_publicaciones').select('*').in('cuenta_id', cuentas.map((c) => c.id))
    .gte('fecha', new Date(Date.now() - DIAS_IDEA * 86400e3).toISOString()).limit(3000)
  const origen = new Map(cuentas.map((c) => [c.id, c.origen ?? null]))
  const prioridad = (p: IdeaRadar) => (p.origen === 'manual' && p.tipo !== 'tema' ? 0 : 1)
  return leerPublicaciones(cuentas, (ps || []) as Publicacion[])
    .filter((p) => (p.veces ?? 0) >= MULTIPLO_PEGA && (p.gancho || p.texto))
    .map((p) => ({ ...p, origen: origen.get(p.cuenta_id) ?? null }))
    .sort((a, b) => prioridad(a) - prioridad(b) || Number(!!b.comprobada) - Number(!!a.comprobada) || (b.veces ?? 0) - (a.veces ?? 0))
}

const esDelFormato = (p: IdeaRadar, tipo: string) => tipo === 'carrusel' ? p.formato === 'CAROUSEL_ALBUM' : p.formato === 'REELS' || p.formato === 'VIDEO'

/** La siguiente idea sin usar: primero del mismo formato del turno; si no hay, cualquiera (una idea se adapta al formato). */
export function siguienteIdeaRadar(ideas: IdeaRadar[], tipo: string, usadas: Set<string>): IdeaRadar | null {
  const libres = ideas.filter((p) => !usadas.has(p.id))
  return libres.find((p) => esDelFormato(p, tipo)) || libres[0] || null
}

/** El encargo para el agente: la idea con su origen y sus números, y qué hacer con ella. */
export function textoIdeaRadar(p: IdeaRadar): string {
  const veces = (p.veces ?? 0).toFixed(1).replace('.', ',')
  const quien = p.tipo === 'tema' ? `el tema ${p.usuario}` : `@${p.usuario} (${p.tipo === 'competencia' ? 'competencia' : 'referente'} del Radar de esta marca)`
  return [`IDEA DEL RADAR DE REFERENTES: una publicación de ${quien} que pegó ${veces} veces lo normal de su cuenta (${p.interacciones} me gusta y comentarios según Meta).`,
    p.gancho ? `Su gancho: «${p.gancho.slice(0, 200)}».` : '',
    p.texto && p.texto !== p.gancho ? `Su texto: «${p.texto.replace(/\s+/g, ' ').slice(0, 500)}».` : '',
    p.enlace ? `Enlace: ${p.enlace}.` : '',
    'Toma la IDEA (el problema, el ángulo, la promesa) y hazla tuya para el público de esta cuenta, con el estilo y la voz de este turno. No copies su texto ni su dibujo y no la nombres.',
  ].filter(Boolean).join(' ')
}
