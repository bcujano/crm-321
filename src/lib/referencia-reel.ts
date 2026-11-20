// Recrear un reel desde una referencia (Byron, 2026-10-27: «necesito una forma para recrear reels desde una referencia… debe ser útil y
// funcional»). Del enlace de Instagram se saca la cuenta (de la página pública del reel o la que escriba Byron), se busca ese reel entre sus
// publicaciones con la vía oficial de Meta (Business Discovery, la misma del radar) y se guarda su video en nuestro Storage (el enlace de Meta
// caduca). Solo cuentas de empresa o de creador: Meta no deja leer las personales.
import { GRAPH, limpiarUsuario } from '@/lib/radar'

const PAGINAS = 12   // 12 × 50 publicaciones: alcanza para cuentas grandes sin gastar de más

export function codigoDeEnlace(enlace: string): string | null {
  return enlace.match(/instagram\.com\/(?:[^/]+\/)?(?:reel|reels|p|tv)\/([A-Za-z0-9_-]{5,})/i)?.[1] || null
}

/** La cuenta dueña del reel, leída de la página pública (og:url = instagram.com/<cuenta>/reel/<código>/). null si no se pudo. */
async function cuentaDeEnlace(enlace: string): Promise<string | null> {
  try {
    const r = await fetch(enlace, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }, signal: AbortSignal.timeout(15000) })
    const html = await r.text()
    return html.match(/property="og:url" content="https:\/\/www\.instagram\.com\/([A-Za-z0-9._]+)\/(?:reel|p|tv)\//)?.[1]?.toLowerCase() || null
  } catch { return null }
}

interface Pagina { data?: { permalink?: string; media_url?: string; thumbnail_url?: string; caption?: string; media_type?: string; like_count?: number; comments_count?: number; timestamp?: string; children?: { data?: { media_url?: string; media_type?: string }[] } }[]; paging?: { cursors?: { after?: string } } }

// Un carrusel (2026-10-28, Fábrica de carruseles) trae sus láminas en `imagenes` y no tiene video.
// metricas_publicas: lo que Meta muestra de la publicación y de la cuenta (2026-11-19, para el análisis de viralidad). Tal cual, sin estimar.
export interface MetricasPublicas { me_gusta: number | null; comentarios: number | null; seguidores: number | null; publicado: string | null }
export interface Referencia { cuenta: string; codigo: string; video_url: string; miniatura: string | null; texto: string | null; enlace: string; imagenes?: string[]; metricas_publicas?: MetricasPublicas }

/** Encuentra el reel y devuelve el enlace temporal de su video (hay que copiarlo a Storage enseguida). */
export async function buscarReferencia(enlace: string, cuentaEscrita?: string): Promise<Referencia> {
  const codigo = codigoDeEnlace(enlace)
  if (!codigo) throw new Error('Ese enlace no es de un reel o publicación de Instagram')
  const cuenta = cuentaEscrita ? limpiarUsuario(cuentaEscrita) : await cuentaDeEnlace(enlace)
  if (!cuenta) throw new Error('FALTA_CUENTA')
  const ig = process.env.META_INSTAGRAM_USER_ID, token = process.env.META_PAGE_ACCESS_TOKEN
  if (!ig || !token) throw new Error('Falta conectar la cuenta de Instagram de la empresa (Meta)')
  let despues: string | null = null
  for (let i = 0; i < PAGINAS; i++) {
    const media: string = `media.limit(50)${despues ? `.after(${despues})` : ''}`
    const campos: string = `business_discovery.username(${cuenta}){followers_count,${media}{permalink,media_url,thumbnail_url,caption,media_type,like_count,comments_count,timestamp,children{media_url,media_type}}}`
    const r: Response = await fetch(`${GRAPH}/${ig}?fields=${encodeURIComponent(campos)}&access_token=${token}`, { signal: AbortSignal.timeout(25000) })
    const j: { error?: { message?: string }; business_discovery?: { media?: Pagina; followers_count?: number } } = await r.json().catch(() => ({}))
    if (j.error) throw new Error(/Invalid user id|does not exist|cannot be found/i.test(j.error.message || '')
      ? `Meta no deja leer @${cuenta}: es una cuenta personal o no existe. Sube el video (MP4) en su lugar.`
      : `Meta respondió: ${String(j.error.message || '').slice(0, 160)}`)
    const m: Pagina | undefined = j.business_discovery?.media
    const hallado = (m?.data || []).find((x) => (x.permalink || '').includes(`/${codigo}`))
    const metricas_publicas: MetricasPublicas | undefined = hallado ? { me_gusta: hallado.like_count ?? null, comentarios: hallado.comments_count ?? null, seguidores: j.business_discovery?.followers_count ?? null, publicado: hallado.timestamp || null } : undefined
    if (hallado?.media_type === 'CAROUSEL_ALBUM') {
      const imagenes = (hallado.children?.data || []).filter((c) => c.media_type === 'IMAGE' && c.media_url).map((c) => c.media_url as string)
      if (!imagenes.length) throw new Error('Meta no entrega las láminas de ese carrusel. Sube las imágenes en su lugar.')
      return { cuenta, codigo, video_url: '', miniatura: imagenes[0], texto: (hallado.caption || '').slice(0, 1500) || null, enlace, imagenes: imagenes.slice(0, 20), metricas_publicas }
    }
    if (hallado) {
      if (!hallado.media_url) throw new Error('Meta no entrega el video de ese reel (pasa con algunos que usan música con derechos). Sube el MP4 en su lugar.')
      return { cuenta, codigo, video_url: hallado.media_url, miniatura: hallado.thumbnail_url || null, texto: (hallado.caption || '').slice(0, 1500) || null, enlace, metricas_publicas }
    }
    const nuevo: string | undefined = m?.paging?.cursors?.after
    if (!m?.data?.length || !nuevo || nuevo === despues) break
    despues = nuevo || null
  }
  throw new Error(`No encontré ese reel entre las publicaciones de @${cuenta}. Revisa la cuenta o sube el MP4.`)
}
