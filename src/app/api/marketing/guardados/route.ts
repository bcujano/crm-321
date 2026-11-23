// Guardados de Instagram (Byron, 2026-11-08): recibe lo que el navegador leyó en «Guardado» de una cuenta y lo vuelve referencias y estilos.
// Lo manda scripts/guardados/enviar-guardados.mjs (tarea programada) o un administrador. La lógica vive en lib/marketing/guardados.ts.
//   POST { cuenta: 'soybyroncujano', items: [...], probar?: true }  → con probar no escribe nada (cuenta nuevos y ya vistos)
//   POST { reclasificar: true, cuenta?, tope? }  → vuelve a etiquetar tema y anuncio de los de contenido sin usar
//   GET  → resumen por cuenta (cuántos, de qué tipo, usados y estilos pedidos) y los códigos ya vistos de una cuenta (?codigos=cuenta)
import { igualSeguro } from '@/lib/auth-sistema'
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { autorizadoSistema } from '@/lib/auth-sistema'
import { clienteDeOServicio } from '@/lib/cliente-empresa'
import { procesarGuardados, reclasificarGuardados } from '@/lib/marketing/guardados'

export const maxDuration = 300

async function acceso(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (auth?.isAdmin) return { ok: true, auth }
  // Scripts del equipo: la tarea programada usa la llave de servicio (la misma que ya tiene quien corre los scripts del repo)
  const llave = request.headers.get('x-service-key')
  if (igualSeguro(llave, process.env.SUPABASE_SERVICE_ROLE_KEY)) return { ok: true, auth: null }
  return { ok: await autorizadoSistema(request), auth: null }
}

export async function POST(request: NextRequest) {
  const a = await acceso(request)
  if (!a.ok) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  // { reclasificar: true, cuenta? }: vuelve a etiquetar tema y «anuncio» de los guardados de contenido sin usar (tras cambiar las reglas)
  if (b.reclasificar) {
    try { return NextResponse.json(await reclasificarGuardados(await clienteDeOServicio(a.auth), { cuenta: b.cuenta ? String(b.cuenta) : undefined, tope: Number(b.tope) || undefined })) }
    catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 500 }) }
  }
  const cuenta = String(b.cuenta || '')
  if (!cuenta) return NextResponse.json({ error: 'Falta la cuenta que guardó los posts' }, { status: 400 })
  const db = await clienteDeOServicio(a.auth)
  try {
    const r = await procesarGuardados(db, cuenta, b.items, { actor: a.auth?.agent.id || null, probar: !!b.probar })
    return NextResponse.json(r)
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  const a = await acceso(request)
  if (!a.ok) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const db = await clienteDeOServicio(a.auth)
  const { data } = await db.from('estudio_biblioteca').select('tags,contenido').eq('tipo', 'archivo').contains('tags', ['guardado']).limit(5000)
  const filas = (data || []) as { tags: string[]; contenido: { codigo: string; estilo?: string; guardado?: { por: string; clase: string; tema: string; usado_en?: string } } }[]
  const deCuenta = request.nextUrl.searchParams.get('codigos')
  if (deCuenta) return NextResponse.json({ codigos: filas.filter((f) => f.contenido.guardado?.por === deCuenta.replace(/^@/, '').toLowerCase()).map((f) => f.contenido.codigo) })
  const resumen: Record<string, { total: number; motion_graphics: number; contenido: number; usados: number; estilos_pedidos: number; estilo_repetido: number; temas: Record<string, number> }> = {}
  for (const f of filas) {
    const g = f.contenido.guardado
    if (!g) continue
    const r = resumen[g.por] ||= { total: 0, motion_graphics: 0, contenido: 0, usados: 0, estilos_pedidos: 0, estilo_repetido: 0, temas: {} }
    r.total++
    if (g.clase === 'motion_graphics') r.motion_graphics++; else if (g.clase === 'contenido') r.contenido++
    if (g.usado_en) r.usados++
    if (f.contenido.estilo === 'pedido') r.estilos_pedidos++
    if (f.contenido.estilo === 'repetido') r.estilo_repetido++
    r.temas[g.tema] = (r.temas[g.tema] || 0) + 1
  }
  return NextResponse.json({ resumen })
}
