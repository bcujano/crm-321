// C2 · Secuencias de seguimiento: listar (con cuánto se usaron), crear y editar. Viven en follow_up_sequences.
// Editar una secuencia cambia los mensajes que se programen de ahí en adelante; lo ya programado no se toca.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { secuencias } from '@/lib/sequences'
import { clienteDe } from '@/lib/cliente-empresa'

const ETAPAS = ['nuevo', 'contactado', 'calificado', 'cotizado', 'videollamada', 'negociacion']

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const s = await clienteDe(auth)
  const [lista, { data: envios }, prueba] = await Promise.all([
    secuencias(s),
    s.from('scheduled_follow_ups').select('sequence_id,status').limit(10000),
    s.from('follow_up_sequences').select('codigo').limit(1),
  ])
  const uso: Record<string, Record<string, number>> = {}
  for (const e of envios || []) {
    const k = e.sequence_id || 'sin_secuencia'
    uso[k] ||= {}
    uso[k][e.status] = (uso[k][e.status] || 0) + 1
  }
  // editable = la tabla ya tiene la columna codigo (SQL 042 aplicado).
  return NextResponse.json({ secuencias: lista, uso, etapas: ETAPAS, editable: !prueba.error })
}

type Cuerpo = { codigo?: string; name?: string; descripcion?: string; color?: string; trigger_stage?: string | null; is_active?: boolean; steps?: { day: number; message: string; plantilla?: string; media_url?: string; media_tipo?: string }[] }

function validar(b: Cuerpo) {
  const pasos = (b.steps || []).map((p) => ({
    day: Math.max(0, Math.round(Number(p.day) || 0)), message: String(p.message || '').trim().slice(0, 600),
    ...(p.plantilla && /^[a-z0-9_]{1,80}$/.test(p.plantilla) ? { plantilla: p.plantilla } : {}),
    ...(p.media_url && /^https:\/\//.test(p.media_url) ? { media_url: String(p.media_url).slice(0, 500), media_tipo: p.media_tipo === 'video' ? 'video' : 'imagen' } : {}),
  }))
    .filter((p) => p.message).sort((a, c) => a.day - c.day)
  if (!String(b.name || '').trim()) return { error: 'Ponle un nombre a la secuencia' }
  if (!pasos.length) return { error: 'La secuencia necesita al menos un paso con mensaje' }
  if (b.trigger_stage && !ETAPAS.includes(b.trigger_stage)) return { error: 'Esa etapa no existe' }
  return { fila: {
    name: String(b.name).trim().slice(0, 80), descripcion: b.descripcion ? String(b.descripcion).slice(0, 200) : null,
    color: /^#[0-9a-f]{6}$/i.test(String(b.color || '')) ? b.color : null,
    trigger_stage: b.trigger_stage || null, is_active: b.is_active !== false, messages: pasos, updated_at: new Date().toISOString(),
  } }
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const b = (await request.json().catch(() => ({}))) as Cuerpo
  const v = validar(b)
  if ('error' in v) return NextResponse.json({ error: v.error }, { status: 400 })
  const base = String(b.name).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40)
  const codigo = `${base || 'secuencia'}_${Date.now().toString(36).slice(-4)}`
  const s = await clienteDe(auth)
  // Una etapa dispara una sola secuencia: si la nueva la toma, la anterior deja de dispararse con ella.
  if (v.fila.trigger_stage && v.fila.is_active) await s.from('follow_up_sequences').update({ trigger_stage: null }).eq('trigger_stage', v.fila.trigger_stage)
  const { data, error } = await s.from('follow_up_sequences').insert({ ...v.fila, codigo }).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ secuencia: data })
}

export async function PATCH(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const b = (await request.json().catch(() => ({}))) as Cuerpo
  if (!b.codigo) return NextResponse.json({ error: 'Falta la secuencia' }, { status: 400 })
  const v = validar(b)
  if ('error' in v) return NextResponse.json({ error: v.error }, { status: 400 })
  const s = await clienteDe(auth)
  if (v.fila.trigger_stage && v.fila.is_active) {
    await s.from('follow_up_sequences').update({ trigger_stage: null }).eq('trigger_stage', v.fila.trigger_stage).neq('codigo', b.codigo)
  }
  const { data, error } = await s.from('follow_up_sequences').update(v.fila).eq('codigo', b.codigo).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ secuencia: data })
}
