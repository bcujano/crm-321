// Recursos de los botones de las plantillas: cada botón tiene los suyos (varios, en orden). Listar, guardar (con archivo), borrar, reordenar y probar.
// Solo administradores escriben.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { getServiceClient } from '@/lib/supabase'
import { PIE_PLANTILLAS, PLANTILLAS_INMO } from '@/lib/inmo-plantillas-copy'
import { enviarNativo } from '@/lib/whatsapp-nativo'
import { clienteDe } from '@/lib/cliente-empresa'

export const maxDuration = 60
const SIN_TABLA = (e: { code?: string; message?: string } | null) => !!e && (e.code === '42P01' || /does not exist|schema cache/i.test(e.message || ''))
const TIPOS = ['audio', 'video', 'documento', 'imagen', 'texto']
const MAX = 16 * 1024 * 1024

export async function GET(request: NextRequest) {
  if (!(await verifyAuth(request))) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { data, error } = await getServiceClient().from('recursos_seguimiento').select('*').order('orden', { ascending: true })
  const plantillas = PLANTILLAS_INMO.filter((p) => p.botones.length).map((p) => ({ nombre: p.nombre, etapa: p.etapa, encabezado: p.encabezado, cuerpo: p.cuerpo, ejemplo: p.ejemplo, pie: PIE_PLANTILLAS, botones: p.botones, objetivo: p.objetivo, principio: p.principio }))
  return NextResponse.json({ sin_tabla: SIN_TABLA(error), recursos: data || [], plantillas })
}

export async function POST(request: NextRequest) {
  const a = await verifyAuth(request)
  if (!a) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!a.isAdmin) return NextResponse.json({ error: 'Solo un administrador puede cambiar los recursos.' }, { status: 403 })
  const db = await clienteDe(a)
  const fd = await request.formData().catch(() => null)
  if (!fd) return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 })
  const accion = String(fd.get('accion') || 'guardar')
  const plantilla = String(fd.get('plantilla') || ''), boton = String(fd.get('boton') || '')
  const pl = PLANTILLAS_INMO.find((p) => p.nombre === plantilla)
  const falla = (e: { code?: string; message?: string }) => NextResponse.json({ error: SIN_TABLA(e) || /boton|orden|descripcion/.test(e.message || '') ? 'Falta aplicar la migración 056 en Supabase (sql/056_recursos_por_boton.sql).' : e.message }, { status: 400 })

  if (accion === 'borrar') {
    const { error } = await db.from('recursos_seguimiento').delete().eq('id', String(fd.get('id') || ''))
    return error ? falla(error) : NextResponse.json({ ok: true })
  }
  if (accion === 'mover') {
    // Intercambia el orden con el vecino (arriba o abajo) dentro del mismo botón.
    const { data: r } = await db.from('recursos_seguimiento').select('*').eq('id', String(fd.get('id') || '')).maybeSingle()
    if (!r) return NextResponse.json({ error: 'Recurso no encontrado' }, { status: 404 })
    const { data: lista } = await (r.boton ? db.from('recursos_seguimiento').select('id,orden').eq('plantilla', r.plantilla).eq('boton', r.boton) : db.from('recursos_seguimiento').select('id,orden').eq('plantilla', r.plantilla).is('boton', null)).order('orden', { ascending: true })
    const arr = lista || [], i = arr.findIndex((x) => x.id === r.id), j = fd.get('direccion') === 'arriba' ? i - 1 : i + 1
    if (i < 0 || j < 0 || j >= arr.length) return NextResponse.json({ ok: true })
    // Se reasignan órdenes 0..n-1 con los dos intercambiados (evita choques con el índice único).
    const nuevo = arr.map((x) => x.id); [nuevo[i], nuevo[j]] = [nuevo[j], nuevo[i]]
    for (let k = 0; k < nuevo.length; k++) await db.from('recursos_seguimiento').update({ orden: 1000 + k }).eq('id', nuevo[k])
    for (let k = 0; k < nuevo.length; k++) await db.from('recursos_seguimiento').update({ orden: k }).eq('id', nuevo[k])
    return NextResponse.json({ ok: true })
  }
  if (!pl) return NextResponse.json({ error: 'Plantilla desconocida' }, { status: 400 })
  if (boton && !pl.botones.includes(boton)) return NextResponse.json({ error: 'Ese botón no es de esta plantilla.' }, { status: 400 })

  if (accion === 'probar') {
    // Te manda a TU WhatsApp los recursos del botón, en orden y en nativo. Requiere haber escrito al número del negocio en las últimas 24 h.
    const { data: lista } = await (boton ? db.from('recursos_seguimiento').select('*').eq('plantilla', plantilla).eq('boton', boton) : db.from('recursos_seguimiento').select('*').eq('plantilla', plantilla).is('boton', null)).order('orden', { ascending: true })
    if (!lista?.length) return NextResponse.json({ error: 'Ese botón todavía no tiene recursos.' }, { status: 400 })
    const { data: ag } = await db.from('agents').select('telefono').eq('id', a.agent.id).maybeSingle()
    if (!ag?.telefono) return NextResponse.json({ error: 'Tu usuario no tiene teléfono guardado (agrégalo en tu perfil).' }, { status: 400 })
    for (const rec of lista) {
      const r = await enviarNativo({ telefono: ag.telefono, tipo: rec.tipo, url: rec.url, texto: rec.texto, nombreArchivo: rec.titulo || undefined })
      if (!r.ok) return NextResponse.json({ error: `${r.error}. Si dice que está fuera de la ventana, escríbele primero al número del negocio desde tu WhatsApp y vuelve a probar.` }, { status: 400 })
      await new Promise((x) => setTimeout(x, 1200))
    }
    return NextResponse.json({ ok: true, enviados: lista.length })
  }

  // guardar (nuevo o existente)
  const id = String(fd.get('id') || '')
  const tipo = String(fd.get('tipo') || 'texto')
  if (!TIPOS.includes(tipo)) return NextResponse.json({ error: 'Tipo inválido' }, { status: 400 })
  const texto = String(fd.get('texto') || '').trim().slice(0, 900) || null
  const descripcion = String(fd.get('descripcion') || '').trim().slice(0, 600) || null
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
  const fila = { plantilla, boton: boton || null, tipo, titulo: String(fd.get('titulo') || '').slice(0, 120) || null, url: tipo === 'texto' ? null : url, texto, descripcion, activo: true, created_by: a.agent.id }
  if (id) {
    const { error } = await db.from('recursos_seguimiento').update(fila).eq('id', id)
    return error ? falla(error) : NextResponse.json({ ok: true })
  }
  const { data: ult } = await (boton ? db.from('recursos_seguimiento').select('orden').eq('plantilla', plantilla).eq('boton', boton) : db.from('recursos_seguimiento').select('orden').eq('plantilla', plantilla).is('boton', null)).order('orden', { ascending: false }).limit(1)
  const { error } = await db.from('recursos_seguimiento').insert({ ...fila, orden: (ult?.[0]?.orden ?? -1) + 1 })
  return error ? falla(error) : NextResponse.json({ ok: true })
}
