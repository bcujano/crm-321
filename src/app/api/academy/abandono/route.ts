// Abandono del diagnóstico por pregunta, por curso: cuántas personas llegaron a cada pregunta y cuántas lo completaron.
// Solo cuenta lo registrado desde que existe el registro de pasos (las personas anteriores aparecen como «sin registro»).
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { cursosVisibles, sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { WIZARD_BASE } from '@/lib/academy/wizard'
import type { PreguntaWizard } from '@/lib/academy/tipos'

export async function GET(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  const db = getServiceClient()
  const ids = await cursosVisibles(u)
  let qc = db.from('academy_cursos').select('id,titulo,wizard,estado')
  if (ids !== 'todos') qc = qc.in('id', ids.length ? ids : ['00000000-0000-0000-0000-000000000000'])
  const { data: cursos } = await qc
  const salida = []
  for (const c of cursos || []) {
    const { data: leads } = await db.from('academy_leads').select('id').eq('curso_id', c.id)
    const lid = (leads || []).map((l) => l.id)
    if (!lid.length) continue
    const [{ data: pasos }, { data: diag }] = await Promise.all([
      db.from('academy_actividades').select('lead_id,metadata').eq('type', 'sistema').in('lead_id', lid).not('metadata->>paso', 'is', null),
      db.from('academy_diagnosticos').select('lead_id').in('lead_id', lid),
    ])
    const preguntas = (Array.isArray(c.wizard) && c.wizard.length ? c.wizard : WIZARD_BASE) as PreguntaWizard[]
    const llegaron: Record<string, Set<string>> = {}
    for (const p of pasos || []) (llegaron[(p.metadata as { paso: string }).paso] ||= new Set()).add(p.lead_id)
    const completaron = new Set((diag || []).map((d) => d.lead_id)).size
    salida.push({
      curso_id: c.id, titulo: c.titulo, personas: lid.length, completaron,
      preguntas: preguntas.map((p) => ({ id: p.id, texto: p.texto, llegaron: llegaron[p.id]?.size || 0 })),
    })
  }
  return NextResponse.json({ cursos: salida.sort((a, b) => b.personas - a.personas) })
}
