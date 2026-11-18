// Panel de la página personal (Marketing → Mi página). Solo superadmin: es la página del fundador.
// GET: página, catálogo de AiUDA, registros y contadores. POST: guardar textos/ajustes/tema/publicación, editar un precio, renovar la vista previa.
import { NextRequest, NextResponse } from 'next/server'
import { randomBytes } from 'crypto'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { landingsUrl } from '@/lib/empresa'
import { faltaSql, slugPagina } from '@/lib/pagina/servidor'
import { ajustesDe, contenidoDe } from '@/lib/pagina/base'
import { plantillaCodigo } from '@/lib/pagina/codigo'
import { horarioDe } from '@/lib/pagina/agenda'
import { avisoDe } from '@/lib/pagina/aviso-banco'
import { diagnosticoDe } from '@/lib/pagina/diagnostico'
import { confirmarCompra, enlaceArchivo, entregar, entregarAprobado } from '@/lib/pagina/compras'
import { SECCIONES, TEMAS, type Ajustes, type Contenido, type FotoGaleria, type Logo, type Textos } from '@/lib/pagina/tipos'
import { refrescarPrecios } from '@/lib/precios/servidor'

const txt = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)
const num = (v: unknown, min: number, max: number) => Math.min(max, Math.max(min, Number(v) || 0))
const url = (v: unknown) => { const u = txt(v, 600); return /^https?:\/\//i.test(u) ? u : '' }

async function soloSuperadmin(request: NextRequest) {
  const a = await verifyAuth(request)
  if (!a) return { error: NextResponse.json({ error: 'No autorizado' }, { status: 401 }) }
  if (a.agent.role !== 'superadmin') return { error: NextResponse.json({ error: 'Solo el superadmin maneja esta página' }, { status: 403 }) }
  return { a, db: await clienteDe(a) }
}

/** Destino del botón de un pilar: una sección de la página, WhatsApp o un enlace https. */
function destinoPilar(v: unknown): string | undefined {
  const d = String(v || '').trim()
  if (['#lote', '#sistema', '#academy', '#herramientas', '#consultoria', 'whatsapp'].includes(d)) return d
  return url(d) || undefined
}

/** Limpia los textos de un idioma: lista blanca de campos y largo máximo. */
function limpiarTextos(t: Partial<Textos> | undefined): Partial<Textos> {
  const x = t || {}
  const s = (k: keyof Textos, n: number) => (typeof x[k] === 'string' ? txt(x[k], n) : '')
  return {
    nombre: s('nombre', 80), cargo: s('cargo', 160), titular: s('titular', 160), subtitulo: s('subtitulo', 400), boton: s('boton', 60), boton_secundario: s('boton_secundario', 60),
    pilares: Array.isArray(x.pilares) ? x.pilares.slice(0, 6).map((p) => ({ titulo: txt(p?.titulo, 80), texto: txt(p?.texto, 500), enlace: url(p?.enlace) || undefined, credencial: txt(p?.credencial, 160) || undefined, boton: txt(p?.boton, 60) || undefined, destino: destinoPilar(p?.destino) })).filter((p) => p.titulo) : [],
    sistema_titulo: s('sistema_titulo', 120), sistema_texto: s('sistema_texto', 400), sueltos_titulo: s('sueltos_titulo', 120), sueltos_texto: s('sueltos_texto', 300),
    regalos_titulo: s('regalos_titulo', 120), regalos_texto: s('regalos_texto', 300), academy_titulo: s('academy_titulo', 120), academy_texto: s('academy_texto', 300),
    prueba_titulo: s('prueba_titulo', 160), consultoria_titulo: s('consultoria_titulo', 160), consultoria_texto: s('consultoria_texto', 600), consultoria_boton: s('consultoria_boton', 60),
    preguntas: Array.isArray(x.preguntas) ? x.preguntas.slice(0, 12).map((q) => ({ p: txt(q?.p, 200), r: txt(q?.r, 800) })).filter((q) => q.p && q.r) : [],
    lote_titulo: s('lote_titulo', 120), lote_texto: s('lote_texto', 400),
    aviso: s('aviso', 120), aviso_enlace: s('aviso_enlace', 40), logos_titulo: s('logos_titulo', 120), cierre_titulo: s('cierre_titulo', 160), cierre_boton: s('cierre_boton', 60),
    pie: s('pie', 120),
    palabras: Array.isArray(x.palabras) ? x.palabras.slice(0, 6).map((w) => txt(w, 24)).filter(Boolean) : [],
    principios: Array.isArray(x.principios) ? x.principios.slice(0, 6).map((w) => txt(w, 80)).filter(Boolean) : [],
    historia: s('historia', 600),
    giro: s('giro', 300),
    manifiesto: s('manifiesto', 400), promesa: s('promesa', 400), quien_soy: s('quien_soy', 300), pie_frase: s('pie_frase', 120),
    metodo: Array.isArray(x.metodo) ? x.metodo.slice(0, 16).map((f) => ({ titulo: txt(f?.titulo, 80), texto: txt(f?.texto, 300), productos: txt(f?.productos, 300) })).filter((f) => f.titulo) : [],
    obras: Array.isArray(x.obras) ? x.obras.slice(0, 12).map((o) => ({ titulo: txt(o?.titulo, 80), lugar: txt(o?.lugar, 60) || undefined, anio: txt(o?.anio, 12) || undefined, texto: txt(o?.texto, 240) || undefined, foto: url(o?.foto) || undefined })).filter((o) => o.titulo) : [],
    trayectoria: Array.isArray(x.trayectoria) ? x.trayectoria.slice(0, 12).map((h) => ({ titulo: txt(h?.titulo, 80), texto: txt(h?.texto, 300), anio: txt(h?.anio, 12) || undefined })).filter((h) => h.titulo) : [],
    proyecto_titulo: s('proyecto_titulo', 120), proyecto_texto: s('proyecto_texto', 500),
    viaje: Array.isArray(x.viaje) ? x.viaje.slice(0, 3).map((v) => txt(v, 180)).filter(Boolean) : [],
  }
}

function limpiarFotos(f: Contenido['fotos']): Contenido['fotos'] {
  return { retrato: url(f.retrato) || undefined, retrato_movil: url(f.retrato_movil) || undefined, compartir: url(f.compartir) || undefined, posicion: txt(f.posicion, 40) || 'center 30%' }
}
const limpiarLogos = (v: unknown): Logo[] => (Array.isArray(v) ? v : []).slice(0, 18).map((l) => ({ nombre: txt(l?.nombre, 60), imagen: url(l?.imagen) })).filter((l) => l.nombre && l.imagen)
const limpiarGaleria = (v: unknown): FotoGaleria[] => (Array.isArray(v) ? v : []).slice(0, 8).map((f) => ({ url: url(f?.url), pie: txt(f?.pie, 80) || undefined, posicion: txt(f?.posicion, 40) || undefined })).filter((f) => f.url)

function limpiarContenido(c: Partial<Contenido> | undefined): Contenido {
  const x = contenidoDe(c)
  // El borrador se guarda tal cual venga (el panel no lo edita todavía): sin esto, guardar el panel lo borraría.
  const b = x.borrador
  return {
    es: limpiarTextos(x.es), en: limpiarTextos(x.en),
    fotos: limpiarFotos(x.fotos),
    regalos: x.regalos.slice(0, 12).map((r) => ({ titulo: txt(r.titulo, 120), texto: txt(r.texto, 300) || undefined, url: url(r.url), portada: url(r.portada) || undefined })).filter((r) => r.titulo && r.url),
    testimonios: x.testimonios.slice(0, 12).map((t) => ({ nombre: txt(t.nombre, 80), cargo: txt(t.cargo, 120) || undefined, texto: txt(t.texto, 600), foto: url(t.foto) || undefined, autorizado: !!t.autorizado })).filter((t) => t.nombre && t.texto),
    cifras: x.cifras.slice(0, 8).map((c) => ({ valor: txt(c.valor, 20), etiqueta: txt(c.etiqueta, 80), fuente: txt(c.fuente, 200) })).filter((c) => c.valor && c.etiqueta),
    logos: limpiarLogos(x.logos),
    redes: x.redes.slice(0, 8).map((r) => ({ nombre: txt(r.nombre, 40), url: url(r.url) })).filter((r) => r.nombre && r.url),
    enlaces: x.enlaces.slice(0, 12).map((e) => ({ titulo: txt(e.titulo, 60), url: url(e.url), nota: txt(e.nota, 80) || undefined, anillo: ['1', '2', '3'].includes(String(e.anillo)) ? String(e.anillo) : undefined })).filter((e) => e.titulo && e.url),
    galeria: limpiarGaleria(x.galeria),
    borrador: b ? { fotos: b.fotos ? limpiarFotos(b.fotos) : undefined, galeria: b.galeria ? limpiarGaleria(b.galeria) : undefined, logos: b.logos ? limpiarLogos(b.logos) : undefined, retratos: b.retratos ? limpiarGaleria(b.retratos) : undefined, propiedades: b.propiedades ? limpiarGaleria(b.propiedades) : undefined, hago: b.hago ? limpiarGaleria(b.hago) : undefined } : undefined,
  }
}

function limpiarAjustes(a: Partial<Ajustes> | undefined): Ajustes {
  const x = ajustesDe(a)
  const validas = new Set(SECCIONES.map((s) => s.id))
  return {
    secciones: x.secciones.filter((s, i, arr) => validas.has(s) && arr.indexOf(s) === i),
    cortes: {
      constructor_obras: num(x.cortes.constructor_obras, 0, 1000), agente_ventas: num(x.cortes.agente_ventas, 0, 10000),
      agente_ingresos: num(x.cortes.agente_ingresos, 0, 100_000_000), empresario_empleados: num(x.cortes.empresario_empleados, 0, 100000),
      inversionista_monto: num(x.cortes.inversionista_monto, 0, 1_000_000_000),
    },
    descuentos: {
      tope: num(x.descuentos.tope, 0, 50), autoservicio: num(x.descuentos.autoservicio, 0, 50),
      anual: num(x.descuentos.anual, 0, 50), bienal: num(x.descuentos.bienal, 0, 50), trienal: num(x.descuentos.trienal, 0, 50),
    },
    whatsapp: txt(x.whatsapp, 20).replace(/\D/g, ''),
    mensaje_whatsapp: txt(x.mensaje_whatsapp, 300),
    pixel_id: txt(x.pixel_id, 20).replace(/\D/g, ''),
    iva_pct: num(x.iva_pct, 0, 30),
    recargo_tarjeta_pct: num(x.recargo_tarjeta_pct, 0, 20),
    // Las demos no se abren desde el panel hasta terminar el aislamiento entre empresas (doc 35 §5).
    demos_abiertas: false,
    agenda: horarioDe(x.agenda),
    aviso_banco: avisoDe(x.aviso_banco),
    diagnostico: diagnosticoDe(x.diagnostico),
  }
}

export const maxDuration = 300 // la entrega puede generar una lista de 1000 lotes o buscar comparables

export async function GET(request: NextRequest) {
  const r = await soloSuperadmin(request)
  if ('error' in r) return r.error
  const slug = slugPagina()
  const { data: pagina, error } = await r.db.from('pagina_personal').select('*').eq('slug', slug).maybeSingle()
  if (error) return NextResponse.json(faltaSql(error) ? { falta_sql: true } : { error: error.message }, { status: faltaSql(error) ? 200 : 500 })
  const desde = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10)
  const [cat, vis, met, comp] = await Promise.all([
    r.db.from('catalogo_aiuda').select('*').order('orden', { ascending: true }),
    r.db.from('pagina_visitantes').select('id,created_at,nombre,telefono,email,empresa_nombre,ruc,ruc_verificado,ruc_razon_social,perfil,respuestas,quiere_solucionar,califica,motivo,whatsapp_verificado_at,lead_id,idioma,utm').eq('pagina_slug', slug).order('created_at', { ascending: false }).limit(200),
    r.db.from('pagina_metricas').select('dia,red,evento,n').eq('pagina_slug', slug).gte('dia', desde),
    r.db.from('pagina_compras').select('id,created_at,codigo,monto,forma,estado,referencia,error,pagado_at,entregado_at,detalle,respuesta, pagina_visitantes(nombre,telefono,lead_id)').order('created_at', { ascending: false }).limit(200),
  ])
  return NextResponse.json({
    slug, url: `${landingsUrl()}/${slug}`,
    pagina: pagina ? { ...pagina, contenido: contenidoDe(pagina.contenido), ajustes: ajustesDe(pagina.ajustes) } : null,
    catalogo: cat.data || [], visitantes: vis.data || [], metricas: met.data || [], compras: comp.data || [],
    temas: TEMAS, verificacion_whatsapp: !!plantillaCodigo(),
    pixel: !!(process.env.LANDINGS_PIXEL_ID || process.env.META_PIXEL_ID),
  })
}

export async function POST(request: NextRequest) {
  const r = await soloSuperadmin(request)
  if ('error' in r) return r.error
  const b = await request.json().catch(() => ({}))
  const slug = slugPagina()
  const ahora = new Date().toISOString()

  if (b.accion === 'guardar') {
    const cambios: Record<string, unknown> = { updated_at: ahora, updated_by: r.a.agent.id }
    if (b.contenido) cambios.contenido = limpiarContenido(b.contenido)
    if (b.ajustes) cambios.ajustes = limpiarAjustes(b.ajustes)
    if (typeof b.tema === 'string') cambios.tema = TEMAS.some((t) => t.id === b.tema) ? b.tema : 'superhuman'
    if (typeof b.publicada === 'boolean') cambios.publicada = b.publicada
    const { data, error } = await r.db.from('pagina_personal').update(cambios).eq('slug', slug).select('*').maybeSingle()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    if (!data) return NextResponse.json({ error: 'La página no existe todavía: falta pegar el SQL 069.' }, { status: 404 })
    return NextResponse.json({ ok: true, pagina: { ...data, contenido: contenidoDe(data.contenido), ajustes: ajustesDe(data.ajustes) } })
  }

  if (b.accion === 'vista_previa') {
    const { error } = await r.db.from('pagina_personal').update({ token_vista_previa: randomBytes(16).toString('hex'), updated_at: ahora }).eq('slug', slug)
    return error ? NextResponse.json({ error: error.message }, { status: 500 }) : NextResponse.json({ ok: true })
  }

  if (b.accion === 'precio') {
    const id = txt(b.id, 40)
    const p = (b.cambios || {}) as Record<string, unknown>
    const cambios: Record<string, unknown> = {}
    const dinero = (v: unknown) => (v === null || v === '' ? null : Math.max(0, Math.round(Number(v) * 100) / 100))
    for (const k of ['precio_setup', 'precio_mensual', 'costo_setup', 'costo_mensual']) if (k in p) cambios[k] = dinero(p[k]) ?? 0
    for (const k of ['precio_unitario', 'precio_registrado', 'precio_promo']) if (k in p) cambios[k] = dinero(p[k])
    if ('usuarios_incluidos' in p) cambios.usuarios_incluidos = num(p.usuarios_incluidos, 0, 10000)
    for (const k of ['activo', 'visible_pagina']) if (k in p) cambios[k] = !!p[k]
    if ('estado' in p && ['listo', 'beta', 'proximamente'].includes(String(p.estado))) cambios.estado = p.estado
    if ('orden' in p) cambios.orden = num(p.orden, 0, 10000)
    for (const k of ['nombre_es', 'nombre_en']) if (k in p && txt(p[k], 120)) cambios[k] = txt(p[k], 120)
    for (const k of ['descripcion_es', 'descripcion_en']) if (k in p) cambios[k] = txt(p[k], 600)
    if (!Object.keys(cambios).length) return NextResponse.json({ error: 'Nada que cambiar' }, { status: 400 })
    const { data, error } = await r.db.from('catalogo_aiuda').update(cambios).eq('id', id).select('*').maybeSingle()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    refrescarPrecios()
    return NextResponse.json({ ok: true, item: data })
  }

  // Transferencia confirmada por una persona, o reintento de una entrega que falló.
  if (b.accion === 'compra_pagada' || b.accion === 'compra_reentregar') {
    const id = txt(b.id, 40)
    const { data: c } = await r.db.from('pagina_compras').select('id,estado').eq('id', id).maybeSingle()
    if (!c) return NextResponse.json({ error: 'Compra no encontrada' }, { status: 404 })
    try {
      const compra = b.accion === 'compra_pagada' ? await confirmarCompra(id, { respuesta: { confirmado_por: r.a.agent.id, en: ahora } }) : await entregar(id)
      return NextResponse.json({ ok: true, compra })
    } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 }) }
  }

  // Fotos de la página (retrato, collage): el navegador las sube directo a Storage con una URL firmada que da el servidor.
  if (b.accion === 'foto_firmar') {
    const mime = String(b.mime || '')
    if (!/^image\/(png|jpe?g|webp)$/.test(mime)) return NextResponse.json({ error: 'Sube la foto como JPG, PNG o WEBP.' }, { status: 400 })
    const limpio = String(b.nombre || 'foto').replace(/[^a-zA-Z0-9._-]+/g, '_').slice(-50)
    const path = `pagina/fotos/${Date.now().toString(36)}-${limpio}`
    const { data, error } = await r.db.storage.from('academy-medios').createSignedUploadUrl(path)
    if (error || !data) return NextResponse.json({ error: error?.message || 'No se pudo preparar la subida' }, { status: 500 })
    return NextResponse.json({ path, token: data.token, bucket: 'academy-medios', url: r.db.storage.from('academy-medios').getPublicUrl(path).data.publicUrl })
  }

  // Encargos y borradores: ver el borrador y entregarlo con el «dale» (y el enlace, si es un encargo).
  // Foto del comprobante que subió quien pagó por transferencia (doc 35 §20).
  if (b.accion === 'compra_comprobante') {
    const { data: c } = await r.db.from('pagina_compras').select('detalle').eq('id', txt(b.id, 40)).maybeSingle()
    const ruta = (c?.detalle as { comprobante?: string } | null)?.comprobante
    if (!ruta) return NextResponse.json({ error: 'No subió comprobante.' }, { status: 404 })
    return NextResponse.json({ ok: true, url: await enlaceArchivo(ruta) })
  }

  if (b.accion === 'compra_borrador' || b.accion === 'compra_entregar') {
    const id = txt(b.id, 40)
    const { data: c } = await r.db.from('pagina_compras').select('id,archivo').eq('id', id).maybeSingle()
    if (!c) return NextResponse.json({ error: 'Compra no encontrada' }, { status: 404 })
    try {
      if (b.accion === 'compra_borrador') return NextResponse.json({ ok: true, url: await enlaceArchivo(c.archivo) })
      await entregarAprobado(id, txt(b.enlace, 500))
      return NextResponse.json({ ok: true })
    } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 400 }) }
  }

  return NextResponse.json({ error: 'Acción no válida' }, { status: 400 })
}
