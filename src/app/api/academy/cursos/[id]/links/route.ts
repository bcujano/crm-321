// Verifica cuánto cobra realmente el link fijo de PayPhone de cada etapa (se lee del enlace público, sin credenciales)
// y lo compara con el precio publicado con tarjeta. Solo administradores.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { totalTarjeta } from '@/lib/academy/precios'

async function montoDelLink(url: string): Promise<number | null> {
  try {
    const r = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(8000) })
    const loc = r.headers.get('location'); if (!loc) return null
    const tok = new URL(loc).searchParams.get('token'); if (!tok) return null
    const mid = JSON.parse(JSON.parse(Buffer.from(tok.split('.')[1], 'base64url').toString()).mid)
    const dec = Buffer.from(String(mid.amount), 'base64').toString()
    const m = dec.match(/^010\d{2}(\d{8})/) || dec.match(/^01008(\d{8})/)
    return m ? parseInt(m[1], 10) / 100 : null
  } catch { return null }
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const { id } = await params
  const db = getServiceClient()
  const { data: curso } = await db.from('academy_cursos').select('recargo_tarjeta_pct,contenido').eq('id', id).single()
  const { data: precios } = await db.from('academy_precios').select('id,nombre,precio,link_pago,orden').eq('curso_id', id).eq('activo', true).order('orden')
  const manual = (curso?.contenido as { totales_tarjeta?: Record<string, number> })?.totales_tarjeta || {}
  const filas = await Promise.all((precios || []).map(async (p) => ({
    id: p.id, nombre: p.nombre, entrada: Number(p.precio),
    publicado: manual[p.id] ?? totalTarjeta(Number(p.precio), Number(curso?.recargo_tarjeta_pct) || 0),
    link: p.link_pago ? await montoDelLink(p.link_pago) : null, tiene_link: !!p.link_pago,
  })))
  return NextResponse.json({ filas })
}
