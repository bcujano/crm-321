// Recursos de los botones de las plantillas: listar, guardar (con archivo opcional) y quitar. Solo administradores escriben.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { getServiceClient } from '@/lib/supabase'
import { PIE_PLANTILLAS, PLANTILLAS_INMO } from '@/lib/inmo-plantillas-copy'
import { enviarNativo } from '@/lib/whatsapp-nativo'

export const maxDuration = 60
const SIN_TABLA = (e: { code?: string; message?: string } | null) => !!e && (e.code === '42P01' || /does not exist|schema cache/i.test(e.message || ''))
const TIPOS = ['audio', 'video', 'documento', 'imagen', 'texto']
const MAX = 16 * 1024 * 1024

export async function GET(request: NextRequest) {
  if (!(await verifyAuth(request))) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { data, error } = await getServiceClient().from('recursos_seguimiento').select('*')
  const plantillas = PLANTILLAS_INMO.filter((p) => p.botones.length).map((p) => ({ nombre: p.nombre, etapa: p.etapa, encabezado: p.encabezado, cuerpo: p.cuerpo, ejemplo: p.ejemplo, pie: PIE_PLANTILLAS, botones: p.botones }))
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
  if (fd.get('accion') === 'probar') {
    // Te manda el recurso a TU WhatsApp (el del agente que lo pide) con el mismo envío nativo que usa el seguimiento. Requiere que hayas escrito al número del negocio en las últimas 24 h.
    const { data: rec } = await db.from('recursos_seguimiento').select('*').eq('plantilla', plantilla).maybeSingle()
    if (!rec) return NextResponse.json({ error: 'Esa plantilla todavía no tiene recurso.' }, { status: 400 })
    const { data: ag } = await db.from('agents').select('telefono').eq('id', a.agent.id).maybeSingle()
    if (!ag?.telefono) return NextResponse.json({ error: 'Tu usuario no tiene teléfono guardado (agrégalo en tu perfil).' }, { status: 400 })
    const r = await enviarNativo({ telefono: ag.telefono, tipo: rec.tipo, url: rec.url, texto: rec.texto, nombreArchivo: rec.titulo || undefined })
    if (!r.ok) return NextResponse.json({ error: `${r.error}. Si dice que el mensaje está fuera de la ventana, escríbele primero al número del negocio desde tu WhatsApp y vuelve a probar.` }, { status: 400 })
    return NextResponse.json({ ok: true })
  }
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
