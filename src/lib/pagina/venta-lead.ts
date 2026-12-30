// Una compra pagada en la página queda en la ficha del lead: etiqueta, temperatura y, si es de la línea AiUDA, venta cerrada.
// A un lead de 321 (casa, terreno) que compra un reel NO se le cierra su oportunidad: solo queda la etiqueta y la actividad.
import { getServiceClient } from '@/lib/supabase'
import { updateLead } from '@/lib/leads-service'
import { masImpuestos } from './impuestos'
import type { Lead } from '@/types'

export async function registrarVentaEnLead(leadId: string | null | undefined, codigo: string, monto: number) {
  if (!leadId || !(monto > 0)) return
  const { data: l } = await getServiceClient().from('leads').select('id,familia,monto_cerrado,tags').eq('id', leadId).maybeSingle()
  if (!l) return
  const reels = masImpuestos(codigo)
  const tags = [...new Set([...((l.tags as string[]) || []), 'compro-en-pagina', ...(reels ? ['aiuda', 'reels'] : [])])]
  const cambios: Record<string, unknown> = { tags, temperature: 'caliente', ultimo_contacto: new Date().toISOString() }
  if (reels && ['servicios_ia', 'crm_ia', 'sin_clasificar', null].includes(l.familia)) {
    cambios.stage = 'cerrado_ganado'
    cambios.monto_cerrado = Math.round(((Number(l.monto_cerrado) || 0) + monto) * 100) / 100
  }
  await updateLead(leadId, cambios as Partial<Lead>)
}
