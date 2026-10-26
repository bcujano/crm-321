// Radar de referentes: las cuentas de Instagram que se siguen y lo que está pegando en ellas (src/lib/radar.ts). Solo administradores.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { actualizarCuenta, leerCuenta, leerPublicaciones, limpiarUsuario, type Cuenta, type Publicacion } from '@/lib/radar'
import { lecturasRadar } from '@/lib/lecturas-radar'

export const maxDuration = 300

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const db = await clienteDe(auth)
  const { data: cuentas, error } = await db.from('radar_cuentas').select('*').order('created_at', { ascending: true })
  if (error) return NextResponse.json({ falta_sql: /radar_cuentas/.test(error.message), cuentas: [], publicaciones: [], lecturas: [] })
  const activas = (cuentas || []) as Cuenta[]
  const { data: pubs } = activas.length
    ? await db.from('radar_publicaciones').select('*').in('cuenta_id', activas.map((c) => c.id)).order('fecha', { ascending: false }).limit(1500)
    : { data: [] }
  const leidas = leerPublicaciones(activas.filter((c) => c.activa), (pubs || []) as Publicacion[])
  return NextResponse.json({ cuentas: activas, publicaciones: leidas, lecturas: lecturasRadar(activas, leidas) })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const db = await clienteDe(auth)
  const b = await request.json().catch(() => ({}))
  switch (b.accion) {
    case 'agregar': {
      const usuario = limpiarUsuario(String(b.usuario || ''))
      if (!/^[a-z0-9._]{2,30}$/.test(usuario)) return NextResponse.json({ error: 'Escribe el usuario de Instagram (por ejemplo, speedy_devv)' }, { status: 400 })
      try { await leerCuenta(usuario) } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 400 }) }   // antes de guardar: que Meta la deje leer
      const { data: ya } = await db.from('radar_cuentas').select('id').eq('usuario', usuario).maybeSingle()
      if (ya) return NextResponse.json({ error: `@${usuario} ya está en el radar` }, { status: 400 })
      const { data: c, error } = await db.from('radar_cuentas').insert({ usuario, tipo: b.tipo === 'competencia' ? 'competencia' : 'referente', nota: String(b.nota || '').slice(0, 300) || null }).select().single()
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      const r = await actualizarCuenta(db, c)
      return NextResponse.json({ ...r, ok: true })   // la cuenta quedó guardada aunque la primera lectura falle (se reintenta a diario)
    }
    case 'quitar': {
      const { error } = await db.from('radar_cuentas').delete().eq('id', b.id)
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ ok: true })
    }
    case 'actualizar': {
      const { data } = await db.from('radar_cuentas').select('id,usuario').eq('activa', true)
      const res = []
      for (const c of data || []) res.push({ usuario: c.usuario, ...(await actualizarCuenta(db, c)) })   // una cuenta a la vez: Meta limita las consultas
      return NextResponse.json({ ok: true, cuentas: res })
    }
    default:
      return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
  }
}
