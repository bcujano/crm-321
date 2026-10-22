// Predios revisados o descartados: una marca liviana (no pasa a «Mis predios marcados») para no volver a revisar lo ya visto.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { getServiceClient } from '@/lib/supabase'
import { clienteDe } from '@/lib/cliente-empresa'

const SIN_TABLA = (e: { code?: string; message?: string } | null) => !!e && (e.code === '42P01' || /does not exist|schema cache/i.test(e.message || ''))
const clave = (v: unknown) => String(v ?? '').replace(/\D/g, '').slice(0, 14)

export async function GET(request: NextRequest) {
  if (!(await verifyAuth(request))) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { data, error } = await getServiceClient().from('predios_revision').select('clave_catastral,estado').limit(20000)
  if (SIN_TABLA(error)) return NextResponse.json({ sin_tabla: true, revision: {} })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ revision: Object.fromEntries((data || []).map((r) => [r.clave_catastral, r.estado])) })
}

export async function POST(request: NextRequest) {
  const a = await verifyAuth(request)
  if (!a) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  const db = await clienteDe(a)
  const claves = [...new Set((Array.isArray(b.claves) ? b.claves : [b.clave]).map(clave).filter((c: string) => c.length >= 8))].slice(0, 200) as string[]
  if (!claves.length) return NextResponse.json({ error: 'Clave catastral inválida.' }, { status: 400 })
  const falla = (e: { code?: string; message?: string }) => NextResponse.json({ error: SIN_TABLA(e) ? 'Falta aplicar la migración 054 en Supabase (sql/054_predios_revision.sql).' : e.message }, { status: 400 })
  if (b.accion === 'deshacer') {
    const { error } = await db.from('predios_revision').delete().in('clave_catastral', claves)
    return error ? falla(error) : NextResponse.json({ ok: true })
  }
  if (b.accion === 'revisado' || b.accion === 'descartado') {
    const { error } = await db.from('predios_revision').upsert(claves.map((c) => ({ clave_catastral: c, estado: b.accion, created_by: a.agent.id })), { onConflict: 'clave_catastral' })
    return error ? falla(error) : NextResponse.json({ ok: true })
  }
  return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
}
