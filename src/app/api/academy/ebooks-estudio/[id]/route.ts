// Estudio de ebooks: un libro. GET = leerlo; PATCH = guardar lo que editó la persona; POST = pasos de IA y generación.
// Cada paso de IA muestra su costo antes (accion 'estimar') y recibe `max_usd`: si el costo real máximo lo supera, no se hace.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { limpiarBrief } from '@/lib/ebook/estudio/brief'
import { guiaDeVoz, textoGuiaVoz } from '@/lib/ebook/estudio/humanidad'
import { COSTO_IMAGEN_BAJA_USD, estimarRegalo, generarPromptsRegalo, ilustrarBloque, redactarAgenteRegalo, estimarHumanizar, humanizarCapitulo, estimarCapitulo, estimarExtras, estimarInvestigacion, estimarLibroCompleto, estimarPlan, ilustrarCapitulo, investigarCapitulo, planificar, redactarCapitulo, redactarExtras, COSTO_IMAGEN_USD } from '@/lib/ebook/estudio/ia'
import { generarArchivos, libroDe, markdownDe, portadaVista, subirImagenBloque, subirImagenCapitulo, vistaPrevia } from '@/lib/ebook/estudio/servicio'
import { numerosDe } from '@/lib/ebook/estudio/calidad'
import type { CapituloLibro, Esquema, Hecho, LibroFila, PortadaAjustes, ProLibro, Regalo, Tipografia, TipoRegalo } from '@/lib/ebook/estudio/tipos'

const MAX_VERSIONES = 5
const t = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)
const hex = (v: unknown) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined)
const lista = (v: unknown, n: number, largo: number) => (Array.isArray(v) ? v.map((x) => t(x, largo)).filter(Boolean).slice(0, n) : [])

const TIPOS_REGALO: TipoRegalo[] = ['prompts', 'agente', 'html', 'descarga', 'enlace', 'texto']
const https = (v: unknown) => (/^https:\/\//.test(String(v || '')) ? t(v, 600) : undefined)
/** Regalos del libro con tipos y largos seguros (lo que llega del navegador nunca se guarda tal cual). */
export function limpiarRegalos(x: unknown): Regalo[] {
  if (!Array.isArray(x)) return []
  return (x as Partial<Regalo>[]).slice(0, 12).map((r, i): Regalo | null => {
    const tipo = TIPOS_REGALO.includes(r?.tipo as TipoRegalo) ? (r!.tipo as TipoRegalo) : null
    if (!tipo || !t(r?.titulo, 100)) return null
    const cap = Number.isInteger(Number(r?.capitulo)) && r?.capitulo !== null && Number(r?.capitulo) >= 0 ? Number(r?.capitulo) : null
    const base: Regalo = { id: /^[a-z0-9-]{4,40}$/.test(String(r?.id || '')) ? String(r?.id) : `r-${Date.now().toString(36)}${i}`, tipo, titulo: t(r?.titulo, 100), descripcion: t(r?.descripcion, 400), capitulo: cap }
    if (tipo === 'prompts') base.prompts = (Array.isArray(r?.prompts) ? r!.prompts! : []).slice(0, 30).map((p) => ({ titulo: t(p?.titulo, 80), prompt: t(p?.prompt, 1500) })).filter((p) => p.titulo && p.prompt)
    if (tipo === 'agente') base.agente = { nombre: t(r?.agente?.nombre, 60) || 'Asistente', instrucciones: t(r?.agente?.instrucciones, 2500), saludo: t(r?.agente?.saludo, 300), sugerencias: (Array.isArray(r?.agente?.sugerencias) ? r!.agente!.sugerencias : []).slice(0, 4).map((z) => t(z, 100)).filter(Boolean) }
    if (tipo === 'descarga' || tipo === 'enlace') base.url = https(r?.url)
    if (tipo === 'texto') base.texto = t(r?.texto, 4000)
    if (tipo === 'html') base.html_url = https(r?.html_url)
    if (/^[0-9a-f-]{36}$/i.test(String(r?.biblioteca_id || ''))) base.biblioteca_id = String(r?.biblioteca_id)
    const palabra = String(r?.palabra || '').trim().toUpperCase()
    if (/^[A-Z0-9]{2,20}$/.test(palabra)) base.palabra = palabra
    return base
  }).filter((r): r is Regalo => !!r)
}
function limpiarTipografia(x: Partial<Tipografia> | undefined, previo?: Tipografia): Tipografia | undefined {
  if (!x) return previo
  const n = Number(x.texto)
  return { texto: Number.isFinite(n) ? Math.min(12.5, Math.max(8.5, n)) : undefined, interlineado: (['compacto', 'normal', 'amplio'] as const).includes(x.interlineado as 'normal') ? x.interlineado : undefined, alinear: x.alinear === 'justificado' ? 'justificado' : undefined }
}

/** Deja los ajustes «pro» con tipos y largos seguros. Las versiones guardadas NO viajan por aquí (solo las crea y restaura el servidor). */
function limpiarPro(x: Partial<ProLibro>, previo?: ProLibro): ProLibro {
  const pr = (x.portada || {}) as PortadaAjustes, v = x.venta || {}
  return {
    ...(previo || {}),
    portada: x.portada ? { titulo: t(pr.titulo, 90) || undefined, subtitulo: t(pr.subtitulo, 160) || undefined, etiqueta: t(pr.etiqueta, 40) || undefined, autor: t(pr.autor, 80) || undefined, fondo: hex(pr.fondo), acento: hex(pr.acento) } : previo?.portada,
    venta: x.venta ? { titulo_venta: t(v.titulo_venta, 200) || undefined, descripcion: t(v.descripcion, 4000) || undefined, palabras_clave: lista(v.palabras_clave, 7, 50), categorias: lista(v.categorias, 3, 120), precio: t(v.precio, 30) || undefined, isbn: t(v.isbn, 30) || undefined } : previo?.venta,
    regalos: x.regalos !== undefined ? limpiarRegalos(x.regalos) : previo?.regalos,
    tipografia: limpiarTipografia(x.tipografia, previo?.tipografia),
    voz: x.voz ? { muestras: t(x.voz.muestras, 9000) } : previo?.voz,
    declaracion: x.declaracion ? { texto: t(x.declaracion.texto, 1200) || undefined } : previo?.declaracion,
    notas: x.notas !== undefined ? t(x.notas, 6000) : previo?.notas,
    etiquetas: x.etiquetas ? lista(x.etiquetas, 8, 30) : previo?.etiquetas,
  }
}

export const maxDuration = 300

async function cargar(id: string): Promise<LibroFila | null> {
  const { data } = await getServiceClient().from('ebook_libros').select('*').eq('id', id).maybeSingle()
  return (data as LibroFila | null) || null
}
async function guardar(id: string, cambios: Record<string, unknown>, sumaCosto = 0) {
  const db = getServiceClient()
  if (sumaCosto) { const { data } = await db.from('ebook_libros').select('costo_ia_usd').eq('id', id).maybeSingle(); cambios.costo_ia_usd = Math.round((Number(data?.costo_ia_usd || 0) + sumaCosto) * 10000) / 10000 }
  const { error } = await db.from('ebook_libros').update({ ...cambios, updated_at: new Date().toISOString() }).eq('id', id)
  if (error) throw new Error(error.message)
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const f = await cargar((await params).id)
  if (!f) return NextResponse.json({ error: 'Libro no encontrado' }, { status: 404 })
  return NextResponse.json({ libro: f, estimaciones: { plan: estimarPlan(f.brief), investigar_uno: estimarInvestigacion(1), capitulo: estimarCapitulo(f.brief, 2), humanizar_1: estimarHumanizar(1), humanizar_5: estimarHumanizar(5), regalo: estimarRegalo(), imagen_baja_usd: COSTO_IMAGEN_BAJA_USD, extras: estimarExtras(f.brief), imagen_usd: COSTO_IMAGEN_USD, completo: estimarLibroCompleto(f.brief, true) } })
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const { id } = await params
  const b = await request.json().catch(() => ({}))
  const c: Record<string, unknown> = {}
  if (b.brief) c.brief = limpiarBrief(b.brief)
  if (b.esquema) { const e = b.esquema as Esquema; c.esquema = e; c.titulo = String(e.titulo || '').slice(0, 100) }
  if (Array.isArray(b.hechos)) c.hechos = (b.hechos as Hecho[]).map((h) => ({ ...h, aprobado: !!h.aprobado }))
  if (Array.isArray(b.capitulos)) c.capitulos = b.capitulos as CapituloLibro[]
  if (b.extras || b.pro) {
    const f = await cargar(id)
    if (!f) return NextResponse.json({ error: 'Libro no encontrado' }, { status: 404 })
    const ex = (b.extras || {}) as Record<string, unknown>
    const glos = Array.isArray(ex.glosario) ? (ex.glosario as { termino?: string; definicion?: string }[]).map((g) => ({ termino: t(g.termino, 40), definicion: t(g.definicion, 220) })).filter((g) => g.termino && g.definicion).slice(0, 30) : undefined
    c.extras = {
      ...(f.extras || {}),
      ...(b.extras ? { introduccion: t(ex.introduccion, 2500) || undefined, cierre: t(ex.cierre, 1500) || undefined, contraportada: t(ex.contraportada, 700) || undefined, ...(glos ? { glosario: glos } : {}) } : {}),
      pro: b.pro ? limpiarPro(b.pro, f.extras?.pro) : f.extras?.pro,
    }
  }
  if (b.estado) c.estado = b.estado
  try { await guardar(id, c) } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 400 }) }
  return NextResponse.json({ ok: true })
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const { error } = await getServiceClient().from('ebook_libros').delete().eq('id', (await params).id)
  return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true })
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const { id } = await params
  const b = await request.json().catch(() => ({}))
  const f = await cargar(id)
  if (!f) return NextResponse.json({ error: 'Libro no encontrado' }, { status: 404 })
  const o = { agentId: u.id, maxUsd: typeof b.max_usd === 'number' ? b.max_usd : undefined }
  const i = Number(b.capitulo)
  try {
    switch (b.accion) {
      case 'estimar_paso': {
        const h = (f.hechos || []).filter((x) => x.aprobado && x.capitulo === i).length
        const conDato = (f.esquema?.capitulos || []).filter((c) => c.dato_a_buscar).length
        return NextResponse.json({ plan: estimarPlan(f.brief), investigar_todo: estimarInvestigacion(conDato), investigar_uno: estimarInvestigacion(1), capitulo: estimarCapitulo(f.brief, h), extras: estimarExtras(f.brief), imagen_usd: COSTO_IMAGEN_USD })
      }
      case 'planificar': {
        const r = await planificar(f.brief, o)
        const caps: CapituloLibro[] = r.esquema.capitulos.map((c) => ({ titulo: c.titulo, bajada: '', bloques: [], redactado: false }))
        await guardar(id, { esquema: r.esquema, titulo: r.esquema.titulo, capitulos: caps, hechos: [], extras: f.extras?.pro ? { pro: f.extras.pro } : {}, estado: 'esquema' }, r.costo_usd)
        return NextResponse.json({ ok: true, costo_usd: r.costo_usd })
      }
      case 'investigar': {
        if (!f.esquema) return NextResponse.json({ error: 'Primero arma el esquema.' }, { status: 400 })
        const r = await investigarCapitulo(f.brief, f.esquema, i, o)
        const previos = (f.hechos || []).filter((h) => h.capitulo !== i)
        const nuevos: Hecho[] = r.hechos.map((h, k) => ({ ...h, id: `${i}-${Date.now().toString(36)}-${k}`, aprobado: false }))
        await guardar(id, { hechos: [...previos, ...nuevos], estado: 'datos' }, r.costo_usd)
        return NextResponse.json({ ok: true, encontrados: nuevos.length, costo_usd: r.costo_usd })
      }
      case 'redactar': {
        if (!f.esquema) return NextResponse.json({ error: 'Primero arma el esquema.' }, { status: 400 })
        const r = await redactarCapitulo(f.brief, f.esquema, i, f.hechos || [], { ...o, instruccion: typeof b.instruccion === 'string' ? b.instruccion : undefined, actual: b.desde_cero ? undefined : f.capitulos[i], voz: textoGuiaVoz(guiaDeVoz(f.extras?.pro?.voz?.muestras || '')), material: f.capitulos[i]?.material })
        const caps = [...f.capitulos]; caps[i] = { ...r.capitulo, imagen_url: caps[i]?.imagen_url, nota: caps[i]?.nota, material: caps[i]?.material }
        await guardar(id, { capitulos: caps, estado: 'redaccion' }, r.costo_usd)
        return NextResponse.json({ ok: true, costo_usd: r.costo_usd })
      }
      case 'humanizar': {
        if (!f.esquema || !f.capitulos[i]?.redactado) return NextResponse.json({ error: 'Primero redacta el capítulo.' }, { status: 400 })
        const r = await humanizarCapitulo(f.brief, f.esquema, i, f.hechos || [], f.capitulos[i], { ...o, voz: textoGuiaVoz(guiaDeVoz(f.extras?.pro?.voz?.muestras || '')) })
        const caps = [...f.capitulos]; caps[i] = r.capitulo
        if (r.cambiados) await guardar(id, { capitulos: caps }, r.costo_usd)
        return NextResponse.json({ ok: true, cambiados: r.cambiados, omitidos: r.omitidos, costo_usd: r.costo_usd })
      }
      case 'extras': {
        if (!f.esquema) return NextResponse.json({ error: 'Primero arma el esquema.' }, { status: 400 })
        const r = await redactarExtras(f.brief, f.esquema, f.capitulos, o)
        await guardar(id, { extras: { ...(f.extras || {}), ...r.extras, pro: f.extras?.pro } }, r.costo_usd)
        return NextResponse.json({ ok: true, costo_usd: r.costo_usd })
      }
      case 'ilustrar': {
        if (!f.esquema) return NextResponse.json({ error: 'Primero arma el esquema.' }, { status: 400 })
        if (o.maxUsd != null && COSTO_IMAGEN_USD > o.maxUsd * 1.5) return NextResponse.json({ error: 'El costo de la imagen pasa de lo que aceptaste.' }, { status: 400 })
        const r = await ilustrarCapitulo(f.brief, f.esquema, i, { agentId: u.id })
        const url = await subirImagenCapitulo(id, i, r.png)
        const caps = [...f.capitulos]; caps[i] = { ...caps[i], imagen_url: url }
        await guardar(id, { capitulos: caps }, r.costo_usd)
        return NextResponse.json({ ok: true, url, costo_usd: r.costo_usd })
      }
      case 'portada_vista': {
        const aj = b.portada ? limpiarPro({ portada: b.portada }).portada : undefined
        const png = await portadaVista(f, aj)
        return NextResponse.json({ png_base64: png.toString('base64') })
      }
      case 'markdown': return NextResponse.json({ texto: await markdownDe(f), nombre: `${(f.titulo || 'libro').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'libro'}.md` })
      case 'subir_imagen': {
        // Imagen propia de un capítulo (PNG/JPG/WEBP en base64, hasta 5 MB). No usa IA.
        const crudo = String(b.base64 || '').replace(/^data:[^,]+,/, '')
        const buf = Buffer.from(crudo, 'base64')
        if (!buf.length || buf.length > 8 * 1024 * 1024) return NextResponse.json({ error: 'La imagen debe pesar menos de 8 MB.' }, { status: 400 })
        let png: Buffer
        try { png = await (await import('sharp')).default(buf).rotate().resize({ width: 1600, withoutEnlargement: true }).png().toBuffer() } catch { return NextResponse.json({ error: 'No se pudo leer la imagen. Usa PNG, JPG o WEBP.' }, { status: 400 }) }
        const url = await subirImagenCapitulo(id, i, png)
        const caps = [...f.capitulos]; caps[i] = { ...caps[i], imagen_url: url }
        await guardar(id, { capitulos: caps })
        return NextResponse.json({ ok: true, url })
      }
      case 'subir_imagen_bloque': {
        const crudo = String(b.base64 || '').replace(/^data:[^,]+,/, '')
        const buf = Buffer.from(crudo, 'base64')
        if (!buf.length || buf.length > 8 * 1024 * 1024) return NextResponse.json({ error: 'La imagen debe pesar menos de 8 MB.' }, { status: 400 })
        let png: Buffer
        try { png = await (await import('sharp')).default(buf).rotate().resize({ width: 1600, withoutEnlargement: true }).png().toBuffer() } catch { return NextResponse.json({ error: 'No se pudo leer la imagen. Usa PNG, JPG o WEBP.' }, { status: 400 }) }
        return NextResponse.json({ ok: true, url: await subirImagenBloque(id, png) })
      }
      case 'ilustrar_bloque': {
        if (o.maxUsd != null && COSTO_IMAGEN_BAJA_USD > o.maxUsd * 1.5) return NextResponse.json({ error: 'El costo de la imagen pasa de lo que aceptaste.' }, { status: 400 })
        const r = await ilustrarBloque(f.brief, String(b.descripcion || ''), { agentId: u.id })
        const url = await subirImagenBloque(id, r.png)
        await guardar(id, {}, r.costo_usd)
        return NextResponse.json({ ok: true, url, costo_usd: r.costo_usd })
      }
      case 'regalo_prompts': {
        if (!f.esquema) return NextResponse.json({ error: 'Primero arma el esquema.' }, { status: 400 })
        const cap = b.capitulo === null || b.capitulo === undefined ? null : Number(b.capitulo)
        const r = await generarPromptsRegalo(f.brief, f.esquema, f.capitulos, Number.isInteger(cap) ? cap : null, Number(b.cantidad) || 10, o)
        await guardar(id, {}, r.costo_usd)
        return NextResponse.json({ ok: true, prompts: r.prompts, costo_usd: r.costo_usd })
      }
      case 'regalo_agente': {
        if (!f.esquema) return NextResponse.json({ error: 'Primero arma el esquema.' }, { status: 400 })
        const r = await redactarAgenteRegalo(f.brief, f.esquema, String(b.idea || ''), o)
        await guardar(id, {}, r.costo_usd)
        return NextResponse.json({ ok: true, agente: r.agente, costo_usd: r.costo_usd })
      }
      case 'version_guardar': {
        const n = numerosDe(f)
        const nueva = { id: `v-${Date.now().toString(36)}`, nombre: t(b.nombre, 60) || `Versión del ${new Date().toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil', day: 'numeric', month: 'short' })}`, fecha: new Date().toISOString(), palabras: n.palabras, esquema: f.esquema, capitulos: f.capitulos, hechos: f.hechos || [] }
        const pro = { ...(f.extras?.pro || {}), versiones: [nueva, ...(f.extras?.pro?.versiones || [])].slice(0, MAX_VERSIONES) }
        await guardar(id, { extras: { ...(f.extras || {}), pro } })
        return NextResponse.json({ ok: true })
      }
      case 'version_restaurar': {
        const v = (f.extras?.pro?.versiones || []).find((x) => x.id === b.version)
        if (!v) return NextResponse.json({ error: 'Esa versión ya no existe.' }, { status: 404 })
        // Antes de volver atrás se guarda el estado actual para no perderlo.
        const n = numerosDe(f)
        const respaldo = { id: `v-${Date.now().toString(36)}`, nombre: 'Antes de restaurar', fecha: new Date().toISOString(), palabras: n.palabras, esquema: f.esquema, capitulos: f.capitulos, hechos: f.hechos || [] }
        const pro = { ...(f.extras?.pro || {}), versiones: [respaldo, ...(f.extras?.pro?.versiones || [])].slice(0, MAX_VERSIONES) }
        await guardar(id, { esquema: v.esquema, titulo: v.esquema?.titulo || f.titulo, capitulos: v.capitulos, hechos: v.hechos, extras: { ...(f.extras || {}), pro } })
        return NextResponse.json({ ok: true })
      }
      case 'version_borrar': {
        const pro = { ...(f.extras?.pro || {}), versiones: (f.extras?.pro?.versiones || []).filter((x) => x.id !== b.version) }
        await guardar(id, { extras: { ...(f.extras || {}), pro } })
        return NextResponse.json({ ok: true })
      }
      case 'vista_previa': {
        const r = await vistaPrevia(f)
        return NextResponse.json({ pdf_base64: r.buffer.toString('base64'), paginas: r.paginas, avisos: r.avisos })
      }
      case 'generar': {
        const r = await generarArchivos(f)
        await guardar(id, { archivos: r.archivos, paginas: r.paginas, estado: 'listo' })
        return NextResponse.json({ ok: true, archivos: r.archivos, paginas: r.paginas, avisos: r.avisos, fuentes: libroDe(f).fuentes.length })
      }
      default: return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
    }
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 })
  }
}
