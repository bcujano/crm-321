// Radar de referentes (Byron, 2026-10-26): lee cuentas de Instagram de empresa o de creador con la vía oficial de Meta (Business Discovery,
// usando la cuenta de Instagram de la empresa) y marca las publicaciones que pegan más de lo normal PARA ESA CUENTA. Todo número es una cuenta
// sobre los likes y comentarios que da Meta; nada lo escribe un modelo. Cuentas personales: Meta no las deja leer (se dice, no se inventa).
import { getServiceClient } from '@/lib/supabase'
import { palabraDelTexto } from '@/lib/palabra-clave'

export const GRAPH = 'https://graph.facebook.com/v22.0'
/** Una publicación «pega» cuando sus interacciones son al menos este múltiplo de lo normal en esa cuenta (la mediana de sus últimas). */
export const MULTIPLO_PEGA = 3
const POR_CUENTA = 25
/** Interacciones mínimas para que un viral cuente como «comprobado» (también lo usa radar-descubrir). */
export const FUERTE_MIN = 5000

type Db = { from: (t: string) => any }   // cliente de Supabase (con sesión o de servicio)

export interface Cuenta { id: string; usuario: string; nombre: string | null; tipo: 'referente' | 'competencia' | 'tema'; seguidores: number | null; publicaciones: number | null;
  foto_url: string | null; activa: boolean; nota: string | null; ultimo_error: string | null; actualizado_at: string | null; marca?: string | null; pilar?: string | null; origen?: string | null }
export interface Publicacion { id: string; cuenta_id: string; media_id: string; fecha: string | null; formato: string | null; texto: string | null; gancho: string | null;
  palabra_clave: string | null; likes: number | null; comentarios: number | null; enlace: string | null }
/** comprobada: pasa MULTIPLO_PEGA veces lo normal y además tiene interacciones grandes de verdad (radar-descubrir FUERTE_MIN): no es suerte. */
export interface PublicacionLeida extends Publicacion { interacciones: number; normal: number; veces: number | null; usuario: string; tipo: Cuenta['tipo']; marca: string | null; pilar?: string | null; comprobada?: boolean }

export const limpiarUsuario = (u: string) => u.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?].*$/, '').toLowerCase()

/** Lo que Meta deja ver de una cuenta de empresa o de creador. Error claro si no se puede (cuenta personal, usuario que no existe…). */
export async function leerCuenta(usuario: string): Promise<{ nombre: string; seguidores: number; publicaciones: number; foto: string | null; bio?: string | null; media: Omit<Publicacion, 'id' | 'cuenta_id'>[] }> {
  const ig = process.env.META_INSTAGRAM_USER_ID, token = process.env.META_PAGE_ACCESS_TOKEN
  if (!ig || !token) throw new Error('Falta conectar la cuenta de Instagram de la empresa (Meta)')
  const campos = `business_discovery.username(${usuario}){name,biography,followers_count,media_count,profile_picture_url,media.limit(${POR_CUENTA}){caption,media_product_type,media_type,like_count,comments_count,timestamp,permalink}}`
  const r = await fetch(`${GRAPH}/${ig}?fields=${encodeURIComponent(campos)}&access_token=${token}`, { signal: AbortSignal.timeout(25000) })
  const j = await r.json().catch(() => ({}))
  if (j.error) throw new Error(/Invalid user id|does not exist|cannot be found/i.test(j.error.message || '')
    ? 'Meta no deja leer esta cuenta: es personal o el usuario no existe. Solo se pueden seguir cuentas de empresa o de creador.'
    : `Meta respondió: ${String(j.error.message || '').slice(0, 160)}`)
  const b = j.business_discovery || {}
  return {
    nombre: b.name || usuario, seguidores: b.followers_count ?? 0, publicaciones: b.media_count ?? 0, foto: b.profile_picture_url || null, bio: b.biography || null,
    media: (b.media?.data || []).map((m: { id: string; caption?: string; media_product_type?: string; media_type?: string; like_count?: number; comments_count?: number; timestamp?: string; permalink?: string }) => {
      const texto = m.caption || ''
      return { media_id: m.id, fecha: m.timestamp || null, formato: m.media_product_type || m.media_type || null, texto: texto.slice(0, 2200) || null,
        gancho: texto.split(/\n/).map((l) => l.trim()).find(Boolean)?.slice(0, 200) || null, palabra_clave: palabraDelTexto(texto),
        likes: m.like_count ?? null, comentarios: m.comments_count ?? null, enlace: m.permalink || null }
    }),
  }
}

/** Un tema (hashtag): sus publicaciones más fuertes según la búsqueda oficial de Meta. Meta permite 30 temas distintos por semana. */
export async function leerTema(tema: string): ReturnType<typeof leerCuenta> {
  const ig = process.env.META_INSTAGRAM_USER_ID, token = process.env.META_PAGE_ACCESS_TOKEN
  if (!ig || !token) throw new Error('Falta conectar la cuenta de Instagram de la empresa (Meta)')
  const tag = tema.replace(/^#/, '').toLowerCase()
  const b = await (await fetch(`${GRAPH}/ig_hashtag_search?user_id=${ig}&q=${encodeURIComponent(tag)}&access_token=${token}`, { signal: AbortSignal.timeout(20000) })).json().catch(() => ({}))
  if (b.error || !b.data?.[0]?.id) throw new Error(b.error ? `Meta respondió: ${String(b.error.message || '').slice(0, 160)}` : `Meta no encuentra el tema #${tag}`)
  const campos = 'caption,media_type,media_product_type,like_count,comments_count,timestamp,permalink'
  const j = await (await fetch(`${GRAPH}/${b.data[0].id}/top_media?user_id=${ig}&fields=${campos}&limit=${POR_CUENTA}&access_token=${token}`, { signal: AbortSignal.timeout(25000) })).json().catch(() => ({}))
  if (j.error) throw new Error(`Meta respondió: ${String(j.error.message || '').slice(0, 160)}`)
  return {
    nombre: `#${tag}`, seguidores: 0, publicaciones: 0, foto: null,
    media: (j.data || []).map((m: { id: string; caption?: string; media_product_type?: string; media_type?: string; like_count?: number; comments_count?: number; timestamp?: string; permalink?: string }) => {
      const texto = m.caption || ''
      return { media_id: m.id, fecha: m.timestamp || null, formato: m.media_product_type || m.media_type || null, texto: texto.slice(0, 2200) || null,
        gancho: texto.split(/\n/).map((l) => l.trim()).find(Boolean)?.slice(0, 200) || null, palabra_clave: palabraDelTexto(texto),
        likes: m.like_count ?? null, comentarios: m.comments_count ?? null, enlace: m.permalink || null }
    }),
  }
}

/** Lee una cuenta o un tema del radar y guarda sus datos y sus publicaciones (una escritura por tabla: el disco de Supabase es limitado). */
export async function actualizarCuenta(db: Db, c: Pick<Cuenta, 'id' | 'usuario'> & { tipo?: string; empresa_id?: string }): Promise<{ ok: boolean; error?: string; nuevas?: number }> {
  const ahora = new Date().toISOString()
  try {
    const d = c.tipo === 'tema' ? await leerTema(c.usuario) : await leerCuenta(c.usuario)
    await db.from('radar_cuentas').update({ nombre: d.nombre, seguidores: d.seguidores, publicaciones: d.publicaciones, foto_url: d.foto, ultimo_error: null, actualizado_at: ahora }).eq('id', c.id)
    if (d.media.length) {
      const filas = d.media.map((m) => ({ ...m, cuenta_id: c.id, vista_at: ahora, ...(c.empresa_id ? { empresa_id: c.empresa_id } : {}) }))
      const { error } = await db.from('radar_publicaciones').upsert(filas, { onConflict: 'cuenta_id,media_id' })
      if (error) throw new Error(error.message)
    }
    return { ok: true, nuevas: d.media.length }
  } catch (e) {
    const error = (e as Error).message
    await db.from('radar_cuentas').update({ ultimo_error: error.slice(0, 300), actualizado_at: ahora }).eq('id', c.id)
    return { ok: false, error }
  }
}

const mediana = (xs: number[]) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }

/** Cada publicación con sus interacciones (likes + comentarios), lo normal de su cuenta (mediana) y cuántas veces lo supera. */
export function leerPublicaciones(cuentas: Cuenta[], pubs: Publicacion[]): PublicacionLeida[] {
  const porCuenta = new Map<string, Publicacion[]>()
  for (const p of pubs) porCuenta.set(p.cuenta_id, [...(porCuenta.get(p.cuenta_id) || []), p])
  const salida: PublicacionLeida[] = []
  for (const c of cuentas) {
    const ps = (porCuenta.get(c.id) || []).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))).slice(0, POR_CUENTA)
    const inter = (p: Publicacion) => (p.likes ?? 0) + (p.comentarios ?? 0)
    const normal = mediana(ps.filter((p) => p.likes != null).map(inter))
    for (const p of ps) {
      const veces = normal > 0 && p.likes != null ? inter(p) / normal : null
      salida.push({ ...p, interacciones: inter(p), normal, veces, usuario: c.usuario, tipo: c.tipo, marca: c.marca ?? null, pilar: c.pilar ?? null,
        comprobada: (veces ?? 0) >= MULTIPLO_PEGA && inter(p) >= FUERTE_MIN })
    }
  }
  return salida
}

/** Rasgos del gancho que se pueden contar sin interpretar (expresiones fijas; ningún modelo decide). */
export const RASGOS: { id: string; nombre: string; prueba: (p: Publicacion) => boolean }[] = [
  { id: 'pregunta', nombre: 'Empieza con una pregunta', prueba: (p) => /^[¿?]|\?\s*$/.test((p.gancho || '').trim()) },
  { id: 'numero', nombre: 'Lleva un número en el gancho', prueba: (p) => /\d/.test(p.gancho || '') },
  { id: 'como', nombre: 'Promete explicar cómo funciona o cómo hacerlo', prueba: (p) => /\b(c[oó]mo|how|por dentro|under the hood|paso a paso)\b/i.test(p.gancho || '') },
  { id: 'error', nombre: 'Habla de un error, mito o lo que nadie dice', prueba: (p) => /\b(error|mito|nadie|nunca|mistake|myth|truth|verdad)\b/i.test(p.gancho || '') },
  { id: 'palabra', nombre: 'Pide comentar una palabra', prueba: (p) => !!p.palabra_clave },
  { id: 'reel', nombre: 'Es reel', prueba: (p) => p.formato === 'REELS' || p.formato === 'VIDEO' },
  { id: 'corto', nombre: 'Gancho de 8 palabras o menos', prueba: (p) => (p.gancho || '').trim().split(/\s+/).filter(Boolean).length <= 8 },
]

/** Patrones: qué rasgo aparece más en lo que pega que en el resto (porcentajes sobre conteos reales). */
export function patrones(ps: PublicacionLeida[]): { id: string; nombre: string; pegan: number; resto: number; nPegan: number; nResto: number }[] {
  const pegan = ps.filter((p) => (p.veces ?? 0) >= MULTIPLO_PEGA), resto = ps.filter((p) => (p.veces ?? 0) < MULTIPLO_PEGA)
  if (pegan.length < 5 || resto.length < 5) return []
  const pct = (xs: Publicacion[], f: (p: Publicacion) => boolean) => Math.round((100 * xs.filter(f).length) / xs.length)
  return RASGOS.map((r) => ({ id: r.id, nombre: r.nombre, pegan: pct(pegan, r.prueba), resto: pct(resto, r.prueba), nPegan: pegan.length, nResto: resto.length }))
    .sort((a, b) => (b.pegan - b.resto) - (a.pegan - a.resto))
}

/** Las que pegan: al menos MULTIPLO_PEGA veces lo normal de su cuenta, de la que más a la que menos. */
export const lasQuePegan = (ps: PublicacionLeida[]) => ps.filter((p) => (p.veces ?? 0) >= MULTIPLO_PEGA).sort((a, b) => (b.veces ?? 0) - (a.veces ?? 0))

/** Revisión diaria (cron): todas las cuentas activas de todas las empresas. Sin sesión: usa el cliente de servicio a propósito. */
export async function revisarCuentasActivas(): Promise<{ ok: number; fallas: number; error?: string }> {
  const db = getServiceClient()
  const { data, error } = await db.from('radar_cuentas').select('id,usuario,tipo,empresa_id').eq('activa', true)   // tipo: cuenta o tema (hashtag)
  if (error) return { ok: 0, fallas: 0, error: error.message }
  let ok = 0, fallas = 0
  for (const c of data || []) { const r = await actualizarCuenta(db, c); if (r.ok) ok++; else fallas++ }
  return { ok, fallas }
}
