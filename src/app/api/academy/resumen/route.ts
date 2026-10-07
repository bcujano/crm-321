// Cifras del panel de Academy. Todo son cuentas sobre las tablas de Academy, nada estimado.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { cursosVisibles, sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'

export async function GET(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  const db = getServiceClient()
  const visibles = await cursosVisibles(u)
  const NADA = ['00000000-0000-0000-0000-000000000000']
  const ids = visibles === 'todos' ? null : (visibles.length ? visibles : NADA)
  const soloFacilitador = u.rol === 'facilitador' && !u.esAdmin
  let ql = db.from('academy_leads').select('etapa,temperatura,lista_espera,created_at,fuente,agent_id,curso_id')
  if (ids) ql = ql.in('curso_id', ids)
  if (!u.esAdmin && u.rol === 'asesor') ql = ql.eq('agent_id', u.id)
  let qi = db.from('academy_inscripciones').select('curso_id,estado,monto,forma_pago')
  if (ids) qi = qi.in('curso_id', ids)
  let qc = db.from('academy_cursos').select('id,titulo,estado,cupo')
  if (ids) qc = qc.in('id', ids)
  let qf = db.from('academy_fechas').select('curso_id,inicio').gte('inicio', new Date().toISOString()).order('inicio')
  if (ids) qf = qf.in('curso_id', ids)
  const [rl, { data: insc }, { data: cursos }, { data: fechas }] = await Promise.all([soloFacilitador ? Promise.resolve({ data: [] }) : ql, qi, qc, qf])
  const leads = (rl.data || []) as { etapa: string; temperatura: string; lista_espera: boolean; created_at: string; fuente: string | null }[]
  const L = leads || [], I = insc || []
  const hace7 = Date.now() - 7 * 86400000
  const confirmadas = I.filter((i) => ['pagada', 'asistio'].includes(i.estado))
  const gratis = confirmadas.filter((i) => i.forma_pago === 'gratis') // lugares de cursos gratuitos: ocupan cupo pero no son pagos
  const pagadas = confirmadas.filter((i) => i.forma_pago !== 'gratis')
  const porEtapa: Record<string, number> = {}
  for (const l of L) porEtapa[l.etapa] = (porEtapa[l.etapa] || 0) + 1
  const porFuente: Record<string, number> = {}
  for (const l of L) { const f = l.fuente || 'sin dato'; porFuente[f] = (porFuente[f] || 0) + 1 }
  return NextResponse.json({
    leads: L.length, nuevos_7d: L.filter((l) => new Date(l.created_at).getTime() >= hace7).length,
    calientes: L.filter((l) => l.temperatura === 'caliente' && !['perdido', 'sistema_ia', 'otro_nivel'].includes(l.etapa)).length,
    lista_espera: L.filter((l) => l.lista_espera).length,
    pagados: pagadas.length, gratis: gratis.length, ingresos: pagadas.reduce((t, i) => t + Number(i.monto || 0), 0),
    conversion: L.length ? Math.round((pagadas.length / L.length) * 1000) / 10 : null,
    consultoria: porEtapa.consultoria || 0, sistema_ia: porEtapa.sistema_ia || 0,
    por_etapa: porEtapa, por_fuente: porFuente,
    cursos: (cursos || []).map((c) => ({ ...c, proxima_fecha: (fechas || []).find((f) => f.curso_id === c.id)?.inicio || null, pagados: pagadas.filter((p) => p.curso_id === c.id).length, gratis: gratis.filter((p) => p.curso_id === c.id).length, inscritos: I.filter((p) => p.curso_id === c.id).length })),
  })
}
