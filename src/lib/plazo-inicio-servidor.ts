// Guarda y lee el plazo de inicio del lead (sql/107). Tolerante: si la migración 107 aún no se pegó, no rompe nada (no guarda y avisa
// en el registro). Solo escribe cuando el plazo cambia (disco limitado, regla H).
import type { SupabaseClient } from '@supabase/supabase-js'
import { inicioEstimado } from './plazo-inicio'

export type PlazoLead = { plazo_inicio: string | null; inicio_estimado: string | null; plazo_inicio_at: string | null }

export async function leerPlazo(db: SupabaseClient, leadId: string): Promise<PlazoLead | null> {
  const { data, error } = await db.from('leads').select('plazo_inicio,inicio_estimado,plazo_inicio_at').eq('id', leadId).maybeSingle()
  if (error) { console.warn('[plazo] no se leyó (¿falta sql/107?):', error.message); return null }
  return (data as PlazoLead | null) ?? null
}

/**
 * Anota lo que el cliente dijo sobre cuándo empezar. `plazo`: las palabras («en enero», «3 meses»). Si no salen en una fecha clara,
 * se guardan las palabras sin tocar la fecha que ya hubiera. Devuelve lo que quedó guardado, o null si no hizo falta o no se pudo.
 */
export async function guardarPlazo(db: SupabaseClient, leadId: string, plazo: unknown, ahora = new Date()): Promise<PlazoLead | null> {
  const texto = typeof plazo === 'string' ? plazo.trim().slice(0, 120) : ''
  if (!leadId || !texto || /^(null|undefined|n\/a)$/i.test(texto)) return null
  const actual = await leerPlazo(db, leadId)
  const fecha = inicioEstimado(texto, ahora)
  if (actual && actual.plazo_inicio === texto && (fecha === null || actual.inicio_estimado !== null)) return null   // ya estaba
  const cambio: Partial<PlazoLead> = { plazo_inicio: texto, plazo_inicio_at: ahora.toISOString() }
  if (fecha) cambio.inicio_estimado = fecha
  else if (actual?.inicio_estimado) return null   // palabras sin fecha clara no borran una fecha que sí lo era
  const { error } = await db.from('leads').update(cambio).eq('id', leadId)
  if (error) { console.warn('[plazo] no se guardó (¿falta sql/107?):', error.message); return null }
  return { plazo_inicio: texto, inicio_estimado: fecha ?? actual?.inicio_estimado ?? null, plazo_inicio_at: cambio.plazo_inicio_at! }
}
