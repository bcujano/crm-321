// Contacto desde la landing /cargotectura: crea o actualiza el lead (por teléfono), deja en Notas el resumen «Campo: valor» y en
// Actividad lo que armó en la calculadora y de dónde vino (regla G), y avisa a Meta (API de Conversiones) con el mismo event_id
// que el Pixel del navegador. Lista blanca de campos, trampa para bots y límite por IP. Devuelve el enlace de WhatsApp con su mensaje.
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

const t = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'cargotectura-lead', 6, 10 * 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  const mensaje = t(b.mensaje, 1500) || 'Hola, vi su página de cargotectura y quiero cotizar mi proyecto.'
  const wa = `https://wa.me/${whatsappRedes()}?text=${encodeURIComponent(mensaje)}`
  if (b.sitio) return NextResponse.json({ ok: true, wa })

  const nombre = t(b.nombre, 120), telefono = t(b.telefono, 20).replace(/[^\d+]/g, '')
  if (!nombre || telefono.replace(/\D/g, '').length < 7) return NextResponse.json({ error: 'Escribe tu nombre y un WhatsApp válido.' }, { status: 400 })
  if (!b.consentimiento) return NextResponse.json({ error: 'Necesitamos tu autorización para contactarte.' }, { status: 400 })

  const utm = (b.utm && typeof b.utm === 'object' ? b.utm : {}) as Record<string, string>
  const fuenteUtm = t(utm.utm_source, 40).toLowerCase()
  const source = /instagram|\big\b/.test(fuenteUtm) ? 'instagram' : /facebook|\bfb\b|meta/.test(fuenteUtm) ? 'facebook' : 'sitio_web'
  const config = (b.config && typeof b.config === 'object' ? b.config : {}) as Record<string, unknown>
  const precio = Number(config.precio_con_iva) || null
  const notas = [
    ['Origen', `Página de cargotectura · ${t(b.origen, 80) || 'Contacto'}`],
    ['Ciudad del terreno', t(config.ciudad, 80)], ['Uso', t(config.uso, 60)], ['Acabado', t(config.acabado, 20)],
    ['Proyecto', t(config.proyecto, 300)], ['Precio calculado con IVA', precio ? `$${Math.round(precio).toLocaleString('es-EC')}` : ''],
    ['Campaña', t(utm.utm_campaign, 80)],
  ].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n')
  try {
    const db = getServiceClient()
    const { data: adm } = await db.from('agents').select('id').eq('active', true).in('role', ['superadmin', 'admin']).order('created_at', { ascending: true }).limit(1)
    // Llegó desde el privado de un comentario («utm_content = C-YHJZ.IG-7KQ2MX»): su lead de redes recibe este teléfono y sigue siendo el mismo.
    if (extraerRefPersonal(utm.utm_content)) await unirTelefonoDeRedes(telefono, String(utm.utm_content), db).catch(() => null)
    const { lead, isNew } = await upsertLeadByPhone({
      nombre, telefono, email: t(b.email, 120) || null, source, service_type: 'cargotectura',
      servicio_detalle: (t(config.proyecto, 200) || 'Proyecto en contenedor').slice(0, 200),
      presupuesto_estimado: precio, presupuesto_origen: precio ? 'simulador' : null, notas, stage: 'nuevo', temperature: precio ? 'caliente' : 'tibio',
      agent_id: adm?.[0]?.id ?? undefined, anuncio_id: t(utm.utm_content || utm.ad_id, 25) || undefined, pieza_codigo: extraerCodigo(utm.utm_content) ?? undefined, pieza_via: 'enlace',
    })
    await createActivity({
      lead_id: lead.id, type: 'nota',
      description: `${isNew ? 'Nuevo contacto' : 'Volvió a escribir'} desde la página de cargotectura (${t(b.origen, 80) || 'contacto'}). Mensaje: ${mensaje}`,
      metadata: { pagina: 'cargotectura', origen: t(b.origen, 80), utm, config, sesion: t(b.sesion, 36) || null, anonimo: t(b.anonimo, 40) || null },
    }).catch(() => undefined)
    // Un contacto de prueba (nombre con «prueba», «test» o «demo») no se le avisa a Meta: ensuciaría la medición de anuncios.
    if (!(lead as { es_prueba?: boolean }).es_prueba) after(async () => {
      await enviarEventoMeta({
        evento: 'Lead', eventId: t(b.event_id, 80) || `carg-${lead.id}`, url: `${appUrl()}/cargotectura`, email: t(b.email, 120) || null, telefono, nombre,
        fbp: t(b.fbp, 120) || null, fbc: t(b.fbc, 200) || null, ip: ipDe(request), ua: request.headers.get('user-agent'),
        valor: precio || undefined, contenido: t(config.proyecto, 120) || 'Cargotectura', contenidoId: 'cargotectura',
        pixelId: process.env.LANDINGS_PIXEL_ID || process.env.META_PIXEL_ID, categoria: 'cargotectura',
      })
    })
    return NextResponse.json({ ok: true, wa })
  } catch (e) {
    await avisarError(resumirError(e, '/api/publico/cargotectura', 'POST')).catch(() => undefined)
    return NextResponse.json({ error: 'No pudimos registrar tus datos.', wa }, { status: 500 })
  }
}
