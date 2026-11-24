// Regalos de los ebooks (público): el lector llega desde el botón o el QR del PDF. GET entrega el regalo (sin las instrucciones internas de un agente);
// POST registra a la persona (nombre + WhatsApp + autorización) como lead de Academy y deja constancia de qué regalo abrió.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { normalizarTelefono, registrar } from '@/lib/academy/servidor'
import type { LibroFila, Regalo } from '@/lib/ebook/estudio/tipos'
import { cargarRegalo } from '@/lib/ebook/estudio/regalos-servidor'
import { enlacePropio } from '@/lib/enlace-propio'

const t = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)
const intentos = new Map<string, number[]>()
const limitar = (clave: string, max: number, ventanaMs: number) => {
  const ahora = Date.now(), r = (intentos.get(clave) || []).filter((x) => ahora - x < ventanaMs)
  if (r.length >= max) return false
  intentos.set(clave, [...r, ahora]); return true
}
const ID = /^[0-9a-f-]{36}$/i

/** Lo que se muestra al público: de un agente solo su nombre, saludo y sugerencias (las instrucciones nunca salen del servidor). */
const publico = (r: Regalo) => ({ ...r, ...(r.url ? { url: enlacePropio(r.url) } : {}), agente: r.agente ? { nombre: r.agente.nombre, saludo: r.agente.saludo, sugerencias: r.agente.sugerencias, instrucciones: '' } : undefined })

export async function GET(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'x'
  if (!limitar(`g-${ip}`, 60, 10 * 60 * 1000)) return NextResponse.json({ error: 'Demasiadas consultas. Prueba en unos minutos.' }, { status: 429 })
  const sp = new URL(request.url).searchParams
  const libroId = t(sp.get('libro'), 40), regaloId = t(sp.get('regalo'), 40)
  if (regaloId) {
    const c = await cargarRegalo(libroId, regaloId)
    if (!c) return NextResponse.json({ error: 'Este regalo no está disponible.' }, { status: 404 })
    // Mini-app: el HTML se lee aquí (solo de nuestro almacenamiento) y se entrega para mostrarlo en un marco aislado, sin red.
    let html: string | undefined
    if (c.regalo.tipo === 'html' && c.regalo.html_url && c.regalo.html_url.startsWith(String(process.env.NEXT_PUBLIC_SUPABASE_URL))) {
      try { const r = await fetch(c.regalo.html_url, { signal: AbortSignal.timeout(10000) }); if (r.ok) html = (await r.text()).slice(0, 600_000) } catch { /* sin mini-app */ }
    }
    return NextResponse.json({ libro: { titulo: c.libro.titulo, autor: c.libro.brief?.autor_nombre || '' }, regalo: { ...publico(c.regalo), html } })
  }
  // Sin regalo: la lista de regalos del libro (la «Zona de regalos»).
  if (!ID.test(libroId)) return NextResponse.json({ error: 'Libro no encontrado.' }, { status: 404 })
  const { data } = await getServiceClient().from('ebook_libros').select('id,titulo,brief,extras').eq('id', libroId).maybeSingle()
  const regalos = ((data?.extras as LibroFila['extras'] | undefined)?.pro?.regalos || []).map(publico)
  if (!data || !regalos.length) return NextResponse.json({ error: 'Este libro no tiene regalos.' }, { status: 404 })
  return NextResponse.json({ libro: { titulo: data.titulo, autor: data.brief?.autor_nombre || '' }, regalos })
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'x'
  if (!limitar(`p-${ip}`, 8, 10 * 60 * 1000)) return NextResponse.json({ error: 'Demasiados intentos. Prueba en unos minutos.' }, { status: 429 })
  const b = await request.json().catch(() => ({}))
  if (b.sitio) return NextResponse.json({ ok: true }) // trampa para bots
  const nombre = t(b.nombre, 120), telefono = normalizarTelefono(t(b.telefono, 24))
  if (!nombre || telefono.length < 9) return NextResponse.json({ error: 'Escribe tu nombre y un WhatsApp válido.' }, { status: 400 })
  if (!b.consentimiento) return NextResponse.json({ error: 'Necesitamos tu autorización para usar tus datos.' }, { status: 400 })
  const libroId = t(b.libro, 40)
  if (!ID.test(libroId)) return NextResponse.json({ error: 'Libro no encontrado.' }, { status: 404 })
  const db = getServiceClient()
  const { data: libro } = await db.from('ebook_libros').select('id,titulo,brief,extras').eq('id', libroId).maybeSingle()
  if (!libro) return NextResponse.json({ error: 'Libro no encontrado.' }, { status: 404 })
  const cursoId = (libro.brief as { curso_id?: string | null })?.curso_id || null
  const regaloId = t(b.regalo, 40)
  const regalo = ((libro.extras as LibroFila['extras'] | null)?.pro?.regalos || []).find((r) => r.id === regaloId) || null
  // Qué pidió, legible en la ficha y en el Pipeline: la palabra de la oferta que entrega este libro (Líneas y ofertas) y la del regalo.
  const { data: oferta } = await db.from('marketing_recursos').select('palabra').eq('entregable_id', `ebook:${libro.id}`).neq('estado', 'archivado').limit(1).maybeSingle()
  const nombreLibro = oferta?.palabra || t(libro.titulo, 60)
  const etiquetaRegalo = regalo ? (regalo.palabra || regalo.titulo) : null
  const lineaRegalo = regalo ? `Regalo: ${regalo.palabra ? `${regalo.palabra} · ` : ''}${regalo.titulo}` : 'Regalo: zona de regalos del libro'
  // Una persona por teléfono (y curso, si el libro acompaña a uno).
  const q = db.from('academy_leads').select('id,notas').eq('telefono', telefono)
  const { data: existente } = await (cursoId ? q.eq('curso_id', cursoId) : q.is('curso_id', null)).maybeSingle()
  let leadId = existente?.id as string | undefined
  if (!leadId) {
    const { data: adm } = await db.from('agents').select('id').eq('active', true).eq('acceso_academy', true).eq('academy_rol', 'admin').order('created_at').limit(1)
    const fila = {
      nombre, telefono, email: t(b.email, 120) || null, curso_id: cursoId, fuente: 'ebook-regalo',
      utm: { utm_source: 'ebook', utm_medium: 'regalo', utm_campaign: nombreLibro, ...(etiquetaRegalo ? { utm_content: etiquetaRegalo } : {}) },
      notas: `Origen: Ebook ${oferta?.palabra ? `${oferta.palabra} · ` : ''}«${libro.titulo}»\n${lineaRegalo}`,
      consentimiento: true, consentimiento_at: new Date().toISOString(), agent_id: adm?.[0]?.id || null,
    }
    // Sin curso, entra en «Nuevo» (no se inscribió en nada). Si la base todavía no tiene esa etapa (sql/117 sin pegar), entra en «Inscrito».
    let r = await db.from('academy_leads').insert({ ...fila, etapa: cursoId ? 'inscrito' : 'nuevo' }).select('id').single()
    if (r.error?.code === '23514') r = await db.from('academy_leads').insert({ ...fila, etapa: 'inscrito' }).select('id').single()
    if (r.error || !r.data) { console.error('[regalo] lead', r.error); return NextResponse.json({ error: 'No se pudo registrar. Inténtalo de nuevo.' }, { status: 500 }) }
    leadId = r.data.id
  } else if (!(existente?.notas || '').includes(lineaRegalo)) {
    // Ya era lead: se suma el regalo nuevo a su ficha (una línea por regalo, sin repetir).
    await db.from('academy_leads').update({ notas: `${existente?.notas ? `${existente.notas}\n` : ''}${lineaRegalo}`, updated_at: new Date().toISOString() }).eq('id', leadId)
  }
  await registrar(leadId!, 'sistema', `Abrió ${regalo ? `el regalo «${regalo.titulo}»${regalo.palabra ? ` (${regalo.palabra})` : ''}` : 'la zona de regalos'} del ebook «${libro.titulo}»`, { ebook: libro.id, regalo: regaloId || null, palabra: regalo?.palabra || null })
  return NextResponse.json({ ok: true, lead_id: leadId })
}
