import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { cursosVisibles, sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { normalizarTelefono, registrar } from '@/lib/academy/servidor'

export async function GET(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  const sp = new URL(request.url).searchParams
  const db = getServiceClient()
  let q = db.from('academy_leads').select('*, academy_cursos(titulo,slug)').order('created_at', { ascending: false }).limit(1000)
  if (sp.get('etapa')) q = q.eq('etapa', sp.get('etapa')!)
  if (sp.get('curso_id')) q = q.eq('curso_id', sp.get('curso_id')!)
  if (sp.get('agente')) q = q.eq('agent_id', sp.get('agente')!)
  if (sp.get('espera') === '1') q = q.eq('lista_espera', true)
  // El asesor solo ve lo suyo; el facilitador, las personas inscritas en sus cursos.
  if (!u.esAdmin && u.rol === 'asesor') q = q.eq('agent_id', u.id)
  if (u.rol === 'facilitador' && !u.esAdmin) {
    const ids = await cursosVisibles(u)
    q = q.in('curso_id', ids === 'todos' || !ids.length ? ['00000000-0000-0000-0000-000000000000'] : ids)
  }
  const { data, error } = await q
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  let leads = data || []
  const buscar = (sp.get('q') || '').toLowerCase().trim()
  if (buscar) leads = leads.filter((l) => `${l.nombre} ${l.telefono} ${l.email || ''} ${l.empresa || ''}`.toLowerCase().includes(buscar))
  // El facilitador ve quién viene, no cómo contactarlo ni sus notas comerciales.
  if (u.rol === 'facilitador' && !u.esAdmin) leads = leads.map((l) => ({ ...l, telefono: '', email: null, notas: null, utm: {} }))
  return NextResponse.json({ leads })
}

// Alta manual (por ejemplo, alguien que llegó por llamada o evento).
export async function POST(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (u.rol === 'facilitador' && !u.esAdmin) return sinAcceso(403)
  const b = await request.json().catch(() => ({}))
  const telefono = normalizarTelefono(String(b.telefono || ''))
  const nombre = String(b.nombre || '').trim()
  if (!nombre || telefono.length < 9) return NextResponse.json({ error: 'Nombre y teléfono válidos son obligatorios' }, { status: 400 })
  const { data, error } = await getServiceClient().from('academy_leads').insert({
    nombre, telefono, email: b.email || null, empresa: b.empresa || null, curso_id: b.curso_id || null, fuente: b.fuente || 'manual',
    agent_id: u.id, consentimiento: false,
  }).select('*').single()
  if (error) return NextResponse.json({ error: error.code === '23505' ? 'Ya existe esa persona en este curso' : error.message }, { status: 409 })
  await registrar(data.id, 'sistema', `Creado a mano por ${u.nombre}`)
  return NextResponse.json({ lead: data })
}

// Borrado en lote (solo administradores): ?ids=a,b,c. Se llevan su historial, diagnósticos, inscripciones y seguimientos.
export async function DELETE(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const ids = (new URL(request.url).searchParams.get('ids') || '').split(',').map((x) => x.trim()).filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 200)
  if (!ids.length) return NextResponse.json({ error: 'Sin personas para borrar' }, { status: 400 })
  const { error } = await getServiceClient().from('academy_leads').delete().in('id', ids)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true, borradas: ids.length })
}
