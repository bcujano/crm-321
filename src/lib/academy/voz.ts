// Eventos de las llamadas con IA de Academy (Retell): se anotan en la Actividad de la persona. Las llamadas de Academy llevan
// `metadata.academy_lead_id` y NO pasan por el flujo de leads de INMO (Academy y INMO no mezclan datos).
import { registrar } from './servidor'

interface LlamadaRetell {
  call_id?: string; start_timestamp?: number; end_timestamp?: number; disconnection_reason?: string
  metadata?: { academy_lead_id?: string }; call_analysis?: { call_summary?: string; user_sentiment?: string; call_successful?: boolean }
}

export async function manejarLlamadaAcademy(evento: string, call: LlamadaRetell) {
  const leadId = call.metadata?.academy_lead_id
  if (!leadId || !/^[0-9a-f-]{36}$/i.test(leadId)) return
  const meta = { retell_call_id: call.call_id }
  if (evento === 'call_started') await registrar(leadId, 'llamada', 'Llamada con IA conectada', meta)
  else if (evento === 'call_ended') {
    const seg = call.start_timestamp && call.end_timestamp ? Math.round((call.end_timestamp - call.start_timestamp) / 1000) : null
    await registrar(leadId, 'llamada', `Llamada con IA terminada${seg != null ? ` (${seg} s)` : ''}${call.disconnection_reason ? ` · ${call.disconnection_reason}` : ''}`, meta)
  } else if (evento === 'call_analyzed' && call.call_analysis?.call_summary) {
    await registrar(leadId, 'llamada', `Resumen de la llamada: ${call.call_analysis.call_summary}`, { ...meta, sentimiento: call.call_analysis.user_sentiment, exitosa: call.call_analysis.call_successful })
  }
}
