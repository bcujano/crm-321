// Orden de la cola del estudio (2026-11-16, dueño: «necesito poder pausar la generación de un reel en cola o mejor ordenar la cola,
// poder priorizar alguno o mandar primero»). Sin migración: cada pieza en cola guarda en sus parámetros `orden_cola` (número; menor =
// antes) y `en_pausa`. El estudio toma las piezas con este mismo orden (motor/motor/cola.py): primero las que tienen orden, de menor a
// mayor; después las demás por orden de llegada. Las que están en pausa no se toman, pero conservan su lugar.

export interface PiezaEnCola { id: string; created_at?: string | null; fecha_programada?: string | null; parametros?: { orden_cola?: unknown; en_pausa?: unknown; ejecutor?: unknown } | null }
export type MovimientoCola = 'primero' | 'subir' | 'bajar' | 'pausar' | 'reanudar' | 'a_pc'
export const MOVIMIENTOS_COLA: MovimientoCola[] = ['primero', 'subir', 'bajar', 'pausar', 'reanudar', 'a_pc']

const ordenDe = (p: PiezaEnCola): number | null => {
  const n = Number(p.parametros?.orden_cola)
  return p.parametros?.orden_cola != null && Number.isFinite(n) ? n : null
}
export const enPausa = (p: PiezaEnCola) => p.parametros?.en_pausa === true

/** La cola en el orden en que el estudio la toma (las pausadas quedan en su lugar; el estudio las salta). */
export function ordenarCola<T extends PiezaEnCola>(cola: T[]): T[] {
  return [...cola].sort((a, b) => {
    const oa = ordenDe(a), ob = ordenDe(b)
    if (oa != null && ob != null && oa !== ob) return oa - ob
    if (oa != null && ob == null) return -1
    if (oa == null && ob != null) return 1
    return String(a.created_at || '').localeCompare(String(b.created_at || '')) || String(a.fecha_programada || '').localeCompare(String(b.fecha_programada || ''))
  })
}

/** Los cambios de `orden_cola` para mover una pieza: { id: nuevo orden }. Solo devuelve las piezas cuyo número cambia (pocas escrituras).
 *  La cola se numera 1, 2, 3… en su orden actual con la pieza ya movida. */
export function moverEnCola(cola: PiezaEnCola[], id: string, mov: 'primero' | 'subir' | 'bajar'): Record<string, number> {
  const orden = ordenarCola(cola)
  const i = orden.findIndex((p) => p.id === id)
  if (i < 0) return {}
  const destino = mov === 'primero' ? 0 : mov === 'subir' ? Math.max(0, i - 1) : Math.min(orden.length - 1, i + 1)
  if (destino === i) return {}
  const [pz] = orden.splice(i, 1)
  orden.splice(destino, 0, pz)
  const cambios: Record<string, number> = {}
  orden.forEach((p, k) => { if (ordenDe(p) !== k + 1) cambios[p.id] = k + 1 })
  return cambios
}

/** Código de una pieza, igual en la cola, en la tarjeta del reel y en su ficha. Es el que el CRM le puso al crearla («R-4F7K», el mismo que viaja en
 *  el mensaje de WhatsApp); si es una pieza anterior a esos códigos, los primeros 6 caracteres de su identificador («#A1B2C3»). */
export const codigoPieza = (p: { id: string; parametros?: unknown }) => {
  const c = String((p.parametros as { codigo_pieza?: unknown } | null | undefined)?.codigo_pieza || '')
  return /^[RCQ]-[2-9A-HJKMNP-Z]{4}$/.test(c) ? c : `#${String(p.id).replace(/-/g, '').slice(0, 6).toUpperCase()}`
}
