// «Mis llaves de IA» de la empresa: conectar, ver (solo los últimos 4) y quitar las llaves de OpenAI, Anthropic, Google, ElevenLabs, Groq o xAI.
// Solo administración de la empresa. Una empresa cliente usa SOLO sus llaves; las de la plataforma son de 321 (lib/ia-llaves.ts).
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { borrarLlave, esPlataforma, guardarLlave, listarLlaves, PROVEEDORES, type ProveedorLlave } from '@/lib/ia-llaves'
import { limitar } from '@/lib/limite-peticiones'

const esProveedor = (v: unknown): v is ProveedorLlave => PROVEEDORES.some((p) => p.id === v)

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const empresaId = auth.agent.empresa_id
  const plataforma = esPlataforma(empresaId)
  return NextResponse.json({
    proveedores: PROVEEDORES,
    propias: empresaId && !plataforma ? await listarLlaves(empresaId).catch(() => []) : [],
    plataforma,
    puedeGuardar: !!process.env.LLAVES_IA_SECRETO,
  })
}

export async function PUT(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Solo el administrador de la empresa puede conectar llaves.' }, { status: 403 })
  const empresaId = auth.agent.empresa_id
  if (!empresaId || esPlataforma(empresaId)) return NextResponse.json({ error: 'Esta cuenta usa las llaves del servidor.' }, { status: 400 })
  const limite = limitar(request, `ia-llaves-${empresaId}`, 20, 10 * 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  if (!esProveedor(b.proveedor)) return NextResponse.json({ error: 'Elige un proveedor.' }, { status: 400 })
  try {
    await guardarLlave(empresaId, b.proveedor, String(b.llave || ''))
    return NextResponse.json({ ok: true })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo guardar.' }, { status: 400 })
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Solo el administrador de la empresa puede quitar llaves.' }, { status: 403 })
  const empresaId = auth.agent.empresa_id
  if (!empresaId || esPlataforma(empresaId)) return NextResponse.json({ error: 'Esta cuenta usa las llaves del servidor.' }, { status: 400 })
  const b = await request.json().catch(() => ({}))
  if (!esProveedor(b.proveedor)) return NextResponse.json({ error: 'Elige un proveedor.' }, { status: 400 })
  await borrarLlave(empresaId, b.proveedor)
  return NextResponse.json({ ok: true })
}
