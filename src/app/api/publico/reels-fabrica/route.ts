// Solicitud B2B «Fábrica completa de reels» desde /reels-inmobiliarios (Byron, 2026-12-30): crea o actualiza el lead (línea AiUDA), deja en
// Notas el resumen «Campo: valor» (regla G), lo anota en Actividad y avisa a ventas. No cobra nada: el pago se coordina después.
import { enviarEventoMeta } from '@/lib/academy/capi'
import { pixelReels } from '@/lib/pagina/reels'
import { landingsUrl } from '@/lib/empresa'
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { createActivity, upsertLeadByPhone } from '@/lib/leads-service'
import { EMPRESA_321 } from '@/lib/empresa-solicitud'
import { notificar } from '@/lib/notificar'
import { limitar } from '@/lib/limite-peticiones'
import { avisarError, resumirError } from '@/lib/errores'
import { esMercadoUsa } from '@/lib/pagina/precio-pais'

const t = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'reels-fabrica', 5, 10 * 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  if (b.sitio) return NextResponse.json({ ok: true }) // trampa para bots
  const nombre = t(b.nombre, 120), empresa = t(b.empresa, 120), email = t(b.email, 120)
  const telefono = t(b.telefono, 24).replace(/[^\d+]/g, '')
  if (!nombre || !empresa || telefono.replace(/\D/g, '').length < 9 || !/.+@.+\..+/.test(email)) {
    return NextResponse.json({ error: 'Escribe tu nombre, empresa, WhatsApp y un correo válido.' }, { status: 400 })
  }
  if (!b.consentimiento) return NextResponse.json({ error: 'Necesitamos tu autorización para contactarte.' }, { status: 400 })

  const utm = (b.utm && typeof b.utm === 'object' ? b.utm : {}) as Record<string, string>
  const resumen = ([
    ['Origen', 'Página de reels · Comprar la fábrica (B2B)'], ['Empresa', empresa], ['Cargo', t(b.cargo, 80)], ['Ciudad y país', t(b.ciudad, 100)],
    ['Equipo', t(b.equipo, 40)], ['Reels al mes', t(b.reels, 40)], ['Redes o sitio web', t(b.redes, 200)], ['Cuándo quiere empezar', t(b.cuando, 40)],
    ['Mensaje', t(b.mensaje, 600)], ['Precio mostrado', esMercadoUsa(request.headers) ? 'Estados Unidos / Canadá (USD)' : 'Ecuador y resto (precio final)'],
    ['Idioma', b.idioma === 'en' ? 'Inglés' : 'Español'], ['Campaña', t(utm.utm_campaign, 80)],
  ] as [string, string][]).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n')

  try {
    const db = getServiceClient()
    const { data: adm } = await db.from('agents').select('id').eq('active', true).in('role', ['superadmin', 'admin']).order('created_at', { ascending: true }).limit(1)
    const { lead, isNew } = await upsertLeadByPhone({
      nombre, telefono, email, empresa_id: EMPRESA_321, source: 'sitio_web', service_type: 'crm_ia',
      servicio_detalle: 'AiUDA · Fábrica completa de reels (B2B)', notas: resumen, stage: 'nuevo', temperature: 'caliente',
      agent_id: adm?.[0]?.id ?? undefined, tags: ['aiuda', 'fabrica-reels'],
    })
    await createActivity({ lead_id: lead.id, type: 'nota', description: `${isNew ? 'Nueva solicitud' : 'Volvió a pedir'} la fábrica completa de reels.\n${resumen}` }).catch(() => undefined)
    await notificar({ nivel: 'importante', departamento: 'ventas', titulo: 'Quieren comprar la fábrica de reels', detalle: `${nombre} · ${empresa} · ${telefono}`, enlace: `/leads/${lead.id}` }).catch(() => undefined)
    const envio = await enviarEventoMeta({ evento: 'Lead', eventId: t(b.event_id, 80) || `b2b-${lead.id}`, url: `${landingsUrl()}/reels-inmobiliarios`, nombre, telefono, email,
      fbp: t(b.fbp, 120) || null, fbc: t(b.fbc, 250) || null, ip: (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || null, ua: request.headers.get('user-agent'),
      contenido: 'Fábrica de reels B2B', contenidoId: 'FABRICA_REELS_B2B', categoria: 'reels', pixelId: pixelReels() })
    if (!envio.ok) console.error('[meta] Lead B2B', envio.error)
    return NextResponse.json({ ok: true })
  } catch (e) {
    await avisarError(resumirError(e, '/api/publico/reels-fabrica', 'POST')).catch(() => undefined)
    return NextResponse.json({ error: 'No pudimos guardar tus datos. Escríbenos por WhatsApp.' }, { status: 500 })
  }
}
