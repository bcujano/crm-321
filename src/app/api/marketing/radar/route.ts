// Radar de referentes: las cuentas de Instagram que se siguen y lo que está pegando en ellas (src/lib/radar.ts). Solo administradores.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { actualizarCuenta, leerCuenta, leerPublicaciones, leerTema, limpiarUsuario, type Cuenta, type Publicacion } from '@/lib/radar'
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
  // Marcas de la Biblioteca (las mismas de la marca de agua): el radar estudia por marca; «todas» = viralidad general
  const { data: marcas } = await db.from('estudio_biblioteca').select('nombre').eq('tipo', 'marca')
  const marca = String(request.nextUrl.searchParams.get('marca') || '')
  const deLaMarca = (m?: string | null) => !marca || !m || m === marca
  const cuentasM = activas.filter((c) => deLaMarca(c.marca)), leidasM = leidas.filter((p) => deLaMarca(p.marca))
  return NextResponse.json({ cuentas: activas, publicaciones: leidasM, lecturas: lecturasRadar(cuentasM, leidasM),
    marcas: [...new Set((marcas || []).map((m: { nombre: string }) => m.nombre))] })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const db = await clienteDe(auth)
  const b = await request.json().catch(() => ({}))
  switch (b.accion) {
    case 'agregar': {
      const tipo = ['competencia', 'tema'].includes(b.tipo) ? b.tipo : 'referente'
      const esTema = tipo === 'tema'
      const usuario = esTema ? String(b.usuario || '').trim().replace(/^#/, '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '')
        : limpiarUsuario(String(b.usuario || ''))
      if (esTema ? !/^[a-z0-9_ñ]{2,40}$/.test(usuario) : !/^[a-z0-9._]{2,30}$/.test(usuario))
        return NextResponse.json({ error: esTema ? 'Escribe el tema como un hashtag, sin espacios (por ejemplo, inmobiliariaquito)' : 'Escribe el usuario de Instagram (por ejemplo, speedy_devv)' }, { status: 400 })
      try { await (esTema ? leerTema(usuario) : leerCuenta(usuario)) } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 400 }) }   // antes de guardar: que Meta la deje leer
      const { data: ya } = await db.from('radar_cuentas').select('id').eq('usuario', usuario).eq('tipo', tipo).maybeSingle()
      if (ya) return NextResponse.json({ error: `${esTema ? '#' : '@'}${usuario} ya está en el radar` }, { status: 400 })
      const { data: c, error } = await db.from('radar_cuentas').insert({ usuario, tipo, marca: String(b.marca || '').slice(0, 140) || null,
        nota: String(b.nota || '').slice(0, 300) || null }).select().single()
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
      const { data } = await db.from('radar_cuentas').select('id,usuario,tipo').eq('activa', true)
      const res = []
      for (const c of data || []) res.push({ usuario: c.usuario, ...(await actualizarCuenta(db, c)) })   // una cuenta a la vez: Meta limita las consultas
      return NextResponse.json({ ok: true, cuentas: res })
    }
    default:
      return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
  }
}
