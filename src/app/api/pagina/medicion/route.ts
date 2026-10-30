// Medición de la página personal para el panel (Mi página → Medición). Solo superadmin. Visitas por persona (SQL 072) y compras.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { faltaSql, slugPagina } from '@/lib/pagina/servidor'
import { PAGINAS_MEDIDAS } from '@/lib/cargotectura-embudo'

export async function GET(request: NextRequest) {
  const a = await verifyAuth(request)
  if (!a) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (a.agent.role !== 'superadmin') return NextResponse.json({ error: 'Solo el superadmin maneja esta página' }, { status: 403 })
  const db = await clienteDe(a)
  const dias = Math.min(180, Math.max(1, Number(request.nextUrl.searchParams.get('dias')) || 30))
  const desde = new Date(Date.now() - dias * 86400000).toISOString()
  // Por defecto la página personal; ?slug=cargotectura mide la landing de contenedores.
  const pedido = request.nextUrl.searchParams.get('slug') || ''
  const slug = PAGINAS_MEDIDAS.includes(pedido) ? pedido : slugPagina()
  const [s, c] = await Promise.all([
    db.from('pagina_sesiones')
      .select('id,anonimo,visitante_id,visita_n,inicio,ultimo,segundos,pagina,red,utm,referer,pais,region,ciudad,dispositivo,navegador,sistema,idioma,profundidad,secciones,eventos,convirtio, pagina_visitantes(nombre,telefono,califica)')
      .eq('pagina_slug', slug).gte('inicio', desde).order('inicio', { ascending: false }).limit(3000),
    db.from('pagina_compras').select('monto,estado,created_at,visitante_id,codigo').gte('created_at', desde).limit(2000),
  ])
  if (s.error) return NextResponse.json(faltaSql(s.error) ? { falta_sql: true, sesiones: [], compras: [] } : { error: s.error.message }, { status: faltaSql(s.error) ? 200 : 500 })
  return NextResponse.json({ dias, sesiones: s.data || [], compras: c.data || [], pixel: !!(process.env.LANDINGS_PIXEL_ID || process.env.META_PIXEL_ID), capi: !!process.env.META_PAGE_ACCESS_TOKEN })
}
