// Captura pública de una landing de 321: crea o actualiza el lead (por teléfono), deja la Actividad, cuenta el envío y avisa a Meta (API de Conversiones).
// Lista blanca de campos, trampa para bots y límite por IP. En vista previa (?vp=) NO guarda nada (regla J): sería crear personas reales.
import { extraerCodigo } from '@/lib/marketing/atribucion'
import { NextRequest, NextResponse, after } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { createActivity, upsertLeadByPhone } from '@/lib/leads-service'
import { fichaDe } from '@/lib/landings/fuentes'
import { enlaceWhatsApp, getMarcaLanding, sumarMetrica } from '@/lib/landings/servidor'
import { enviarEventoMeta } from '@/lib/academy/capi'
import type { Landing } from '@/lib/landings/tipos'
import { landingsUrl } from '@/lib/empresa'

const VENTANA_MS = 10 * 60 * 1000, MAX = 6
const intentos = new Map<string, number[]>()
const t = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'desconocida'
  const ahora = Date.now()
  const rec = (intentos.get(ip) || []).filter((x) => ahora - x < VENTANA_MS)
  if (rec.length >= MAX) return NextResponse.json({ error: 'Demasiados intentos. Escríbenos por WhatsApp.' }, { status: 429 })
  intentos.set(ip, [...rec, ahora])

  const b = await request.json().catch(() => ({}))
  if (b.sitio) return NextResponse.json({ ok: true })
  const db = getServiceClient()
  const { data } = await db.from('landings').select('*').eq('slug', t(b.slug, 80)).maybeSingle()
  const l = data as Landing | null
  if (!l) return NextResponse.json({ error: 'Landing no encontrada' }, { status: 404 })
  const esVista = !!b.vp && b.vp === l.token_vista_previa
  if (l.estado !== 'publicado' && !esVista) return NextResponse.json({ error: 'Landing no disponible' }, { status: 404 })
  const marca = await getMarcaLanding()
  const ficha = await fichaDe(l)
  const wa = enlaceWhatsApp(marca, l.slug, l.wa_mensaje, ficha.titulo || l.titulo)
  if (esVista) return NextResponse.json({ ok: true, vista_previa: true, wa })

  const nombre = t(b.nombre, 120), telefono = t(b.telefono, 20).replace(/[^\d+]/g, '')
  if (!nombre || telefono.replace(/\D/g, '').length < 7) return NextResponse.json({ error: 'Escribe tu nombre y un teléfono válido.' }, { status: 400 })
  if (!b.consentimiento) return NextResponse.json({ error: 'Necesitamos tu autorización para contactarte.' }, { status: 400 })

  const utm = (b.utm && typeof b.utm === 'object' ? b.utm : {}) as Record<string, string>
  const fuenteUtm = t(utm.utm_source, 40).toLowerCase()
  const source = /instagram|ig/.test(fuenteUtm) ? 'instagram' : /facebook|fb|meta/.test(fuenteUtm) ? 'facebook' : 'sitio_web'
  const { data: adm } = await db.from('agents').select('id').eq('active', true).in('role', ['superadmin', 'admin']).order('created_at', { ascending: true }).limit(1)
  const campos = [
    ['Landing', ficha.titulo || l.titulo], ['Interés', t(b.interes, 120)], ['Unidad de interés', t(b.tipologia, 80)], ['Forma de pago', t(b.forma_pago, 60)], ['Monto que podría considerar', t(b.monto, 60)], ['Tipo de inversionista', t(b.inversionista, 40)], ['Horario preferido', t(b.horario, 100)], ['Presupuesto', t(b.presupuesto, 40)], ['Plazo', t(b.plazo, 60)], ['Zona', t(b.zona, 80)], ['Mensaje', t(b.mensaje, 400)],
    ['Campaña', t(utm.utm_campaign, 80)],
  ].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n')
  const presupuesto = Number(String(b.presupuesto ?? '').replace(/[^\d.]/g, '')) || null
  try {
    const { lead, isNew } = await upsertLeadByPhone({
      nombre, telefono, email: t(b.email, 120) || null, source, service_type: l.tipo === 'propiedad' || l.angulo === 'vender_unidades' ? 'compra' : 'otro', servicio_detalle: (ficha.titulo || l.titulo).slice(0, 200),
      presupuesto_estimado: presupuesto, presupuesto_origen: presupuesto ? 'declarado' : null, notas: campos, stage: 'nuevo', temperature: 'tibio',
      agent_id: adm?.[0]?.id ?? undefined, anuncio_id: t(utm.utm_content || utm.ad_id, 25) || undefined, pieza_codigo: extraerCodigo(utm.utm_content) ?? undefined, pieza_via: 'enlace',
    })
    await createActivity({ lead_id: lead.id, type: 'nota', description: `${isNew ? 'Nuevo contacto' : 'Volvió a pedir información'} desde la landing «${ficha.titulo || l.titulo}»`, metadata: { landing_id: l.id, slug: l.slug, angulo: l.angulo, titular_idx: Number(b.titular_idx) || 0, utm, objetivo: l.objetivo } }).catch(() => undefined)
    await sumarMetrica(l.id, Number(b.titular_idx) || 0, 'envios')
    after(async () => {
      await enviarEventoMeta({ evento: 'Lead', eventId: t(b.event_id, 80) || `lnd-${lead.id}`, url: `${landingsUrl()}/l/${l.slug}`, email: t(b.email, 120) || null, telefono, nombre, fbp: t(b.fbp, 120) || null, fbc: t(b.fbc, 200) || null, ip, ua: request.headers.get('user-agent'), contenido: ficha.titulo, contenidoId: l.id, pixelId: process.env.LANDINGS_PIXEL_ID || process.env.META_PIXEL_ID, categoria: l.tipo })
    })
    return NextResponse.json({ ok: true, wa })
  } catch (e) {
    console.error('Landing 321 lead:', e)
    return NextResponse.json({ error: 'No pudimos registrar tu solicitud. Escríbenos por WhatsApp.', wa }, { status: 500 })
  }
}
