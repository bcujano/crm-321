// Foto del comprobante de una transferencia (doc 35 §20). Byron: «el usuario debe enviar captura». El navegador la sube directo a
// Storage con una URL firmada; el pago se confirma solo con el aviso del banco, y la foto queda como respaldo en Mi página → Compras.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { limitar } from '@/lib/limite-peticiones'
import { visitanteDelPase } from '@/lib/pagina/acceso'
import { createActivity } from '@/lib/leads-service'
import { notificar } from '@/lib/notificar'

const BUCKET = 'academy-medios'
const MIME: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' }

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'pagina-comprobante', 10, 10 * 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  const v = await visitanteDelPase(b.pase)
  if (!v) return NextResponse.json({ error: 'Regístrate primero.', registro: true }, { status: 401 })
  const db = getServiceClient()
  const { data: c } = await db.from('pagina_compras').select('id,estado,forma,detalle,monto,referencia').eq('id', String(b.compra || '')).eq('visitante_id', v.id).maybeSingle()
  if (!c || c.forma !== 'transferencia') return NextResponse.json({ error: 'Compra no encontrada' }, { status: 404 })
  const carpeta = `pagina/comprobantes/${c.id}`

  if (b.accion === 'firmar') {
    const ext = MIME[String(b.mime || '')]
    if (!ext) return NextResponse.json({ error: 'Sube una foto (JPG, PNG) o un PDF.' }, { status: 400 })
    const path = `${carpeta}/${Date.now().toString(36)}.${ext}`
    const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(path)
    if (error || !data) return NextResponse.json({ error: 'No se pudo preparar la subida.' }, { status: 500 })
    return NextResponse.json({ path, url: data.signedUrl })
  }
  if (b.accion === 'listo') {
    const path = String(b.path || '')
    if (!path.startsWith(`${carpeta}/`)) return NextResponse.json({ error: 'Archivo inválido' }, { status: 400 })
    const detalle = { ...(c.detalle as object || {}), comprobante: path }
    await db.from('pagina_compras').update({ detalle, ...(c.estado === 'creado' ? { estado: 'por_verificar' } : {}) }).eq('id', c.id)
    if (v.lead_id) await createActivity({ lead_id: v.lead_id, type: 'nota', description: `Subió el comprobante de su transferencia (ref. ${c.referencia}, $${c.monto}).` }).catch(() => undefined)
    await notificar({ nivel: 'info', departamento: 'ventas', titulo: 'Comprobante de transferencia', detalle: `${v.nombre} · $${c.monto} · ref. ${c.referencia}\nSe confirma solo cuando llegue el aviso del banco. Si no llega, revísala en Mi página → Compras.`, enlace: '/marketing/mi-pagina' }).catch(() => undefined)
    return NextResponse.json({ ok: true })
  }
  return NextResponse.json({ error: 'Acción inválida' }, { status: 400 })
}
