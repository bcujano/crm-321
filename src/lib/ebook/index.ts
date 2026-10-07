// Generador de ebooks de Academy: datos del curso → (IA solo desde el nivel 2) → portada vectorial → PDF → Storage + biblioteca.
import { getServiceClient } from '@/lib/supabase'
import { getMarca } from '@/lib/academy/servidor'
import { componer } from '@/lib/vectorial'
import { ESTILOS } from '@/lib/vectorial/estilos'
import { armarBasico, cargarBase } from './contenido'
import { estimar, redactar, type EstimacionEbook } from './redactar'
import { renderPdf } from './pdf'
import { NIVELES_EBOOK, type ContenidoEbook, type NivelEbook } from './tipos'

export * from './tipos'
export { estimar }

export const ESTILO_EBOOK_BASE = 'editorial'

/** Costo antes de gastar: nivel 1 no usa IA ($0); del nivel 2 en adelante se estima con el tamaño real del curso. */
export async function estimarEbook(cursoId: string, nivel: NivelEbook): Promise<{ costo_tipico_usd: number; costo_maximo_usd: number; modelo: string | null; capitulos: number } | null> {
  const base = await cargarBase(cursoId)
  if (!base) return null
  const c = armarBasico(base)
  if (!NIVELES_EBOOK.find((n) => n.nivel === nivel)?.usaIA) return { costo_tipico_usd: 0, costo_maximo_usd: 0, modelo: null, capitulos: c.capitulos.length }
  const e: EstimacionEbook = estimar(c)
  return { ...e, capitulos: c.capitulos.length }
}

export async function generarEbook(p: { cursoId: string; nivel: NivelEbook; estilo?: string; agentId?: string; maxUsd?: number }) {
  const info = NIVELES_EBOOK.find((n) => n.nivel === p.nivel)
  if (!info?.disponible) throw new Error(`El nivel ${info?.nombre || p.nivel} todavía no está disponible.`)
  const base = await cargarBase(p.cursoId)
  if (!base) throw new Error('Curso no encontrado')
  if (!base.modulos.length) throw new Error('El curso todavía no tiene malla (módulos): complétala antes de generar el ebook.')
  const db = getServiceClient()
  const { data: cr } = await db.from('academy_cursos').select('estilo').eq('id', p.cursoId).maybeSingle()
  const estiloId = p.estilo && ESTILOS[p.estilo] ? p.estilo : cr?.estilo && ESTILOS[cr.estilo] ? cr.estilo : ESTILO_EBOOK_BASE
  const look = ESTILOS[estiloId]

  let contenido: ContenidoEbook = armarBasico(base)
  let costo = 0
  if (info.usaIA) {
    const antes = await db.from('ia_uso').select('costo_usd').eq('modulo', 'academy_ebook').order('created_at', { ascending: false }).limit(1)
    contenido = await redactar(contenido, { agentId: p.agentId, cursoId: p.cursoId, maxUsd: p.maxUsd })
    const despues = await db.from('ia_uso').select('costo_usd').eq('modulo', 'academy_ebook').order('created_at', { ascending: false }).limit(1)
    costo = Number(despues.data?.[0]?.costo_usd || 0) && despues.data?.[0] !== antes.data?.[0] ? Number(despues.data?.[0]?.costo_usd) : 0
  }

  // Portada: nivel 1 tipográfica; nivel 2 con la foto del curso (sin letras encima).
  const m = await getMarca()
  const portada = await componer({
    plantilla: p.nivel >= 2 && base.foto ? 'portada' : 'titular', formato: 'ebook', estilo: estiloId,
    marca: { nombre: m.nombre, fondo: m.color_primario, texto: '#ffffff', acento: m.color_acento, tipografia: 'inter', logo_url: m.logo_blanco_url || undefined, logo_oscuro_url: m.logo_url || undefined },
    datos: { titular: base.titulo, subtitulo: base.subtitulo || undefined, etiqueta: p.nivel >= 2 ? 'Guía práctica' : 'Guía', lugar: base.autor.nombre, foto_url: p.nivel >= 2 ? base.foto : undefined, foco: 'arriba' },
  })

  const { buffer, paginas } = await renderPdf(contenido, { nivel: p.nivel, look, portadaSvg: portada.svg })

  const slug = base.slug.replace(/[^a-z0-9-]/gi, '').slice(0, 48) || 'curso'
  const ruta = `ebooks/${p.cursoId}/${slug}-nivel${p.nivel}-${estiloId}-${Date.now().toString(36)}.pdf`
  const sub = await db.storage.from('academy-medios').upload(ruta, buffer, { contentType: 'application/pdf', upsert: true })
  if (sub.error) throw new Error(`No se pudo guardar el PDF: ${sub.error.message}`)
  const { data: pub } = db.storage.from('academy-medios').getPublicUrl(ruta)
  const nombre = `Ebook ${info.nombre} · ${base.titulo}`
  const { data: fila, error } = await db.from('academy_medios').insert({
    curso_id: p.cursoId, tipo: 'documento', uso: 'ebook', nombre, url: pub.publicUrl, storage_path: ruta, mime: 'application/pdf', bytes: buffer.length,
    etiquetas: ['ebook', `nivel-${p.nivel}`, `estilo-${estiloId}`, `paginas-${paginas}`], created_by: p.agentId || null,
  }).select('id').single()
  if (error) throw new Error(`El PDF se guardó pero no se registró en la biblioteca: ${error.message}`)
  return { medio_id: fila.id as string, url: pub.publicUrl, paginas, bytes: buffer.length, nivel: p.nivel, estilo: estiloId, costo_usd: costo, avisos: portada.avisos }
}
