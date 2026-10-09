// Inscripción pública desde la landing de un curso. Crea (o actualiza) a la persona en Academy,
// su inscripción —en lista de espera si el cupo está lleno, sin que ella lo note— y programa los mensajes.
import { NextRequest, NextResponse, after } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { cursoPorSlug, normalizarTelefono, precioVigenteDe, proximaFecha, registrar } from '@/lib/academy/servidor'
import { programar, contextoDeInscripcion } from '@/lib/academy/seguimientos'
import { enviarEventoMeta } from '@/lib/academy/capi'

const VENTANA_MS = 10 * 60 * 1000, MAX = 8
const intentos = new Map<string, number[]>()
const t = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max)
const BASE_PUBLICA = process.env.ACADEMY_URL || 'https://academy.321archlab.com'

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'desconocida'
  const ahora = Date.now()
  const recientes = (intentos.get(ip) || []).filter((x) => ahora - x < VENTANA_MS)
  if (recientes.length >= MAX) return NextResponse.json({ error: 'Demasiados intentos. Prueba en unos minutos.' }, { status: 429 })
  intentos.set(ip, [...recientes, ahora])

  const b = await request.json().catch(() => ({}))
  if (b.sitio) return NextResponse.json({ ok: true }) // trampa para bots
  const nombre = t(b.nombre, 120), telefono = normalizarTelefono(t(b.telefono, 24))
  if (!nombre || telefono.length < 9) return NextResponse.json({ error: 'Escribe tu nombre y un WhatsApp válido.' }, { status: 400 })
  if (!b.consentimiento) return NextResponse.json({ error: 'Necesitamos tu autorización para usar tus datos.' }, { status: 400 })

  const c = await cursoPorSlug(t(b.slug, 80), t(b.vp, 40) || null)
  if (!c) return NextResponse.json({ error: 'Este curso no está disponible.' }, { status: 404 })
  const preview = c.curso.estado !== 'publicado' && c.curso.estado !== 'cerrado'
  if (preview) return NextResponse.json({ ok: true, vista_previa: true, lead_id: null, lista_espera: false })

  const db = getServiceClient()
  const utm = Object.fromEntries(Object.entries(b.utm || {}).slice(0, 10).map(([k, v]) => [t(k, 30), t(v, 120)]))
  const email = t(b.email, 120) || null

  const { data: existente } = await db.from('academy_leads').select('*').eq('telefono', telefono).eq('curso_id', c.curso.id).maybeSingle()
  const lleno = c.lleno
  let lead = existente
  const esNuevo = !existente
  if (!lead) {
    // Asigna al primer administrador de Academy (los asesores se reasignan desde el sistema).
    const { data: adm } = await db.from('agents').select('id').eq('active', true).eq('acceso_academy', true).eq('academy_rol', 'admin').order('created_at').limit(1)
    const { data: sup } = adm?.length ? { data: adm } : await db.from('agents').select('id').eq('active', true).eq('role', 'superadmin').order('created_at').limit(1)
    const { data, error } = await db.from('academy_leads').insert({
      nombre, telefono, email, empresa: t(b.empresa, 120) || null, curso_id: c.curso.id, lista_espera: lleno,
      fuente: t(b.fuente, 40) || utm.utm_source || 'landing', utm, fbp: t(b.fbp, 120) || null, fbc: t(b.fbc, 160) || null,
      anuncio_id: utm.utm_content || utm.ad_id || null, consentimiento: true, consentimiento_at: new Date().toISOString(),
      agent_id: sup?.[0]?.id || null,
    }).select('*').single()
    if (error || !data) { console.error('[academy] inscribir', error); return NextResponse.json({ error: 'No se pudo registrar. Inténtalo de nuevo.' }, { status: 500 }) }
    lead = data
    await registrar(lead.id, 'sistema', `Se inscribió desde la landing de «${c.curso.titulo}»${lleno ? ' (lista de espera)' : ''}`, { utm })
    // Prueba suave de titulares: se anota cuál vio la persona (solo si el curso tiene alternativas y el número es válido).
    const alt = [c.curso.landing?.hero_titulo, ...(c.curso.landing?.hero_titulos || [])].map((x) => (x || '').trim()).filter(Boolean)
    const ti = Number(b.titular_idx)
    if (alt.length > 1 && Number.isInteger(ti) && ti >= 0 && ti < alt.length) await registrar(lead.id, 'sistema', `Titular que vio: «${alt[ti].slice(0, 120)}»`, { titular_idx: ti })
  } else {
    await db.from('academy_leads').update({ nombre, email: email || existente!.email, updated_at: new Date().toISOString() }).eq('id', lead.id)
  }

  // Inscripción: una por persona y curso. Si el cupo está lleno queda en lista de espera (solo se ve por dentro).
  const { vigente } = precioVigenteDe(c)
  const { data: insc } = await db.from('academy_inscripciones').upsert({
    lead_id: lead.id, curso_id: c.curso.id, precio_id: vigente?.id || null, monto: vigente?.precio ?? null,
    estado: lleno ? 'lista_espera' : 'pendiente', fecha_id: proximaFecha(c.fechas)?.id || null,
  }, { onConflict: 'lead_id,curso_id', ignoreDuplicates: true }).select('id,estado').maybeSingle()
  let inscripcionId = insc?.id
  if (!inscripcionId) inscripcionId = (await db.from('academy_inscripciones').select('id').eq('lead_id', lead.id).eq('curso_id', c.curso.id).single()).data?.id
  // Datos de facturación (la factura se emite después): se guardan si la persona los dio al pagar.
  const documento = t(b.documento, 20)
  if (documento && inscripcionId) await db.from('academy_inscripciones').update({ facturacion: { nombre, documento, email } }).eq('id', inscripcionId)

  if (esNuevo) {
    after(async () => {
      // En lista de espera no se manda el link de pago: la persona no se entera de que la sala está llena.
      await enviarEventoMeta({ evento: 'Lead', eventId: t(b.evento_id, 60) || `lead-${lead!.id}`, url: `${BASE_PUBLICA}/${c.curso.slug}`, email, telefono, nombre, fbp: lead!.fbp, fbc: lead!.fbc, ip, ua: request.headers.get('user-agent'), contenido: c.curso.titulo, contenidoId: c.curso.slug })
    })
  }

  return NextResponse.json({ ok: true, lead_id: lead.id, inscripcion_id: inscripcionId, lista_espera: false, nuevo: esNuevo })
}
