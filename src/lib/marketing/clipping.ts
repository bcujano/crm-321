// Clipping (Byron, 2026-11-19: «pongo link de un video largo y me entrega clips virales… no se inventa nada ni se supone nada»).
// Un video largo PROPIO entra a la cola; el estudio local (postpro-321, motor de clipping) lo transcribe, elige tramos, los evalúa contra
// CRITERIOS_CLIP y deja cada clip «por aprobar» en Reels. Investigación y fuentes: docs/50-clipping-y-yapping.md.
// Regla C: ningún número lo pone un modelo. El modelo solo responde sí/no con la cita; el puntaje es la cuenta de criterios cumplidos
// (puntajeClip), sin pesos porque ninguna fuente justifica dar más peso a uno que a otro.
import { esDireccionNuestra } from '@/lib/direccion-nuestra'
import type { FichaMarca } from '@/lib/marketing/marcas'
import type { PalabraDestino } from '@/lib/marketing/produccion-continua'
import type { MatrizMarca } from '@/lib/marketing/lineas-ofertas'

export const CLIPS_MIN = 1
export const CLIPS_MAX = 10
export const CLIPS_POR_DEFECTO = 5
/** Duración de cada clip (docs/50 §1.4): bajo 90 s la duración no separa resultados (Buffer) y sobre 3 min Instagram deja de recomendar. */
export const DURACION_CLIP = { min: 15, max: 90 }
/** Carpeta de Drive (sincronizada en la PC del estudio) donde se dejan los videos largos. */
export const CARPETA_CLIPPING = 'Material 321/Clipping'

const DOC50 = 'docs/50-clipping-y-yapping.md'
export interface CriterioClip {
  id: string
  /** Lo que se le pregunta al clip, escrito para el usuario. */
  texto: string
  /** modelo: lo responde un modelo con sí/no y la cita textual · cuenta: lo mide el sistema · dato: viene de la plataforma. */
  como: 'modelo' | 'cuenta' | 'dato'
  fuente: { nombre: string; url: string }
}

// El orden es el de la ficha. Cambiar un criterio = cambiar esta lista y el motor (lee la misma lista desde parametros.criterios).
export const CRITERIOS_CLIP: CriterioClip[] = [
  { id: 'arranca_en_situacion', como: 'modelo', texto: 'Arranca en una situación, sin muletilla ni «como les decía»',
    fuente: { nombre: 'Ganchos y portadas, datos propios (2026-11-08)', url: 'docs/handoff/marketing-ganchos-portadas.md' } },
  { id: 'propuesta_en_3s', como: 'cuenta', texto: 'Lo que promete el clip está dicho antes de los 3 segundos',
    fuente: { nombre: 'TikTok for Business, buenas prácticas (jun-2025)', url: 'https://ads.tiktok.com/help/article/creative-best-practices?lang=en' } },
  { id: 'se_entiende_solo', como: 'modelo', texto: 'Se entiende sin haber visto el video largo',
    fuente: { nombre: 'YouTube: de video largo a Shorts (16-abr-2025)', url: 'https://blog.youtube/creator-and-artist-stories/transitioning-your-long-form-content-to-youtube-shorts/' } },
  { id: 'idea_completa', como: 'modelo', texto: 'La idea abre y cierra dentro del clip',
    fuente: { nombre: 'Submagic, Vizard y OpusClip (documentación de sus productos)', url: DOC50 + '#2-cómo-eligen-los-momentos-las-herramientas-que-existen' } },
  { id: 'algo_en_juego', como: 'modelo', texto: 'Hay algo en juego: plata, tiempo, familia o un error',
    fuente: { nombre: 'Ganchos y portadas, datos propios (2026-11-08)', url: 'docs/handoff/marketing-ganchos-portadas.md' } },
  { id: 'motivo_para_enviar', como: 'modelo', texto: 'Da un motivo para mandárselo a alguien (le sirve o lo retrata)',
    fuente: { nombre: 'Instagram, Mosseri: envíos por alcance (ene-2025)', url: 'https://www.socialmediatoday.com/news/instagram-shares-algorithm-insights-2025/738034/' } },
  { id: 'duracion', como: 'cuenta', texto: `Dura entre ${DURACION_CLIP.min} y ${DURACION_CLIP.max} segundos`,
    fuente: { nombre: 'Buffer, 2,73 millones de reels (12-nov-2026)', url: 'https://buffer.com/library/instagram-reels-length' } },
  { id: 'ritmo_propio', como: 'cuenta', texto: 'Habla al ritmo normal de la persona (palabras por segundo cerca de su mediana)',
    fuente: { nombre: 'Sin umbral oficial: se compara contra la propia persona', url: DOC50 + '#52-clipping' } },
  { id: 'sin_silencio_muerto', como: 'cuenta', texto: 'No tiene silencios de más de 1 segundo',
    fuente: { nombre: 'Salminen et al., ACM HT 2024: el abandono se concentra al inicio', url: 'https://jyx.jyu.fi/handle/123456789/98478' } },
  { id: 'no_repite', como: 'cuenta', texto: 'No repite una situación publicada en la cuenta en los últimos 30 días',
    fuente: { nombre: 'Plan estratégico, regla anti-repetición', url: 'docs/handoff/plan-estrategico.md' } },
  { id: 'momento_top_youtube', como: 'dato', texto: 'Es un momento top o un pico de retención del video en YouTube',
    fuente: { nombre: 'YouTube Studio: momentos clave de retención', url: 'https://support.google.com/youtube/answer/9314415' } },
]

/** Lo que el motor deja en `parametros.clip.criterios`: cumple null = no se pudo evaluar (p. ej. el video no está en YouTube). */
export interface ResultadoCriterio { id: string; cumple: boolean | null; cita?: string; valor?: string }
export interface DatosClip { de: string; numero: number; total: number; inicio: number; fin: number; criterios: ResultadoCriterio[] }

/** Criterios cumplidos sobre los que se pudieron evaluar. Solo cuenta los criterios conocidos y cada uno una vez. */
export function puntajeClip(resultados: ResultadoCriterio[] | null | undefined) {
  const conocidos = new Set(CRITERIOS_CLIP.map((c) => c.id))
  const vistos = new Map<string, ResultadoCriterio>()
  for (const r of resultados || []) if (conocidos.has(r.id) && !vistos.has(r.id)) vistos.set(r.id, r)
  const evaluados = [...vistos.values()].filter((r) => r.cumple !== null && r.cumple !== undefined)
  return { cumplidos: evaluados.filter((r) => r.cumple === true).length, evaluables: evaluados.length, total: CRITERIOS_CLIP.length }
}

export type FuenteVideo = { tipo: 'youtube'; id: string; url: string } | { tipo: 'drive'; archivo: string } | { tipo: 'subido'; url: string; archivo: string }

/** El enlace de YouTube o el nombre del archivo dejado en la carpeta de Drive. Nada más se acepta. */
export function fuenteDeVideo(entrada: unknown): FuenteVideo | { error: string } {
  // Un video subido desde el celular o la PC (2026-12-05): ya está en nuestro almacenamiento y el estudio lo baja de ahí.
  if (entrada && typeof entrada === 'object' && (entrada as { tipo?: string }).tipo === 'subido') {
    const x = entrada as { url?: unknown; archivo?: unknown }
    const url = String(x.url || '').replace(/[^\x21-\x7E]/g, ''), archivo = String(x.archivo || '').replace(/[\\/]/g, '_').slice(0, 200)
    if (!esDireccionNuestra(url)) { let h = ''; try { h = new URL(url).host } catch { /* dirección ilegible */ } return { error: `El archivo subido no es válido: su dirección ${h ? `(${h})` : `${JSON.stringify(url.slice(0, 160) || 'vacía')}`} no es de nuestro almacenamiento. Avísale a soporte.` } }
    if (!/\.(mp4|mov|m4v|mkv|webm)$/i.test(archivo)) return { error: 'El archivo tiene que ser un video (.mp4, .mov, .m4v, .mkv o .webm)' }
    return { tipo: 'subido', url, archivo }
  }
  const t = String(entrada || '').trim()
  if (!t) return { error: 'Pega el enlace de YouTube o escribe el nombre del archivo que dejaste en la carpeta de Drive' }
  if (/^https?:\/\//i.test(t)) {
    let u: URL
    try { u = new URL(t) } catch { return { error: 'Ese enlace no se puede leer' } }
    const host = u.hostname.replace(/^(www\.|m\.)/, '')
    let id = ''
    if (host === 'youtu.be') id = u.pathname.slice(1)
    else if (host === 'youtube.com') id = u.searchParams.get('v') || (u.pathname.match(/^\/(?:live|shorts|embed)\/([^/]+)/)?.[1] ?? '')
    else return { error: 'Solo se aceptan enlaces de YouTube. Si el video está en otro lado, déjalo en la carpeta de Drive.' }
    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return { error: 'No encuentro el video en ese enlace de YouTube' }
    return { tipo: 'youtube', id, url: `https://www.youtube.com/watch?v=${id}` }
  }
  if (/[\\/]|\.\./.test(t)) return { error: `Escribe solo el nombre del archivo, sin carpetas: tiene que estar dentro de «${CARPETA_CLIPPING}»` }
  if (!/\.(mp4|mov|m4v|mkv|webm)$/i.test(t)) return { error: 'El archivo tiene que ser un video (.mp4, .mov, .m4v, .mkv o .webm)' }
  return { tipo: 'drive', archivo: t.slice(0, 200) }
}

const sinProtocolo = (u: string) => u.toLowerCase().replace(/^https?:\/\//, '').replace(/^(www\.|m\.)/, '').replace(/\/+$/, '')
/** ¿El autor del video (su página de YouTube) es uno de los enlaces de la ficha de marca? */
export function esCanalPropio(autorUrl: string | null | undefined, enlaces: string[] | undefined): boolean {
  if (!autorUrl) return false
  const autor = sinProtocolo(autorUrl)
  return (enlaces || []).some((e) => sinProtocolo(e) === autor)
}

/** Las palabras clave fijas de la marca (su ficha, producción). */
export const palabrasDeFicha = (m: FichaMarca | null): PalabraDestino[] =>
  (((m?.contenido.produccion as { palabras_clave?: PalabraDestino[] } | undefined)?.palabras_clave) || []).filter((x) => x?.palabra)

/** Valor del selector para pedir clips SIN palabra: salen para Guardar, sin «Comenta» (no hay regalo aprobado que prometer). */
export const SIN_PALABRA = 'NINGUNA'

/**
 * Las palabras que pueden pedir los clips de una marca: las de sus ofertas APROBADAS en «Líneas y ofertas» (un solo lugar, la misma
 * matriz del botón Generar), cada una con su recurso para atribuir el lead. Si la marca todavía no tiene matriz, las de su ficha.
 */
export function palabrasDeMarca(mm: Pick<MatrizMarca, 'lineas' | 'fuente'> | undefined, ficha: FichaMarca | null): PalabraDestino[] {
  if (!mm || mm.fuente !== 'matriz') return palabrasDeFicha(ficha)
  return mm.lineas.filter((l) => l.estado !== 'archivada')
    .flatMap((l) => l.activas.filter((o) => o.palabra).map((o) => ({ palabra: o.palabra.toUpperCase(), destino: `${l.nombre}: ${o.nombre}`, recurso_id: o.id })))
}

export interface PedidoClipping { fuente: unknown; clips?: unknown; palabra?: unknown; derechos?: unknown }

/**
 * Valida el pedido contra la ficha de la cuenta y devuelve los parámetros de la fila de la cola (sin marca ni códigos: los pone la ruta).
 * `solo_local`: la nube nunca lo toma (motor/motor.py descarta solo_local) y la PC solo lo toma cuando tenga el motor de clipping.
 */
export function parametrosClipping(b: PedidoClipping, ficha: FichaMarca | null, quien: string, ahora = new Date(),
  palabras: PalabraDestino[] = palabrasDeFicha(ficha)): { parametros: Record<string, unknown> } | { error: string } {
  if (!ficha) return { error: 'Elige la cuenta: cada clip sale por la cuenta de su marca' }
  const fuente = fuenteDeVideo(b.fuente)
  if ('error' in fuente) return fuente
  if (b.derechos !== true) return { error: 'Confirma que el video es tuyo o de la marca, o que tienes permiso por escrito. Los clips de videos ajenos hacen perder la monetización.' }
  const sinPalabra = String(b.palabra || '').toUpperCase() === SIN_PALABRA
  const palabra = sinPalabra ? null : palabras.find((x) => x.palabra.toUpperCase() === String(b.palabra || '').toUpperCase())
  if (!sinPalabra && !palabra) return { error: palabras.length ? `Elige la palabra clave del destino: ${palabras.map((x) => x.palabra.toUpperCase()).join(', ')}, o «sin palabra»`
    : `${ficha.nombre} no tiene ofertas aprobadas en «Líneas y ofertas»: pide los clips sin palabra (salen para Guardar).` }
  const n = Math.round(Number(b.clips))
  const clips = Number.isFinite(n) && n >= CLIPS_MIN ? Math.min(CLIPS_MAX, n) : CLIPS_POR_DEFECTO
  const nombre = fuente.tipo === 'youtube' ? fuente.url : fuente.archivo
  return { parametros: {
    origen: 'largo', motor: 'clipping', motor_imagen: 'clipping', solo_local: true, aprobacion_manual: true,   // nunca se aprueba solo (ver aprobarSolas)
    tema: `Clips de un video largo: ${nombre}`.slice(0, 400),
    fuente_video: fuente, clips, duracion_clip: DURACION_CLIP,
    ...(palabra ? { palabra_clave: palabra.palabra.toUpperCase(), destino: palabra.destino, intencion: 'captar',
      ...(palabra.entregable ? { entregable_texto: palabra.entregable } : {}), ...(palabra.recurso_id ? { recurso_id: palabra.recurso_id, palabra_asignada: palabra.palabra.toUpperCase() } : {}) }
      : { palabra_clave: '', intencion: 'guardar' }),
    criterios: CRITERIOS_CLIP.map(({ id, texto, como }) => ({ id, texto, como })),
    derechos: { declarado_por: quien, cuando: ahora.toISOString() },
    cuenta_ig: ficha.contenido.redes?.ig_id,
  } }
}
