// Una landing de 321: leer, guardar, estimar/generar textos con IA, publicar y borrar.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { verifyAuth } from '@/lib/auth-helpers'
import { fichaDe } from '@/lib/landings/fuentes'
import { estimarTextos, generarTextos } from '@/lib/landings/ia'
import { getMarcaLanding, urlPublica, verificarPublicacion } from '@/lib/landings/servidor'
import { ANGULOS, OBJETIVOS, type AnguloLanding, type Landing, type LandingTextos, type ObjetivoLanding } from '@/lib/landings/tipos'
import { DISENOS, esDiseno } from '@/lib/landings/disenos'

async function cargar(id: string): Promise<Landing | null> {
  const { data } = await getServiceClient().from('landings').select('*').eq('id', id).maybeSingle()
  return (data as Landing | null) || null
}
const txt = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)
const https = (v: unknown) => (typeof v === 'string' && /^https:\/\//.test(v) ? v.slice(0, 600) : '')
const arrTxt = (v: unknown, n: number, largo: number) => (Array.isArray(v) ? v.map((x) => txt(x, largo)).filter(Boolean).slice(0, n) : [])

/** Lo que llega del navegador nunca se guarda tal cual: se limpia cada campo. */
function limpiarTextos(x: Partial<LandingTextos>): LandingTextos {
  const par = (v: unknown, n: number) => (Array.isArray(v) ? v.map((p) => ({ titulo: txt((p as { titulo?: string })?.titulo, 80), texto: txt((p as { texto?: string })?.texto, 300) })).filter((p) => p.titulo || p.texto).slice(0, n) : [])
  const urg = x.urgencia && x.urgencia.texto && x.urgencia.hasta && !isNaN(new Date(x.urgencia.hasta).getTime()) ? { texto: txt(x.urgencia.texto, 90), hasta: new Date(x.urgencia.hasta).toISOString() } : undefined
  return {
    hero_titulo: txt(x.hero_titulo, 120), hero_titulos: arrTxt(x.hero_titulos, 3, 120), hero_subtitulo: txt(x.hero_subtitulo, 260), promesa: txt(x.promesa, 240),
    beneficios: par(x.beneficios, 8), para_quien: arrTxt(x.para_quien, 6, 150), no_es_para: arrTxt(x.no_es_para, 4, 150), incluye: arrTxt(x.incluye, 8, 120), proceso: par(x.proceso, 5),
    faq: Array.isArray(x.faq) ? x.faq.map((f) => ({ q: txt(f?.q, 160), a: txt(f?.a, 400) })).filter((f) => f.q && f.a).slice(0, 8) : [],
    testimonios: Array.isArray(x.testimonios) ? x.testimonios.map((f) => ({ nombre: txt(f?.nombre, 80), cargo: txt(f?.cargo, 80) || undefined, texto: txt(f?.texto, 400) })).filter((f) => f.nombre && f.texto).slice(0, 6) : [],
    cifras: Array.isArray(x.cifras) ? x.cifras.map((f) => ({ valor: txt(f?.valor, 24), etiqueta: txt(f?.etiqueta, 60) })).filter((f) => f.valor && f.etiqueta).slice(0, 4) : [],
    garantia: txt(x.garantia, 240), cta_texto: txt(x.cta_texto, 40),
    fotos: { hero: https(x.fotos?.hero), cierre: https(x.fotos?.cierre), galeria: (x.fotos?.galeria || []).map(https).filter(Boolean).slice(0, 10), planos: (x.fotos?.planos || []).map(https).filter(Boolean).slice(0, 10) },
    video_url: https(x.video_url), urgencia: urg, color_acento: /^#[0-9a-f]{6}$/i.test(x.color_acento || '') ? x.color_acento : undefined,
    unidades: Array.isArray(x.unidades) ? x.unidades.map((u) => ({ nombre: txt(u?.nombre, 60), area: txt(u?.area, 30) || undefined, dormitorios: txt(u?.dormitorios, 10) || undefined, banos: txt(u?.banos, 10) || undefined, precio: Number(u?.precio) > 0 ? Number(u.precio) : undefined, estado: (['disponible', 'reservada', 'vendida'] as const).includes(u?.estado as 'vendida') ? u.estado : 'disponible', nota: txt(u?.nota, 80) || undefined })).filter((u) => u.nombre).slice(0, 60) : [],
    plan_pagos: Array.isArray(x.plan_pagos) ? x.plan_pagos.map((p) => ({ etiqueta: txt(p?.etiqueta, 40), valor: txt(p?.valor, 60) })).filter((p) => p.etiqueta && p.valor).slice(0, 8) : [],
    avance: Array.isArray(x.avance) ? x.avance.map((h) => ({ etapa: txt(h?.etapa, 80), estado: (['hecho', 'en_curso', 'proximo'] as const).includes(h?.estado as 'hecho') ? h.estado : 'proximo', fecha: txt(h?.fecha, 30) || undefined, detalle: txt(h?.detalle, 200) || undefined })).filter((h) => h.etapa).slice(0, 12) : [],
    amenidades: arrTxt(x.amenidades, 18, 60),
    ubicacion: x.ubicacion ? { texto: txt(x.ubicacion.texto, 400) || undefined, puntos: (x.ubicacion.puntos || []).map((p) => ({ lugar: txt(p?.lugar, 60), distancia: txt(p?.distancia, 30) })).filter((p) => p.lugar && p.distancia).slice(0, 8), mapa_url: https(x.ubicacion.mapa_url) || undefined } : undefined,
    inversion: x.inversion ? { ticket_minimo: txt(x.inversion.ticket_minimo, 60) || undefined, plazo: txt(x.inversion.plazo, 80) || undefined, estructura: txt(x.inversion.estructura, 900) || undefined, uso_fondos: (x.inversion.uso_fondos || []).map((u) => ({ concepto: txt(u?.concepto, 60), pct: Math.max(0, Math.min(100, Number(u?.pct) || 0)) })).filter((u) => u.concepto && u.pct > 0).slice(0, 8), riesgos: arrTxt(x.inversion.riesgos, 10, 240), aviso_legal: txt(x.inversion.aviso_legal, 1200) || undefined } : undefined,
    equipo: Array.isArray(x.equipo) ? x.equipo.map((p) => ({ nombre: txt(p?.nombre, 80), cargo: txt(p?.cargo, 80) || undefined, bio: txt(p?.bio, 300) || undefined, foto: https(p?.foto) || undefined })).filter((p) => p.nombre).slice(0, 9) : [],
    documentos: Array.isArray(x.documentos) ? x.documentos.map((d) => ({ nombre: txt(d?.nombre, 80), url: https(d?.url) })).filter((d) => d.nombre && d.url).slice(0, 10) : [],
  }
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const a = await verifyAuth(request)
  if (!a) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const l = await cargar((await params).id)
  if (!l) return NextResponse.json({ error: 'No encontrada' }, { status: 404 })
  const ficha = await fichaDe(l)
  const db = getServiceClient()
  const { data: met } = await db.from('landings_metricas').select('dia,titular_idx,vistas,clics,envios').eq('landing_id', l.id).order('dia', { ascending: false }).limit(200)
  return NextResponse.json({
    landing: l, ficha, url: urlPublica(l.slug), url_vista_previa: `${urlPublica(l.slug)}?vp=${l.token_vista_previa}`, estimacion: estimarTextos(ficha), metricas: met || [], angulos: ANGULOS, objetivos: OBJETIVOS,
    estilos: DISENOS, es_admin: a.isAdmin, marca_ok: !!(await getMarcaLanding()).nombre,
  })
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const a = await verifyAuth(request)
  if (!a) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { id } = await params
  const b = await request.json().catch(() => ({}))
  const c: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (typeof b.titulo === 'string') c.titulo = txt(b.titulo, 120)
  if (b.landing) c.landing = limpiarTextos(b.landing)
  if (b.estilo && esDiseno(b.estilo)) c.estilo = b.estilo
  if (b.objetivo in OBJETIVOS) c.objetivo = b.objetivo as ObjetivoLanding
  if (b.angulo in ANGULOS) c.angulo = b.angulo as AnguloLanding
  if (typeof b.wa_mensaje === 'string') c.wa_mensaje = txt(b.wa_mensaje, 240) || null
  if (b.ficha_manual && typeof b.ficha_manual === 'object') {
    const m = b.ficha_manual as { descripcion?: string; categoria?: string; ubicacion?: string; precio?: { valor?: number; etiqueta?: string }; fotos?: string[]; specs?: { etiqueta: string; valor: string }[]; video?: string }
    c.ficha_manual = {
      descripcion: txt(m.descripcion, 2000), categoria: txt(m.categoria, 80), ubicacion: txt(m.ubicacion, 120) || null, video: https(m.video) || null,
      precio: m.precio && Number(m.precio.valor) > 0 ? { valor: Number(m.precio.valor), etiqueta: txt(m.precio.etiqueta, 60) || `$${Number(m.precio.valor).toLocaleString('es-EC')}` } : null,
      fotos: (m.fotos || []).map(https).filter(Boolean).slice(0, 12), specs: (m.specs || []).map((s) => ({ etiqueta: txt(s.etiqueta, 40), valor: txt(s.valor, 80) })).filter((s) => s.etiqueta && s.valor).slice(0, 10),
    }
  }
  const { error } = await getServiceClient().from('landings').update(c).eq('id', id)
  return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true })
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const a = await verifyAuth(request)
  if (!a) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!a.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const l = await cargar((await params).id)
  if (l?.estado === 'publicado') return NextResponse.json({ error: 'Una landing publicada no se borra: primero vuélvela a borrador o archívala.' }, { status: 400 })
  const { error } = await getServiceClient().from('landings').delete().eq('id', (await params).id)
  return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true })
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const a = await verifyAuth(request)
  if (!a) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { id } = await params
  const b = await request.json().catch(() => ({}))
  const l = await cargar(id)
  if (!l) return NextResponse.json({ error: 'No encontrada' }, { status: 404 })
  const db = getServiceClient()
  try {
    if (b.accion === 'generar') {
      const ficha = await fichaDe(l)
      const r = await generarTextos({ tipo: l.tipo, angulo: l.angulo || 'servicio', objetivo: l.objetivo, ficha, marca: (await getMarcaLanding()).nombre, agentId: a.agent.id, maxUsd: typeof b.max_usd === 'number' ? b.max_usd : undefined })
      // La propuesta NO se guarda sola: vuelve al editor y la persona decide si la acepta (igual que en Academy).
      return NextResponse.json({ textos: r.textos, costo_usd: r.costo_usd })
    }
    if (b.accion === 'estado') {
      if (!a.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
      const estado = b.estado as 'borrador' | 'publicado' | 'archivado'
      if (!['borrador', 'publicado', 'archivado'].includes(estado)) return NextResponse.json({ error: 'Estado inválido' }, { status: 400 })
      if (estado === 'publicado') {
        const faltan = await verificarPublicacion(l)
        if (faltan.length) return NextResponse.json({ error: 'Todavía no se puede publicar', faltan }, { status: 422 })
      }
      const { error } = await db.from('landings').update({ estado, updated_at: new Date().toISOString(), ...(estado === 'publicado' && !l.publicado_at ? { publicado_at: new Date().toISOString() } : {}) }).eq('id', id)
      return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true })
    }
    return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 }) }
}
