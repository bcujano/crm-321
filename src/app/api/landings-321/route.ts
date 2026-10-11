// Landings de 321 (administración): lista, fuentes disponibles, alta desde un producto/servicio/propiedad y marca de la empresa.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { verifyAuth } from '@/lib/auth-helpers'
import { listarFuentes } from '@/lib/landings321/fuentes'
import { getMarca321, slugUnico, urlPublica } from '@/lib/landings321/servidor'
import { MARCA_321_VACIA, type Marca321, type TipoLanding } from '@/lib/landings321/tipos'

const SIN_TABLA = (e: { code?: string; message?: string } | null) => !!e && (e.code === '42P01' || /does not exist|schema cache/i.test(e.message || ''))
const txt = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)

export async function GET(request: NextRequest) {
  const a = await verifyAuth(request)
  if (!a) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const db = getServiceClient()
  const { data, error } = await db.from('landings_321').select('id,slug,titulo,tipo,estado,estilo,objetivo,fuente_tabla,fuente_id,publicado_at,updated_at,token_vista_previa').order('updated_at', { ascending: false })
  if (SIN_TABLA(error)) return NextResponse.json({ sin_tabla: true })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const desde = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10)
  const { data: met } = await db.from('landings_321_metricas').select('landing_id,vistas,clics,envios').gte('dia', desde)
  const m: Record<string, { vistas: number; clics: number; envios: number }> = {}
  for (const x of met || []) { const k = x.landing_id as string; (m[k] ||= { vistas: 0, clics: 0, envios: 0 }); m[k].vistas += x.vistas; m[k].clics += x.clics; m[k].envios += x.envios }
  const fuentes = await listarFuentes()
  return NextResponse.json({
    landings: (data || []).map((l) => ({ ...l, url: urlPublica(l.slug), metricas_30d: m[l.id] || { vistas: 0, clics: 0, envios: 0 } })),
    fuentes, marca: await getMarca321(), es_admin: a.isAdmin,
  })
}

export async function POST(request: NextRequest) {
  const a = await verifyAuth(request)
  if (!a) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  const db = getServiceClient()
  if (b.accion === 'marca') {
    if (!a.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
    const m = (b.marca || {}) as Partial<Marca321>
    const valor: Marca321 = {
      ...MARCA_321_VACIA, nombre: txt(m.nombre, 80), whatsapp: txt(m.whatsapp, 20).replace(/\D/g, ''), color_primario: /^#[0-9a-f]{6}$/i.test(m.color_primario || '') ? m.color_primario! : MARCA_321_VACIA.color_primario,
      color_acento: /^#[0-9a-f]{6}$/i.test(m.color_acento || '') ? m.color_acento! : MARCA_321_VACIA.color_acento,
      logo_url: /^https:\/\//.test(m.logo_url || '') ? m.logo_url! : '', logo_blanco_url: /^https:\/\//.test(m.logo_blanco_url || '') ? m.logo_blanco_url! : '',
      correo: txt(m.correo, 120), privacidad_url: /^https:\/\//.test(m.privacidad_url || '') ? m.privacidad_url! : '', terminos_url: /^https:\/\//.test(m.terminos_url || '') ? m.terminos_url! : '',
    }
    if (!valor.nombre || valor.whatsapp.length < 9) return NextResponse.json({ error: 'El nombre y el WhatsApp son obligatorios' }, { status: 400 })
    const { error } = await db.from('academy_config').upsert({ clave: 'marca_321', valor, updated_at: new Date().toISOString() })
    return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true })
  }
  // Alta: desde una fuente (producto, servicio, propiedad) o libre.
  const tipo = (['producto', 'servicio', 'propiedad', 'proyecto'] as const).includes(b.tipo) ? (b.tipo as TipoLanding) : 'servicio'
  const titulo = txt(b.titulo, 120)
  if (titulo.length < 3) return NextResponse.json({ error: 'Falta el nombre de la landing' }, { status: 400 })
  const fila = {
    slug: await slugUnico(b.slug || titulo), tipo, titulo, fuente_tabla: b.fuente_tabla === 'catalogo_321' || b.fuente_tabla === 'properties' ? b.fuente_tabla : null,
    fuente_id: b.fuente_id || null, estilo: 'editorial', objetivo: (['cotizar', 'visita', 'whatsapp'] as const).includes(b.objetivo) ? b.objetivo : tipo === 'propiedad' ? 'visita' : 'cotizar', created_by: a.agent.id,
  }
  const { data, error } = await db.from('landings_321').insert(fila).select('id').single()
  if (SIN_TABLA(error)) return NextResponse.json({ error: 'Falta aplicar la migración 050 en Supabase.' }, { status: 400 })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ id: data.id })
}
