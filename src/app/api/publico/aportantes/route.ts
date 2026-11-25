// Contacto desde la landing /aportantes (dueños de terreno): crea o actualiza el lead (por teléfono), deja en Notas el resumen
// «Campo: valor» y en Actividad de dónde vino (regla G), y avisa a Meta (API de Conversiones) con el mismo event_id que el Pixel del
// navegador. Mismo patrón que /api/publico/cargotectura: lista blanca de campos, trampa para bots y límite por IP.
// Devuelve el enlace de WhatsApp con el mensaje ya escrito (la palabra de la oferta).
import { extraerCodigo } from '@/lib/marketing/atribucion'
import { extraerRefPersonal } from '@/lib/redes-lead'
import { unirTelefonoDeRedes } from '@/lib/redes-lead-servidor'
import { NextRequest, NextResponse, after } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { createActivity, upsertLeadByPhone } from '@/lib/leads-service'
import { enviarEventoMeta } from '@/lib/academy/capi'
import { limitar, ipDe } from '@/lib/limite-peticiones'
import { appUrl, whatsappRedes } from '@/lib/empresa'
import { avisarError, resumirError } from '@/lib/errores'
import { MENSAJE_APORTANTES, PALABRA_APORTANTES } from '@/lib/aportantes-embudo'

const t = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'aportantes-lead', 6, 10 * 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  // El mensaje es siempre el de la oferta: la palabra solo se reconoce si va sola con un saludo.
  const wa = `https://wa.me/${whatsappRedes()}?text=${encodeURIComponent(MENSAJE_APORTANTES)}`
  if (b.sitio) return NextResponse.json({ ok: true, wa })

  const nombre = t(b.nombre, 120), telefono = t(b.telefono, 20).replace(/[^\d+]/g, '')
  if (!nombre || telefono.replace(/\D/g, '').length < 7) return NextResponse.json({ error: 'Escribe tu nombre y un WhatsApp válido.' }, { status: 400 })
  if (!b.consentimiento) return NextResponse.json({ error: 'Necesitamos tu autorización para contactarte.' }, { status: 400 })

  const utm = (b.utm && typeof b.utm === 'object' ? b.utm : {}) as Record<string, string>
  const fuenteUtm = t(utm.utm_source, 40).toLowerCase()
  const source = /instagram|\big\b/.test(fuenteUtm) ? 'instagram' : /facebook|\bfb\b|meta/.test(fuenteUtm) ? 'facebook' : 'sitio_web'
  const config = (b.config && typeof b.config === 'object' ? b.config : {}) as Record<string, unknown>
  const zona = t(config.zona, 120)
  const m2 = Math.round(Number(String(config.m2 ?? '').replace(',', '.'))) || null
  const notas = [
    ['Origen', `Página para aportantes de terreno · ${t(b.origen, 80) || 'Contacto'}`],
    ['Palabra', PALABRA_APORTANTES],
    ['Dónde está el terreno', zona], ['Tamaño del terreno', m2 ? `${m2} m²` : ''],
    ['Campaña', t(utm.utm_campaign, 80)],
  ].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n')
  try {
    const db = getServiceClient()
    const { data: adm } = await db.from('agents').select('id').eq('active', true).in('role', ['superadmin', 'admin']).order('created_at', { ascending: true }).limit(1)
    if (extraerRefPersonal(utm.utm_content)) await unirTelefonoDeRedes(telefono, String(utm.utm_content), db).catch(() => null)
    const { lead, isNew } = await upsertLeadByPhone({
      nombre, telefono, email: t(b.email, 120) || null, source,
      // «Aportante de terreno» es lo que el clasificador reconoce como familia aporte_terreno (lib/clasificacion.ts).
      servicio_detalle: 'Aportante de terreno: quiere aportar su terreno a un proyecto de 321',
      ...(zona ? { ubicacion_proyecto: zona } : {}), ...(m2 ? { metros_cuadrados: m2 } : {}), tiene_terreno: true,
      notas, stage: 'nuevo', temperature: 'tibio',
      agent_id: adm?.[0]?.id ?? undefined, anuncio_id: t(utm.utm_content || utm.ad_id, 25) || undefined, pieza_codigo: extraerCodigo(utm.utm_content) ?? undefined, pieza_via: 'enlace',
    })
    await createActivity({
      lead_id: lead.id, type: 'nota',
      description: `${isNew ? 'Nuevo contacto' : 'Volvió a escribir'} desde la página para aportantes de terreno (${t(b.origen, 80) || 'contacto'}). Mensaje: ${MENSAJE_APORTANTES}`,
      metadata: { pagina: 'aportantes', origen: t(b.origen, 80), utm, config: { zona, m2 }, sesion: t(b.sesion, 36) || null, anonimo: t(b.anonimo, 40) || null },
    }).catch(() => undefined)
    // Un contacto de prueba (nombre con «prueba», «test» o «demo») no se le avisa a Meta: ensuciaría la medición de anuncios.
    if (!(lead as { es_prueba?: boolean }).es_prueba) after(async () => {
      await enviarEventoMeta({
        evento: 'Lead', eventId: t(b.event_id, 80) || `apor-${lead.id}`, url: `${appUrl()}/aportantes`, email: t(b.email, 120) || null, telefono, nombre,
        fbp: t(b.fbp, 120) || null, fbc: t(b.fbc, 200) || null, ip: ipDe(request), ua: request.headers.get('user-agent'),
        contenido: 'Aportantes de terreno', contenidoId: 'aportantes',
        pixelId: process.env.LANDINGS_PIXEL_ID || process.env.META_PIXEL_ID, categoria: 'aportantes',
      })
    })
    return NextResponse.json({ ok: true, wa })
  } catch (e) {
    await avisarError(resumirError(e, '/api/publico/aportantes', 'POST')).catch(() => undefined)
    return NextResponse.json({ error: 'No pudimos registrar tus datos.', wa }, { status: 500 })
  }
}
