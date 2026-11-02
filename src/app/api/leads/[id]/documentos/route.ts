// Documentos del cliente (docs/47 §5): razón social y RUC, acuerdo, facturas, acta, autorización de uso público, métricas y testimonio.
// El archivo va al bucket PRIVADO «clientes-documentos»: el navegador sube con una URL firmada que da este servidor y abre con
// otra URL firmada de 5 minutos. Nunca hay enlace público ni consulta a tablas desde el navegador.
//  GET                         → documentos del lead y si ya es «caso publicable».
//  POST { accion: 'subida', tipo, nombre }      → ruta + URL firmada para subir el archivo.
//  POST { accion: 'registrar', tipo, titulo, ruta?, nombre_archivo?, tipo_mime?, tamano?, datos }
//  POST { accion: 'abrir', doc }                → URL firmada de 5 minutos.
//  DELETE ?doc=…                                → borra el documento y su archivo.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth, type AuthContext } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { esDeOtraEmpresa } from '@/lib/empresa-sesion'
import { casoPublicable, errorDelDocumento, nombreSeguro, DOCUMENTOS, type DocumentoCliente, type TipoDocumento } from '@/lib/cobros/reglas'

const BUCKET = 'clientes-documentos'
type Cliente = Awaited<ReturnType<typeof clienteDe>>

async function permitido(request: NextRequest, params: Promise<{ id: string }>) {
  const auth = await verifyAuth(request)
  if (!auth) return { error: NextResponse.json({ error: 'No autorizado' }, { status: 401 }) }
  const { id } = await params
  const db = await clienteDe(auth)
  const { data: lead } = await db.from('leads').select('id,agent_id,empresa_id').eq('id', id).maybeSingle()
  if (!lead || esDeOtraEmpresa(auth, lead) || (!auth.isAdmin && lead.agent_id !== auth.agent.id)) return { error: NextResponse.json({ error: 'Acceso denegado' }, { status: 403 }) }
  return { auth: auth as AuthContext, db, id, empresa: String(lead.empresa_id || '321') }
}

async function asegurarBucket(db: Cliente) {
  const { data } = await db.storage.getBucket(BUCKET)
  if (!data) await db.storage.createBucket(BUCKET, { public: false, fileSizeLimit: 52428800 })
}

export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const p = await permitido(request, ctx.params)
  if (p.error) return p.error
  const { data, error } = await p.db.from('cliente_documentos').select('*').eq('lead_id', p.id).order('created_at', { ascending: false })
  if (error) return NextResponse.json({ documentos: [], falta_migracion: /cliente_documentos/.test(error.message || ''), caso: casoPublicable([]) })
  const docs = (data || []) as DocumentoCliente[]
  return NextResponse.json({ documentos: docs, caso: casoPublicable(docs) })
}

export async function POST(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const p = await permitido(request, ctx.params)
  if (p.error) return p.error
  const b = await request.json().catch(() => ({}))
  const tipo = String(b.tipo || '') as TipoDocumento
  try {
    if (b.accion === 'subida') {
      if (!DOCUMENTOS.some((d) => d.tipo === tipo)) return NextResponse.json({ error: 'Tipo de documento desconocido.' }, { status: 400 })
      await asegurarBucket(p.db)
      const ruta = `${p.empresa}/${p.id}/${tipo}/${Date.now().toString(36)}-${nombreSeguro(String(b.nombre || 'archivo'))}`
      const { data, error } = await p.db.storage.from(BUCKET).createSignedUploadUrl(ruta)
      if (error || !data) throw new Error(error?.message || 'Sin URL de subida')
      return NextResponse.json({ ruta, url: data.signedUrl, token: data.token })
    }
    if (b.accion === 'registrar') {
      const ruta = b.ruta ? String(b.ruta) : null
      if (ruta && !ruta.startsWith(`${p.empresa}/${p.id}/`)) return NextResponse.json({ error: 'Ruta no válida.' }, { status: 400 })
      const datos = (b.datos && typeof b.datos === 'object' ? b.datos : {}) as DocumentoCliente['datos']
      const err = errorDelDocumento(tipo, datos, !!ruta)
      if (err) return NextResponse.json({ error: err }, { status: 400 })
      const { data, error } = await p.db.from('cliente_documentos').insert({
        lead_id: p.id, tipo, titulo: String(b.titulo || '').slice(0, 200), ruta, nombre_archivo: b.nombre_archivo ? String(b.nombre_archivo).slice(0, 200) : null,
        tipo_mime: b.tipo_mime ? String(b.tipo_mime).slice(0, 100) : null, tamano: Number(b.tamano) || null, datos, subido_por: p.auth.agent.nombre,
      }).select('*').single()
      if (error) throw error
      // RUC del cliente: se copia a la ficha si estaba vacío (un solo lugar para verlo en el CRM).
      if (tipo === 'razon_social' && datos.ruc) await p.db.from('leads').update({ cedula_ruc: String(datos.ruc).replace(/\D/g, '') }).eq('id', p.id).is('cedula_ruc', null)
      const nombre = DOCUMENTOS.find((d) => d.tipo === tipo)?.nombre
      await p.db.from('lead_activities').insert({ lead_id: p.id, type: 'nota', description: `Documento guardado: ${nombre}${b.titulo ? ` («${String(b.titulo).slice(0, 80)}»)` : ''}, por ${p.auth.agent.nombre}.`, metadata: { documento_id: data.id } }).then(() => undefined, () => undefined)
      return NextResponse.json({ documento: data })
    }
    if (b.accion === 'abrir') {
      const { data: d } = await p.db.from('cliente_documentos').select('ruta').eq('id', String(b.doc || '')).eq('lead_id', p.id).maybeSingle()
      if (!d?.ruta) return NextResponse.json({ error: 'Este documento no tiene archivo.' }, { status: 404 })
      const { data, error } = await p.db.storage.from(BUCKET).createSignedUrl(d.ruta, 300)
      if (error || !data) throw new Error(error?.message || 'Sin URL')
      return NextResponse.json({ url: data.signedUrl })
    }
    return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
  } catch (e) {
    console.error('[documentos] POST', e)
    return NextResponse.json({ error: 'No se pudo guardar el documento.' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const p = await permitido(request, ctx.params)
  if (p.error) return p.error
  const doc = new URL(request.url).searchParams.get('doc') || ''
  const { data: d } = await p.db.from('cliente_documentos').select('id,ruta').eq('id', doc).eq('lead_id', p.id).maybeSingle()
  if (!d) return NextResponse.json({ error: 'Documento no encontrado' }, { status: 404 })
  if (d.ruta) await p.db.storage.from(BUCKET).remove([d.ruta])
  await p.db.from('cliente_documentos').delete().eq('id', d.id)
  return NextResponse.json({ ok: true })
}
