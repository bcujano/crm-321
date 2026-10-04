// Turno del agente de Academy y enrutador INMO/Academy. Los llama n8n con la cabecera x-webhook-secret.
//   POST {accion:'enrutar', telefono, texto}            → {negocio, motivo}
//   POST {accion:'responder', telefono, nombre, texto}  → {respuesta, necesita_humano}
import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { enrutar, turnoAcademy } from '@/lib/academy/agente'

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
    if (b.accion === 'responder') {
      const texto = String(b.texto || '').trim().slice(0, 2000)
      // Audios, imágenes y archivos llegan sin texto (n8n manda «[adjunto:tipo]»): se pide amablemente que lo escriba.
      const adj = texto.match(/^\[adjunto:(\w+)\]$/)
      if (adj) return NextResponse.json({ respuesta: adj[1] === 'audio' ? 'Gracias por tu mensaje 🙌 Por aquí todavía no puedo escuchar audios. ¿Me lo escribes? Así te respondo al instante.' : 'Gracias, recibí tu archivo 🙌 Por aquí no puedo abrirlo. ¿Me cuentas por escrito qué necesitas? Así te ayudo al instante.', necesita_humano: false })
      if (!texto) return NextResponse.json({ error: 'Falta el mensaje' }, { status: 400 })
      return NextResponse.json(await turnoAcademy({ telefono, nombre: b.nombre, texto, slug: b.slug }))
    }
    return NextResponse.json({ error: 'Acción inválida' }, { status: 400 })
  } catch (e) {
    console.error('[academy agente]', e)
    // Si el CRM falla, n8n debe mandar el mensaje a una persona en vez de dejar a la gente sin respuesta.
    return NextResponse.json({ respuesta: 'Gracias por escribirnos 🙌 Una persona del equipo te responde en breve.', necesita_humano: true, motivo: 'error del sistema' })
  }
}
