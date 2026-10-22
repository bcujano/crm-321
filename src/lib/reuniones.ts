// Cierre de las llamadas de los gerentes IA a dirección: registro de reuniones + respaldo por WhatsApp.
import { getServiceClient } from '@/lib/supabase'
import { enviarWhatsApp } from '@/lib/notificar'
import { appHost } from '@/lib/empresa'

// Motivos de Retell que significan "no se habló con Byron".
const NO_CONECTO = ['dial_no_answer', 'dial_busy', 'dial_failed', 'voicemail_reached', 'registered_call_timeout', 'machine_detected',
  'error_no_audio_received', 'error_user_not_joined', 'user_declined', 'inactivity']

const lista = (texto: unknown) => String(texto || '').split('\n').map((l) => l.replace(/^\s*[-•*]\s*/, '').trim()).filter(Boolean)

export async function manejarLlamadaGerente(evento: string, call: any) {
  const s = getServiceClient()
  const reunionId = call?.metadata?.reunion_id
  if (!reunionId) return
  const { data: r } = await s.from('reuniones_direccion').select('*').eq('id', reunionId).single()
  if (!r) return
  const ahora = new Date().toISOString()
  const duracion = call.duration_ms ? Math.round(call.duration_ms / 1000)
    : call.end_timestamp && call.start_timestamp ? Math.round((call.end_timestamp - call.start_timestamp) / 1000) : 0
  const noConecto = NO_CONECTO.includes(call.disconnection_reason) || (duracion < 8 && !call.transcript)

  if (evento === 'call_ended') {
    if (noConecto) {
      if (r.estado === 'no_contesto' || r.estado === 'whatsapp_enviado') return
      const w = await enviarWhatsApp(r.para_telefono, `📞 Te llamé y no pude hablar contigo (${r.cargo}).\n\n*${r.asunto}*\n${r.detalle || ''}\n\nRespóndeme por aquí o entra al CRM: ${appHost()}/registro-reuniones`)
      await s.from('reuniones_direccion').update({ estado: w.ok ? 'whatsapp_enviado' : 'no_contesto', duracion_seg: duracion, updated_at: ahora, error_mensaje: w.error || null }).eq('id', r.id)
      return
    }
    await s.from('reuniones_direccion').update({
      estado: 'realizada', duracion_seg: duracion, transcripcion: call.transcript || null,
      grabacion_url: call.recording_url || null, updated_at: ahora,
    }).eq('id', r.id)
    return
  }

  if (evento === 'call_analyzed' && !noConecto) {
    const a = call.call_analysis || {}
    const extra = a.custom_analysis_data || {}
    const decisiones = lista(extra.decisiones).map((d) => ({ decision: d }))
    const tareas = lista(extra.tareas).map((t) => ({ tarea: t, hecha: false }))
    await s.from('reuniones_direccion').update({
      estado: 'realizada', resumen: a.call_summary || null, decisiones, tareas, duracion_seg: duracion || r.duracion_seg,
      transcripcion: call.transcript || r.transcripcion, grabacion_url: call.recording_url || r.grabacion_url, updated_at: ahora,
    }).eq('id', r.id)
    // Confirmación por WhatsApp: lo que se decidió queda por escrito.
    const lineas = [
      `✅ Resumen de la llamada con tu ${r.cargo}`, `*${r.asunto}*`, '',
      decisiones.length ? `Decisiones:\n${decisiones.map((d) => `• ${d.decision}`).join('\n')}` : (a.call_summary || ''),
      tareas.length ? `\nTareas:\n${tareas.map((t) => `• ${t.tarea}`).join('\n')}` : '',
      extra.pidio_llamar_luego ? '\nMe pediste llamarte luego: te vuelvo a contactar.' : '',
      `\nQueda en el Registro de reuniones: ${appHost()}/registro-reuniones`,
    ]
    await enviarWhatsApp(r.para_telefono, lineas.filter(Boolean).join('\n'))
  }
}
