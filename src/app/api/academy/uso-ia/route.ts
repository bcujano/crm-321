// Uso de IA de Academy: cuánto se gastó este mes, en qué acciones, en qué cursos y quién lo pidió. Solo administradores.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { TOPE_MENSUAL_USD } from '@/lib/agente/turno'
import { NOMBRE_ACCION, type AccionIA } from '@/lib/academy/ia'

interface Fila { modulo: string; accion?: string | null; curso_id?: string | null; agent_id?: string | null; costo_usd: number; tokens_entrada: number; tokens_salida: number; created_at: string }

export async function GET(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const db = getServiceClient()
  const inicio = new Date(new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' }).slice(0, 8) + '01T00:00:00-05:00').toISOString()
  const { data } = await db.from('ia_uso').select('*').gte('created_at', inicio).order('created_at', { ascending: false }).limit(5000)
  const todas = (data || []) as Fila[]
  const total_empresa = todas.reduce((t, f) => t + Number(f.costo_usd || 0), 0)
  const aca = todas.filter((f) => String(f.modulo).startsWith('academy'))

  const agrupa = (clave: (f: Fila) => string) => {
    const m = new Map<string, { clave: string; n: number; costo: number; tokens: number }>()
    for (const f of aca) { const k = clave(f); const x = m.get(k) || { clave: k, n: 0, costo: 0, tokens: 0 }; x.n++; x.costo += Number(f.costo_usd || 0); x.tokens += (f.tokens_entrada || 0) + (f.tokens_salida || 0); m.set(k, x) }
    return [...m.values()].sort((a, b) => b.costo - a.costo)
  }
  const accionDe = (f: Fila) => (f.accion as string) || String(f.modulo).replace('academy_', '')
  const porAccion = agrupa(accionDe).map((x) => ({ ...x, nombre: x.clave === 'agente' ? 'Agente de WhatsApp (respuestas)' : NOMBRE_ACCION[x.clave as AccionIA] || x.clave }))

  const ids = [...new Set(aca.map((f) => f.curso_id).filter(Boolean))] as string[]
  const { data: cursos } = ids.length ? await db.from('academy_cursos').select('id,titulo').in('id', ids) : { data: [] as { id: string; titulo: string }[] }
  const titulo = new Map((cursos || []).map((c) => [c.id, c.titulo]))
  const porCurso = agrupa((f) => f.curso_id || 'sin_curso').map((x) => ({ ...x, nombre: x.clave === 'sin_curso' ? 'Sin curso (agente de WhatsApp y otros)' : titulo.get(x.clave) || 'Curso borrado' }))

  const uids = [...new Set(aca.map((f) => f.agent_id).filter(Boolean))] as string[]
  const { data: ags } = uids.length ? await db.from('agents').select('id,nombre').in('id', uids) : { data: [] as { id: string; nombre: string }[] }
  const nombre = new Map((ags || []).map((a) => [a.id, a.nombre]))
  const porUsuario = agrupa((f) => f.agent_id || 'sistema').map((x) => ({ ...x, nombre: x.clave === 'sistema' ? 'El sistema (agente automático)' : nombre.get(x.clave) || 'Usuario' }))

  return NextResponse.json({
    mes_inicio: inicio, total_academy: aca.reduce((t, f) => t + Number(f.costo_usd || 0), 0), total_empresa, tope: TOPE_MENSUAL_USD,
    llamadas: aca.length, por_accion: porAccion, por_curso: porCurso, por_usuario: porUsuario,
    recientes: aca.slice(0, 40).map((f) => ({ fecha: f.created_at, accion: accionDe(f), curso: f.curso_id ? titulo.get(f.curso_id) || null : null, costo: Number(f.costo_usd || 0) })),
  })
}
