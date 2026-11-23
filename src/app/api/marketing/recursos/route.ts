// «Líneas y ofertas» (Marketing, SQL 114 y 116; dirección general 2026-11-22 (3)): la matriz única de la fábrica.
// GET: la matriz (marca → líneas → ofertas, mezcla), catálogo de ofertas, entregables reales, productos del catálogo de precios y el panel
//      por oferta y por línea (piezas, publicadas, alcance, comentarios, WhatsApp, reuniones y $).
// POST (solo administradores):
//   ofertas: { accion: 'guardar' | 'aprobar' | 'propuesta' | 'archivar' | 'borrar', recurso }. Aprobar exige lo mínimo para que la oferta
//            responda a clientes, y ninguna palabra (ni palabra vieja) se repite en ninguna marca.
//   líneas:  { accion: 'guardar_linea' | 'linea_estado' | 'borrar_linea', linea }
//   mezcla:  { accion: 'guardar_mezcla' | 'aprobar_mezcla', mezcla }
//   fábrica: { accion: 'generar', linea_id | recurso_id, tipo, cantidad } → piezas a «por aprobar» por el camino de la producción continua.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { listarEntregables } from '@/lib/entregables'
import { normalPalabra, problemasDe, TABLAS_PRODUCTO, TIPOS_RECURSO, listarRecursos, hayCatalogo, type Recurso } from '@/lib/marketing/recursos'
import { ESTADOS_LINEA, armarMatriz, listarLineas, listarMezclas, type Linea } from '@/lib/marketing/lineas-ofertas'
import { generarDesdeLinea } from '@/lib/marketing/generar-linea'
import { INTENCIONES } from '@/lib/marketing/intencion'
import { calcularPanelRecursos, type CitaPanel, type CobroPanel, type ComentarioPanel, type LeadPanel, type PiezaPanel } from '@/lib/marketing/panel-recursos'

export const maxDuration = 60
type Db = Awaited<ReturnType<typeof clienteDe>>
const DESDE = '2026-10-20'   // desde aquí las piezas llevan palabra clave en sus datos

type Ficha = { id: string; nombre: string; contenido: { cuenta?: string; nombres_anteriores?: string[]; redes?: { ig_id?: string } } }

async function datosPanel(db: Db, recursos: Recurso[], fichas: Ficha[], lineaDeRecurso: Map<string, string>) {
  type Cruda = { id: string; estado: string; codigo: string | null; palabra: string | null; asignada: string | null; ent: string | null; recurso_id: string | null; marca_id: string | null; cuenta: string | null; ma: string | null; linea: string | null }
  const piezasRaw: Cruda[] = []
  // Piezas con palabra o con línea (las de «Guardar» de una línea también cuentan en su línea)
  for (let o = 0; o < 6000; o += 1000) {
    const { data } = await db.from('publicaciones_programadas')
      .select('id,estado,codigo:parametros->>codigo_pieza,palabra:parametros->>palabra_clave,asignada:parametros->>palabra_asignada,ent:parametros->entregable->>id,recurso_id:parametros->>recurso_id,marca_id:parametros->>marca_id,cuenta:parametros->>cuenta_ig,ma:parametros->marca_agua->>marca,linea:parametros->>linea_negocio')
      .gte('created_at', DESDE).neq('estado', 'cancelado').or('parametros->>palabra_clave.not.is.null,parametros->>linea_negocio.not.is.null').order('created_at', { ascending: true }).range(o, o + 999)
    piezasRaw.push(...((data || []) as Cruda[]))
    if ((data || []).length < 1000) break
  }
  // Alcance de lo publicado (métricas de Instagram que ya guarda el sistema), en lotes chicos
  const alcance = new Map<string, number>()
  const publicadas = piezasRaw.filter((p) => p.estado === 'publicado').map((p) => p.id)
  for (let i = 0; i < publicadas.length; i += 200) {
    const { data } = await db.from('metricas_piezas').select('pieza_id,alcance').in('pieza_id', publicadas.slice(i, i + 200))
    for (const m of (data || []) as { pieza_id: string; alcance: number | null }[]) alcance.set(m.pieza_id, (alcance.get(m.pieza_id) || 0) + (Number(m.alcance) || 0))
  }
  const porCuenta = new Map(fichas.map((f) => [f.contenido.redes?.ig_id, f.id]))
  const porNombre = new Map(fichas.flatMap((f) => [f.nombre, ...(f.contenido.nombres_anteriores || [])].map((n) => [n, f.id] as const)))
  const piezas: PiezaPanel[] = piezasRaw.map((p) => ({ codigo: p.codigo, palabra: String(p.palabra || p.asignada || ''), entregable_id: p.ent, recurso_id: p.recurso_id,
    marca_id: p.marca_id || porCuenta.get(p.cuenta || undefined) || porNombre.get(p.ma || '') || null, linea: p.linea, publicada: p.estado === 'publicado', alcance: alcance.get(p.id) ?? null }))

  const { data: acts } = await db.from('lead_activities').select('lead_id,metadata').eq('metadata->>origen', 'palabra_clave').gte('created_at', DESDE).limit(5000)
  const comentarios: ComentarioPanel[] = ((acts || []) as { lead_id: string; metadata: { palabra?: string; pieza?: string | null; recurso?: string | null } }[])
    .map((x) => ({ lead_id: x.lead_id, palabra: String(x.metadata?.palabra || ''), pieza: x.metadata?.pieza || null, recurso: x.metadata?.recurso || null }))
  const ids = [...new Set(comentarios.map((c) => c.lead_id))]
  const leads: LeadPanel[] = [], citas: CitaPanel[] = [], cobros: CobroPanel[] = []
  let sinCitas = false
  for (let i = 0; i < ids.length; i += 200) {   // lotes chicos (regla H)
    const lote = ids.slice(i, i + 200)
    const [l, c, k] = await Promise.all([
      db.from('leads').select('id,telefono').in('id', lote).eq('es_prueba', false),
      db.from('citas').select('lead_id').in('lead_id', lote),
      db.from('cobros').select('lead_id,monto').in('lead_id', lote).eq('estado', 'pagado'),
    ])
    leads.push(...((l.data || []) as LeadPanel[])); citas.push(...((c.data || []) as CitaPanel[])); cobros.push(...((k.data || []) as CobroPanel[]))
    if (c.error) sinCitas = true
  }
  return { ...calcularPanelRecursos({ recursos, marcas: fichas, piezas, comentarios, leads, citas, cobros, lineaDeRecurso }), desde: DESDE, sinCitas }
}

async function productos(db: Db) {
  const [a, b, c] = await Promise.all([
    db.from('catalogo_aiuda').select('id,codigo,nombre_es,precio_setup,precio_mensual,precio_unitario,categoria').eq('activo', true).order('orden'),
    db.from('catalogo_321').select('id,nombre,precio').eq('activo', true).order('nombre'),
    db.from('academy_cursos').select('id,slug,titulo,estado,precios:academy_precios(nombre,precio,activo)').eq('estado', 'publicado'),
  ])
  const usd = (n: unknown) => (n === null || n === undefined || Number.isNaN(Number(n)) ? null : Number(n))
  return {
    catalogo_aiuda: ((a.data || []) as { id: string; codigo: string; nombre_es: string; precio_setup: number; precio_mensual: number; precio_unitario: number | null; categoria: string }[])
      .filter((x) => x.categoria !== 'condicion')
      .map((x) => ({ id: x.id, nombre: x.nombre_es, precio: x.precio_unitario ? `$${x.precio_unitario}` : `$${usd(x.precio_setup)} + $${usd(x.precio_mensual)}/mes` })),
    catalogo_321: ((b.data || []) as { id: string; nombre: string; precio: number | null }[]).map((x) => ({ id: x.id, nombre: x.nombre, precio: x.precio ? `$${x.precio}` : null })),
    academy_cursos: ((c.data || []) as { id: string; titulo: string; precios: { nombre: string; precio: number; activo: boolean }[] }[])
      .map((x) => { const p = (x.precios || []).find((y) => y.activo); return { id: x.id, nombre: x.titulo, precio: p ? (Number(p.precio) ? `$${p.precio}` : 'gratis') : null } }),
  }
}

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const db = await clienteDe(auth)
  const { data: fichasData } = await db.from('estudio_biblioteca').select('id,nombre,contenido').eq('tipo', 'marca')
  const fichas = ((fichasData || []) as Ficha[]).filter((f) => f.contenido?.redes?.ig_id)
  const marcas = fichas.map((f) => ({ id: f.id, nombre: f.nombre, cuenta: f.contenido.cuenta || '' }))
  if (!(await hayCatalogo(db))) return NextResponse.json({ hayTabla: false, marcas })
  // Para los selectores de las fábricas: solo lo aprobado, sin el panel
  if (request.nextUrl.searchParams.get('aprobados')) return NextResponse.json({ hayTabla: true, recursos: await listarRecursos(db, { soloAprobados: true }), marcas })
  const [recursos, lineas, mezclas] = await Promise.all([listarRecursos(db), listarLineas(db), listarMezclas(db)])
  const matriz = armarMatriz(fichas as never, lineas, recursos, mezclas)
  const lineaDeRecurso = new Map(matriz.flatMap((m) => m.lineas.flatMap((l) => l.ofertas.map((o) => [o.id, `${m.marca_id}:${l.clave}`] as const))))
  const [entregables, prods, panel] = await Promise.all([listarEntregables(db), productos(db), datosPanel(db, recursos, fichas, lineaDeRecurso)])
  return NextResponse.json({ hayTabla: true, hayLineas: !!lineas, matriz, recursos, marcas, entregables: entregables.filter((e) => e.tipo !== 'whatsapp'), productos: prods, panel, puedeEditar: auth.isAdmin })
}

const texto = (x: unknown, max: number) => (typeof x === 'string' ? x.trim().slice(0, max) : '') || null
const lista = (x: unknown, max: number, largo: number) => (Array.isArray(x) ? x.map((s) => String(s).trim().slice(0, largo)).filter(Boolean).slice(0, max) : [])

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Solo un administrador cambia el catálogo de recursos' }, { status: 403 })
  const db = await clienteDe(auth)
  const b = await request.json().catch(() => ({})) as { accion?: string; recurso?: Partial<Recurso>; linea?: Partial<Linea>; mezcla?: Record<string, unknown>; linea_id?: string; recurso_id?: string; tipo?: string; cantidad?: number; material?: string }
  const ahora = new Date().toISOString()

  // Fábrica: piezas de una línea u oferta, por el camino de la producción continua
  if (b.accion === 'generar') {
    const g = await generarDesdeLinea(db, { linea_id: b.linea_id, recurso_id: b.recurso_id, tipo: b.tipo as never, cantidad: Number(b.cantidad) || 1, material: typeof b.material === 'string' ? b.material : undefined }, { id: auth.agent.id, nombre: auth.agent.nombre })
    return 'error' in g ? NextResponse.json(g, { status: 400 }) : NextResponse.json(g)
  }
  // Líneas
  if (['guardar_linea', 'linea_estado', 'borrar_linea'].includes(String(b.accion))) {
    const l = b.linea || {}
    const lineas = await listarLineas(db)
    if (!lineas) return NextResponse.json({ error: 'Falta activar las líneas: hay que pegar sql/116 en Supabase.' }, { status: 400 })
    const previa = l.id ? lineas.find((x) => x.id === l.id) : undefined
    if (l.id && !previa) return NextResponse.json({ error: 'No encuentro esa línea' }, { status: 404 })
    if (b.accion === 'linea_estado') {
      if (!previa || !ESTADOS_LINEA.includes(l.estado as never)) return NextResponse.json({ error: 'Falta la línea o su estado' }, { status: 400 })
      const { error } = await db.from('marketing_lineas').update({ estado: l.estado, actualizado_en: ahora }).eq('id', previa.id)
      return error ? NextResponse.json({ error: error.message }, { status: 500 }) : NextResponse.json({ ok: true })
    }
    if (b.accion === 'borrar_linea') {
      if (!previa) return NextResponse.json({ error: 'Falta la línea' }, { status: 400 })
      const { count } = await db.from('marketing_recursos').select('id', { count: 'exact', head: true }).eq('linea_id', previa.id).neq('estado', 'archivado')
      if (count) return NextResponse.json({ error: `La línea tiene ${count} oferta(s): muévelas o archívalas primero, o archiva la línea.` }, { status: 400 })
      const { error } = await db.from('marketing_lineas').delete().eq('id', previa.id)
      return error ? NextResponse.json({ error: error.message }, { status: 500 }) : NextResponse.json({ ok: true })
    }
    const marca = String(l.marca_id || previa?.marca_id || '')
    const nombre = texto(l.nombre, 120)
    const clave = previa?.clave || String(l.clave || nombre || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)
    const peso = Number(l.peso)
    if (!marca || !nombre || !/^[a-z0-9-]{2,40}$/.test(clave)) return NextResponse.json({ error: 'Falta la marca o el nombre de la línea' }, { status: 400 })
    if (!Number.isFinite(peso) || peso < 0 || peso > 100) return NextResponse.json({ error: 'El peso va de 0 a 100 %' }, { status: 400 })
    if (lineas.some((x) => x.id !== previa?.id && x.marca_id === marca && x.clave === clave)) return NextResponse.json({ error: 'Esa marca ya tiene una línea con ese nombre' }, { status: 400 })
    const fila = { marca_id: marca, clave, nombre, publico: texto(l.publico, 300), peso, encuesta: texto(l.encuesta, 300), nota: texto(l.nota, 600),
      estado: ESTADOS_LINEA.includes(l.estado as never) ? l.estado : previa?.estado || 'propuesta', orden: Number.isFinite(Number(l.orden)) ? Math.round(Number(l.orden)) : previa?.orden ?? 100 }
    const { data, error } = previa ? await db.from('marketing_lineas').update({ ...fila, actualizado_en: ahora }).eq('id', previa.id).select('id').single() : await db.from('marketing_lineas').insert(fila).select('id').single()
    return error ? NextResponse.json({ error: error.message }, { status: 500 }) : NextResponse.json({ ok: true, id: data?.id })
  }
  // Mezcla de intenciones de una marca
  if (b.accion === 'guardar_mezcla' || b.accion === 'aprobar_mezcla') {
    const x = b.mezcla || {}
    const marca = String(x.marca_id || '')
    if (!marca) return NextResponse.json({ error: 'Falta la marca' }, { status: 400 })
    const valores = Object.fromEntries(INTENCIONES.map((i) => [i, Math.max(0, Math.min(100, Number(x[i]) || 0))]))
    const suma = Object.values(valores).reduce((s, v) => s + v, 0)
    if (b.accion === 'aprobar_mezcla' && Math.round(suma) !== 100) return NextResponse.json({ error: `La mezcla suma ${suma} %: tiene que sumar 100 % para aprobarla.` }, { status: 400 })
    const fila = { marca_id: marca, ...valores, nota: texto(x.nota, 300), ...(b.accion === 'aprobar_mezcla' ? { estado: 'aprobada' } : {}), actualizado_en: ahora }
    const { data: ya } = await db.from('marketing_mezcla').select('id').eq('marca_id', marca).maybeSingle()
    const { error } = ya ? await db.from('marketing_mezcla').update(fila).eq('id', ya.id) : await db.from('marketing_mezcla').insert(fila)
    return error ? NextResponse.json({ error: /does not exist|schema cache/i.test(error.message) ? 'Falta activar la mezcla: hay que pegar sql/116 en Supabase.' : error.message }, { status: 500 }) : NextResponse.json({ ok: true })
  }

  const r = b.recurso || {}

  const todos = await listarRecursos(db)
  const previo = r.id ? todos.find((x) => x.id === r.id) : undefined
  if (r.id && !previo) return NextResponse.json({ error: 'No encuentro ese recurso' }, { status: 404 })

  if (b.accion === 'borrar') {
    if (!previo) return NextResponse.json({ error: 'Falta la oferta' }, { status: 400 })
    if (previo.estado === 'aprobado') return NextResponse.json({ error: 'Una oferta aprobada no se borra: archívala (sus piezas publicadas siguen respondiendo).' }, { status: 400 })
    const { error } = await db.from('marketing_recursos').delete().eq('id', previo.id)
    return error ? NextResponse.json({ error: error.message }, { status: 500 }) : NextResponse.json({ ok: true })
  }
  if (b.accion === 'archivar' || b.accion === 'propuesta') {
    if (!previo) return NextResponse.json({ error: 'Falta el recurso' }, { status: 400 })
    const { error } = await db.from('marketing_recursos').update({ estado: b.accion === 'archivar' ? 'archivado' : 'propuesta', actualizado_en: new Date().toISOString() }).eq('id', previo.id)
    return error ? NextResponse.json({ error: error.message }, { status: 500 }) : NextResponse.json({ ok: true })
  }
  if (b.accion !== 'guardar' && b.accion !== 'aprobar') return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })

  const fila = {
    palabra: normalPalabra(r.palabra), nombre: texto(r.nombre, 160) || '', tipo: TIPOS_RECURSO.includes(r.tipo as never) ? r.tipo : null,
    entregable_id: texto(r.entregable_id, 200), url: texto(r.url, 500), marcas: lista(r.marcas, 10, 60),
    producto_tabla: TABLAS_PRODUCTO.includes(r.producto_tabla as never) ? r.producto_tabla : null, producto_id: texto(r.producto_id, 80),
    respuesta_publica: texto(r.respuesta_publica, 300), mensaje_privado: texto(r.mensaje_privado, 900), preguntas: lista(r.preguntas, 3, 200),
    entrega_tras_preguntas: r.entrega_tras_preguntas !== false, alias: [...new Set(lista(r.alias, 60, 30).map(normalPalabra).filter(Boolean))], nota: texto(r.nota, 600),
    orden: Number.isFinite(Number(r.orden)) ? Math.round(Number(r.orden)) : previo?.orden ?? 100,
    ...(r.linea_id !== undefined ? { linea_id: r.linea_id || null } : {}),
  }
  // Una oferta cuelga de una línea de SU marca (una palabra = un regalo = una línea = una marca)
  if (fila.linea_id) {
    const l = ((await listarLineas(db)) || []).find((x) => x.id === fila.linea_id)
    if (!l) return NextResponse.json({ error: 'Esa línea no existe' }, { status: 400 })
    if (!fila.marcas.length) fila.marcas = [l.marca_id]
    if (fila.marcas.length !== 1 || fila.marcas[0] !== l.marca_id) return NextResponse.json({ error: 'La oferta tiene que ser de la misma marca que su línea, y de una sola.' }, { status: 400 })
  }
  if (fila.url && !/^(https:\/\/|\/)/.test(fila.url)) return NextResponse.json({ error: 'El enlace tiene que empezar con https:// o con / (en el dominio del CRM)' }, { status: 400 })
  const aprobar = b.accion === 'aprobar' || previo?.estado === 'aprobado'
  const problemas = problemasDe({ ...fila, id: previo?.id } as Partial<Recurso>, todos, { paraAprobar: aprobar })
  if (problemas.length) return NextResponse.json({ error: problemas.join(' '), problemas }, { status: 400 })
  const extra = b.accion === 'aprobar' && previo?.estado !== 'aprobado' ? { estado: 'aprobado', aprobado_por: auth.agent.nombre || auth.agent.id, aprobado_en: ahora } : {}
  const q = previo
    ? db.from('marketing_recursos').update({ ...fila, ...extra, actualizado_en: ahora }).eq('id', previo.id).select('id').single()
    : db.from('marketing_recursos').insert({ ...fila, ...(b.accion === 'aprobar' ? { estado: 'aprobado', aprobado_por: auth.agent.nombre || auth.agent.id, aprobado_en: ahora } : {}) }).select('id').single()
  const { data, error } = await q
  if (error) return NextResponse.json({ error: /duplicate|unique/i.test(error.message) ? `La palabra ${fila.palabra} ya es de otro recurso` : error.message }, { status: 500 })
  return NextResponse.json({ ok: true, id: data?.id })
}
