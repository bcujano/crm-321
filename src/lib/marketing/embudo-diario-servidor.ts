// Embudo diario de conversaciones (parte con base de datos). Cuentas en lib/marketing/embudo-diario.ts. Solo lee; lotes chicos (regla H).
import type { clienteDe } from '@/lib/cliente-empresa'
import { calcularEmbudoDiario, type AlcanceEmb, type ComentEmb, type LeadEmb, type PiezaEmb, type RefEmb } from './embudo-diario'

type Db = Awaited<ReturnType<typeof clienteDe>>
const DIA = 86400e3

export async function leerEmbudoDiario(db: Db, ahora = Date.now()) {
  const desde = new Date(ahora - 17 * DIA).toISOString()
  const { data: filas, error } = await db.from('publicaciones_programadas')
    .select('id,fecha_programada,codigo:parametros->>codigo_pieza,estilo:parametros->>estilo,marca:parametros->reglas_marca->>marca,cuenta:parametros->>cuenta_nombre')
    .eq('estado', 'publicado').order('fecha_programada', { ascending: false }).limit(2000)
  if (error) throw new Error(error.message)
  const piezas: PiezaEmb[] = ((filas || []) as { id: string; fecha_programada: string; codigo: string | null; estilo: string | null; marca: string | null; cuenta: string | null }[])
    .map((f) => ({ id: f.id, codigo: f.codigo, marca: f.marca || f.cuenta, estilo: f.estilo, publicado: f.fecha_programada }))

  const [{ data: coms }, { data: refs }, { data: leadsData }, { data: metr }] = await Promise.all([
    db.from('lead_activities').select('lead_id,created_at,metadata').eq('metadata->>origen', 'palabra_clave').gte('created_at', desde).limit(5000),
    db.from('lead_activities').select('lead_id,created_at,metadata').eq('metadata->>origen', 'ref_whatsapp').gte('created_at', desde).limit(5000),
    db.from('leads').select('id,pieza_codigo,created_at').eq('es_prueba', false).not('pieza_codigo', 'is', null).gte('created_at', desde).limit(5000),
    db.from('metricas_piezas').select('pieza_id,alcance,publicado_at').not('pieza_id', 'is', null).gte('publicado_at', desde).limit(5000),
  ])
  type Act = { lead_id: string; created_at: string; metadata: { pieza?: string | null } }
  // Sin leads de prueba ni borrados
  const ids = [...new Set([...(coms || []), ...(refs || [])].map((a) => (a as Act).lead_id))]
  const reales = new Set<string>()
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await db.from('leads').select('id').in('id', ids.slice(i, i + 200)).eq('es_prueba', false)
    for (const l of data || []) reales.add((l as { id: string }).id)
  }
  const comentarios: ComentEmb[] = ((coms || []) as Act[]).filter((a) => reales.has(a.lead_id)).map((a) => ({ lead_id: a.lead_id, pieza: a.metadata?.pieza || null, fecha: a.created_at }))
  const conversaciones: RefEmb[] = ((refs || []) as Act[]).filter((a) => reales.has(a.lead_id) && a.metadata?.pieza).map((a) => ({ lead_id: a.lead_id, pieza: a.metadata.pieza as string, fecha: a.created_at }))
  return calcularEmbudoDiario({ piezas, comentarios, refs: conversaciones, leads: (leadsData || []) as LeadEmb[], alcance: (metr || []) as AlcanceEmb[] }, ahora)
}
