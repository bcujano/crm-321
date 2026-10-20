// Contexto del agente de WhatsApp: catálogo vigente y, si aplica, la intención del anuncio (24 h).
// Lo llama n8n (iAgente) en cada mensaje con la cabecera x-webhook-secret. Es la única fuente de
// precios del agente: reemplaza la hoja de Google, que se desactualizaba.
import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { contextoAgente } from '@/lib/anuncios'
import { historialSeguimiento } from '@/lib/recursos-seguimiento'

function secretoValido(request: NextRequest) {
  const s = request.headers.get('x-webhook-secret') || ''
  return [process.env.N8N_WEBHOOK_SECRET, process.env.N8N_WEBHOOK_SECRET_NUEVO].some((v) =>
    !!v && v.length === s.length && timingSafeEqual(Buffer.from(v), Buffer.from(s)))
}

export async function POST(request: NextRequest) {
  if (!secretoValido(request)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  try {
    // Si n8n manda el teléfono, el agente recibe lo que pasó en el seguimiento (plantillas, botones tocados, recursos enviados) y continúa sin huecos.
    const hist = b.telefono ? await historialSeguimiento(String(b.telefono)).catch(() => null) : null
    const ctx = await contextoAgente({ anuncioId: b.anuncio_id || null, anuncioAt: b.anuncio_at || null, seguimiento: hist?.texto || null })
    return NextResponse.json(hist ? { ...ctx, historial_seguimiento: hist.texto, lead: { id: hist.lead_id, nombre: hist.nombre, etapa: hist.etapa, proyecto: hist.proyecto, no_contactar: hist.no_contactar } } : ctx)
  } catch (e) {
    // Si el CRM falla, el agente sigue atendiendo sin precios: mejor ofrecer cotizar que inventar.
    return NextResponse.json({
      instrucciones: 'No se pudo leer el catálogo. No des precios: ofrece enviar una cotización.',
      anuncio_vigente: false, error: e instanceof Error ? e.message : 'error',
    })
  }
}
