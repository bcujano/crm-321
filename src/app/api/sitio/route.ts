// Panel del sitio web de la empresa (CRM → Marketing → Sitio web, doc 40). Solo superadmin y admin.
// GET: borrador, lo publicado y lo que falta. POST: guardar el borrador, publicar, descartar cambios o firmar la subida de una foto.
// Lo publicado (`contenido`) solo cambia con «Publicar»: lo que se edita nunca sale al sitio por accidente.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { faltaSql } from '@/lib/pagina/servidor'
import { limpiarContenido, queFalta } from '@/lib/sitio/esquema'
import { paseVistaPrevia } from '@/lib/sitio/pagina'
import { construirMapa } from '@/lib/sitio/mapa'
import { EMPRESA_321 } from '@/lib/empresa-solicitud'

async function soloAdmin(request: NextRequest) {
  const a = await verifyAuth(request)
  if (!a) return { error: NextResponse.json({ error: 'No autorizado' }, { status: 401 }) }
  if (!a.isAdmin) return { error: NextResponse.json({ error: 'Solo un administrador maneja el sitio web' }, { status: 403 }) }
  return { a, db: await clienteDe(a) }
}

const responder = (fila: Record<string, unknown>) => ({
  sitio: fila,
  // Enlace firmado para ver el borrador en el sitio real sin publicarlo (vence en 24 h).
  vista_previa: `/sitio?vp=${paseVistaPrevia(String(fila.empresa_id))}`,
  falta: queFalta(limpiarContenido(fila.borrador)),
  sin_publicar: JSON.stringify(fila.borrador || {}) !== JSON.stringify(fila.contenido || {}),
})

export async function GET(request: NextRequest) {
  const r = await soloAdmin(request)
  if ('error' in r) return r.error
  // Mapa de enlaces: todos los destinos públicos y cómo se conectan, con lo publicado hoy
  if (request.nextUrl.searchParams.get('mapa')) return NextResponse.json(await construirMapa(String(r.a.agent.empresa_id || EMPRESA_321)))
  const { data, error } = await r.db.from('sitio_empresa').select('*').maybeSingle()
  if (error) return NextResponse.json(faltaSql(error) ? { falta_sql: true } : { error: error.message }, { status: faltaSql(error) ? 200 : 500 })
  if (!data) return NextResponse.json({ falta_fila: true })
  return NextResponse.json(responder(data))
}

export async function POST(request: NextRequest) {
  const r = await soloAdmin(request)
  if ('error' in r) return r.error
  const b = await request.json().catch(() => ({}))
  const ahora = new Date().toISOString()

  if (b.accion === 'guardar') {
    const borrador = limpiarContenido(b.borrador)
    const { data, error } = await r.db.from('sitio_empresa').update({ borrador, updated_at: ahora, updated_by: r.a.agent.id }).select('*').maybeSingle()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    if (!data) return NextResponse.json({ error: 'El sitio todavía no existe: falta pegar el SQL 093.' }, { status: 404 })
    return NextResponse.json({ ok: true, ...responder(data) })
  }

  if (b.accion === 'publicar') {
    const { data: actual, error: e1 } = await r.db.from('sitio_empresa').select('borrador').maybeSingle()
    if (e1 || !actual) return NextResponse.json({ error: e1?.message || 'El sitio todavía no existe' }, { status: 500 })
    const contenido = limpiarContenido(actual.borrador)
    const { data, error } = await r.db.from('sitio_empresa').update({ contenido, publicado: true, publicado_at: ahora, updated_at: ahora, updated_by: r.a.agent.id }).select('*').maybeSingle()
    if (error || !data) return NextResponse.json({ error: error?.message || 'No se pudo publicar' }, { status: 500 })
    return NextResponse.json({ ok: true, ...responder(data) })
  }

  if (b.accion === 'descartar') {   // vuelve el borrador a lo publicado
    const { data: actual } = await r.db.from('sitio_empresa').select('contenido').maybeSingle()
    if (!actual) return NextResponse.json({ error: 'El sitio todavía no existe' }, { status: 404 })
    const { data, error } = await r.db.from('sitio_empresa').update({ borrador: actual.contenido, updated_at: ahora, updated_by: r.a.agent.id }).select('*').maybeSingle()
    if (error || !data) return NextResponse.json({ error: error?.message || 'No se pudo descartar' }, { status: 500 })
    return NextResponse.json({ ok: true, ...responder(data) })
  }

  // Fotos: el navegador las sube directo a Storage con una URL firmada que da el servidor (nunca toca las tablas).
  if (b.accion === 'foto_firmar') {
    const mime = String(b.mime || '')
    if (!/^image\/(png|jpe?g|webp|svg\+xml)$/.test(mime)) return NextResponse.json({ error: 'Sube la foto como JPG, PNG, WEBP o SVG.' }, { status: 400 })
    const limpio = String(b.nombre || 'foto').replace(/[^a-zA-Z0-9._-]+/g, '_').slice(-50)
    const path = `sitio/${r.a.agent.empresa_id || 'empresa'}/${Date.now().toString(36)}-${limpio}`
    const { data, error } = await r.db.storage.from('academy-medios').createSignedUploadUrl(path)
    if (error || !data) return NextResponse.json({ error: error?.message || 'No se pudo preparar la subida' }, { status: 500 })
    return NextResponse.json({ path, token: data.token, bucket: 'academy-medios', url: r.db.storage.from('academy-medios').getPublicUrl(path).data.publicUrl })
  }

  return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
}
