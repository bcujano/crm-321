// Catálogo de recursos (Marketing → Recursos, SQL 114): lista, edición, aprobación y panel por recurso.
// GET: catálogo, marcas, entregables reales, productos del catálogo de precios y el panel (piezas, comentarios, leads, reuniones y $).
// POST { accion: 'guardar' | 'aprobar' | 'propuesta' | 'archivar', recurso }: solo administradores. Aprobar exige lo mínimo para que el
// recurso responda a clientes (marca, entregable si promete algo, producto, privado y preguntas) y una palabra que no choque con otra.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { listarEntregables } from '@/lib/entregables'
import { normalPalabra, problemasDe, TABLAS_PRODUCTO, TIPOS_RECURSO, listarRecursos, hayCatalogo, type Recurso } from '@/lib/marketing/recursos'
import { calcularPanelRecursos, type CitaPanel, type CobroPanel, type ComentarioPanel, type LeadPanel, type PiezaPanel } from '@/lib/marketing/panel-recursos'

export const maxDuration = 60
type Db = Awaited<ReturnType<typeof clienteDe>>
const DESDE = '2026-10-20'   // desde aquí las piezas llevan palabra clave en sus datos

type Ficha = { id: string; nombre: string; contenido: { cuenta?: string; nombres_anteriores?: string[]; redes?: { ig_id?: string } } }

async function datosPanel(db: Db, recursos: Recurso[], fichas: Ficha[]) {
  const piezasRaw: { codigo: string | null; palabra: string | null; ent: string | null; recurso_id: string | null; marca_id: string | null; cuenta: string | null; ma: string | null }[] = []
  for (let o = 0; o < 4000; o += 1000) {
    const { data } = await db.from('publicaciones_programadas')
      .select('codigo:parametros->>codigo_pieza,palabra:parametros->>palabra_clave,ent:parametros->entregable->>id,recurso_id:parametros->>recurso_id,marca_id:parametros->>marca_id,cuenta:parametros->>cuenta_ig,ma:parametros->marca_agua->>marca')
      .gte('created_at', DESDE).neq('estado', 'cancelado').not('parametros->>palabra_clave', 'is', null).order('created_at', { ascending: true }).range(o, o + 999)
    piezasRaw.push(...((data || []) as typeof piezasRaw))
    if ((data || []).length < 1000) break
  }
  const porCuenta = new Map(fichas.map((f) => [f.contenido.redes?.ig_id, f.id]))
  const porNombre = new Map(fichas.flatMap((f) => [f.nombre, ...(f.contenido.nombres_anteriores || [])].map((n) => [n, f.id] as const)))
  const piezas: PiezaPanel[] = piezasRaw.filter((p) => normalPalabra(p.palabra)).map((p) => ({ codigo: p.codigo, palabra: String(p.palabra), entregable_id: p.ent, recurso_id: p.recurso_id,
    marca_id: p.marca_id || porCuenta.get(p.cuenta || undefined) || porNombre.get(p.ma || '') || null }))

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
  return { ...calcularPanelRecursos({ recursos, marcas: fichas, piezas, comentarios, leads, citas, cobros }), desde: DESDE, sinCitas }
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
  const recursos = await listarRecursos(db)
  const [entregables, prods, panel] = await Promise.all([listarEntregables(db), productos(db), datosPanel(db, recursos, fichas)])
  return NextResponse.json({ hayTabla: true, recursos, marcas, entregables: entregables.filter((e) => e.tipo !== 'whatsapp'), productos: prods, panel, puedeEditar: auth.isAdmin })
}

const texto = (x: unknown, max: number) => (typeof x === 'string' ? x.trim().slice(0, max) : '') || null
const lista = (x: unknown, max: number, largo: number) => (Array.isArray(x) ? x.map((s) => String(s).trim().slice(0, largo)).filter(Boolean).slice(0, max) : [])

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Solo un administrador cambia el catálogo de recursos' }, { status: 403 })
  const db = await clienteDe(auth)
  const b = await request.json().catch(() => ({})) as { accion?: string; recurso?: Partial<Recurso> }
  const r = b.recurso || {}
  const todos = await listarRecursos(db)
  const previo = r.id ? todos.find((x) => x.id === r.id) : undefined
  if (r.id && !previo) return NextResponse.json({ error: 'No encuentro ese recurso' }, { status: 404 })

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
  }
  if (fila.url && !/^(https:\/\/|\/)/.test(fila.url)) return NextResponse.json({ error: 'El enlace tiene que empezar con https:// o con / (en el dominio del CRM)' }, { status: 400 })
  const aprobar = b.accion === 'aprobar' || previo?.estado === 'aprobado'
  const problemas = problemasDe({ ...fila, id: previo?.id } as Partial<Recurso>, todos, { paraAprobar: aprobar })
  if (problemas.length) return NextResponse.json({ error: problemas.join(' '), problemas }, { status: 400 })
  const ahora = new Date().toISOString()
  const extra = b.accion === 'aprobar' && previo?.estado !== 'aprobado' ? { estado: 'aprobado', aprobado_por: auth.agent.nombre || auth.agent.id, aprobado_en: ahora } : {}
  const q = previo
    ? db.from('marketing_recursos').update({ ...fila, ...extra, actualizado_en: ahora }).eq('id', previo.id).select('id').single()
    : db.from('marketing_recursos').insert({ ...fila, ...(b.accion === 'aprobar' ? { estado: 'aprobado', aprobado_por: auth.agent.nombre || auth.agent.id, aprobado_en: ahora } : {}) }).select('id').single()
  const { data, error } = await q
  if (error) return NextResponse.json({ error: /duplicate|unique/i.test(error.message) ? `La palabra ${fila.palabra} ya es de otro recurso` : error.message }, { status: 500 })
  return NextResponse.json({ ok: true, id: data?.id })
}
