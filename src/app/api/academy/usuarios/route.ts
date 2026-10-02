// Usuarios de Academy. Un usuario del sistema puede tener acceso a INMO, a Academy o a los dos.
// Los administradores de Academy crean y gestionan a sus asesores y facilitadores; solo el superadmin
// decide el acceso a INMO y toca a otros superadmins.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'

const ROLES = ['admin', 'asesor', 'facilitador']
const CAMPOS = 'id,nombre,email,role,active,telefono,acceso_inmo,acceso_academy,academy_rol,created_at'

export async function GET(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  const todos = new URL(request.url).searchParams.get('todos') === '1' && u.esAdmin
  const db = getServiceClient()
  let q = db.from('agents').select(CAMPOS).order('created_at')
  if (!todos) q = q.or('acceso_academy.eq.true,role.eq.superadmin')
  const { data, error } = await q
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  // Quien no administra solo necesita nombres (para elegir facilitador o asesor): sin correo ni teléfono.
  const usuarios = u.esAdmin ? data : (data || []).map((a) => ({ id: a.id, nombre: a.nombre, academy_rol: a.academy_rol, role: a.role }))
  return NextResponse.json({ usuarios })
}

export async function POST(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const b = await request.json().catch(() => ({}))
  const email = String(b.email || '').trim().toLowerCase(), nombre = String(b.nombre || '').trim()
  const rol = ROLES.includes(b.rol) ? b.rol : 'asesor'
  const db = getServiceClient()

  // Dar acceso a Academy a alguien que ya existe en el sistema.
  if (b.agent_id) {
    const { data: objetivo } = await db.from('agents').select('role').eq('id', b.agent_id).single()
    if (!objetivo) return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 })
    if (objetivo.role === 'superadmin' && u.role !== 'superadmin') return sinAcceso(403)
    await db.from('agents').update({ acceso_academy: true, academy_rol: rol }).eq('id', b.agent_id)
    return NextResponse.json({ ok: true })
  }

  const password = String(b.password || '')
  if (!email || !nombre || password.length < 8) return NextResponse.json({ error: 'Nombre, correo y una contraseña de al menos 8 caracteres' }, { status: 400 })
  const { data: au, error: ae } = await db.auth.admin.createUser({ email, password, email_confirm: true })
  if (ae || !au.user) return NextResponse.json({ error: ae?.message || 'No se pudo crear el usuario' }, { status: 500 })
  const { data: agent, error } = await db.from('agents').insert({
    auth_user_id: au.user.id, nombre, email, role: 'agent', active: true, telefono: b.telefono || null,
    // Un usuario nuevo creado desde Academy solo entra a Academy; INMO se lo da el superadmin si hace falta.
    acceso_inmo: false, acceso_academy: true, academy_rol: rol,
  }).select(CAMPOS).single()
  if (error || !agent) { await db.auth.admin.deleteUser(au.user.id); return NextResponse.json({ error: error?.message || 'Error al crear el perfil' }, { status: 500 }) }
  return NextResponse.json({ usuario: agent })
}

export async function PATCH(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const b = await request.json().catch(() => ({}))
  if (!b.id) return NextResponse.json({ error: 'Falta el usuario' }, { status: 400 })
  const db = getServiceClient()
  const { data: objetivo } = await db.from('agents').select('role').eq('id', b.id).single()
  if (!objetivo) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
  if (objetivo.role === 'superadmin' && u.role !== 'superadmin') return NextResponse.json({ error: 'Solo un superadmin modifica a otro superadmin' }, { status: 403 })
  const c: Record<string, unknown> = {}
  if (b.acceso_academy !== undefined) c.acceso_academy = !!b.acceso_academy
  if (b.rol !== undefined) { if (!ROLES.includes(b.rol)) return NextResponse.json({ error: 'Rol inválido' }, { status: 400 }); c.academy_rol = b.rol }
  if (b.active !== undefined) c.active = !!b.active
  if (b.nombre !== undefined) c.nombre = String(b.nombre).trim()
  if (b.acceso_inmo !== undefined) {
    if (u.role !== 'superadmin') return NextResponse.json({ error: 'Solo el superadmin decide el acceso a INMO' }, { status: 403 })
    c.acceso_inmo = !!b.acceso_inmo
  }
  const { error } = await db.from('agents').update(c).eq('id', b.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
