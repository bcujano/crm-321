// Ebooks · Plataformas de venta: estado de la conexión con Hotmart, productos de Hotmart, vínculo con cada publicación y sincronización de ventas. Solo administradores de Academy.
// Las credenciales nunca pasan por aquí: se leen de las variables de entorno del servidor.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { diagnostico, hotmartConfigurado, listarProductos } from '@/lib/ebook/hotmart'
import { detectarYEmparejar, vincularCon } from '@/lib/ebook/hotmart-match'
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
      case 'hotmart_diagnostico': return NextResponse.json({ intentos: await diagnostico() })
      case 'hotmart_productos': {
        if (!hotmartConfigurado()) return NextResponse.json({ error: 'Hotmart no está configurado todavía: faltan las credenciales en Vercel.' }, { status: 400 })
        return NextResponse.json({ productos: await listarProductos() })
      }
      case 'hotmart_detectar': {
        if (!hotmartConfigurado()) return NextResponse.json({ error: 'Hotmart no está configurado todavía.' }, { status: 400 })
        const r = await detectarYEmparejar()
        // Lo que se acaba de emparejar trae sus ventas de una vez (últimos 3 meses).
        let sincronizado = 0
        if (r.emparejados.length) { const v = await leerVinculos(); for (const [id, x] of Object.entries(v)) { try { const m = await sincronizarPublicacion(id, x.product_id, mesesAtras(3)); sincronizado += m.filter((y) => y.estado === 'guardado').length } catch { /* se reintenta en la próxima */ } } }
        return NextResponse.json({ ...r, meses_sincronizados: sincronizado })
      }
      case 'hotmart_confirmar': {
        const prods = await listarProductos()
        const hp = prods.find((x) => x.id === Number(b.product_id))
        if (!hp) return NextResponse.json({ error: 'Ese producto ya no está en tu cuenta de Hotmart.' }, { status: 404 })
        if (b.candidato_tipo !== 'producto' && b.candidato_tipo !== 'libro') return NextResponse.json({ error: 'Falta elegir el ebook.' }, { status: 400 })
        const r = await vincularCon(hp, { tipo: b.candidato_tipo, id: String(b.candidato_id), titulo: String(b.titulo || ''), puntaje: 1 })
        return NextResponse.json({ ok: true, ...r })
      }
      case 'hotmart_vincular': {
        const v = await leerVinculos()
        const dup = b.product_id ? Object.entries(v).find(([id, x]) => x.product_id === Number(b.product_id) && id !== String(b.publicacion_id)) : null
        if (dup) return NextResponse.json({ error: 'Ese producto de Hotmart ya está vinculado a otro ebook: así se evita contar las ventas dos veces.' }, { status: 400 })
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
