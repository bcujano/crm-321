// Plantillas de WhatsApp de 321 INMO (la cuenta de WhatsApp de ventas). Misma idea que las de Academy: se leen DIRECTAMENTE de Meta (estado,
// categoría, texto), sin IA y sin copiarlas a mano. La cuenta se configura con `INMO_WA_WABA_ID` (no escrita en el código: producto replicable).
import { getServiceClient } from '@/lib/supabase'

export type EstadoPlantilla = 'APPROVED' | 'PENDING' | 'REJECTED' | 'PAUSED' | 'DISABLED' | string

export interface PlantillaInmo {
  nombre: string; estado: EstadoPlantilla; categoria: string; idioma: string; texto: string
  variables: number; cabecera: 'TEXT' | 'IMAGE' | 'VIDEO' | 'DOCUMENT' | null; textoCabecera: string | null; botones: string[]; calidad: string | null; motivo: string | null
}

export interface RespuestaPlantillas { conectado: boolean; waba: string | null; plantillas: PlantillaInmo[]; error?: string }

export async function plantillasInmo(): Promise<RespuestaPlantillas> {
  const waba = process.env.INMO_WA_WABA_ID || null
  const token = process.env.INMO_WA_TOKEN || process.env.META_PAGE_ACCESS_TOKEN
  if (!waba || !token) return { conectado: false, waba, plantillas: [], error: 'Falta conectar la cuenta de WhatsApp de ventas (variable INMO_WA_WABA_ID).' }
  try {
    const r = await fetch(`https://graph.facebook.com/v22.0/${waba}/message_templates?fields=name,status,category,language,components,quality_score,rejected_reason&limit=100&access_token=${token}`, { signal: AbortSignal.timeout(10000) })
    const j = await r.json()
    if (!r.ok) return { conectado: false, waba, plantillas: [], error: j.error?.message || `Meta respondió ${r.status}` }
    const plantillas: PlantillaInmo[] = (j.data || []).map((x: { name: string; status: string; category: string; language: string; components: { type: string; text?: string; format?: string; buttons?: { text: string }[] }[]; quality_score?: { score?: string }; rejected_reason?: string }) => {
      const cuerpo = x.components.find((c) => c.type === 'BODY'), cab = x.components.find((c) => c.type === 'HEADER'), bot = x.components.find((c) => c.type === 'BUTTONS')
      return {
        nombre: x.name, estado: x.status, categoria: x.category, idioma: x.language, texto: cuerpo?.text || '',
        variables: new Set((cuerpo?.text || '').match(/\{\{\d+\}\}/g) || []).size,
        cabecera: (cab?.format as PlantillaInmo['cabecera']) || null, textoCabecera: cab?.format === 'TEXT' ? cab.text || null : null,
        botones: (bot?.buttons || []).map((b) => b.text), calidad: x.quality_score?.score && x.quality_score.score !== 'UNKNOWN' ? x.quality_score.score : null,
        motivo: x.rejected_reason && x.rejected_reason !== 'NONE' ? x.rejected_reason : null,
      }
    })
    return { conectado: true, waba, plantillas: plantillas.sort((a, b) => a.nombre.localeCompare(b.nombre)) }
  } catch (e) { return { conectado: false, waba, plantillas: [], error: e instanceof Error ? e.message : 'No se pudo consultar a Meta' } }
}

/** Qué paso de qué secuencia usa cada plantilla (para mostrar «usada en…»). */
export async function usoDePlantillas(): Promise<Record<string, string[]>> {
  const { data } = await getServiceClient().from('follow_up_sequences').select('codigo,name,messages')
  const uso: Record<string, string[]> = {}
  for (const s of data || []) for (const [i, m] of ((Array.isArray(s.messages) ? s.messages : []) as { plantilla?: string }[]).entries()) if (m.plantilla) (uso[m.plantilla] ||= []).push(`${s.name} · paso ${i + 1}`)
  return uso
}
