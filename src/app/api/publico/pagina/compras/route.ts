// Las compras del visitante (con el enlace al informe cuando ya está entregado). Requiere el pase del registro.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { limitar } from '@/lib/limite-peticiones'
import { visitanteDelPase } from '@/lib/pagina/acceso'
import { enlaceArchivo } from '@/lib/pagina/compras'
import { leerCatalogo } from '@/lib/pagina/servidor'

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'pagina-compras', 30, 10 * 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  const v = await visitanteDelPase(b.pase)
  if (!v) return NextResponse.json({ compras: [] })
  const { data } = await getServiceClient().from('pagina_compras').select('id,codigo,monto,forma,estado,referencia,archivo,created_at,detalle').eq('visitante_id', v.id).order('created_at', { ascending: false }).limit(20)
  const catalogo = await leerCatalogo(false)
  const compras = await Promise.all((data || []).map(async (c) => {
    const item = catalogo.find((x) => x.codigo === c.codigo)
    return { ...c, archivo: undefined, detalle: undefined, cita: (c.detalle as { cita?: { inicio?: string } } | null)?.cita?.inicio || null, nombre_es: item?.nombre_es || c.codigo, nombre_en: item?.nombre_en || item?.nombre_es || c.codigo, descarga: c.estado === 'entregado' ? await enlaceArchivo(c.archivo) : null }
  }))
  return NextResponse.json({ compras })
}
