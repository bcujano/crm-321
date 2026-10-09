// Generador de ebooks de Academy: datos del curso → (IA solo desde el nivel 2) → portada vectorial → PDF (y, en Premium, KDP + EPUB + imágenes) → Storage + biblioteca.
import { createHash, randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { getServiceClient } from '@/lib/supabase'
import { getMarca } from '@/lib/academy/servidor'
import { aPng, componer } from '@/lib/vectorial'
import { ESTILOS } from '@/lib/vectorial/estilos'
import { armarBasico, cargarBase } from './contenido'
import { estimar, redactar, type EstimacionEbook } from './redactar'
import { renderPdf } from './pdf'
import { crearEpub } from './epub'
import { mockupAnuncio, portadaKindle } from './anuncio'
import { crearCubiertaKdp } from './cubierta'
import { NIVELES_EBOOK, type ArchivoEbook, type CapituloEbook, type ContenidoEbook, type CursoBaseEbook, type NivelEbook } from './tipos'

export * from './tipos'
export { estimar }

export const ESTILO_EBOOK_BASE = 'editorial'

/** Costo antes de gastar: nivel 1 no usa IA ($0); del nivel 2 en adelante se estima con el tamaño real del curso. */
export async function estimarEbook(cursoId: string, nivel: NivelEbook): Promise<{ costo_tipico_usd: number; costo_maximo_usd: number; modelo: string | null; capitulos: number } | null> {
  const base = await cargarBase(cursoId)
  if (!base) return null
  const c = armarBasico(base)
  if (!NIVELES_EBOOK.find((n) => n.nivel === nivel)?.usaIA) return { costo_tipico_usd: 0, costo_maximo_usd: 0, modelo: null, capitulos: c.capitulos.length }
  const e: EstimacionEbook = estimar(c, nivel)
  return { ...e, capitulos: c.capitulos.length }
}

export interface ArchivoCrudo { clave: string; nombre: string; formato: ArchivoEbook['formato']; ext: string; mime: string; buffer: Buffer }
export interface EbookArmado { archivos: ArchivoCrudo[]; paginas: number; estilo: string; costo_usd: number; avisos: string[]; titulo: string; slug: string }

/** Foto del autor lista para el PDF y el EPUB (cuadrada, JPEG). Si no se puede bajar, el ebook sale sin foto. */
async function fotoAutor(url?: string): Promise<Buffer | undefined> {
  if (!url) return undefined
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(15000) })
    if (!r.ok) return undefined
    return await sharp(Buffer.from(await r.arrayBuffer())).resize(480, 480, { fit: 'cover', position: 'north' }).jpeg({ quality: 86 }).toBuffer()
  } catch { return undefined }
}

// ───── Redacción con IA guardada (borrador): se paga UNA vez; la vista previa y el definitivo la reutilizan sin gastar de nuevo.
type RedaccionGuardada = { huella: string; generado_at: string; costo_usd: number; introduccion?: string; cierre?: string; glosario?: ContenidoEbook['glosario']; contraportada?: string; capitulos: Partial<CapituloEbook>[] }
const CAMPOS_IA: (keyof CapituloEbook)[] = ['idea_clave', 'resumen', 'checklist', 'reflexion', 'proceso', 'comparacion', 'ejercicio', 'plantilla']

/** Huella de lo que la IA leyó: si cambia la malla del curso (o el nivel), la redacción guardada ya no corresponde. */
const huellaDe = (base: CursoBaseEbook, nivel: NivelEbook) => createHash('sha1').update(JSON.stringify({ nivel, t: base.titulo, m: base.modulos.map((x) => [x.titulo, x.objetivos, x.temas, x.practica]) })).digest('hex').slice(0, 16)

async function leerRedaccion(cursoId: string, base: CursoBaseEbook, nivel: NivelEbook): Promise<RedaccionGuardada | null> {
  const { data } = await getServiceClient().from('academy_cursos').select('contenido').eq('id', cursoId).maybeSingle()
  const r = ((data?.contenido || {}) as { ebook_redaccion?: Record<string, RedaccionGuardada> }).ebook_redaccion?.[`n${nivel}`]
  return r && r.huella === huellaDe(base, nivel) ? r : null
}
function aplicarRedaccion(basico: ContenidoEbook, r: RedaccionGuardada): ContenidoEbook {
  return { ...basico, introduccion: r.introduccion, cierre: r.cierre, glosario: r.glosario, contraportada: r.contraportada, capitulos: basico.capitulos.map((c, i) => ({ ...c, ...(r.capitulos[i] || {}) })) }
}
async function guardarRedaccion(cursoId: string, base: CursoBaseEbook, nivel: NivelEbook, c: ContenidoEbook, costo: number) {
  const db = getServiceClient()
  const { data } = await db.from('academy_cursos').select('contenido').eq('id', cursoId).maybeSingle()
  const cont = (data?.contenido || {}) as Record<string, unknown>
  const previo = (cont.ebook_redaccion || {}) as Record<string, RedaccionGuardada>
  const r: RedaccionGuardada = {
    huella: huellaDe(base, nivel), generado_at: new Date().toISOString(), costo_usd: costo, introduccion: c.introduccion, cierre: c.cierre, glosario: c.glosario, contraportada: c.contraportada,
    capitulos: c.capitulos.map((k) => Object.fromEntries(CAMPOS_IA.filter((f) => k[f] !== undefined).map((f) => [f, k[f]]))),
  }
  await db.from('academy_cursos').update({ contenido: { ...cont, ebook_redaccion: { ...previo, [`n${nivel}`]: r } }, updated_at: new Date().toISOString() }).eq('id', cursoId)
  return r
}

/** Textos de ejemplo para ver cómo queda el diseño antes de pagar la redacción con IA. */
function conMarcadores(c: ContenidoEbook, nivel: NivelEbook): ContenidoEbook {
  if (nivel < 2) return c
  const eg = (t: string) => `${t} (ejemplo: lo redacta la IA)`
  const pro = nivel >= 3
  return {
    ...c, introduccion: eg('Aquí va la bienvenida del ebook, escrita con lo que dice tu curso'), cierre: eg('Aquí va el cierre que invita a dar el siguiente paso'),
    glosario: pro ? [{ termino: 'Término de ejemplo', definicion: eg('Definición breve de un término que aparece en los módulos') }, { termino: 'Otro término', definicion: eg('Otra definición') }] : undefined,
    contraportada: nivel >= 4 ? eg('Texto de contraportada que resume qué se lleva la persona') : undefined,
    capitulos: c.capitulos.map((k) => ({
      ...k, idea_clave: eg('Idea clave del capítulo'), resumen: eg('Resumen del capítulo en un párrafo'), checklist: [eg('Primera acción'), eg('Segunda acción'), eg('Tercera acción')], reflexion: eg('¿Qué cambiarías en tu negocio después de este capítulo?'),
      ...(pro ? { proceso: [eg('Primer paso'), eg('Segundo paso'), eg('Tercer paso')], comparacion: { antes: [eg('Sin el método')], despues: [eg('Con el método')] }, ejercicio: { consigna: eg('Consigna del ejercicio para hacer en papel'), lineas: 3 }, plantilla: { titulo: 'Hoja de trabajo', campos: ['Campo 1', 'Campo 2', 'Campo 3'] } } : {}),
    })),
  }
}

async function portadaDe(base: CursoBaseEbook, nivel: NivelEbook, estiloId: string) {
  const m = await getMarca()
  return componer({
    plantilla: nivel >= 2 && base.foto ? 'portada' : 'titular', formato: 'ebook', estilo: estiloId,
    marca: { nombre: m.nombre, fondo: m.color_primario, texto: '#ffffff', acento: m.color_acento, tipografia: 'inter', logo_url: base.logos.oscuro, logo_oscuro_url: base.logos.claro },
    datos: { titular: base.titulo, subtitulo: base.subtitulo || undefined, etiqueta: nivel >= 2 ? 'Guía práctica' : 'Guía', lugar: base.autor.nombre, foto_url: nivel >= 2 ? base.foto : undefined, foco: 'arriba' },
  })
}

/** Qué niveles ya tienen redacción guardada vigente (para mostrarlo en la pantalla). */
export async function estadoRedacciones(cursoId: string): Promise<Record<number, { generado_at: string; costo_usd: number } | null>> {
  const base = await cargarBase(cursoId)
  const salida: Record<number, { generado_at: string; costo_usd: number } | null> = { 2: null, 3: null, 4: null }
  if (!base) return salida
  for (const n of [2, 3, 4] as NivelEbook[]) { const r = await leerRedaccion(cursoId, base, n); salida[n] = r ? { generado_at: r.generado_at, costo_usd: r.costo_usd } : null }
  return salida
}

/** Datos para mostrar de dónde salen el autor y el logo de este curso. */
export async function origenMarcaEbook(cursoId: string) {
  const base = await cargarBase(cursoId)
  const m = await getMarca()
  const db = getServiceClient()
  const { data: c } = await db.from('academy_cursos').select('facilitador_ids').eq('id', cursoId).maybeSingle()
  const ids = ((c?.facilitador_ids || []) as string[]).slice(0, 1)
  const { data: f } = ids.length ? await db.from('academy_facilitadores').select('nombre,titulo,foto_url').eq('id', ids[0]).maybeSingle() : { data: null }
  return {
    efectivo: base ? { autor: base.autor, autorOrigen: base.autorOrigen, logos: base.logos } : null,
    sistema: { nombre: m.nombre, logo_claro: m.logo_url || null, logo_oscuro: m.logo_blanco_url || null },
    facilitador: f ? { nombre: f.nombre as string, titulo: (f.titulo || '') as string, foto_url: (f.foto_url || null) as string | null } : null,
  }
}

/** Redacta con IA el borrador del nivel y lo guarda (costo mostrado antes; se paga una vez). */
export async function redactarBorrador(p: { cursoId: string; nivel: NivelEbook; agentId?: string; maxUsd?: number }) {
  const info = NIVELES_EBOOK.find((n) => n.nivel === p.nivel)
  if (!info?.usaIA) throw new Error('Este nivel no usa IA: no hay nada que redactar.')
  const base = await cargarBase(p.cursoId)
  if (!base?.modulos.length) throw new Error('El curso todavía no tiene malla (módulos): complétala antes.')
  const db = getServiceClient()
  const antes = await db.from('ia_uso').select('id,costo_usd').eq('modulo', 'academy_ebook').order('created_at', { ascending: false }).limit(1)
  const c = await redactar(armarBasico(base), { agentId: p.agentId, cursoId: p.cursoId, maxUsd: p.maxUsd, nivel: p.nivel })
  const despues = await db.from('ia_uso').select('id,costo_usd').eq('modulo', 'academy_ebook').order('created_at', { ascending: false }).limit(1)
  const costo = despues.data?.[0] && despues.data[0].id !== antes.data?.[0]?.id ? Number(despues.data[0].costo_usd) : 0
  const r = await guardarRedaccion(p.cursoId, base, p.nivel, c, costo)
  return { generado_at: r.generado_at, costo_usd: costo }
}

/** Vista previa: el PDF de lectura y la portada tal como saldrían, con la redacción guardada (o con textos de ejemplo). No gasta IA ni sube nada. */
export async function vistaPrevia(p: { cursoId: string; nivel: NivelEbook; estilo?: string }) {
  const info = NIVELES_EBOOK.find((n) => n.nivel === p.nivel)
  if (!info?.disponible) throw new Error('Nivel no disponible')
  const base = await cargarBase(p.cursoId)
  if (!base) throw new Error('Curso no encontrado')
  if (!base.modulos.length) throw new Error('El curso todavía no tiene malla (módulos): complétala para ver el ebook.')
  const { data: cr } = await getServiceClient().from('academy_cursos').select('estilo').eq('id', p.cursoId).maybeSingle()
  const estiloId = p.estilo && ESTILOS[p.estilo] ? p.estilo : cr?.estilo && ESTILOS[cr.estilo] ? cr.estilo : ESTILO_EBOOK_BASE
  const basico = armarBasico(base)
  const guardada = info.usaIA ? await leerRedaccion(p.cursoId, base, p.nivel) : null
  const contenido = !info.usaIA ? basico : guardada ? aplicarRedaccion(basico, guardada) : conMarcadores(basico, p.nivel)
  const portada = await portadaDe(base, p.nivel, estiloId)
  const autorFoto = p.nivel >= 4 ? await fotoAutor(base.autor.foto) : undefined
  const lectura = await renderPdf(contenido, { nivel: p.nivel, look: ESTILOS[estiloId], portadaSvg: portada.svg, autorFoto })
  return {
    pdf_base64: lectura.buffer.toString('base64'), portada_png_base64: aPng(portada.svg).toString('base64'), paginas: lectura.paginas, estilo: estiloId, avisos: portada.avisos,
    usa_ia: info.usaIA, con_redaccion: !!guardada, redaccion_at: guardada?.generado_at || null, redaccion_costo_usd: guardada?.costo_usd ?? null,
    autor: { nombre: base.autor.nombre, origen: base.autorOrigen }, logos_origen: base.logos.origen,
  }
}

/** Maqueta un contenido ya redactado (la usan también las pruebas locales, que así no vuelven a gastar IA).
 *  Niveles 1–3 = PDF · nivel 4 = PDF de lectura, PDF 6×9 in para KDP, EPUB, portada 2:3 y mockup para anuncios. */
export async function maquetar(contenido: ContenidoEbook, nivel: NivelEbook, estiloId: string): Promise<Omit<EbookArmado, 'costo_usd' | 'estilo'>> {
  const look = ESTILOS[estiloId]
  const base = contenido.base
  const portada = await portadaDe(base, nivel, estiloId)
  const autorFoto = nivel >= 4 ? await fotoAutor(base.autor.foto) : undefined
  const lectura = await renderPdf(contenido, { nivel, look, portadaSvg: portada.svg, autorFoto })
  const archivos: ArchivoCrudo[] = [{ clave: 'pdf', nombre: `Ebook ${NIVELES_EBOOK.find((n) => n.nivel === nivel)!.nombre} · ${base.titulo}`, formato: 'pdf', ext: 'pdf', mime: 'application/pdf', buffer: lectura.buffer }]
  if (nivel >= 4) {
    const kdp = await renderPdf(contenido, { nivel, look, portadaSvg: portada.svg, autorFoto, kdp: true })
    const png = portadaKindle(portada.svg)
    const cubierta = await crearCubiertaKdp(contenido, { look, portadaSvg: portada.svg, paginasInterior: kdp.paginas })
    archivos.push(
      { clave: 'kdp', nombre: `PDF para Amazon KDP (6×9 in) · ${base.titulo}`, formato: 'pdf-kdp', ext: 'pdf', mime: 'application/pdf', buffer: kdp.buffer },
      { clave: 'cubierta', nombre: `Cubierta KDP tapa blanda (${cubierta.anchoIn.toFixed(2)}×${cubierta.altoIn.toFixed(2)} in, lomo ${cubierta.lomoIn.toFixed(3)} in) · ${base.titulo}`, formato: 'pdf-cubierta', ext: 'pdf', mime: 'application/pdf', buffer: cubierta.buffer },
      { clave: 'epub', nombre: `EPUB (Kindle, Apple Books) · ${base.titulo}`, formato: 'epub', ext: 'epub', mime: 'application/epub+zip', buffer: crearEpub(contenido, { look, portadaPng: png, autorFoto, idUnico: randomUUID() }) },
      { clave: 'portada', nombre: `Portada 2:3 para Kindle (1600×2400) · ${base.titulo}`, formato: 'png-portada', ext: 'png', mime: 'image/png', buffer: png },
      { clave: 'anuncio', nombre: `Mockup para anuncios (1080×1080) · ${base.titulo}`, formato: 'png-anuncio', ext: 'png', mime: 'image/png', buffer: mockupAnuncio(png, look) },
    )
  }
  return { archivos, paginas: lectura.paginas, avisos: portada.avisos, titulo: base.titulo, slug: base.slug }
}

/** Arma todos los archivos del nivel pedido (sin subirlos). */
export async function armarEbook(p: { cursoId: string; nivel: NivelEbook; estilo?: string; agentId?: string; maxUsd?: number; rehacer?: boolean }): Promise<EbookArmado> {
  const info = NIVELES_EBOOK.find((n) => n.nivel === p.nivel)
  if (!info?.disponible) throw new Error(`El nivel ${info?.nombre || p.nivel} todavía no está disponible.`)
  const base = await cargarBase(p.cursoId)
  if (!base) throw new Error('Curso no encontrado')
  if (!base.modulos.length) throw new Error('El curso todavía no tiene malla (módulos): complétala antes de generar el ebook.')
  const db = getServiceClient()
  const { data: cr } = await db.from('academy_cursos').select('estilo').eq('id', p.cursoId).maybeSingle()
  const estiloId = p.estilo && ESTILOS[p.estilo] ? p.estilo : cr?.estilo && ESTILOS[cr.estilo] ? cr.estilo : ESTILO_EBOOK_BASE

  let contenido: ContenidoEbook = armarBasico(base)
  let costo = 0
  if (info.usaIA) {
    // La redacción guardada (borrador) se reutiliza sin gastar; solo se paga si no hay borrador o se pide rehacerla.
    const guardada = p.rehacer ? null : await leerRedaccion(p.cursoId, base, p.nivel)
    if (guardada) contenido = aplicarRedaccion(contenido, guardada)
    else {
      const nuevo = await redactarBorrador({ cursoId: p.cursoId, nivel: p.nivel, agentId: p.agentId, maxUsd: p.maxUsd })
      costo = nuevo.costo_usd
      const g = await leerRedaccion(p.cursoId, base, p.nivel)
      if (g) contenido = aplicarRedaccion(contenido, g)
    }
  }
  return { ...(await maquetar(contenido, p.nivel, estiloId)), costo_usd: costo, estilo: estiloId }
}

export async function generarEbook(p: { cursoId: string; nivel: NivelEbook; estilo?: string; agentId?: string; maxUsd?: number; rehacer?: boolean }) {
  const e = await armarEbook(p)
  const db = getServiceClient()
  const slug = e.slug.replace(/[^a-z0-9-]/gi, '').slice(0, 48) || 'curso'
  const sello = Date.now().toString(36)
  const subidos: ArchivoEbook[] = []
  for (const a of e.archivos) {
    const ruta = `ebooks/${p.cursoId}/${slug}-nivel${p.nivel}-${e.estilo}-${a.clave}-${sello}.${a.ext}`
    const sub = await db.storage.from('academy-medios').upload(ruta, a.buffer, { contentType: a.mime, upsert: true })
    if (sub.error) throw new Error(`No se pudo guardar ${a.nombre}: ${sub.error.message}`)
    const { data: pub } = db.storage.from('academy-medios').getPublicUrl(ruta)
    const { data: fila, error } = await db.from('academy_medios').insert({
      curso_id: p.cursoId, tipo: a.formato.startsWith('png') ? 'imagen' : 'documento', uso: 'ebook', nombre: a.nombre, url: pub.publicUrl, storage_path: ruta, mime: a.mime, bytes: a.buffer.length,
      etiquetas: ['ebook', `nivel-${p.nivel}`, `estilo-${e.estilo}`, `paginas-${e.paginas}`, `formato-${a.formato}`, `lote-${sello}`], created_by: p.agentId || null,
    }).select('id').single()
    if (error) throw new Error(`${a.nombre} se guardó pero no se registró en la biblioteca: ${error.message}`)
    subidos.push({ clave: a.clave, nombre: a.nombre, formato: a.formato, url: pub.publicUrl, bytes: a.buffer.length, medio_id: fila.id as string })
  }
  const principal = subidos[0]
  return { medio_id: principal.medio_id, url: principal.url, paginas: e.paginas, bytes: principal.bytes, nivel: p.nivel, estilo: e.estilo, costo_usd: e.costo_usd, avisos: e.avisos, archivos: subidos }
}
