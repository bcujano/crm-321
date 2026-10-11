// Ebooks · Plataformas de venta: estado de la conexión con Hotmart, productos de Hotmart, vínculo con cada publicación y sincronización de ventas. Solo administradores de Academy.
// Las credenciales nunca pasan por aquí: se leen de las variables de entorno del servidor.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { hotmartConfigurado, listarProductos } from '@/lib/ebook/hotmart'
import { guardarVinculos, leerVinculos, mesesAtras, sincronizarPublicacion } from '@/lib/ebook/hotmart-sync'

export const maxDuration = 120

export async function GET(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const db = getServiceClient()
  const [pub, prod] = await Promise.all([db.from('ebook_publicaciones').select('id,producto_id,plataforma,url,precio_usd,activo').eq('plataforma', 'hotmart'), db.from('ebook_productos').select('id,titulo')])
  const base = process.env.NEXT_PUBLIC_APP_URL || 'https://crm.321archlab.com'
  return NextResponse.json({
    hotmart: { configurado: hotmartConfigurado(), sandbox: process.env.HOTMART_SANDBOX === '1', hottok: !!process.env.HOTMART_HOTTOK, webhook_url: `${base}/api/webhook/hotmart` },
    publicaciones: (pub.data || []).map((p) => ({ ...p, ebook: (prod.data || []).find((x) => x.id === p.producto_id)?.titulo || 'Ebook' })),
    vinculos: await leerVinculos(),
  })
}

export async function POST(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const b = await request.json().catch(() => ({}))
  try {
    switch (b.accion) {
      case 'hotmart_productos': {
        if (!hotmartConfigurado()) return NextResponse.json({ error: 'Hotmart no está configurado todavía: faltan las credenciales en Vercel.' }, { status: 400 })
        return NextResponse.json({ productos: await listarProductos() })
      }
      case 'hotmart_vincular': {
        const v = await leerVinculos()
        if (b.product_id) v[String(b.publicacion_id)] = { product_id: Number(b.product_id), nombre: String(b.nombre || '').slice(0, 200) }
        else delete v[String(b.publicacion_id)]
        await guardarVinculos(v)
        return NextResponse.json({ ok: true })
      }
      case 'hotmart_sincronizar': {
        if (!hotmartConfigurado()) return NextResponse.json({ error: 'Hotmart no está configurado todavía.' }, { status: 400 })
        const meses = mesesAtras(Math.min(12, Math.max(1, Number(b.meses) || 3)))
        const v = await leerVinculos(), res: Record<string, unknown> = {}
        const ids = b.publicacion_id ? [String(b.publicacion_id)] : Object.keys(v)
        for (const id of ids) if (v[id]) res[id] = await sincronizarPublicacion(id, v[id].product_id, meses)
        if (!Object.keys(res).length) return NextResponse.json({ error: 'No hay publicaciones vinculadas a un producto de Hotmart.' }, { status: 400 })
        return NextResponse.json({ ok: true, resultado: res })
      }
      default: return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
    }
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 502 }) }
}
