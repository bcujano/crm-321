// Generador de ebooks de Academy: datos del curso → (IA solo desde el nivel 2) → portada vectorial → PDF (y, en Premium, KDP + EPUB + imágenes) → Storage + biblioteca.
import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { getServiceClient } from '@/lib/supabase'
import { getMarca } from '@/lib/academy/servidor'
import { componer } from '@/lib/vectorial'
import { ESTILOS } from '@/lib/vectorial/estilos'
import { armarBasico, cargarBase } from './contenido'
import { estimar, redactar, type EstimacionEbook } from './redactar'
import { renderPdf } from './pdf'
import { crearEpub } from './epub'
import { mockupAnuncio, portadaKindle } from './anuncio'
import { crearCubiertaKdp } from './cubierta'
import { NIVELES_EBOOK, type ArchivoEbook, type ContenidoEbook, type NivelEbook } from './tipos'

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

/** Maqueta un contenido ya redactado (la usan también las pruebas locales, que así no vuelven a gastar IA).
 *  Niveles 1–3 = PDF · nivel 4 = PDF de lectura, PDF 6×9 in para KDP, EPUB, portada 2:3 y mockup para anuncios. */
export async function maquetar(contenido: ContenidoEbook, nivel: NivelEbook, estiloId: string): Promise<Omit<EbookArmado, 'costo_usd' | 'estilo'>> {
  const look = ESTILOS[estiloId]
  const base = contenido.base
  const m = await getMarca()
  const portada = await componer({
    plantilla: nivel >= 2 && base.foto ? 'portada' : 'titular', formato: 'ebook', estilo: estiloId,
    marca: { nombre: m.nombre, fondo: m.color_primario, texto: '#ffffff', acento: m.color_acento, tipografia: 'inter', logo_url: m.logo_blanco_url || undefined, logo_oscuro_url: m.logo_url || undefined },
    datos: { titular: base.titulo, subtitulo: base.subtitulo || undefined, etiqueta: nivel >= 2 ? 'Guía práctica' : 'Guía', lugar: base.autor.nombre, foto_url: nivel >= 2 ? base.foto : undefined, foco: 'arriba' },
  })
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
export async function armarEbook(p: { cursoId: string; nivel: NivelEbook; estilo?: string; agentId?: string; maxUsd?: number }): Promise<EbookArmado> {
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
    const antes = await db.from('ia_uso').select('costo_usd').eq('modulo', 'academy_ebook').order('created_at', { ascending: false }).limit(1)
    contenido = await redactar(contenido, { agentId: p.agentId, cursoId: p.cursoId, maxUsd: p.maxUsd, nivel: p.nivel })
    const despues = await db.from('ia_uso').select('costo_usd').eq('modulo', 'academy_ebook').order('created_at', { ascending: false }).limit(1)
    costo = Number(despues.data?.[0]?.costo_usd || 0) && despues.data?.[0] !== antes.data?.[0] ? Number(despues.data?.[0]?.costo_usd) : 0
  }
  return { ...(await maquetar(contenido, p.nivel, estiloId)), costo_usd: costo, estilo: estiloId }
}

export async function generarEbook(p: { cursoId: string; nivel: NivelEbook; estilo?: string; agentId?: string; maxUsd?: number }) {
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
