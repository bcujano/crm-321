// Qué piezas traen clientes (atribución, 2026-11-02): leads de los últimos 90 días con la pieza que los trajo, contra las piezas con código.
// Solo lectura; las cuentas están en lib/marketing/atribucion-resultados.ts. Sin la migración 100 responde `pendienteMigracion`.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { calcularEmbudoPalabras, type LeadPalabra, type ReservaPagada } from '@/lib/marketing/embudo-palabras'
import { calcularContador, type ComentarioFecha } from '@/lib/marketing/contador-palabras'
import { listarRecursos } from '@/lib/marketing/recursos'
import { calcularAtribucion, DIAS_ATRIBUCION, type LeadAtr, type PiezaAtr } from '@/lib/marketing/atribucion-resultados'

export const maxDuration = 30

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'Inicia sesión' }, { status: 401 })
  try {
    const db = await clienteDe(auth)
    const desde = new Date(Date.now() - DIAS_ATRIBUCION * 86400e3).toISOString()
    const { data: leads, error } = await db.from('leads').select('id,pieza_codigo,pieza_via,stage,monto_cerrado,created_at')
      .gte('created_at', desde).eq('es_prueba', false).limit(5000)
    if (error) {
      if (/pieza_/.test(error.message)) return NextResponse.json({ pendienteMigracion: true })
      throw new Error(error.message)
    }
    const { data: filas, error: e2 } = await db.from('publicaciones_programadas')
      .select('id,tipo,fecha_programada,codigo:parametros->>codigo_pieza,tema:parametros->>tema,estilo:parametros->>estilo,marca:parametros->reglas_marca->>marca,motor:parametros->>motor_imagen')
      .eq('estado', 'publicado').not('parametros->>codigo_pieza', 'is', null).order('fecha_programada', { ascending: false }).limit(2000)
    if (e2) throw new Error(e2.message)
    const piezas: PiezaAtr[] = ((filas || []) as { id: string; tipo: string; fecha_programada: string; codigo: string; tema: string | null; estilo: string | null; marca: string | null; motor: string | null }[])
      .map((f) => ({ id: f.id, codigo: f.codigo, tipo: f.motor === 'carrusel' || f.tipo === 'carrusel' ? 'carrusel' as const : 'reel' as const,
        tema: (f.tema || '').slice(0, 140), estilo: f.estilo, marca: f.marca, fecha: f.fecha_programada }))
    const marcaDePieza = new Map(piezas.map((p) => [p.codigo, p.marca]))
    const pal = await embudoPalabras(db, desde, marcaDePieza).catch(() => null)
    const citas = await citasConPieza(db, desde, new Set(((leads || []) as LeadAtr[]).map((l) => l.id))).catch(() => null)
    return NextResponse.json({ ...calcularAtribucion((leads || []) as LeadAtr[], piezas), palabras: pal?.embudo ?? null, contador: pal?.contador ?? null, citas, calculado: new Date().toISOString() })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}

/** Comentarios con palabra clave → reserva pagada (lib/marketing/embudo-palabras.ts). Lee en lotes chicos (regla H). */
async function embudoPalabras(db: Awaited<ReturnType<typeof clienteDe>>, desde: string, marcaDePieza: Map<string, string | null>) {
  const { data: acts } = await db.from('lead_activities').select('lead_id,metadata,created_at').eq('metadata->>origen', 'palabra_clave').gte('created_at', desde).limit(5000)
  const filasActs = (acts || []) as { lead_id: string; created_at: string; metadata: { palabra?: string; pieza?: string | null } }[]
  const comentarios = filasActs.map((x) => ({ lead_id: x.lead_id, palabra: String(x.metadata?.palabra || '—'), pieza: x.metadata?.pieza || null }))
  const ids = [...new Set(comentarios.map((c) => c.lead_id))]
  const leads: LeadPalabra[] = [], reservas: ReservaPagada[] = []
  for (let i = 0; i < ids.length; i += 200) {
    const lote = ids.slice(i, i + 200)
    const [l, r] = await Promise.all([
      db.from('leads').select('id,telefono,stage,monto_cerrado').in('id', lote).eq('es_prueba', false),
      db.from('cobros').select('lead_id,monto').in('lead_id', lote).eq('tipo', 'reserva').eq('estado', 'pagado'),
    ])
    leads.push(...((l.data || []) as LeadPalabra[])); reservas.push(...((r.data || []) as ReservaPagada[]))
  }
  const reales = new Set(leads.map((l) => l.id)) // sin leads de prueba ni borrados
  const conFecha: ComentarioFecha[] = filasActs.filter((x) => reales.has(x.lead_id)).map((x) => ({ lead_id: x.lead_id, palabra: String(x.metadata?.palabra || '—'), pieza: x.metadata?.pieza || null, fecha: x.created_at }))
  const catalogo = (await listarRecursos(db, { soloAprobados: true })).map((r) => r.palabra)
  return { embudo: calcularEmbudoPalabras(comentarios, leads, reservas), contador: calcularContador(conFecha, marcaDePieza, Date.now(), catalogo.length ? catalogo : undefined) }
}

/** Citas de los leads reales con la pieza que heredaron (SQL 113). Sin la migración devuelve null y la pantalla no muestra el dato. */
async function citasConPieza(db: Awaited<ReturnType<typeof clienteDe>>, desde: string, leadsReales: Set<string>) {
  const { data, error } = await db.from('citas').select('lead_id,pieza_codigo').gte('created_at', desde).limit(5000)
  if (error) return null
  const filas = ((data || []) as { lead_id: string | null; pieza_codigo: string | null }[]).filter((c) => c.lead_id && leadsReales.has(c.lead_id))
  const porPieza: Record<string, number> = {}
  for (const c of filas) if (c.pieza_codigo) porPieza[c.pieza_codigo] = (porPieza[c.pieza_codigo] || 0) + 1
  return { total: filas.length, conPieza: filas.filter((c) => c.pieza_codigo).length, porPieza }
}
