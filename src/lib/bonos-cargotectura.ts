// Bonos de cargotectura en dos capas (Byron, 2026-11-11: «Dale, implementa»; estrategia en docs/privado/estrategia-bonos-2026-11-11.md).
// UNA sola lista (regla E), en la base: el ítem de reserva del Catálogo 321 (`especificaciones.bonos_permanentes`, lo carga
// scripts/precios/bonos-cargotectura.mjs) para la capa permanente, y la oferta vigente (`especificaciones.promo.bonos`) para la capa
// de promoción, que se apaga sola con su fecha. Aquí solo las reglas puras que usan el servidor (endpoint, PDF, agente) y la página.
// Cada bono quita un miedo real del comprador, dice en qué momento del camino lo recibe y, si está en el catálogo, cuánto vale
// (leído en vivo de la lista de precios: nunca escrito en el código).
import type { Bono, BonoConfig } from '@/lib/oferta-reserva'

export type Etapa = 'antes' | 'reserva' | 'firma' | 'despues'
export const ETAPAS: { id: Etapa; titulo: string; nota: string }[] = [
  { id: 'antes', titulo: 'Antes de comprar', nota: 'Gratis, para todos, sin pedirte nada' },
  { id: 'reserva', titulo: 'Al reservar', nota: 'Con tu reserva' },
  { id: 'firma', titulo: 'Al firmar', nota: 'Todo cliente, siempre' },
  { id: 'despues', titulo: 'Después de entregar', nota: 'Seguimos contigo' },
]
const esEtapa = (v: unknown): v is Etapa => ETAPAS.some((e) => e.id === v)

/** Un bono tal como vive en la base. `puntos`: detalle en lista (p. ej. los papeles del terreno). `enlace`: a dónde lleva en la página. */
export type BonoEtapa = BonoConfig & { id: string; etapa: Etapa; miedo: string; detalle?: string; puntos?: string[]; enlace?: string
  /** Clave del glosario para su icono de ayuda (regla A). */
  ayuda?: string }
/** Un bono listo para mostrar: con su precio del catálogo y su capa. La promoción lleva su nombre y su fin. */
export type BonoListo = BonoEtapa & Pick<Bono, 'precio' | 'minimo'> & { capa: 'permanente' | 'promocion'; promo?: string; termina?: string }

const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

/** Lee la capa permanente guardada; descarta lo que no tenga lo esencial (texto, etapa y miedo). `dias` llena «{dias}» en los textos. */
export function leerBonosPermanentes(v: unknown, dias?: number): BonoEtapa[] {
  const llenar = (s: string) => (dias ? s.replace(/\{dias\}/g, String(dias)) : s)
  return (Array.isArray(v) ? v : []).map((x) => (x && typeof x === 'object' ? x : {}) as Record<string, unknown>).map((b, i) => ({
    id: texto(b.id) || `bono-${i + 1}`, etapa: (esEtapa(b.etapa) ? b.etapa : 'firma') as Etapa,
    codigo: texto(b.codigo) || null, texto: llenar(texto(b.texto)), miedo: texto(b.miedo),
    detalle: llenar(texto(b.detalle)) || undefined, condicion: texto(b.condicion) || undefined, nivel: texto(b.nivel) || undefined,
    etiqueta: texto(b.etiqueta) || undefined, enlace: texto(b.enlace) || undefined, ayuda: texto(b.ayuda) || undefined,
    puntos: Array.isArray(b.puntos) ? b.puntos.map(texto).filter(Boolean) : undefined,
    _ok: esEtapa(b.etapa) && !!texto(b.texto) && !!texto(b.miedo),
  })).filter((b) => b._ok).map(({ _ok, ...b }) => b)
}

/** La lista completa: la capa permanente y, encima, la de la promoción vigente (cada bono de la promo con su etapa; si no la trae, al
 *  firmar). Ordenada por etapa. Sin promo vigente, solo la permanente. */
export function listaBonos(permanentes: (BonoEtapa & Partial<Pick<Bono, 'precio' | 'minimo'>>)[], promo: { nombre: string; termina: string; bonos: (Bono & Partial<BonoEtapa>)[] } | null | undefined): BonoListo[] {
  const p: BonoListo[] = permanentes.map((b) => ({ ...b, precio: b.precio ?? null, minimo: b.minimo ?? null, capa: 'permanente' }))
  const q: BonoListo[] = (promo?.bonos || []).map((b, i) => ({
    ...b, id: b.id || `promo-${i + 1}`, etapa: esEtapa(b.etapa) ? b.etapa : 'firma', miedo: b.miedo || '', capa: 'promocion', promo: promo!.nombre, termina: promo!.termina,
  }))
  const orden = (e: Etapa) => ETAPAS.findIndex((x) => x.id === e)
  return [...p, ...q].sort((a, b) => orden(a.etapa) - orden(b.etapa) || (a.capa === b.capa ? 0 : a.capa === 'permanente' ? -1 : 1))
}

/** Agrupa por etapa, en el orden del camino, sin etapas vacías. */
export const porEtapa = (l: BonoListo[]) => ETAPAS.map((e) => ({ ...e, bonos: l.filter((b) => b.etapa === e.id) })).filter((e) => e.bonos.length)

/** Lo que vale un bono dicho al cliente: el precio del catálogo, su etiqueta («Gratis», «Incluido») o «Incluido». */
export const valorBono = (b: Pick<BonoListo, 'precio' | 'etiqueta'>) => b.precio || b.etiqueta || 'Incluido'
