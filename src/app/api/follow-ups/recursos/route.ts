// Recursos de los botones de las plantillas: listar, guardar (con archivo opcional) y quitar. Solo administradores escriben.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { getServiceClient } from '@/lib/supabase'
import { PLANTILLAS_INMO } from '@/lib/inmo-plantillas-copy'

export const maxDuration = 60
const SIN_TABLA = (e: { code?: string; message?: string } | null) => !!e && (e.code === '42P01' || /does not exist|schema cache/i.test(e.message || ''))
const TIPOS = ['audio', 'video', 'documento', 'imagen', 'texto']
const MAX = 16 * 1024 * 1024

export async function GET(request: NextRequest) {
  if (!(await verifyAuth(request))) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { data, error } = await getServiceClient().from('recursos_seguimiento').select('*')
  const plantillas = PLANTILLAS_INMO.filter((p) => p.botones.length).map((p) => ({ nombre: p.nombre, etapa: p.etapa, encabezado: p.encabezado, botones: p.botones }))
  return NextResponse.json({ sin_tabla: SIN_TABLA(error), recursos: data || [], plantillas })
}

export async function POST(request: NextRequest) {
  const a = await verifyAuth(request)
  if (!a) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!a.isAdmin) return NextResponse.json({ error: 'Solo un administrador puede cambiar los recursos.' }, { status: 403 })
  const db = getServiceClient()
  const fd = await request.formData().catch(() => null)
  if (!fd) return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 })
  const plantilla = String(fd.get('plantilla') || '')
  if (!PLANTILLAS_INMO.some((p) => p.nombre === plantilla)) return NextResponse.json({ error: 'Plantilla desconocida' }, { status: 400 })
  if (fd.get('accion') === 'quitar') { await db.from('recursos_seguimiento').delete().eq('plantilla', plantilla); return NextResponse.json({ ok: true }) }
  const tipo = String(fd.get('tipo') || 'texto')
  if (!TIPOS.includes(tipo)) return NextResponse.json({ error: 'Tipo inválido' }, { status: 400 })
  const texto = String(fd.get('texto') || '').trim().slice(0, 900) || null
  let url = String(fd.get('url_actual') || '') || null
  const file = fd.get('archivo')
  if (file instanceof File && file.size) {
    if (file.size > MAX) return NextResponse.json({ error: 'El archivo pasa de 16 MB (límite de WhatsApp).' }, { status: 400 })
    const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5)
    const ruta = `seguimiento/${plantilla}-${Date.now()}.${ext}`
    const { error } = await db.storage.from('academy-medios').upload(ruta, Buffer.from(await file.arrayBuffer()), { contentType: file.type || 'application/octet-stream', upsert: true })
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    url = db.storage.from('academy-medios').getPublicUrl(ruta).data.publicUrl
  }
  if (tipo !== 'texto' && !url) return NextResponse.json({ error: 'Sube el archivo del recurso.' }, { status: 400 })
  if (tipo === 'texto' && !texto) return NextResponse.json({ error: 'Escribe el mensaje.' }, { status: 400 })
  const { error } = await db.from('recursos_seguimiento').upsert({ plantilla, tipo, titulo: String(fd.get('titulo') || '').slice(0, 120) || null, url: tipo === 'texto' ? null : url, texto, activo: true, created_by: a.agent.id }, { onConflict: 'plantilla' })
  if (error) return NextResponse.json({ error: SIN_TABLA(error) ? 'Falta aplicar la migración 055 en Supabase (sql/055_recursos_seguimiento.sql).' : error.message }, { status: 400 })
  return NextResponse.json({ ok: true })
}
