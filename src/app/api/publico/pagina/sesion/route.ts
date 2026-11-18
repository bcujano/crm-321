// Medición por visita de la página personal (doc 35 §14, SQL 072). Sin sesión: lo llama el navegador del visitante.
// inicio → crea la fila de la visita (ciudad, red, dispositivo) y devuelve su id. latido → suma tiempo, secciones y eventos.
// Si el visitante trae su pase (ya se registró), todas las visitas de ese navegador quedan con su nombre.
import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'crypto'
import { getServiceClient } from '@/lib/supabase'
import { permitir, ipDe } from '@/lib/limite-peticiones'
import { leerPase } from '@/lib/pagina/acceso'
import { faltaSql, leerPagina, redDe } from '@/lib/pagina/servidor'
import { ciudadDe, conversiones, leerAgente, limpiarEventos } from '@/lib/pagina/medicion'
import { PAGINAS_MEDIDAS } from '@/lib/cargotectura-embudo'

const t = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)
const UUID = /^[0-9a-f-]{36}$/i
const huella = (ip: string) => createHash('sha256').update(`pagina-ip:${process.env.PAGINA_SECRETO || process.env.SUPABASE_SERVICE_ROLE_KEY || ''}:${ip}`).digest('hex').slice(0, 24)

export async function POST(request: NextRequest) {
  const b = await request.json().catch(() => ({}))
  const anonimo = t(b.anonimo, 40)
  if (!/^[a-z0-9-]{8,40}$/i.test(anonimo)) return NextResponse.json({ ok: false })
  const db = getServiceClient()
  const visitante = leerPase(b.pase)

  if (b.accion === 'inicio') {
    if (!permitir(`pag-ses|${ipDe(request)}`, 30, 10 * 60_000)) return NextResponse.json({ ok: false })
    const slug = t(b.slug, 60).toLowerCase()
    // Se mide la página personal publicada y las landings propias de la lista (cargotectura).
    if (!PAGINAS_MEDIDAS.includes(slug)) {
      const { pagina } = await leerPagina(slug)
      if (!pagina?.publicada) return NextResponse.json({ ok: false, motivo: 'no_publicada' })
    }
    const utm = (b.utm && typeof b.utm === 'object' ? b.utm : {}) as Record<string, unknown>
    const limpio = Object.fromEntries(['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'].filter((k) => utm[k]).map((k) => [k, t(utm[k], 120)]))
    const referer = t(b.referer, 300)
    const h = request.headers
    const { count } = await db.from('pagina_sesiones').select('id', { count: 'exact', head: true }).eq('anonimo', anonimo)
    const { data, error } = await db.from('pagina_sesiones').insert({
      pagina_slug: slug, anonimo, visitante_id: visitante, visita_n: (count || 0) + 1,
      pagina: t(b.pagina, 60), red: redDe(String(limpio.utm_source || ''), referer), utm: limpio, referer: referer || null,
      pais: t(h.get('x-vercel-ip-country'), 4) || null, region: t(h.get('x-vercel-ip-country-region'), 10) || null, ciudad: ciudadDe(h.get('x-vercel-ip-city')),
      ...leerAgente(h.get('user-agent') || ''), idioma: t(b.idioma, 5) || null, pantalla: t(b.pantalla, 20) || null, ip_hash: huella(ipDe(request)),
    }).select('id').single()
    // Sin el SQL 072 la página sigue igual. El motivo es un código corto (sin detalles de la base) para poder revisarlo desde afuera.
    if (error) { console.error('[pagina] sesion', error.code, error.message); return NextResponse.json({ ok: false, motivo: faltaSql(error) ? 'sin_tabla' : `error_${error.code || 'x'}` }) }
    if (visitante) await db.rpc('pagina_identificar', { p_anonimo: anonimo, p_visitante: visitante }).then(() => undefined, () => undefined)
    return NextResponse.json({ ok: true, id: data.id })
  }

  if (b.accion === 'latido') {
    const id = t(b.id, 36)
    if (!UUID.test(id)) return NextResponse.json({ ok: false })
    // El navegador manda cada ~20 s, al tocar algo importante y al irse: más de 4 en 10 s por visita no es una persona.
    if (!permitir(`pag-lat|${id}`, 4, 10_000)) return NextResponse.json({ ok: true })
    const eventos = limpiarEventos(b.eventos)
    const secciones = Array.isArray(b.secciones) ? b.secciones.slice(0, 40).map((x: unknown) => t(x, 40)).filter(Boolean) : []
    await db.rpc('pagina_latido', {
      p_id: id, p_segundos: Math.round(Number(b.segundos) || 0), p_profundidad: Math.round(Number(b.profundidad) || 0),
      p_secciones: secciones, p_eventos: eventos, p_convirtio: conversiones(eventos),
    }).then(() => undefined, () => undefined)
    if (visitante) await db.rpc('pagina_identificar', { p_anonimo: anonimo, p_visitante: visitante }).then(() => undefined, () => undefined)
    return NextResponse.json({ ok: true })
  }
  return NextResponse.json({ ok: false })
}
