// Turno del agente de Academy y enrutador INMO/Academy. Los llama n8n con la cabecera x-webhook-secret.
//   POST {accion:'enrutar', telefono, texto}            → {negocio, motivo}
//   POST {accion:'responder', telefono, nombre, texto}  → {respuesta, necesita_humano}
//   POST {accion:'humano', telefono, texto}              → la conversación ya la lleva una persona: solo se registra (clientes de IA)
import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { getServiceClient } from '@/lib/supabase'
import { enrutar, recibirAdjunto, turnoAcademy } from '@/lib/academy/agente'
import { atenderClienteAiuda } from '@/lib/aiuda/seguimiento'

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
      // Conversación con la etiqueta «humano»: nadie responde solo, pero el mensaje de un cliente de IA queda en su Actividad (pausa su seguimiento).
      await atenderClienteAiuda({ telefono, texto: String(b.texto || '').slice(0, 2000), responder: false })
      return NextResponse.json({ ok: true })
    }
    if (b.accion === 'responder') {
      const texto = String(b.texto || '').trim().slice(0, 2000)
      // Cliente de IA de AiUDA (propuesta de servicios, no de cursos): no le habla el agente de cursos; pasa a una persona con aviso a Byron.
      const cliente = await atenderClienteAiuda({ telefono, texto: texto || '[adjunto]' })
      if (cliente) return NextResponse.json(cliente)
      // Audios, imágenes y archivos llegan sin texto (n8n manda «[adjunto:tipo]»): audio → que lo escriba; imagen de quien
      // tiene la inscripción pendiente → comprobante de transferencia para una persona.
      // Transcripción de audio (Whisper, hecha por n8n): costo exacto = minutos que devolvió Whisper × tarifa publicada.
      const seg = Number(b.audio_segundos)
      if (seg > 0 && seg < 3600) await getServiceClient().from('ia_uso').insert({ modulo: 'academy_audio', modelo: 'whisper-1', tokens_entrada: 0, tokens_salida: 0, costo_usd: Number(((seg / 60) * 0.006).toFixed(5)) })
      const adj = texto.match(/^\[adjunto:(\w+)\]$/)
      if (adj) return NextResponse.json(await recibirAdjunto({ telefono, tipo: adj[1], url: typeof b.adjunto_url === 'string' ? b.adjunto_url.slice(0, 500) : undefined }))
      if (!texto) return NextResponse.json({ error: 'Falta el mensaje' }, { status: 400 })
      const ref = b.referral && typeof b.referral === 'object' ? b.referral as Record<string, unknown> : null
      // Datos del anuncio Click-to-WhatsApp (si Chatwoot los trae): solo textos cortos.
      const referral = ref ? Object.fromEntries(['source_id', 'source_url', 'headline', 'body', 'source_type', 'ctwa_clid'].filter((k) => typeof ref[k] === 'string' && ref[k]).map((k) => [k, String(ref[k]).slice(0, 500)])) : null
      return NextResponse.json(await turnoAcademy({ telefono, nombre: b.nombre, texto, slug: b.slug, referral }))
    }
    return NextResponse.json({ error: 'Acción inválida' }, { status: 400 })
  } catch (e) {
    console.error('[academy agente]', e)
    // Si el CRM falla, n8n debe mandar el mensaje a una persona en vez de dejar a la gente sin respuesta.
    return NextResponse.json({ respuesta: 'Gracias por escribirnos 🙌 Una persona del equipo te responde en breve.', necesita_humano: true, motivo: 'error del sistema' })
  }
}
