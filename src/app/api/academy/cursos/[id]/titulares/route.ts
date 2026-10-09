// Resultado de la prueba suave de titulares: cuántas personas se inscribieron viendo cada titular (se anota en su Actividad).
// Las visitas por titular están en el Pixel de Meta (parámetro `titular_variante` de ViewContent y Lead).
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { puedeVerMateriales, sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  const { id } = await params
  if (!u.esAdmin && !(await puedeVerMateriales(u, id))) return sinAcceso(403)
  const db = getServiceClient()
  const { data: leads } = await db.from('academy_leads').select('id').eq('curso_id', id)
  const ids = (leads || []).map((l) => l.id)
  const conteo: Record<number, number> = {}
  if (ids.length) {
    const { data } = await db.from('academy_actividades').select('metadata').eq('type', 'sistema').in('lead_id', ids).not('metadata->>titular_idx', 'is', null)
    for (const a of data || []) { const i = Number((a.metadata as { titular_idx: number }).titular_idx); conteo[i] = (conteo[i] || 0) + 1 }
  }
  return NextResponse.json({ inscritos: conteo })
}
