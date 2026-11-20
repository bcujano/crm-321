// Agente del número de AiUDA (todo AiUDA: sistemas de IA, IA inmobiliaria, servicios y cursos de Academy) y enrutador del número de 321.
// Los llama n8n con la cabecera x-webhook-secret. El turno lo decide lib/aiuda/agente.ts (setter de AiUDA o la parte de cursos).
//   POST {accion:'enrutar', telefono, texto}            → {negocio, motivo}
//   POST {accion:'responder', telefono, nombre, texto}  → {respuesta, necesita_humano}
//   POST {accion:'humano', telefono, texto}              → la conversación ya la lleva una persona: solo se registra (leads de AiUDA)
import { NextRequest, NextResponse, after } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { findLeadByPhone } from '@/lib/leads-service'
import { guardarCtwa, normalizarCtwa, sincronizarEventosWhatsapp } from '@/lib/meta-eventos-whatsapp'
import { getServiceClient } from '@/lib/supabase'
import { enrutar, recibirAdjunto } from '@/lib/academy/agente'
import { registrarMensajeConPersona } from '@/lib/aiuda/seguimiento'
import { turnoAiuda } from '@/lib/aiuda/agente'
import { avisarSiToca } from '@/lib/aviso-ia'
import { getMarca } from '@/lib/academy/servidor'

export const maxDuration = 60

function secretoValido(request: NextRequest) {
  const s = request.headers.get('x-webhook-secret') || ''
  return [process.env.N8N_WEBHOOK_SECRET, process.env.N8N_WEBHOOK_SECRET_NUEVO].some((v) => !!v && v.length === s.length && timingSafeEqual(Buffer.from(v), Buffer.from(s)))
}

export async function POST(request: NextRequest) {
  if (!secretoValido(request)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  const telefono = String(b.telefono || '')
  if (!telefono) return NextResponse.json({ error: 'Falta el teléfono' }, { status: 400 })
  try {
    if (b.accion === 'enrutar') return NextResponse.json(await enrutar({ telefono, texto: String(b.texto || '') }))
    if (b.accion === 'humano') {
      // Conversación con la etiqueta «humano»: nadie responde solo, pero el mensaje de un lead de AiUDA queda en su Actividad (pausa su seguimiento).
      await registrarMensajeConPersona({ telefono, texto: String(b.texto || '').slice(0, 2000) })
      return NextResponse.json({ ok: true })
    }
    if (b.accion === 'responder') {
      const texto = String(b.texto || '').trim().slice(0, 2000)
      // Audios, imágenes y archivos llegan sin texto (n8n manda «[adjunto:tipo]»): audio → que lo escriba; imagen de quien
      // tiene la inscripción pendiente → comprobante de transferencia para una persona.
      // Transcripción de audio hecha por n8n. Desde el 19-nov con Gemini 3.1 Flash-Lite (Byron: «todo Claude, y Google si es que
      // transcribe»): costo = tokens de audio × $0,50/M + tokens de texto × $1,50/M (precios publicados). Antes: Whisper por minuto.
      const uso = (b.audio_uso && typeof b.audio_uso === 'object' ? b.audio_uso : {}) as { tokens_entrada?: number; tokens_salida?: number }
      const te = Number(uso.tokens_entrada) || 0, ts = Number(uso.tokens_salida) || 0
      const seg = Number(b.audio_segundos)
      if (String(b.audio_modelo || '').startsWith('gemini') && te > 0 && te < 200000) await getServiceClient().from('ia_uso').insert({ modulo: 'academy_audio', modelo: String(b.audio_modelo).slice(0, 60), tokens_entrada: te, tokens_salida: ts, costo_usd: Number(((te * 0.5 + ts * 1.5) / 1e6).toFixed(6)) })
      else if (seg > 0 && seg < 3600) await getServiceClient().from('ia_uso').insert({ modulo: 'academy_audio', modelo: 'whisper-1', tokens_entrada: 0, tokens_salida: 0, costo_usd: Number(((seg / 60) * 0.006).toFixed(5)) })
      const adj = texto.match(/^\[adjunto:(\w+)\]$/)
      if (adj) {
        // Lead de AiUDA (no alumno): el adjunto queda en su Actividad; el audio se pide escrito y lo demás lo ve una persona.
        const deAiuda = await registrarMensajeConPersona({ telefono, texto: `[${adj[1]}]` })
        if (deAiuda) return NextResponse.json(adj[1] === 'audio'
          ? { respuesta: 'Gracias por tu mensaje 🙌 Por aquí todavía no puedo escuchar audios. ¿Me lo escribes? Así te respondo al instante.', necesita_humano: false }
          : { respuesta: 'Gracias, recibí tu archivo 🙌 Una persona del equipo lo revisa y te responde por aquí.', necesita_humano: true, motivo: 'Envió un archivo' })
        return NextResponse.json(await recibirAdjunto({ telefono, tipo: adj[1], url: typeof b.adjunto_url === 'string' ? b.adjunto_url.slice(0, 500) : undefined }))
      }
      if (!texto) return NextResponse.json({ error: 'Falta el mensaje' }, { status: 400 })
      const ref = b.referral && typeof b.referral === 'object' ? b.referral as Record<string, unknown> : null
      // Datos del anuncio Click-to-WhatsApp (si Chatwoot los trae): solo textos cortos.
      const referral = ref ? Object.fromEntries(['source_id', 'source_url', 'headline', 'body', 'source_type', 'ctwa_clid'].filter((k) => typeof ref[k] === 'string' && ref[k]).map((k) => [k, String(ref[k]).slice(0, 500)])) : null
      const turno = await turnoAiuda({ telefono, nombre: b.nombre, texto, slug: b.slug, referral })
      // Aviso de IA (Política de Uso de Anthropic, 19-nov): la primera respuesta del agente a cada teléfono lleva la firma. Control fijo.
      if (turno.respuesta && !turno.necesita_humano) turno.respuesta = await avisarSiToca(turno.respuesta, { canal: 'whatsapp_aiuda', marca: (await getMarca().catch(() => null))?.nombre || 'AiUDA', telefono }).catch(() => turno.respuesta)
      // Llegó desde un anuncio a WhatsApp: se guarda el clic en su lead y Meta recibe la etapa (lib/meta-eventos-whatsapp.ts).
      after(async () => {
        const lead = await findLeadByPhone(telefono).catch(() => null)
        if (!lead) return
        const ctwa = normalizarCtwa(referral?.ctwa_clid, null, 'aiuda')
        if (ctwa && (lead as { ctwa_clid?: string | null }).ctwa_clid !== ctwa.ctwa_clid) await guardarCtwa(lead.id, ctwa)
        if (ctwa || (lead as { ctwa_clid?: string | null }).ctwa_clid) await sincronizarEventosWhatsapp({ leadId: lead.id })
      })
      return NextResponse.json(turno)
    }
    return NextResponse.json({ error: 'Acción inválida' }, { status: 400 })
  } catch (e) {
    console.error('[academy agente]', e)
    // Si el CRM falla, n8n debe mandar el mensaje a una persona en vez de dejar a la gente sin respuesta.
    return NextResponse.json({ respuesta: 'Gracias por escribirnos 🙌 Una persona del equipo te responde en breve.', necesita_humano: true, motivo: 'error del sistema' })
  }
}
