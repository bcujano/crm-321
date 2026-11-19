// Radar de referentes: las cuentas de Instagram que se siguen y lo que está pegando en ellas (src/lib/radar.ts). Solo administradores.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { actualizarCuenta, leerCuenta, leerPublicaciones, leerTema, limpiarUsuario, type Cuenta, type Publicacion } from '@/lib/radar'
import { lecturasRadar } from '@/lib/lecturas-radar'
import { cosecharMenciones, nivelAnuncio, pilaresPorMarca, proponer, validarCandidatos, type Pilar } from '@/lib/radar-descubrir'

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
  // Por cuenta y sin mezclar (Byron, 2026-11-02: «no quiero tener mezclada la información y que no se me cruce el contenido»):
  // cada marca ve solo sus referentes, temas, cuentas sugeridas y anuncios. No hay «todas».
  const { data: marcasFilas } = await db.from('estudio_biblioteca').select('nombre').eq('tipo', 'marca')
  const pilares = await pilaresPorMarca(db)
  const marcas = [...new Set(((marcasFilas || []) as { nombre: string }[]).map((m) => m.nombre))].sort((a, b) => (pilares[b]?.length || 0) - (pilares[a]?.length || 0))
  const marca = String(request.nextUrl.searchParams.get('marca') || marcas[0] || '')
  const cuentasM = activas.filter((c) => c.marca === marca)
  const leidasM = leerPublicaciones(cuentasM.filter((c) => c.activa), ((pubs || []) as Publicacion[]).filter((p) => cuentasM.some((c) => c.id === p.cuenta_id)))
  const { data: cand, error: errCand } = await db.from('radar_candidatos').select('*').eq('marca', marca).in('estado', ['sugerida', 'por_validar']).order('puntaje', { ascending: false, nullsFirst: false }).limit(200)
  const { count: descartadas } = await db.from('radar_candidatos').select('id', { count: 'exact', head: true }).eq('marca', marca).in('estado', ['descartada', 'no_sirve', 'no_legible'])
  const { data: ads } = await db.from('radar_anuncios').select('*').eq('marca', marca).order('inicio', { ascending: true }).limit(400)
  const activosPorPagina = new Map<string, number>()
  for (const a of (ads || []) as { page_id: string | null; activo: boolean | null }[]) if (a.activo && a.page_id) activosPorPagina.set(a.page_id, (activosPorPagina.get(a.page_id) || 0) + 1)
  const anuncios = ((ads || []) as { page_id: string | null; inicio: string | null; activo: boolean | null }[]).map((a) => {
    const variantes = a.page_id ? activosPorPagina.get(a.page_id) || 0 : 0
    return { ...a, variantes, ...nivelAnuncio(a, variantes) }
  })
  // Explorador de la Biblioteca: lo pedido desde aquí (cola que resuelve la PC del estudio con su navegador, postpro-321/motor/radar_estudio.py)
  const { data: busquedas } = await db.from('radar_busquedas').select('*').eq('marca', marca).order('created_at', { ascending: false }).limit(40)
  // Cómo le fue a la PC del estudio con la Biblioteca y los guardados (la escribe radar_estudio.py en estudio_estado): aviso si algo se bloqueó
  const { data: pc } = await db.from('estudio_estado').select('clave,valor,updated_at').in('clave', ['biblioteca_anuncios', 'guardados_instagram'])
  const estudio = Object.fromEntries(((pc || []) as { clave: string; valor: Record<string, unknown> | null; updated_at: string }[])
    .map((f) => [f.clave, { estado: String(f.valor?.estado || ''), aviso: (f.valor?.aviso as string) || null, ultima: (f.valor?.ultima_corrida as string) || null }]))
  return NextResponse.json({ marca, marcas, pilares: pilares[marca] || [], cuentas: cuentasM, publicaciones: leidasM, lecturas: lecturasRadar(cuentasM, leidasM),
    candidatos: cand || [], descartadas: descartadas || 0, anuncios, busquedas: busquedas || [], estudio, falta_sql: !!errCand && /radar_candidatos/.test(errCand.message) })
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
      const { data: c, error } = await db.from('radar_cuentas').insert({ usuario, tipo, marca: String(b.marca || '').slice(0, 140) || null, pilar: String(b.pilar || '').slice(0, 40) || null,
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
    case 'guardar_pilares': {   // los pilares de una marca: viven en su ficha (datos, no código)
      const marca = String(b.marca || '')
      const lista = (Array.isArray(b.pilares) ? b.pilares : []).map((x: Partial<Pilar>, i: number) => ({ id: String(x.id || `p${i + 1}`).slice(0, 40),
        nombre: String(x.nombre || '').trim().slice(0, 80), palabras: (Array.isArray(x.palabras) ? x.palabras : []).map((w: unknown) => String(w).trim().toLowerCase()).filter(Boolean).slice(0, 40),
        cruza: (Array.isArray(x.cruza) ? x.cruza : []).map(String).slice(0, 5) })).filter((x: Pilar) => x.nombre && x.palabras.length)
      const { data: m } = await db.from('estudio_biblioteca').select('id,contenido').eq('tipo', 'marca').eq('nombre', marca).maybeSingle()
      if (!m) return NextResponse.json({ error: 'No encuentro esa marca' }, { status: 404 })
      const { error } = await db.from('estudio_biblioteca').update({ contenido: { ...(m.contenido || {}), radar: { ...((m.contenido || {}).radar || {}), pilares: lista } } }).eq('id', m.id)
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ ok: true, pilares: lista })
    }
    case 'proponer': {   // usuarios sueltos (de la web, de un anuncio, a mano): entran a la cola y se validan con Meta
      const usuarios = String(b.usuarios || '').split(/[\s,;]+/).map((u: string) => limpiarUsuario(u)).filter(Boolean)
      const n = await proponer(db, usuarios.map((u: string) => ({ usuario: u, marca: String(b.marca || ''), pilar: b.pilar || null, origen: String(b.origen || 'a mano') })))
      const v = n ? await validarCandidatos(db, Math.min(n, 15)) : { validadas: 0, sugeridas: 0, limitado: false }
      return NextResponse.json({ ok: true, nuevas: n, ...v })
    }
    case 'descubrir': {   // ahora mismo: menciones de los referentes → cola → validar con Meta
      const cosechadas = await cosecharMenciones(db)
      const v = await validarCandidatos(db)
      return NextResponse.json({ ok: true, cosechadas, ...v })
    }
    case 'aceptar_candidato': {   // la sugerida entra al radar de su marca y se leen sus publicaciones
      const { data: c } = await db.from('radar_candidatos').select('*').eq('id', b.id).maybeSingle()
      if (!c) return NextResponse.json({ error: 'Ya no está' }, { status: 404 })
      const { data: nueva, error } = await db.from('radar_cuentas').insert({ usuario: c.usuario, tipo: b.tipo === 'competencia' ? 'competencia' : 'referente', marca: c.marca, pilar: c.pilar,
        origen: 'descubierta', nota: `Descubierta: ${c.origen}` }).select().single()
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      await db.from('radar_candidatos').update({ estado: 'aceptada' }).eq('id', c.id)
      return NextResponse.json({ ...(await actualizarCuenta(db, nueva)), ok: true })
    }
    case 'descartar_candidato': {   // no vuelve a salir nunca para esa marca
      const { error } = await db.from('radar_candidatos').update({ estado: 'descartada', motivo: String(b.motivo || 'Descartada por Byron').slice(0, 200) }).eq('id', b.id)
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ ok: true })
    }
    case 'buscar_anuncios': {   // Explorador: queda en cola y la tarea del Radar la resuelve con el conector oficial de Meta
      const termino = String(b.termino || '').trim().slice(0, 120), pageId = String(b.page_id || '').replace(/\D/g, '').slice(0, 30)
      if (!termino && !pageId) return NextResponse.json({ error: 'Escribe qué buscar (por ejemplo, real estate coaching)' }, { status: 400 })
      const paises = (Array.isArray(b.paises) ? b.paises : ['US']).map((x: unknown) => String(x).toUpperCase()).filter((x: string) => /^[A-Z]{2}$/.test(x)).slice(0, 10)
      const { data: ya } = await db.from('radar_busquedas').select('id').eq('marca', String(b.marca || '')).eq('estado', 'pendiente')
        .eq(pageId ? 'page_id' : 'termino', pageId || termino).maybeSingle()
      if (ya) return NextResponse.json({ ok: true, ya: true })
      const { error } = await db.from('radar_busquedas').insert({ marca: String(b.marca || '').slice(0, 140), termino: termino || null, page_id: pageId || null,
        page_name: String(b.page_name || '').slice(0, 140) || null, paises: paises.length ? paises : ['US'], pedida_por: auth.agent.nombre || auth.agent.email || null })
      if (error) return NextResponse.json({ error: /radar_busquedas/.test(error.message) ? 'Falta pegar el SQL 109 en Supabase' : error.message }, { status: 400 })
      return NextResponse.json({ ok: true })
    }
    case 'cancelar_busqueda': {
      const { error } = await db.from('radar_busquedas').delete().eq('id', b.id).eq('estado', 'pendiente')
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ ok: true })
    }
    default:
      return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
  }
}
