// Ebooks como negocio: catálogo, publicaciones por plataforma, ventas por mes y supuestos de proyección. Solo dirección (administradores de Academy).
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { PLATAFORMAS, SUPUESTOS_VACIOS, type Plataforma } from '@/lib/academy/ebooks-negocio'

const SIN_TABLAS = (e: { code?: string; message?: string } | null) => !!e && (e.code === '42P01' || /does not exist|schema cache/i.test(e.message || ''))
const numN = (v: unknown): number | null => (v === '' || v == null || !Number.isFinite(Number(v)) ? null : Number(v))
const num = (v: unknown): number => numN(v) ?? 0
const txt = (v: unknown, max = 300) => String(v ?? '').trim().slice(0, max)

export async function GET(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const db = getServiceClient()
  const [p, b, v, cfg, medios, cursos, libros] = await Promise.all([
    db.from('ebook_productos').select('*').order('created_at', { ascending: false }),
    db.from('ebook_publicaciones').select('*').order('created_at'),
    db.from('ebook_ventas').select('*').order('periodo'),
    db.from('academy_config').select('valor').eq('clave', 'ebook_supuestos').maybeSingle(),
    db.from('academy_medios').select('curso_id,nombre,etiquetas,created_at').eq('uso', 'ebook').eq('tipo', 'documento').order('created_at', { ascending: false }).limit(200),
    db.from('academy_cursos').select('id,titulo'),
    db.from('ebook_libros').select('id,titulo,brief,paginas,estado'),
  ])
  if (SIN_TABLAS(p.error)) return NextResponse.json({ sin_tablas: true })
  const ya = new Set((p.data || []).map((x) => x.curso_id).filter(Boolean))
  const yaLibro = new Set((p.data || []).map((x) => x.libro_id).filter(Boolean))
  const titulo = new Map((cursos.data || []).map((c) => [c.id, c.titulo]))
  // Ebooks que ya se generaron en los cursos y todavía no están en el catálogo del negocio (uno por curso, el más reciente).
  const vistos = new Set<string>(); const disponibles: { curso_id?: string; libro_id?: string; titulo: string; nivel: number | null; paginas: number | null; origen: 'curso' | 'estudio' }[] = []
  for (const m of medios.data || []) {
    if (!m.curso_id || ya.has(m.curso_id) || vistos.has(m.curso_id)) continue
    vistos.add(m.curso_id)
    const et = (m.etiquetas || []) as string[]
    disponibles.push({ curso_id: m.curso_id, titulo: titulo.get(m.curso_id) || m.nombre, nivel: Number(et.find((e) => e.startsWith('nivel-'))?.slice(6)) || null, paginas: Number(et.find((e) => e.startsWith('paginas-'))?.slice(9)) || null, origen: 'curso' })
  }
  for (const l of libros.data || []) { if (!yaLibro.has(l.id)) disponibles.push({ libro_id: l.id, titulo: l.titulo || 'Libro sin título', nivel: (l.brief as { nivel?: number })?.nivel ?? null, paginas: l.paginas ?? null, origen: 'estudio' }) }
  return NextResponse.json({
    productos: p.data || [], publicaciones: b.data || [], ventas: v.data || [], disponibles,
    supuestos: { ...SUPUESTOS_VACIOS, ...((cfg.data?.valor as object) || {}) },
    plataformas: Object.fromEntries(Object.entries(PLATAFORMAS).map(([k, r]) => [k, r])),
  })
}

export async function POST(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const b = await request.json().catch(() => ({}))
  const db = getServiceClient()
  const quitar = (r: { error: { message: string } | null }) => (r.error ? NextResponse.json({ error: r.error.message }, { status: 400 }) : NextResponse.json({ ok: true }))

  switch (b.accion) {
    case 'producto': {
      const f = {
        titulo: txt(b.titulo, 200), curso_id: b.curso_id || null, libro_id: b.libro_id || null, nivel: numN(b.nivel), autor: txt(b.autor, 120) || null, paginas: numN(b.paginas), peso_mb: numN(b.peso_mb),
        uso_ia: ['sin_ia', 'asistida', 'generada'].includes(b.uso_ia) ? b.uso_ia : 'asistida', costo_produccion_usd: Math.max(0, num(b.costo_produccion_usd)), notas: txt(b.notas, 600) || null,
      }
      if (!f.titulo) return NextResponse.json({ error: 'Falta el título' }, { status: 400 })
      return quitar(b.id ? await db.from('ebook_productos').update(f).eq('id', b.id) : await db.from('ebook_productos').insert(f))
    }
    case 'producto_borrar': return quitar(await db.from('ebook_productos').delete().eq('id', b.id))
    case 'publicacion': {
      if (!(b.plataforma in PLATAFORMAS)) return NextResponse.json({ error: 'Plataforma desconocida' }, { status: 400 })
      const f = {
        producto_id: b.producto_id, plataforma: b.plataforma as Plataforma, url: txt(b.url, 500) || null, precio_usd: Math.max(0, num(b.precio_usd)),
        regalia_pct: numN(b.regalia_pct), cargo_fijo_usd: numN(b.cargo_fijo_usd), cargo_por_mb_usd: numN(b.cargo_por_mb_usd), costo_impresion_usd: numN(b.costo_impresion_usd),
        fecha_publicacion: b.fecha_publicacion || null, activo: b.activo !== false,
      }
      if (!f.producto_id) return NextResponse.json({ error: 'Falta el ebook' }, { status: 400 })
      return quitar(b.id ? await db.from('ebook_publicaciones').update(f).eq('id', b.id) : await db.from('ebook_publicaciones').insert(f))
    }
    case 'publicacion_borrar': return quitar(await db.from('ebook_publicaciones').delete().eq('id', b.id))
    case 'venta': {
      const periodo = String(b.periodo || '').slice(0, 7)
      if (!/^\d{4}-\d{2}$/.test(periodo) || !b.publicacion_id) return NextResponse.json({ error: 'Falta el mes o la publicación' }, { status: 400 })
      const f = { publicacion_id: b.publicacion_id, periodo: `${periodo}-01`, unidades: Math.max(0, Math.round(num(b.unidades))), devoluciones: Math.max(0, Math.round(num(b.devoluciones))), bruto_usd: numN(b.bruto_usd), neto_usd: numN(b.neto_usd), nota: txt(b.nota, 300) || null }
      return quitar(await db.from('ebook_ventas').upsert(f, { onConflict: 'publicacion_id,periodo' }))
    }
    case 'venta_borrar': return quitar(await db.from('ebook_ventas').delete().eq('id', b.id))
    case 'supuestos': {
      const s = b.supuestos || {}
      const valor = { visitas_mes: Math.max(0, num(s.visitas_mes)), conversion_pct: Math.min(100, Math.max(0, num(s.conversion_pct))), gasto_ads_mes: Math.max(0, num(s.gasto_ads_mes)), costo_clic_usd: Math.max(0, num(s.costo_clic_usd)), meta_mensual_usd: Math.max(0, num(s.meta_mensual_usd)) }
      return quitar(await db.from('academy_config').upsert({ clave: 'ebook_supuestos', valor, updated_at: new Date().toISOString() }))
    }
    default: return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
  }
}
