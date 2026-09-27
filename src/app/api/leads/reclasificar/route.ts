// Reclasifica todos los leads con las reglas vigentes (lib/clasificacion.ts). Solo administradores.
// Guarda en `clasificacion.anterior` el tipo de servicio que tenía cada lead, para poder revertir.
// Se usa una vez al cambiar las reglas; las entradas nuevas ya se clasifican solas.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { getServiceClient } from '@/lib/supabase'
import { clasificarLead } from '@/lib/clasificacion'

export const maxDuration = 120

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const s = getServiceClient()
  const { data: leads, error } = await s.from('leads').select('id,nombre,servicio_detalle,tipo_proyecto,notas,tags,service_type,familia,es_prueba').limit(10000)
  if (error) return NextResponse.json({ error: 'Falta aplicar la migración 040 en Supabase' }, { status: 500 })

  const fecha = new Date().toISOString().slice(0, 10)
  const resumen: Record<string, number> = {}
  let cambiados = 0
  for (const l of leads || []) {
    const c = clasificarLead(l)
    resumen[c.familia] = (resumen[c.familia] || 0) + 1
    if (l.familia === c.familia && l.service_type === c.service_type && (!c.es_prueba || l.es_prueba)) continue
    const { error: e } = await s.from('leads').update({
      familia: c.familia, service_type: c.service_type, ...(c.es_prueba ? { es_prueba: true } : {}),
      clasificacion: { regla: c.regla, anterior: l.service_type, vino_de_anuncio: c.vino_de_anuncio, fecha },
    }).eq('id', l.id)
    if (!e) cambiados++
  }
  return NextResponse.json({ total: leads?.length || 0, cambiados, resumen })
}
