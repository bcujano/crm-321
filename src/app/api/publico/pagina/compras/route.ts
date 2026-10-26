// Las compras del visitante (con el enlace al informe cuando ya está entregado). Requiere el pase del registro.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { limitar } from '@/lib/limite-peticiones'
import { visitanteDelPase } from '@/lib/pagina/acceso'
import { enlaceArchivo } from '@/lib/pagina/compras'

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'pagina-compras', 30, 10 * 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  const v = await visitanteDelPase(b.pase)
  if (!v) return NextResponse.json({ compras: [] })
  const { data } = await getServiceClient().from('pagina_compras').select('id,codigo,monto,forma,estado,referencia,archivo,created_at').eq('visitante_id', v.id).order('created_at', { ascending: false }).limit(20)
  const compras = await Promise.all((data || []).map(async (c) => ({ ...c, archivo: undefined, descarga: c.estado === 'entregado' ? await enlaceArchivo(c.archivo) : null })))
  return NextResponse.json({ compras })
}
