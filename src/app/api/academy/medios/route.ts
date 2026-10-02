// Biblioteca multimedia: flyers, anuncios, fotos del speaker, videos, referencias de diseño. Se guarda en el almacenamiento del
// sistema (bucket público de lectura). La subida es DIRECTA del navegador con una dirección firmada: así entran videos grandes
// sin pasar por el servidor (que limita el tamaño de lo que recibe).
import { NextRequest, NextResponse } from 'next/server'
import { randomBytes } from 'crypto'
import { getServiceClient } from '@/lib/supabase'
import { cursosVisibles, sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { USOS_MEDIO } from '@/lib/academy/tipos'

const BUCKET = 'academy-medios'
const MAX_BYTES = 50 * 1024 * 1024 // tope del almacenamiento del plan actual de Supabase
const TIPOS: Record<string, 'imagen' | 'video' | 'documento' | 'audio'> = {
  'image/png': 'imagen', 'image/jpeg': 'imagen', 'image/webp': 'imagen', 'image/gif': 'imagen',
  'video/mp4': 'video', 'video/webm': 'video', 'video/quicktime': 'video',
  'application/pdf': 'documento', 'audio/mpeg': 'audio', 'audio/mp4': 'audio',
}
const UUID = /^[0-9a-f-]{36}$/i
const nombreSeguro = (n: string) => n.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(-80) || 'archivo'

export async function GET(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  const sp = new URL(request.url).searchParams
  const db = getServiceClient()
  let q = db.from('academy_medios').select('*').order('created_at', { ascending: false }).limit(500)
  // Cada archivo tiene un solo dueño: un curso, un facilitador o una organización.
  const curso = sp.get('curso_id'), fac = sp.get('facilitador_id'), org = sp.get('organizacion_id')
  if (curso && UUID.test(curso)) q = q.eq('curso_id', curso)
  else if (fac && UUID.test(fac)) q = q.eq('facilitador_id', fac)
  else if (org && UUID.test(org)) q = q.eq('organizacion_id', org)
  else return NextResponse.json({ medios: [] })
  if (sp.get('uso')) q = q.eq('uso', sp.get('uso')!)
  if (!u.esAdmin && curso) {
    const v = await cursosVisibles(u)
    if (v === 'todos' || !v.length) return NextResponse.json({ medios: [] })
    q = q.in('curso_id', v)
  } else if (!u.esAdmin) return NextResponse.json({ medios: [] })
  const { data, error } = await q
  if (error) return NextResponse.json({ medios: [], error: error.message })
  return NextResponse.json({ medios: data })
}

export async function POST(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const b = await request.json().catch(() => ({}))
  const dueno = ([['curso_id', 'c'], ['facilitador_id', 'f'], ['organizacion_id', 'o']] as const).map(([k, pre]) => (b[k] ? { k, pre, id: String(b[k]) } : null)).find(Boolean)
  if (!dueno || !UUID.test(dueno.id)) return NextResponse.json({ error: 'Falta a quién pertenece el archivo (curso, facilitador u organización).' }, { status: 400 })
  const carpeta = `${dueno.pre}-${dueno.id}`
  const db = getServiceClient()

  if (b.accion === 'firmar') {
    const mime = String(b.mime || '')
    if (!TIPOS[mime]) return NextResponse.json({ error: 'Formato no permitido. Usa PNG, JPG, WEBP, GIF, MP4, WEBM, MOV, PDF o MP3.' }, { status: 400 })
    if (Number(b.bytes) > MAX_BYTES) return NextResponse.json({ error: `El archivo pesa más de ${MAX_BYTES / 1024 / 1024} MB. Comprímelo o súbelo a YouTube y agrega el enlace.` }, { status: 413 })
    const path = `${carpeta}/${Date.now()}-${randomBytes(3).toString('hex')}-${nombreSeguro(String(b.nombre || 'archivo'))}`
    const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(path)
    if (error || !data) return NextResponse.json({ error: error?.message || 'No se pudo preparar la subida (¿se aplicó el SQL 044?)' }, { status: 500 })
    return NextResponse.json({ path, token: data.token, bucket: BUCKET, url_publica: db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl })
  }

  if (b.accion === 'registrar') {
    const uso = USOS_MEDIO.some((x) => x.id === b.uso) ? b.uso : 'otro'
    const etiquetas = (Array.isArray(b.etiquetas) ? b.etiquetas : []).map((x: unknown) => String(x).trim().slice(0, 30)).filter(Boolean).slice(0, 8)
    let fila: Record<string, unknown>
    if (b.path) {
      const path = String(b.path)
      if (!path.startsWith(`${carpeta}/`) || path.includes('..')) return NextResponse.json({ error: 'Ruta inválida' }, { status: 400 })
      const mime = String(b.mime || '')
      fila = { tipo: TIPOS[mime] || 'imagen', storage_path: path, url: db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl, mime, bytes: Number(b.bytes) || null }
    } else {
      // Enlace externo (por ejemplo un video de YouTube o Vimeo)
      const url = String(b.url || '').trim()
      if (!/^https:\/\//.test(url)) return NextResponse.json({ error: 'El enlace debe empezar con https://' }, { status: 400 })
      fila = { tipo: 'video', storage_path: null, url: url.slice(0, 600), mime: null, bytes: null }
    }
    const { data, error } = await db.from('academy_medios').insert({ ...fila, [dueno.k]: dueno.id, uso, nombre: String(b.nombre || 'Archivo').trim().slice(0, 140), etiquetas, created_by: u.id }).select('*').single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ medio: data })
  }
  return NextResponse.json({ error: 'Acción inválida' }, { status: 400 })
}

export async function PATCH(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const b = await request.json().catch(() => ({}))
  if (!b.id || !UUID.test(String(b.id))) return NextResponse.json({ error: 'Falta el archivo' }, { status: 400 })
  const c: Record<string, unknown> = {}
  if (b.nombre !== undefined) c.nombre = String(b.nombre).trim().slice(0, 140) || 'Archivo'
  if (b.uso !== undefined && USOS_MEDIO.some((x) => x.id === b.uso)) c.uso = b.uso
  if (b.etiquetas !== undefined) c.etiquetas = (Array.isArray(b.etiquetas) ? b.etiquetas : []).map((x: unknown) => String(x).trim().slice(0, 30)).filter(Boolean).slice(0, 8)
  const { error } = await getServiceClient().from('academy_medios').update(c).eq('id', b.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}

export async function DELETE(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const id = new URL(request.url).searchParams.get('id')
  if (!id || !UUID.test(id)) return NextResponse.json({ error: 'Falta el archivo' }, { status: 400 })
  const db = getServiceClient()
  const { data: m } = await db.from('academy_medios').select('storage_path').eq('id', id).single()
  if (m?.storage_path) await db.storage.from(BUCKET).remove([m.storage_path])
  await db.from('academy_medios').delete().eq('id', id)
  return NextResponse.json({ ok: true })
}
