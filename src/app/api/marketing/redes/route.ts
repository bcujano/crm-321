// Respuestas en redes: las fichas de voz de cada marca y lo que el agente hizo en 7 días. Solo administradores. La prueba de una
// respuesta va a /api/meta/responder (desde la pantalla nunca envía). Ver docs/43-respuestas-redes-multimarca.md.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { marcasRedes, type FichaRedes } from '@/lib/redes-respuestas'
import { lecturasRedes, type ConteoRedes } from '@/lib/lecturas-redes'

const TEXTOS: (keyof FichaRedes)[] = ['quien_habla', 'que_hace', 'tono', 'cierre', 'derivar']
const LISTAS: (keyof FichaRedes)[] = ['enlaces', 'prohibido', 'ejemplos']

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const db = await clienteDe(auth)
  const marcas = await marcasRedes(db)
  const desde = new Date(Date.now() - 7 * 86400e3).toISOString()
  const { data: trazas } = marcas.length
    ? await db.from('trazas').select('entidad_id,evento,detalle,created_at').eq('entidad', 'redes').in('entidad_id', marcas.map((m) => m.id)).gte('created_at', desde).order('created_at', { ascending: false }).limit(2000)
    : { data: [] }
  const conteos: ConteoRedes[] = marcas.map((m) => {
    const t = (trazas || []).filter((x) => x.entidad_id === m.id)
    const fallo = t.find((x) => x.evento === 'fallo')
    return { marca_id: m.id, respuesta: t.filter((x) => x.evento === 'respuesta').length, ignorado: t.filter((x) => x.evento === 'ignorado').length,
      fallo: t.filter((x) => x.evento === 'fallo').length, ultimo_fallo: (fallo?.detalle as { error?: string } | undefined)?.error }
  })
  const recientes = (trazas || []).slice(0, 30).map((x) => ({ marca: marcas.find((m) => m.id === x.entidad_id)?.nombre || '', evento: x.evento, cuando: x.created_at,
    texto: String((x.detalle as { texto?: string })?.texto || '').slice(0, 200), respuesta: String((x.detalle as { respuesta?: string })?.respuesta || '').slice(0, 300) }))
  return NextResponse.json({ marcas, conteos, recientes, lecturas: lecturasRedes(marcas, conteos, !!process.env.META_REDES_TOKEN) })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const db = await clienteDe(auth)
  const b = await request.json().catch(() => ({}))
  if (b.accion !== 'guardar' || !b.id || typeof b.redes !== 'object') return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
  const { data: fila } = await db.from('estudio_biblioteca').select('id,contenido').eq('id', b.id).eq('tipo', 'marca').maybeSingle()
  const previo = ((fila?.contenido as { redes?: FichaRedes })?.redes) as FichaRedes | undefined
  if (!fila || !previo) return NextResponse.json({ error: 'Esa marca no tiene ficha de redes' }, { status: 404 })
  // Solo se editan la voz, el cierre y el interruptor: las cuentas de Meta salen de la verificación, no de un formulario
  const redes: FichaRedes = { ...previo, activo: !!b.redes.activo }
  for (const k of TEXTOS) if (typeof b.redes[k] === 'string') (redes as unknown as Record<string, unknown>)[k] = String(b.redes[k]).trim().slice(0, 2000)
  for (const k of LISTAS) if (Array.isArray(b.redes[k])) (redes as unknown as Record<string, unknown>)[k] = b.redes[k].map((x: unknown) => String(x).trim()).filter(Boolean).slice(0, 20)
  const r = b.redes.referente
  if (r && typeof r === 'object') redes.referente = { activo: !!r.activo, tono: String(r.tono || '').trim().slice(0, 2000),
    ejemplos: Array.isArray(r.ejemplos) ? r.ejemplos.map((x: unknown) => String(x).trim()).filter(Boolean).slice(0, 20) : [] }
  if (!redes.quien_habla || !redes.que_hace) return NextResponse.json({ error: 'Faltan «quién habla» y «qué hace la marca»' }, { status: 400 })
  const { error } = await db.from('estudio_biblioteca').update({ contenido: { ...(fila.contenido as object), redes }, updated_at: new Date().toISOString() }).eq('id', b.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true, redes })
}
