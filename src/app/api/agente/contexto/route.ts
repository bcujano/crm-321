// Contexto del agente de WhatsApp: catálogo vigente y, si aplica, la intención del anuncio (24 h).
// Lo llama n8n (iAgente) en cada mensaje con la cabecera x-webhook-secret. Es la única fuente de
// precios del agente: reemplaza la hoja de Google, que se desactualizaba.
import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { contextoAgente } from '@/lib/anuncios'
import { historialSeguimiento } from '@/lib/recursos-seguimiento'
import { sinDatosPersonales } from '@/lib/agente/privacidad'
import { getServiceClient } from '@/lib/supabase'
import { esCargotectura } from '@/lib/enlace-proyectos'
import { bloqueOferta } from '@/lib/oferta-agente'
import { leerOfertaYBonos, yaMencionada } from '@/lib/oferta-agente-servidor'
import { bloqueBonos, bloqueCondiciones } from '@/lib/bonos-agente'
import { bloquePalabra, detectarPalabra } from '@/lib/palabras-whatsapp'
import { listaDePrecios } from '@/lib/precios/servidor'
import { SERVICIO_DE_FAMILIA } from '@/lib/clasificacion'
import { clavePersona, instruccionPresentacionIA, tocaAvisoIA } from '@/lib/aviso-ia'
import { EMPRESA } from '@/lib/empresa'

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
    // Oferta vigente (Black Friday de cargotectura): datos en vivo de la reserva. Terminada: solo el aviso de que terminó. Apagada o sin datos: nada.
    const oferta = await bloqueDeOferta(hist?.lead_id || null).catch(() => '')
    if (oferta) ctx.instrucciones += `

${oferta}`
    // Palabra clave de una pieza («Escríbenos MAR»): n8n manda el mensaje del cliente; el agente recibe la promesa y cómo cumplirla.
    const palabra = detectarPalabra(typeof b.mensaje === 'string' ? b.mensaje : null)
    if (palabra) {
      const precios = palabra.precios?.length ? await listaDePrecios().catch(() => []) : []
      ctx.instrucciones += `

${bloquePalabra(palabra, Date.now(), precios)}`
      // Pieza de otro público (aportantes de terreno): el lead queda en esa familia desde ya, aunque el agente aún no haya resumido su interés.
      if (palabra.familia && hist?.lead_id) {
        await getServiceClient().from('leads').update({ familia: palabra.familia, service_type: SERVICIO_DE_FAMILIA[palabra.familia] })
          .eq('id', hist.lead_id).in('familia', ['sin_clasificar', palabra.familia]).then(() => undefined, () => undefined)
      }
    }
    // Primer mensaje de la conversación: el agente se presenta como el asistente IA de 321 (Byron, 19-nov). El supervisor pone la firma si no lo dijo.
    if (b.telefono && await tocaAvisoIA('whatsapp_321', clavePersona({ telefono: String(b.telefono) })).catch(() => false)) ctx.instrucciones += `

${instruccionPresentacionIA(EMPRESA.marca)}`
    return NextResponse.json(hist ? { ...ctx, historial_seguimiento: sinDatosPersonales(hist.texto), lead: { id: hist.lead_id, nombre: hist.nombre, etapa: hist.etapa, proyecto: hist.proyecto, no_contactar: hist.no_contactar } } : ctx)
  } catch (e) {
    // Si el CRM falla, el agente sigue atendiendo sin precios: mejor ofrecer cotizar que inventar.
    return NextResponse.json({
      instrucciones: 'No se pudo leer el catálogo. No des precios: ofrece enviar una cotización.',
      anuncio_vigente: false, error: e instanceof Error ? e.message : 'error',
    })
  }
}

async function bloqueDeOferta(leadId: string | null) {
  const db = getServiceClient()
  const { oferta: estado, bonos, reserva } = await leerOfertaYBonos(db)
  const { data: lead } = leadId ? await db.from('leads').select('id,tiene_terreno,service_type,servicio_detalle').eq('id', leadId).maybeSingle() : { data: null }
  // Bonos de cargotectura (Byron, 2026-11-11): la capa permanente va siempre, con o sin oferta, salvo al que no busca contenedores.
  // Sin promoción no hay reserva: la condición normal (anticipo, reparto y validez de la cotización) tal cual del catálogo.
  const deBonos = lead && esCargotectura(lead) === false ? '' : [bloqueBonos(bonos), bloqueCondiciones(reserva, bonos)].filter(Boolean).join('\n\n')
  const deOferta = estado.estado === 'apagada' || estado.estado === 'sin_dato' ? ''
    : estado.estado === 'vencida' || estado.estado === 'agotada' ? bloqueOferta(estado, null, false)
      : bloqueOferta(estado, lead ? { ...lead, cargotectura: esCargotectura(lead) } : null, await yaMencionada(db, leadId))
  return [deOferta, deBonos].filter(Boolean).join('\n\n')
}
