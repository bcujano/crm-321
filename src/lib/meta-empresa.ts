// CONEXIÓN DE CADA EMPRESA CON SU META (Byron, 2026-12-12: «su Meta deberá gestionarla el usuario; si hay errores en eso los gestiona ella con Meta»).
// 321 y las instalaciones propias usan las variables del servidor; cualquier otra empresa usa SOLO lo que conectó ella (token cifrado + cuenta
// publicitaria, página, Instagram, píxel). Sin conexión propia, nada de Meta funciona para esa empresa: nunca se cae al Meta de la plataforma.
import { getServiceClient } from './supabase'
import { cifrar, descifrar, esPlataforma } from './ia-llaves'

export interface CredMeta {
  token: string; cuenta: string; pagina: string; instagram: string; pixel: string; whatsapp: string
  /** true = es la conexión de una empresa cliente (no la de la plataforma). */
  propia: boolean
}
const GRAPH = 'https://graph.facebook.com/v22.0'

/** La conexión de la plataforma (variables del servidor). */
export function metaDePlataforma(): CredMeta {
  return {
    token: process.env.META_PAGE_ACCESS_TOKEN || '', cuenta: process.env.META_AD_ACCOUNT_ID || '', pagina: process.env.META_PAGE_ID || '',
    instagram: process.env.META_IG_USER_ID || process.env.META_INSTAGRAM_USER_ID || '', pixel: process.env.META_PIXEL_ID || '',
    whatsapp: process.env.META_WHATSAPP_NUMBER || '593963970078', propia: false,
  }
}

const cache = new Map<string, { c: CredMeta; hasta: number }>()
export const olvidarMeta = (empresaId: string) => cache.delete(empresaId)

/** Meta que puede usar esta empresa. 321 / sin empresa → la de la plataforma. Otra empresa → solo la suya (vacía si no conectó). */
export async function metaDe(empresaId: string | null | undefined): Promise<CredMeta> {
  if (esPlataforma(empresaId)) return metaDePlataforma()
  const id = empresaId as string
  const g = cache.get(id)
  if (g && g.hasta > Date.now()) return g.c
  const vacia: CredMeta = { token: '', cuenta: '', pagina: '', instagram: '', pixel: '', whatsapp: '', propia: true }
  let c = vacia
  try {
    const { data } = await getServiceClient().from('empresa_meta').select('token_cifrado,cuenta_publicitaria,pagina_id,instagram_id,pixel_id,whatsapp').eq('empresa_id', id).maybeSingle()
    if (data) c = { token: descifrar(data.token_cifrado as string), cuenta: data.cuenta_publicitaria as string, pagina: data.pagina_id as string, instagram: data.instagram_id as string, pixel: data.pixel_id as string, whatsapp: data.whatsapp as string, propia: true }
  } catch { /* sin tabla, sin secreto o token ilegible: queda sin conexión, nunca la de la plataforma */ }
  cache.set(id, { c, hasta: Date.now() + 60_000 })
  return c
}

export interface EstadoMeta { conectada: boolean; ultimos4: string; cuenta: string; pagina: string; instagram: string; pixel: string; whatsapp: string; verificado: string | null }
export async function estadoMeta(empresaId: string): Promise<EstadoMeta> {
  const { data } = await getServiceClient().from('empresa_meta').select('token_cifrado,cuenta_publicitaria,pagina_id,instagram_id,pixel_id,whatsapp,verificado_at').eq('empresa_id', empresaId).maybeSingle()
  if (!data) return { conectada: false, ultimos4: '', cuenta: '', pagina: '', instagram: '', pixel: '', whatsapp: '', verificado: null }
  let ultimos4 = ''
  try { ultimos4 = descifrar(data.token_cifrado as string).slice(-4) } catch { /* ilegible */ }
  return { conectada: true, ultimos4, cuenta: data.cuenta_publicitaria as string, pagina: data.pagina_id as string, instagram: data.instagram_id as string, pixel: data.pixel_id as string, whatsapp: data.whatsapp as string, verificado: (data.verificado_at as string | null) ?? null }
}

const soloId = (v: unknown) => String(v ?? '').trim().replace(/^act_/i, '').replace(/\D/g, '')

/** Comprueba con Meta que el token sirve y guarda la conexión cifrada. Si algo falla, lo dice con las palabras de Meta. */
export async function guardarMeta(empresaId: string, d: { token?: string; cuenta?: string; pagina?: string; instagram?: string; pixel?: string; whatsapp?: string }) {
  const previo = await getServiceClient().from('empresa_meta').select('token_cifrado').eq('empresa_id', empresaId).maybeSingle()
  let token = String(d.token || '').trim()
  if (!token && previo.data) token = descifrar(previo.data.token_cifrado as string)   // se conserva el token ya guardado si solo cambian los números
  if (token.length < 30 || /\s/.test(token)) throw new Error('Ese token no parece válido. Cópialo completo, sin espacios.')
  const cuenta = soloId(d.cuenta)
  if (!cuenta) throw new Error('Escribe el número de tu cuenta publicitaria (lo ves en el Administrador de anuncios de Meta).')
  // Meta decide si sirve: pide la cuenta publicitaria con ese token.
  const r = await fetch(`${GRAPH}/act_${cuenta}?${new URLSearchParams({ fields: 'name,account_status', access_token: token })}`, { cache: 'no-store', signal: AbortSignal.timeout(15000) }).then((x) => x.json()).catch(() => null)
  if (!r || r.error) throw new Error(`Meta no aceptó la conexión: ${r?.error?.error_user_msg || r?.error?.message || 'no respondió'}. Revisa que el token tenga permiso sobre esa cuenta publicitaria.`)
  const whatsapp = String(d.whatsapp || '').replace(/\D/g, '')
  if (whatsapp && (whatsapp.length < 9 || whatsapp.length > 15)) throw new Error('El WhatsApp va con código de país y sin espacios, por ejemplo 593985663057.')
  const { error } = await getServiceClient().from('empresa_meta').upsert({
    empresa_id: empresaId, token_cifrado: cifrar(token), cuenta_publicitaria: cuenta, pagina_id: soloId(d.pagina), instagram_id: soloId(d.instagram), pixel_id: soloId(d.pixel),
    whatsapp, verificado_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  }, { onConflict: 'empresa_id' })
  if (error) throw new Error('No se pudo guardar la conexión.')
  olvidarMeta(empresaId)
  return { nombreCuenta: String(r.name || '') }
}

export async function quitarMeta(empresaId: string) {
  await getServiceClient().from('empresa_meta').delete().eq('empresa_id', empresaId)
  olvidarMeta(empresaId)
}
