// Estudio de ebooks: persistencia del libro, vista previa y generación de archivos (PDF de lectura; en Premium también PDF KDP 6×9, cubierta KDP, portada 2:3 y mockup).
import { getServiceClient } from '@/lib/supabase'
import { getMarca } from '@/lib/academy/servidor'
import { componer } from '@/lib/vectorial'
import { ESTILOS } from '@/lib/vectorial/estilos'
import { crearCubiertaKdp } from '../cubierta'
import { mockupAnuncio, portadaKindle } from '../anuncio'
import type { ContenidoEbook } from '../tipos'
import { renderLibro, fuentesDe } from './pdf'
import { aMarkdown, crearEpubLibro } from './exportar'
import { Resvg } from '@resvg/resvg-js'
import { randomUUID } from 'node:crypto'
import QRCode from 'qrcode'
import type { Brief, Libro, LibroFila, PortadaAjustes } from './tipos'

const MAX_IMG = 6 * 1024 * 1024

export const estiloValido = (id: string) => (ESTILOS[id] ? id : 'editorial')

async function bajar(url?: string | null): Promise<Buffer | undefined> {
  if (!url || !/^https:\/\//.test(url)) return undefined
  try { const r = await fetch(url, { signal: AbortSignal.timeout(20000) }); if (!r.ok) return undefined; const b = Buffer.from(await r.arrayBuffer()); return b.length <= MAX_IMG ? b : undefined } catch { return undefined }
}

export function libroDe(f: LibroFila): Libro {
  const esquema = f.esquema || { titulo: f.titulo || f.brief.tema, subtitulo: '', capitulos: [] }
  return {
    esquema, capitulos: f.capitulos, introduccion: f.extras?.introduccion, cierre: f.extras?.cierre, glosario: f.extras?.glosario, contraportada: f.extras?.contraportada,
    fuentes: fuentesDe(f.hechos || []),
  }
}

const hex = (v?: string) => (v && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined)

/** Portada del libro: sale del estilo y la marca; la persona puede cambiar título, subtítulo, etiqueta, autor y colores (extras.pro.portada). */
async function portada(b: Brief, esquema: Libro['esquema'], aj: PortadaAjustes = {}) {
  const m = await getMarca()
  return componer({
    plantilla: 'titular', formato: 'ebook', estilo: estiloValido(b.estilo),
    marca: { nombre: m.nombre, fondo: hex(aj.fondo) || m.color_primario, texto: '#ffffff', acento: hex(aj.acento) || m.color_acento, tipografia: 'inter', logo_url: m.logo_blanco_url || undefined, logo_oscuro_url: m.logo_url || undefined },
    datos: { titular: aj.titulo?.trim() || esquema.titulo, subtitulo: (aj.subtitulo ?? esquema.subtitulo) || undefined, etiqueta: aj.etiqueta?.trim() || 'Guía práctica', lugar: aj.autor?.trim() || b.autor_nombre || m.nombre },
  })
}

/** Vista previa de la portada (PNG chico) para el editor. No gasta IA. */
export async function portadaVista(f: LibroFila, ajustes?: PortadaAjustes): Promise<Buffer> {
  const libro = libroDe(f)
  const por = await portada(f.brief, libro.esquema, ajustes ?? f.extras?.pro?.portada)
  return Buffer.from(new Resvg(por.svg, { fitTo: { mode: 'width', value: 480 }, font: { loadSystemFonts: false } }).render().asPng())
}

export async function markdownDe(f: LibroFila): Promise<string> { return aMarkdown(libroDe(f), await metaDe(f.brief)) }

export async function metaDe(b: Brief) {
  const m = await getMarca()
  let nombre = b.autor_nombre, titulo = b.autor_titulo, bio = b.autor_bio
  if (!nombre) nombre = m.nombre
  return { autor: { nombre, titulo, bio }, organizacion: m.nombre, url: process.env.ACADEMY_URL || 'https://academy.321archlab.com', whatsapp: m.whatsapp, slug: 'libro' }
}

const BASE_PUBLICA = () => process.env.ACADEMY_URL || 'https://academy.321archlab.com'
export const urlRegalo = (libroId: string, regaloId: string) => `${BASE_PUBLICA()}/regalo/${libroId}/${regaloId}`

/** Lo interactivo del libro: regalos con su QR, imágenes de los bloques y ajustes de tipografía. */
async function extrasPdf(f: LibroFila) {
  const regalos = await Promise.all((f.extras?.pro?.regalos || []).map(async (r) => {
    const url = urlRegalo(f.id, r.id)
    const qr = await QRCode.toBuffer(url, { margin: 1, width: 360, errorCorrectionLevel: 'M', color: { dark: '#111111', light: '#ffffff' } })
    return { regalo: r, url, qr }
  }))
  const urls = new Set<string>()
  for (const c of f.capitulos) for (const b of c.bloques) if (b.t === 'imagen' && /^https:\/\//.test(b.url)) urls.add(b.url)
  const imagenesBloque = new Map<string, Buffer>()
  await Promise.all([...urls].map(async (u) => { const buf = await bajar(u); if (buf) imagenesBloque.set(u, buf) }))
  return { regalos, imagenesBloque, tipografia: f.extras?.pro?.tipografia }
}

export async function vistaPrevia(f: LibroFila) {
  const libro = libroDe(f)
  if (!libro.capitulos.length) throw new Error('Todavía no hay capítulos para maquetar.')
  const por = await portada(f.brief, libro.esquema, f.extras?.pro?.portada)
  const imagenes = await Promise.all(libro.capitulos.map((c) => bajar(c.imagen_url)))
  const r = await renderLibro(libro, f.brief, await metaDe(f.brief), { look: ESTILOS[estiloValido(f.brief.estilo)], portadaSvg: por.svg, imagenes, ...(await extrasPdf(f)) })
  return { buffer: r.buffer, paginas: r.paginas, avisos: por.avisos }
}

export interface ArchivoSubido { clave: string; nombre: string; url: string; bytes: number }

export async function generarArchivos(f: LibroFila): Promise<{ archivos: ArchivoSubido[]; paginas: number; avisos: string[] }> {
  const libro = libroDe(f)
  if (libro.capitulos.some((c) => !c.redactado)) throw new Error('Faltan capítulos por redactar.')
  const b = f.brief, look = ESTILOS[estiloValido(b.estilo)]
  const por = await portada(b, libro.esquema, f.extras?.pro?.portada), meta = await metaDe(b)
  const imagenes = await Promise.all(libro.capitulos.map((c) => bajar(c.imagen_url)))
  const extras = await extrasPdf(f)
  const lectura = await renderLibro(libro, b, meta, { look, portadaSvg: por.svg, imagenes, ...extras })
  const crudos: { clave: string; nombre: string; ext: string; mime: string; buffer: Buffer }[] = [
    { clave: 'pdf', nombre: `Libro · ${libro.esquema.titulo}`, ext: 'pdf', mime: 'application/pdf', buffer: lectura.buffer },
  ]
  // Siempre: el texto en Markdown. Pro y Premium: EPUB (Kindle, Apple Books, cualquier lector).
  crudos.push({ clave: 'markdown', nombre: `Texto en Markdown · ${libro.esquema.titulo}`, ext: 'md', mime: 'text/markdown', buffer: Buffer.from(aMarkdown(libro, meta), 'utf8') })
  if (b.nivel >= 3) crudos.push({ clave: 'epub', nombre: `EPUB (Kindle, Apple Books) · ${libro.esquema.titulo}`, ext: 'epub', mime: 'application/epub+zip', buffer: crearEpubLibro(libro, meta, { look, portadaPng: portadaKindle(por.svg), imagenes, idUnico: randomUUID() }) })
  if (b.nivel >= 4) {
    const kdp = await renderLibro(libro, b, meta, { look, portadaSvg: por.svg, kdp: true, imagenes, ...extras })
    const png = portadaKindle(por.svg)
    const falso = { contraportada: libro.contraportada, base: { titulo: libro.esquema.titulo, subtitulo: libro.esquema.subtitulo, autor: { nombre: meta.autor.nombre, titulo: meta.autor.titulo, bio: meta.autor.bio }, organizacion: meta.organizacion } } as unknown as ContenidoEbook
    const cub = await crearCubiertaKdp(falso, { look, portadaSvg: por.svg, paginasInterior: kdp.paginas })
    crudos.push(
      { clave: 'kdp', nombre: `PDF para Amazon KDP (6×9 in) · ${libro.esquema.titulo}`, ext: 'pdf', mime: 'application/pdf', buffer: kdp.buffer },
      { clave: 'cubierta', nombre: `Cubierta KDP tapa blanda (${cub.anchoIn.toFixed(2)}×${cub.altoIn.toFixed(2)} in, lomo ${cub.lomoIn.toFixed(3)} in) · ${libro.esquema.titulo}`, ext: 'pdf', mime: 'application/pdf', buffer: cub.buffer },
      { clave: 'portada', nombre: `Portada 2:3 para Kindle (1600×2400) · ${libro.esquema.titulo}`, ext: 'png', mime: 'image/png', buffer: png },
      { clave: 'anuncio', nombre: `Mockup para anuncios (1080×1080) · ${libro.esquema.titulo}`, ext: 'png', mime: 'image/png', buffer: mockupAnuncio(png, look) },
    )
  }
  const db = getServiceClient(), sello = Date.now().toString(36), subidos: ArchivoSubido[] = []
  for (const a of crudos) {
    const ruta = `ebooks/estudio/${f.id}/${a.clave}-${sello}.${a.ext}`
    const sub = await db.storage.from('academy-medios').upload(ruta, a.buffer, { contentType: a.mime, upsert: true })
    if (sub.error) throw new Error(`No se pudo guardar ${a.nombre}: ${sub.error.message}`)
    const { data: pub } = db.storage.from('academy-medios').getPublicUrl(ruta)
    await db.from('academy_medios').insert({ curso_id: b.curso_id || null, tipo: a.mime.startsWith('image') ? 'imagen' : 'documento', uso: 'ebook', nombre: a.nombre, url: pub.publicUrl, storage_path: ruta, mime: a.mime, bytes: a.buffer.length, etiquetas: ['ebook', 'estudio', `nivel-${b.nivel}`, `paginas-${lectura.paginas}`, `lote-${sello}`] })
    subidos.push({ clave: a.clave, nombre: a.nombre, url: pub.publicUrl, bytes: a.buffer.length })
  }
  return { archivos: subidos, paginas: lectura.paginas, avisos: por.avisos }
}

/** Imagen suelta de un bloque del libro (subida por la persona o creada con IA). */
export async function subirImagenBloque(id: string, png: Buffer): Promise<string> {
  const db = getServiceClient()
  const ruta = `ebooks/estudio/${id}/img-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}.png`
  const sub = await db.storage.from('academy-medios').upload(ruta, png, { contentType: 'image/png', upsert: true })
  if (sub.error) throw new Error(`No se pudo guardar la imagen: ${sub.error.message}`)
  return db.storage.from('academy-medios').getPublicUrl(ruta).data.publicUrl
}

export async function subirImagenCapitulo(id: string, i: number, png: Buffer): Promise<string> {
  const db = getServiceClient()
  const ruta = `ebooks/estudio/${id}/cap${i + 1}-${Date.now().toString(36)}.png`
  const sub = await db.storage.from('academy-medios').upload(ruta, png, { contentType: 'image/png', upsert: true })
  if (sub.error) throw new Error(`No se pudo guardar la imagen: ${sub.error.message}`)
  return db.storage.from('academy-medios').getPublicUrl(ruta).data.publicUrl
}
