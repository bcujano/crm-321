// Tablero de indicadores por cuenta y día (parte con base de datos e Instagram). Cuentas en lib/marketing/indicadores.ts. Solo lee.
// Instagram: alcance de la cuenta con y sin seguidores, visitas al perfil y seguidores nuevos, un pedido por día y cuenta (lotes chicos, regla H);
// el resultado se guarda en memoria 20 min para no repetir los pedidos cada vez que se abre la pantalla.
import type { clienteDe } from '@/lib/cliente-empresa'
import { agruparPruebas, calcularTablero, diaQuito, type CitaCrm, type DiaCuentaIg, type EventoCrm, type FilaLinea, type LeadCrm, type MedidaPieza, type PiezaPrueba } from './indicadores'
import { diaDeValor, leerSeguidoresDia } from './seguidores-cuenta'

type Db = Awaited<ReturnType<typeof clienteDe>>
const DIA = 86400e3
const G = 'https://graph.facebook.com/v22.0'

async function pedir(ig: string, params: Record<string, string>): Promise<{ data?: { name: string; total_value?: { value?: number; breakdowns?: { results?: { dimension_values: string[]; value: number }[] }[] } }[]; error?: unknown } | null> {
  const token = process.env.META_PAGE_ACCESS_TOKEN
  if (!token) return null
  try { return await (await fetch(`${G}/${ig}/insights?${new URLSearchParams({ ...params, access_token: token })}`, { cache: 'no-store', signal: AbortSignal.timeout(20000) })).json() } catch { return null }
}

/** Alcance (con y sin seguidores), visitas al perfil y seguidores nuevos de una cuenta, por cada uno de los últimos `dias` días de Quito. */
export async function leerCuentaPorDia(ig: string, ahora: number, dias: number): Promise<Record<string, DiaCuentaIg>> {
  const out: Record<string, DiaCuentaIg> = {}
  const lista = Array.from({ length: dias }, (_, i) => diaQuito(ahora - i * DIA))
  const seg = await leerSeguidoresDia(ig, ahora).catch(() => [])
  const segPorDia = new Map(seg.map((v) => [diaDeValor(v.end_time), v.value]))
  for (let i = 0; i < lista.length; i += 7) {
    await Promise.all(lista.slice(i, i + 7).map(async (dia) => {
      const desde = Math.floor(Date.parse(`${dia}T00:00:00-05:00`) / 1000), q = { period: 'day', metric_type: 'total_value', since: String(desde), until: String(desde + 86400) }
      const [a, b] = await Promise.all([pedir(ig, { ...q, metric: 'reach', breakdown: 'follow_type' }), pedir(ig, { ...q, metric: 'profile_views' })])
      const reach = a?.data?.[0]?.total_value
      const no = reach?.breakdowns?.[0]?.results?.find((r) => r.dimension_values?.[0] === 'NON_FOLLOWER')?.value
      out[dia] = {
        alcance: typeof reach?.value === 'number' ? reach.value : null, noSeguidores: typeof no === 'number' ? no : null,
        visitasPerfil: typeof b?.data?.[0]?.total_value?.value === 'number' ? b.data[0].total_value.value : null, seguidoresNuevos: segPorDia.get(dia) ?? null,
      }
    }))
  }
  return out
}

let memoria: { t: number; valor: Awaited<ReturnType<typeof armar>> } | null = null

export async function leerIndicadores(db: Db, ahora = Date.now(), forzar = false) {
  if (!forzar && memoria && ahora - memoria.t < 20 * 60e3) return memoria.valor
  const valor = await armar(db, ahora)
  memoria = { t: ahora, valor }
  return valor
}

async function armar(db: Db, ahora: number, conInstagram = true) {
  const desde = new Date(ahora - 16 * DIA).toISOString()
  const { data: ms } = await db.from('estudio_biblioteca').select('nombre,contenido').eq('tipo', 'marca')
  const vistas = new Set<string>()
  const cuentas = ((ms || []) as { nombre: string; contenido?: { redes?: { ig_id?: string } } }[]).map((m) => ({ cuenta: m.nombre, ig: m.contenido?.redes?.ig_id || null }))
    .filter((c) => c.ig && !vistas.has(c.ig) && vistas.add(c.ig))

  // Piezas del CRM por código (para saber de qué cuenta es cada conversación, lead o cita)
  const { data: pub } = await db.from('publicaciones_programadas')
    .select('id,fecha_programada,codigo:parametros->>codigo_pieza,tema:parametros->>tema,marca:parametros->reglas_marca->>marca,cuenta:parametros->>cuenta_nombre,linea:parametros->>linea_negocio,palabra:parametros->>palabra_clave,grupo:parametros->prueba_reel->>grupo,variante:parametros->prueba_reel->>variante,ganador:parametros->prueba_reel->>ganador')
    .eq('estado', 'publicado').order('fecha_programada', { ascending: false }).limit(2000)
  type Pub = { id: string; codigo: string | null; tema: string | null; marca: string | null; cuenta: string | null; grupo: string | null; variante: string | null; ganador: string | null; linea: string | null; palabra: string | null }
  const publicadas = (pub || []) as Pub[]
  const cuentaDe = new Map(publicadas.filter((p) => p.codigo).map((p) => [p.codigo!, p.marca || p.cuenta || '']))
  const lineaDe = new Map(publicadas.filter((p) => p.codigo && p.linea).map((p) => [p.codigo!, p.linea!]))
  const lineaDePieza = new Map(publicadas.filter((p) => p.linea).map((p) => [p.id, p.linea!]))
  const ofertaDe = new Map(publicadas.filter((p) => p.codigo && p.palabra).map((p) => [p.codigo!, p.palabra!]))
  const ofertaDePieza = new Map(publicadas.filter((p) => p.palabra).map((p) => [p.id, p.palabra!]))

  const [medidas, coms, refs, leadsData, citasData, igPorCuenta] = await Promise.all([
    db.from('metricas_piezas').select('pieza_id,cuenta_ig,tipo,publicado_at,alcance,vistas,me_gusta,comentarios,guardados,compartidos,seg_promedio,salto_pct,respuestas').gte('publicado_at', desde).limit(5000),
    db.from('lead_activities').select('lead_id,created_at,metadata').eq('metadata->>origen', 'palabra_clave').gte('created_at', desde).limit(5000),
    db.from('lead_activities').select('lead_id,created_at,metadata').eq('metadata->>origen', 'ref_whatsapp').gte('created_at', desde).limit(5000),
    db.from('leads').select('id,pieza_codigo,stage,monto_cerrado,fecha_cierre,created_at').eq('es_prueba', false).not('pieza_codigo', 'is', null).limit(5000),
    db.from('citas').select('created_at,pieza_codigo').not('pieza_codigo', 'is', null).gte('created_at', desde).limit(5000),
    conInstagram ? Promise.all(cuentas.map(async (c) => [c.ig!, await leerCuentaPorDia(c.ig!, ahora, 14).catch(() => ({}))] as const)) : Promise.resolve([] as (readonly [string, Record<string, never>])[]),
  ])

  type Act = { lead_id: string; created_at: string; metadata: { pieza?: string | null } }
  const leadsReales = new Map(((leadsData.data || []) as { id: string; pieza_codigo: string; stage: string; monto_cerrado: number | null; fecha_cierre: string | null; created_at: string }[]).map((l) => [l.id, l]))
  const idsActs = [...new Set([...(coms.data || []), ...(refs.data || [])].map((a) => (a as Act).lead_id))].filter((id) => !leadsReales.has(id))
  const reales = new Set<string>(leadsReales.keys())
  for (let i = 0; i < idsActs.length; i += 200) {
    const { data } = await db.from('leads').select('id').in('id', idsActs.slice(i, i + 200)).eq('es_prueba', false)
    for (const l of data || []) reales.add((l as { id: string }).id)
  }
  const eventos: EventoCrm[] = []
  for (const a of (coms.data || []) as Act[]) { const c = a.metadata?.pieza && cuentaDe.get(a.metadata.pieza); if (reales.has(a.lead_id) && c) eventos.push({ cuenta: c, fecha: a.created_at, tipo: 'comentario', linea: lineaDe.get(a.metadata.pieza as string), oferta: ofertaDe.get(a.metadata.pieza as string) }) }
  const vistasRef = new Set<string>()
  for (const a of (refs.data || []) as Act[]) {
    const c = a.metadata?.pieza && cuentaDe.get(a.metadata.pieza), k = `${a.lead_id}|${a.metadata?.pieza}|${diaQuito(a.created_at)}`
    if (reales.has(a.lead_id) && c && !vistasRef.has(k)) { vistasRef.add(k); eventos.push({ cuenta: c, fecha: a.created_at, tipo: 'whatsapp', linea: lineaDe.get(a.metadata.pieza as string), oferta: ofertaDe.get(a.metadata.pieza as string) }) }
  }
  const leads: LeadCrm[] = [...leadsReales.values()].flatMap((l) => { const c = cuentaDe.get(l.pieza_codigo); return c ? [{ cuenta: c, linea: lineaDe.get(l.pieza_codigo), oferta: ofertaDe.get(l.pieza_codigo), creado: l.created_at, stage: l.stage, fechaCierre: l.fecha_cierre, monto: l.monto_cerrado }] : [] })
  const citas: CitaCrm[] | null = citasData.error ? null : ((citasData.data || []) as { created_at: string; pieza_codigo: string }[]).flatMap((c) => { const cu = cuentaDe.get(c.pieza_codigo); return cu ? [{ cuenta: cu, creada: c.created_at, linea: lineaDe.get(c.pieza_codigo), oferta: ofertaDe.get(c.pieza_codigo) }] : [] })

  const tablero = calcularTablero({ cuentas, ig: Object.fromEntries(igPorCuenta), piezas: ((medidas.data || []) as (MedidaPieza & { pieza_id: string | null })[]).map((m) => ({ ...m, linea: m.pieza_id ? lineaDePieza.get(m.pieza_id) ?? null : null, oferta: m.pieza_id ? ofertaDePieza.get(m.pieza_id) ?? null : null })), eventos, leads, citas }, ahora)

  // Reels de prueba: grupo, variantes, ganador (los registra CONTENIDO en parametros.prueba_reel). «Pasó a seguidores» no se guarda: con SS_PERFORMANCE lo decide Instagram y aún no se lee, así que sale «sin dato»
  const conPrueba = publicadas.filter((p) => p.grupo)
  const mp = new Map<string, { salto_pct: number | null; seg_promedio: number | null; alcance: number | null; compartidos: number | null }>()
  const ids = conPrueba.map((p) => p.id)
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await db.from('metricas_piezas').select('pieza_id,alcance,compartidos,seg_promedio,salto_pct').in('pieza_id', ids.slice(i, i + 200))
    for (const m of (data || []) as { pieza_id: string; alcance: number | null; compartidos: number | null; seg_promedio: number | null; salto_pct: number | null }[]) mp.set(m.pieza_id, m)
  }
  const si = (x: string | null) => x === 'true'
  const pruebas = agruparPruebas(conPrueba.map((p): PiezaPrueba => {
    const m = mp.get(p.id)
    return { codigo: p.codigo, cuenta: p.marca || p.cuenta, tema: (p.tema || '').slice(0, 100), grupo: p.grupo, variante: p.variante, ganador: si(p.ganador), graduada: null,
      saltoPct: m?.salto_pct ?? null, tiempoSeg: m?.seg_promedio ?? null, enviosPor1000: m?.alcance && m.alcance >= 100 && m.compartidos != null ? (m.compartidos / m.alcance) * 1000 : null }
  }))
  return { ...tablero, pruebas, calculado: new Date(ahora).toISOString() }
}

/** Resultados por línea de negocio y por oferta (la palabra) de la última semana contra la anterior: piezas, alcance, comentarios con palabra, conversaciones, citas y ventas.
 *  Solo CRM e historial de métricas (no pide nada a Instagram: responde rápido). `cuenta`: el nombre de la marca (ficha de marca) para ver solo esa; sin ella, todas.
 *  La usa Marketing → Líneas y ofertas, al lado de cada línea y de cada oferta. */
export async function resultadosLineasOfertas(db: Db, o: { cuenta?: string; ahora?: number } = {}) {
  const r = await armar(db, o.ahora ?? Date.now(), false)
  const de = (xs: FilaLinea[] | undefined) => (xs || []).filter((f) => !o.cuenta || f.cuenta === o.cuenta)
  return { dias: r.dias, lineas: de(r.lineas), ofertas: de(r.ofertas), lineasOfertas: de(r.lineasOfertas) }
}
