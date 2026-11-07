// Reclasifica todos los leads con las reglas vigentes (lib/clasificacion.ts). Solo administradores.
// Guarda en `clasificacion.anterior` el tipo de servicio que tenía cada lead, para poder revertir.
// Se usa una vez al cambiar las reglas; las entradas nuevas ya se clasifican solas.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clasificarLead, conservarLinea, SERVICIO_DE_FAMILIA } from '@/lib/clasificacion'
import { clienteDe } from '@/lib/cliente-empresa'

export const maxDuration = 120

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const s = await clienteDe(auth)
  const { data: leads, error } = await s.from('leads').select('id,nombre,servicio_detalle,tipo_proyecto,notas,tags,service_type,familia,es_prueba').limit(10000)
  if (error) return NextResponse.json({ error: 'Falta aplicar la migración 040 en Supabase' }, { status: 500 })

  // Desde el 2026-09-27 la conversación vive en Actividad, no en las notas: se suma aquí para que la
  // clasificación siga viendo lo que escribió el cliente. Una sola consulta para todos los leads.
  // Supabase entrega como máximo 1.000 filas por consulta: se lee por páginas.
  const acts: { lead_id: string; description: string | null }[] = []
  for (let desde = 0; desde < 50000; desde += 1000) {
    const { data: pag } = await s.from('lead_activities').select('lead_id,description').in('type', ['mensaje', 'nota']).range(desde, desde + 999)
    acts.push(...(pag || []))
    if (!pag || pag.length < 1000) break
  }
  const conversacion: Record<string, string> = {}
  for (const a of acts) {
    const t = String(a.description || '').replace(/^WhatsApp:\s*/, 'Cliente: ')
    conversacion[a.lead_id] = (conversacion[a.lead_id] || '') + '\n' + t
  }

  // Escritura EN LOTE: los leads con el mismo resultado se actualizan en una sola consulta. La primera
  // versión escribía fila por fila (203 escrituras) y contribuyó a agotar el presupuesto de disco de la
  // base el 2026-09-27.
  const fecha = new Date().toISOString().slice(0, 10)
  const resumen: Record<string, number> = {}
  const grupos = new Map<string, { cambios: Record<string, unknown>; ids: string[] }>()
  for (const l of leads || []) {
    const c = clasificarLead({ ...l, notas: [l.notas, conversacion[l.id]].filter(Boolean).join('\n') })
    // Nunca se cambia de línea (AiUDA ↔ 321) en lote: eso lo decide una persona.
    const fam = conservarLinea(l.familia, c.familia)
    if (fam !== c.familia) Object.assign(c, { familia: fam, service_type: SERVICIO_DE_FAMILIA[fam] })
    resumen[c.familia] = (resumen[c.familia] || 0) + 1
    if (l.familia === c.familia && l.service_type === c.service_type && (!c.es_prueba || l.es_prueba)) continue
    const cambios = {
      familia: c.familia, service_type: c.service_type, ...(c.es_prueba ? { es_prueba: true } : {}),
      clasificacion: { regla: c.regla, anterior: l.service_type, vino_de_anuncio: c.vino_de_anuncio, fecha },
    }
    const k = JSON.stringify(cambios)
    if (!grupos.has(k)) grupos.set(k, { cambios, ids: [] })
    grupos.get(k)!.ids.push(l.id)
  }
  let cambiados = 0
  for (const { cambios, ids } of grupos.values()) {
    const { error: e } = await s.from('leads').update(cambios).in('id', ids)
    if (!e) cambiados += ids.length
  }
  return NextResponse.json({ total: leads?.length || 0, cambiados, consultas: grupos.size, resumen })
}
