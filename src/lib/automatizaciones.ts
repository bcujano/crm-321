// Interruptores del Panel de Control: cada automatización se puede apagar sin tocar código.
// Si la tabla todavía no existe (SQL 037 sin aplicar), todo queda ENCENDIDO: nada se rompe.
import { getServiceClient } from '@/lib/supabase'

export type Clave = 'pipeline_auto' | 'calificacion_ia' | 'supervisor' | 'reactivacion' | 'noticias' | 'avaluo_auto' | 'vigia' | 'llamadas_gerente' | 'estudio_reels' | 'radar_referentes' | 'radar_descubrir' | 'oferta_agente' | 'redes_lead' | 'seguimiento_aiuda' | 'bienvenida_aiuda' | 'plantillas_seguimiento_321' | 'copiloto' | 'lectura_anuncios' | 'apagar_campana' | 'revision_redes' | 'radar_explorar' | 'aviso_estudio' | 'montos_agente' | 'cierre_cursos' | 'redes_privados_marcas'

let cache: { en: number; mapa: Record<string, { activa: boolean; config: any }> } | null = null
const VIGENCIA = 60_000

async function cargar() {
  if (cache && Date.now() - cache.en < VIGENCIA) return cache.mapa
  const { data } = await getServiceClient().from('automatizaciones').select('clave,activa,config')
  const mapa: Record<string, { activa: boolean; config: any }> = {}
  for (const a of data || []) mapa[a.clave] = { activa: a.activa !== false, config: a.config || {} }
  cache = { en: Date.now(), mapa }
  return mapa
}

/** `porDefecto` es lo que vale si la fila no existe o la tabla no responde (las nuevas que llaman o gastan nacen apagadas). */
export async function activa(clave: Clave, porDefecto = true): Promise<boolean> {
  try { const m = await cargar(); return m[clave] ? m[clave].activa !== false : porDefecto } catch { return porDefecto }
}

export async function config(clave: Clave): Promise<any> {
  try { return (await cargar())[clave]?.config || {} } catch { return {} }
}

/** Deja constancia de la última corrida en el Panel de Control. */
export async function registrarEjecucion(clave: Clave, resultado: string) {
  try {
    await getServiceClient().from('automatizaciones')
      .update({ ultima_ejecucion: new Date().toISOString(), ultimo_resultado: resultado.slice(0, 300) }).eq('clave', clave)
  } catch { /* la tabla puede no existir todavía */ }
  cache = null
}

export function limpiarCache() { cache = null }
