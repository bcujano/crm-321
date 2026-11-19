// Copiloto de ejecución (antes: tareas programadas de Claude «copiloto-321-diario» y «-semanal», con scripts/copiloto-tablero.mjs).
// Byron, 2026-11-19: todo lo automático corre en el sistema y se ve en el dashboard. Esto son solo cuentas sobre el CRM (regla C):
// ningún número lo escribe un modelo. Las tareas del día salen por regla fija. La foto diaria se guarda en rutinas_informes (SQL 111)
// para comparar con la semana anterior.
import type { getServiceClient } from '@/lib/supabase'

type Db = ReturnType<typeof getServiceClient>
const DIA = 864e5

export interface LeadT { id: string; created_at: string; nombre: string | null; stage: string | null; temperature: string | null; service_type: string | null
  monto_cerrado: number | null; fecha_cierre: string | null; ultimo_contacto: string | null; proximo_seguimiento: string | null
  no_contactar: boolean | null; es_prueba: boolean | null; pieza_codigo: string | null; pieza_via: string | null; anuncio_id: string | null }
export interface PubT { estado: string | null; fecha_programada: string; parametros: Record<string, any> | null; linea: string | null }
export interface CobroT { estado: string | null; monto: number | null; pagado_at: string | null; created_at: string }

export interface Tablero {
  generado: string
  leads: { total: number; nuevos_7d: number; nuevos_7d_anterior: number; nuevos_30d: number; nuevos_7d_sin_contacto: number
    calientes_abiertos: number; vencidos: number; abiertos_por_etapa: Record<string, number>; por_servicio_30d: Record<string, number>
    cerca_del_dinero: { id: string; nombre: string; etapa: string; servicio: string | null; dias_sin_contacto: number | null }[]
    vencidos_mas_antiguos: { id: string; nombre: string; etapa: string; vencio: string }[] }
  atribucion: { con_pieza_30d: number; con_anuncio_30d: number; nuevos_30d: number; pct_con_pieza: number | null; trazados_suficientes: boolean }
  dinero: { ventas: number; dolares: number; ventas_30d: number; dolares_30d: number; cobrado_30d: number; cobros_pendientes: number }
  contenido: { pasadas_por_estado: Record<string, number>; marcas: { marca: string; piezas: number; dias: number }[] }
}

export interface Tarea { texto: string; detalle: string; enlace: string }

const cuenta = <T,>(arr: T[], f: (x: T) => string | null | undefined) => {
  const m: Record<string, number> = {}
  for (const x of arr) { const k = f(x) || 'sin dato'; m[k] = (m[k] || 0) + 1 }
  return m
}
const abierto = (l: LeadT) => !l.no_contactar && !/cerrado|perdido/i.test(l.stage || '')
export const marcaDe = (p: PubT) => p.parametros?.cuenta_nombre || (p.parametros?.cuenta_ig ? `ig:${p.parametros.cuenta_ig}` : null) || p.linea || 'sin marca'

/** Las cuentas del tablero. Pura: recibe las filas y la hora. */
export function calcularTablero(leadsTodos: LeadT[], pubs: PubT[], cobros: CobroT[], ahora = Date.now()): Tablero {
  const iso = (ms: number) => new Date(ms).toISOString()
  const hace = (d: number) => iso(ahora - d * DIA)
  const leads = leadsTodos.filter((l) => !l.es_prueba)
  const l7 = leads.filter((l) => l.created_at >= hace(7))
  const l7a = leads.filter((l) => l.created_at >= hace(14) && l.created_at < hace(7))
  const l30 = leads.filter((l) => l.created_at >= hace(30))
  const ventas = leads.filter((l) => Number(l.monto_cerrado) > 0)
  const ventas30 = ventas.filter((l) => (l.fecha_cierre || '') >= hace(30).slice(0, 10))
  const ahoraIso = iso(ahora)
  const vencidos = leads.filter((l) => abierto(l) && l.proximo_seguimiento && l.proximo_seguimiento < ahoraIso)
    .sort((a, b) => a.proximo_seguimiento!.localeCompare(b.proximo_seguimiento!))
  const cerca = leads.filter((l) => abierto(l) && /cotiz|negoci|videollamada/i.test(l.stage || ''))
    .map((l) => ({ id: l.id, nombre: l.nombre || 'Sin nombre', etapa: l.stage || '', servicio: l.service_type,
      dias_sin_contacto: l.ultimo_contacto ? Math.floor((ahora - new Date(l.ultimo_contacto).getTime()) / DIA) : null }))
    .sort((a, b) => (b.dias_sin_contacto ?? 9999) - (a.dias_sin_contacto ?? 9999))
  const conPieza = l30.filter((l) => l.pieza_codigo).length

  const pasadas = pubs.filter((p) => p.fecha_programada <= ahoraIso)
  const futuras = pubs.filter((p) => p.fecha_programada > ahoraIso && p.fecha_programada <= iso(ahora + 7 * DIA) && !/cancel|error/i.test(p.estado || ''))
  const porMarca = new Map<string, { piezas: number; dias: Set<string> }>()
  for (const p of futuras) {
    const m = marcaDe(p); const x = porMarca.get(m) || { piezas: 0, dias: new Set<string>() }
    x.piezas++; x.dias.add(new Date(p.fecha_programada).toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })); porMarca.set(m, x)
  }
  const cobros30 = cobros.filter((c) => c.created_at >= hace(30))

  return {
    generado: ahoraIso,
    leads: {
      total: leads.length, nuevos_7d: l7.length, nuevos_7d_anterior: l7a.length, nuevos_30d: l30.length,
      nuevos_7d_sin_contacto: l7.filter((l) => !l.ultimo_contacto && abierto(l)).length,
      calientes_abiertos: leads.filter((l) => abierto(l) && /caliente|hot/i.test(l.temperature || '')).length,
      vencidos: vencidos.length,
      abiertos_por_etapa: cuenta(leads.filter(abierto), (l) => l.stage),
      por_servicio_30d: cuenta(l30, (l) => l.service_type),
      cerca_del_dinero: cerca,
      vencidos_mas_antiguos: vencidos.slice(0, 5).map((l) => ({ id: l.id, nombre: l.nombre || 'Sin nombre', etapa: l.stage || '', vencio: l.proximo_seguimiento!.slice(0, 10) })),
    },
    atribucion: { con_pieza_30d: conPieza, con_anuncio_30d: l30.filter((l) => l.anuncio_id).length, nuevos_30d: l30.length,
      pct_con_pieza: l30.length ? Math.round((100 * conPieza) / l30.length) : null, trazados_suficientes: conPieza >= 10 },
    dinero: {
      ventas: ventas.length, dolares: ventas.reduce((s, l) => s + Number(l.monto_cerrado), 0),
      ventas_30d: ventas30.length, dolares_30d: ventas30.reduce((s, l) => s + Number(l.monto_cerrado), 0),
      cobrado_30d: cobros30.filter((c) => c.estado === 'pagado').reduce((s, c) => s + Number(c.monto || 0), 0),
      cobros_pendientes: cobros30.filter((c) => c.estado === 'pendiente').length,
    },
    contenido: {
      pasadas_por_estado: cuenta(pasadas, (p) => p.estado),
      marcas: [...porMarca].map(([marca, x]) => ({ marca, piezas: x.piezas, dias: x.dias.size })).sort((a, b) => a.dias - b.dias || b.piezas - a.piezas),
    },
  }
}

/** Máximo 3 tareas para hoy, por regla fija y en orden de cercanía al dinero. */
export function tareasDelDia(t: Tablero): Tarea[] {
  const out: Tarea[] = []
  const frios = t.leads.cerca_del_dinero.filter((l) => l.dias_sin_contacto == null || l.dias_sin_contacto >= 5)
  if (frios.length) out.push({
    texto: `Escribe o llama a ${frios.length === 1 ? frios[0].nombre : `${frios.length} leads cerca del dinero`} sin contacto hace 5 días o más`,
    detalle: frios.slice(0, 3).map((l) => `${l.nombre} (${l.etapa}, ${l.dias_sin_contacto == null ? 'nunca contactado' : `${l.dias_sin_contacto} días`})`).join(' · '),
    enlace: '/follow-ups',
  })
  if (t.leads.vencidos) out.push({
    texto: `Atiende los seguimientos vencidos (${t.leads.vencidos}), empezando por los más antiguos`,
    detalle: t.leads.vencidos_mas_antiguos.slice(0, 3).map((l) => `${l.nombre} (venció ${l.vencio})`).join(' · '),
    enlace: '/follow-ups',
  })
  if (t.leads.nuevos_7d_sin_contacto) out.push({
    texto: `Contesta a ${t.leads.nuevos_7d_sin_contacto === 1 ? 'un lead nuevo' : `${t.leads.nuevos_7d_sin_contacto} leads nuevos`} de esta semana que nadie ha contactado`,
    detalle: 'Un lead que no recibe respuesta en las primeras horas se enfría.', enlace: '/leads',
  })
  const huecos = t.contenido.marcas.filter((m) => m.dias < 7 && !m.marca.startsWith('ig:'))
  if (huecos.length) out.push({
    texto: `Llena la semana de ${huecos.map((m) => m.marca).join(', ')}`,
    detalle: huecos.map((m) => `${m.marca}: pieza en ${m.dias} de los próximos 7 días`).join(' · '), enlace: '/marketing',
  })
  if (!t.dinero.ventas_30d && !t.dinero.cobrado_30d) out.push({
    texto: 'Registra lo que cobraste este mes', detalle: 'El CRM no tiene ventas ni cobros pagados en 30 días. Si cobraste algo, regístralo en la ficha del cliente.', enlace: '/leads',
  })
  return out.slice(0, 3)
}

const SEL_LEADS = 'id,created_at,nombre,stage,temperature,service_type,monto_cerrado,fecha_cierre,ultimo_contacto,proximo_seguimiento,no_contactar,es_prueba,pieza_codigo,pieza_via,anuncio_id'

/** Lee lo necesario (tres consultas, solo lectura) y calcula el tablero. */
export async function leerTablero(db: Db, ahora = Date.now()): Promise<Tablero> {
  const desde = new Date(ahora - 7 * DIA).toISOString(), hasta = new Date(ahora + 7 * DIA).toISOString()
  const [l, p, c] = await Promise.all([
    db.from('leads').select(SEL_LEADS).limit(5000),
    db.from('publicaciones_programadas').select('estado,fecha_programada,parametros,linea').gte('fecha_programada', desde).lte('fecha_programada', hasta).limit(3000),
    db.from('cobros').select('estado,monto,pagado_at,created_at').gte('created_at', new Date(ahora - 30 * DIA).toISOString()).limit(2000),
  ])
  if (l.error) throw new Error(`leads: ${l.error.message}`)
  return calcularTablero((l.data || []) as LeadT[], (p.data || []) as PubT[], (c.data || []) as CobroT[], ahora)
}

/** Guarda la foto del día (una fila por empresa y día). Si la tabla no existe todavía (SQL 111), no hace nada. */
export async function guardarFoto(db: Db, rutina: string, datos: unknown, ahora = Date.now()) {
  const fecha = new Date(ahora).toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
  const { error } = await db.from('rutinas_informes').upsert({ rutina, fecha, datos, updated_at: new Date(ahora).toISOString() }, { onConflict: 'empresa_id,rutina,fecha' })
  return error ? { ok: false, error: error.message } : { ok: true, fecha }
}

/** La foto guardada de hace `dias` días (o la anterior más cercana, hasta 3 días antes), para comparar. */
export async function fotoDeHace(db: Db, rutina: string, dias: number, ahora = Date.now()): Promise<{ fecha: string; datos: any } | null> {
  const f = (d: number) => new Date(ahora - d * DIA).toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
  const { data, error } = await db.from('rutinas_informes').select('fecha,datos').eq('rutina', rutina).lte('fecha', f(dias)).gte('fecha', f(dias + 3)).order('fecha', { ascending: false }).limit(1)
  if (error || !data?.length) return null
  return data[0] as { fecha: string; datos: any }
}
