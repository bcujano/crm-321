// Landings de 321 (administración): lista, fuentes disponibles, alta desde un producto/servicio/propiedad y marca de la empresa.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { listarFuentes } from '@/lib/landings/fuentes'
import { getMarcaLanding, slugUnico, urlPublica } from '@/lib/landings/servidor'
import { directaDeDrive } from '@/lib/landings/url'
import { ejemploDe } from '@/lib/landings/ejemplos'
import { ANGULOS, ANGULO_POR_DEFECTO, MARCA_VACIA, type AnguloLanding, type MarcaLanding, type TipoLanding } from '@/lib/landings/tipos'
import { clienteDe } from '@/lib/cliente-empresa'

const SIN_TABLA = (e: { code?: string; message?: string } | null) => !!e && (e.code === '42P01' || /does not exist|schema cache/i.test(e.message || ''))
const txt = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)

export async function GET(request: NextRequest) {
  const a = await verifyAuth(request)
  if (!a) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const db = await clienteDe(a)
  const { data, error } = await db.from('landings').select('id,slug,titulo,tipo,angulo,estado,estilo,objetivo,fuente_tabla,fuente_id,publicado_at,updated_at,token_vista_previa').order('updated_at', { ascending: false })
  if (SIN_TABLA(error)) return NextResponse.json({ sin_tabla: true })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const desde = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10)
  const { data: met } = await db.from('landings_metricas').select('landing_id,vistas,clics,envios').gte('dia', desde)
  const m: Record<string, { vistas: number; clics: number; envios: number }> = {}
  for (const x of met || []) { const k = x.landing_id as string; (m[k] ||= { vistas: 0, clics: 0, envios: 0 }); m[k].vistas += x.vistas; m[k].clics += x.clics; m[k].envios += x.envios }
  const fuentes = await listarFuentes(db)
  return NextResponse.json({
    landings: (data || []).map((l) => ({ ...l, url: urlPublica(l.slug), metricas_30d: m[l.id] || { vistas: 0, clics: 0, envios: 0 } })),
    fuentes, marca: await getMarcaLanding(), es_admin: a.isAdmin,
  })
}

export async function POST(request: NextRequest) {
  const a = await verifyAuth(request)
  if (!a) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  const db = await clienteDe(a)
  if (b.accion === 'marca') {
    if (!a.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
    const m = (b.marca || {}) as Partial<MarcaLanding>
    const valor: MarcaLanding = {
      ...MARCA_VACIA, nombre: txt(m.nombre, 80), whatsapp: txt(m.whatsapp, 20).replace(/\D/g, ''), color_primario: /^#[0-9a-f]{6}$/i.test(m.color_primario || '') ? m.color_primario! : MARCA_VACIA.color_primario,
      color_acento: /^#[0-9a-f]{6}$/i.test(m.color_acento || '') ? m.color_acento! : MARCA_VACIA.color_acento,
      logo_url: /^https:\/\//.test(directaDeDrive(m.logo_url || '')) ? directaDeDrive(m.logo_url!) : '', logo_blanco_url: /^https:\/\//.test(directaDeDrive(m.logo_blanco_url || '')) ? directaDeDrive(m.logo_blanco_url!) : '',
      correo: txt(m.correo, 120), privacidad_url: /^https:\/\//.test(m.privacidad_url || '') ? m.privacidad_url! : '', terminos_url: /^https:\/\//.test(m.terminos_url || '') ? m.terminos_url! : '',
    }
    if (!valor.nombre || valor.whatsapp.length < 9) return NextResponse.json({ error: 'El nombre y el WhatsApp son obligatorios' }, { status: 400 })
    const { error } = await db.from('academy_config').upsert({ clave: 'marca_landings', valor, updated_at: new Date().toISOString() })
    return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true })
  }
  if (b.accion === 'logo_firmar') {
    if (!a.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
    const mime = String(b.mime || '')
    if (!/^image\/(png|jpe?g|webp|svg\+xml)$/.test(mime)) return NextResponse.json({ error: 'Sube el logo como PNG, JPG, WEBP o SVG.' }, { status: 400 })
    const limpio = String(b.nombre || 'logo').replace(/[^a-zA-Z0-9._-]+/g, '_').slice(-50)
    const path = `landings/marca/${Date.now().toString(36)}-${limpio}`
    const { data, error } = await db.storage.from('academy-medios').createSignedUploadUrl(path)
    if (error || !data) return NextResponse.json({ error: error?.message || 'No se pudo preparar la subida' }, { status: 500 })
    return NextResponse.json({ path, token: data.token, bucket: 'academy-medios', url: db.storage.from('academy-medios').getPublicUrl(path).data.publicUrl })
  }
  // Una landing de ejemplo por ángulo, para ver cómo cambia la página (no se puede publicar mientras tenga datos de ejemplo).
  if (b.accion === 'crear_ejemplo') {
    const ang = (b.angulo in ANGULOS ? b.angulo : 'vender_unidades') as AnguloLanding
    const tipo = ANGULOS[ang].tipos[0]
    const { data, error } = await db.from('landings').insert({ slug: await slugUnico(`ejemplo-${ang}`), tipo, angulo: ang, titulo: `Ejemplo · ${ANGULOS[ang].nombre}`, estilo: 'editorial', objetivo: ANGULOS[ang].objetivo, landing: ejemploDe(ang), ficha_manual: { descripcion: 'Descripción de ejemplo del proyecto. (ejemplo)', categoria: 'Proyecto de ejemplo', ubicacion: 'Cumbayá, Quito (ejemplo)', precio: { valor: 142000, etiqueta: 'Desde $142.000 (ejemplo)' }, fotos: [], specs: [{ etiqueta: 'Entrega', valor: '2028 (ejemplo)' }, { etiqueta: 'Unidades', valor: '48 (ejemplo)' }] }, created_by: a.agent.id }).select('id').single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ id: data.id })
  }
  // Alta: desde una fuente (producto, servicio, propiedad) o libre.
  const tipo = (['producto', 'servicio', 'propiedad', 'proyecto'] as const).includes(b.tipo) ? (b.tipo as TipoLanding) : 'servicio'
  const titulo = txt(b.titulo, 120)
  if (titulo.length < 3) return NextResponse.json({ error: 'Falta el nombre de la landing' }, { status: 400 })
  const angulo = (b.angulo in ANGULOS ? b.angulo : ANGULO_POR_DEFECTO[tipo]) as AnguloLanding
  const fila = {
    slug: await slugUnico(b.slug || titulo), tipo, titulo, angulo, fuente_tabla: b.fuente_tabla === 'catalogo_321' || b.fuente_tabla === 'properties' ? b.fuente_tabla : null,
    fuente_id: b.fuente_id || null, estilo: 'editorial', objetivo: ANGULOS[angulo].objetivo, created_by: a.agent.id,
  }
  const { data, error } = await db.from('landings').insert(fila).select('id').single()
  if (SIN_TABLA(error)) return NextResponse.json({ error: 'Falta aplicar la migración 050 en Supabase.' }, { status: 400 })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ id: data.id })
}
