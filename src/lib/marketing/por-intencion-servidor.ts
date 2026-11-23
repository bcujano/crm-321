// Resultados por intención (parte con base de datos). Cuentas en lib/marketing/por-intencion.ts. Solo lee; lotes chicos (regla H).
import type { clienteDe } from '@/lib/cliente-empresa'
import { calcularPorIntencionConLineas, type ActividadInt, type CobroInt, type LeadInt, type MetricaInt, type PiezaInt } from './por-intencion'
import { seguidoresPorDia } from './seguidores-cuenta'

type Db = Awaited<ReturnType<typeof clienteDe>>
const DIA = 86400e3

export async function leerPorIntencion(db: Db, ahora = Date.now()) {
  const desde = new Date(ahora - 16 * DIA).toISOString()
  const { data: filas, error } = await db.from('publicaciones_programadas')
    .select('id,fecha_programada,codigo:parametros->>codigo_pieza,tema:parametros->>tema,intencion:parametros->>intencion,linea:parametros->>linea_negocio,palabra:parametros->>palabra_clave,marca:parametros->reglas_marca->>marca,cuenta:parametros->>cuenta_nombre')
    .eq('estado', 'publicado').gte('fecha_programada', desde).order('fecha_programada', { ascending: false }).limit(1500)
  if (error) throw new Error(error.message)
  const piezas: PiezaInt[] = ((filas || []) as { id: string; fecha_programada: string; codigo: string | null; tema: string | null; intencion: string | null; linea: string | null; palabra: string | null; marca: string | null; cuenta: string | null }[])
    .map((f) => ({ id: f.id, codigo: f.codigo, cuenta: f.marca || f.cuenta, tema: (f.tema || '').slice(0, 120), intencion: f.intencion, linea: f.linea, oferta: f.palabra, publicado: f.fecha_programada }))
  const ids = piezas.map((p) => p.id)
  const metricas: MetricaInt[] = []
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await db.from('metricas_piezas').select('pieza_id,alcance,comentarios,guardados,compartidos').in('pieza_id', ids.slice(i, i + 200))
    metricas.push(...((data || []) as MetricaInt[]))
  }
  // Una pieza con varias publicaciones (Instagram + Facebook) se mide con la de más alcance
  const mejorPorPieza = new Map<string, MetricaInt>()
  for (const m of metricas) { const a = mejorPorPieza.get(m.pieza_id); if (!a || (m.alcance || 0) > (a.alcance || 0)) mejorPorPieza.set(m.pieza_id, m) }

  const codigos = new Set(piezas.map((p) => p.codigo).filter((c): c is string => !!c))
  const [{ data: acts }, { data: leadsData }] = await Promise.all([
    db.from('lead_activities').select('lead_id,metadata').eq('metadata->>origen', 'palabra_clave').gte('created_at', desde).limit(5000),
    db.from('leads').select('id,pieza_codigo').eq('es_prueba', false).not('pieza_codigo', 'is', null).gte('created_at', desde).limit(5000),
  ])
  const leads = ((leadsData || []) as LeadInt[]).filter((l) => codigos.has(l.pieza_codigo))
  const idsActs = [...new Set(((acts || []) as { lead_id: string }[]).map((a) => a.lead_id))]
  const reales = new Set<string>()
  for (let i = 0; i < idsActs.length; i += 200) {
    const { data } = await db.from('leads').select('id').in('id', idsActs.slice(i, i + 200)).eq('es_prueba', false)
    for (const l of data || []) reales.add((l as { id: string }).id)
  }
  const actividades: ActividadInt[] = ((acts || []) as { lead_id: string; metadata: { pieza?: string | null; dm?: string } }[])
    .filter((a) => reales.has(a.lead_id) && a.metadata?.pieza && codigos.has(a.metadata.pieza)).map((a) => ({ pieza: a.metadata.pieza as string, dm: String(a.metadata.dm || '').startsWith('enviado') }))
  // Cobros pagados de los leads que llegaron desde una pieza
  const cobros: CobroInt[] = []
  const pieza = new Map(leads.map((l) => [l.id, l.pieza_codigo]))
  const idsLeads = [...pieza.keys()]
  for (let i = 0; i < idsLeads.length; i += 200) {
    const { data } = await db.from('cobros').select('lead_id,monto').in('lead_id', idsLeads.slice(i, i + 200)).eq('estado', 'pagado')
    for (const c of (data || []) as { lead_id: string; monto: number }[]) cobros.push({ pieza_codigo: pieza.get(c.lead_id)!, monto: Number(c.monto) })
  }
  // Seguidores nuevos por día de cada cuenta (solo se piden si alguna pieza es «Seguir»)
  let seguidores: Record<string, Record<string, number>> = {}
  if (piezas.some((p) => String(p.intencion).toLowerCase() === 'seguir')) {
    const { data: ms } = await db.from('estudio_biblioteca').select('nombre,contenido').eq('tipo', 'marca')
    seguidores = await seguidoresPorDia(((ms || []) as { nombre: string; contenido?: { redes?: { ig_id?: string } } }[]).map((m) => ({ nombre: m.nombre, ig_id: m.contenido?.redes?.ig_id || '' })).filter((c) => c.ig_id), ahora)
  }
  return calcularPorIntencionConLineas({ piezas, metricas: [...mejorPorPieza.values()], actividades, leads, cobros, seguidores }, ahora)
}
