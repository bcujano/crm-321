// DEMO PÚBLICO: un lead que quiere ver el sistema antes de pagar entra a la empresa de demostración (datos ficticios) sin registrarse.
// Cada visita crea un usuario desechable (correo .invalid; rol admin DE LA DEMO para ver todos los leads de ejemplo) que solo puede LEER (lib/auth-helpers) y que se borra a las 12 horas.
// No gasta llaves de IA ni cuentas de la plataforma: lo que las usa está cerrado para esta empresa.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { randomBytes } from 'crypto'
import { getServiceClient } from '@/lib/supabase'
import { limitar } from '@/lib/limite-peticiones'
import { EMPRESA_DEMO_ID } from '@/lib/suscripciones/reglas'

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'demo-visita', 12, 10 * 60_000)
  if (limite) return limite
  const db = getServiceClient()
  const { data: emp } = await db.from('empresas').select('id').eq('id', EMPRESA_DEMO_ID).maybeSingle()
  if (!emp) return NextResponse.json({ error: 'La demo todavía no está lista. Vuelve en un momento.' }, { status: 503 })

  // Limpieza: visitantes de hace más de 12 horas.
  const corte = new Date(Date.now() - 12 * 3600e3).toISOString()
  const { data: viejos } = await db.from('agents').select('id,auth_user_id').eq('empresa_id', EMPRESA_DEMO_ID).eq('role', 'admin').like('email', 'demo-%@demo.invalid').lt('created_at', corte).limit(50)
  for (const v of viejos || []) {
    await db.from('agents').delete().eq('id', v.id)
    if (v.auth_user_id) await db.auth.admin.deleteUser(v.auth_user_id as string).catch(() => undefined)
  }

  const clave = randomBytes(6).toString('hex')
  const email = `demo-${clave}@demo.invalid`, password = randomBytes(18).toString('base64url')
  const { data: au, error: eAuth } = await db.auth.admin.createUser({ email, password, email_confirm: true })
  if (eAuth || !au.user) return NextResponse.json({ error: 'No se pudo preparar la demo.' }, { status: 500 })
  const { error: eAg } = await db.from('agents').insert({ auth_user_id: au.user.id, nombre: 'Visitante de la demo', email, role: 'admin', active: true, empresa_id: EMPRESA_DEMO_ID, acceso_inmo: true })
  if (eAg) { await db.auth.admin.deleteUser(au.user.id).catch(() => undefined); return NextResponse.json({ error: 'No se pudo preparar la demo.' }, { status: 500 }) }

  const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL || '', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '', { auth: { persistSession: false } })
  const { data: ses, error: eSes } = await anon.auth.signInWithPassword({ email, password })
  if (eSes || !ses.session) return NextResponse.json({ error: 'No se pudo abrir la demo.' }, { status: 500 })
  return NextResponse.json({ access_token: ses.session.access_token, refresh_token: ses.session.refresh_token })
}
