// CUENTAS PUBLICITARIAS DE META · en cuál se trabaja.
//
// Byron, 2026-11-02: «en el CRM, en todo lugar donde corresponda, poder elegir la cuenta en la que trabajar… desde el CRM debo
// poder lanzar campañas a cualquier cuenta que tenga acceso». La lista no se escribe en ningún lado: sale de Meta (las cuentas
// a las que llega la conexión del CRM). `META_AD_ACCOUNT_ID` queda como la cuenta que se abre por defecto.
//
// Cada campaña creada desde el CRM guarda su cuenta, su página, su Instagram y su píxel (campanas_meta.audiencia), así que sus
// conjuntos, anuncios y métricas siempre vuelven a la cuenta correcta aunque después se trabaje en otra.
import { getServiceClient } from './supabase'
import { EMPRESA_PLATAFORMA_ID } from './ia-llaves'
import { metaDePlataforma, type CredMeta } from './meta-empresa'

const GRAPH = 'https://graph.facebook.com/v22.0'
const VIGENCIA_MS = 5 * 60 * 1000

/** Estados de cuenta de Meta (account_status) dichos para el usuario. */
const ESTADOS: Record<number, string> = {
  1: 'Activa', 2: 'Desactivada', 3: 'Con saldo pendiente', 7: 'En revisión de riesgo', 8: 'Pago pendiente de liquidar',
  9: 'En período de gracia', 100: 'Por cerrar', 101: 'Cerrada',
}

export type CuentaMeta = {
  id: string // act_…
  nombre: string
  estado: string
  /** Solo una cuenta activa puede publicar: con saldo pendiente o desactivada, Meta no entrega anuncios. */
  puede_publicar: boolean
  moneda: string
  gastado: number
  predeterminada: boolean
}

export type ActivosCuenta = {
  paginas: { id: string; nombre: string; instagram: { id: string; usuario: string } | null }[]
  instagram: { id: string; usuario: string }[]
  pixeles: { id: string; nombre: string; ultimo_disparo: string | null }[]
}

const conAct = (id: string) => (id.startsWith('act_') ? id : `act_${id}`)
/** `cred` = la conexión de la empresa (sin él, la de la plataforma). */
export const cuentaPredeterminada = (cred: CredMeta = metaDePlataforma()) => conAct(cred.cuenta || '')

async function graph(path: string, params: Record<string, string> = {}, cred: CredMeta = metaDePlataforma()) {
  const token = cred.token
  if (!token) throw new Error(cred.propia ? 'Conecta tu Meta en Mi suscripción → Conexión con Meta para usar esta función.' : 'Falta la conexión con Meta')
  const d = await (await fetch(`${GRAPH}/${path}?${new URLSearchParams({ ...params, access_token: token })}`, { cache: 'no-store' })).json()
  if (d?.error) throw new Error(d.error.error_user_msg || d.error.message || 'Meta no respondió')
  return d
}

async function todas(path: string, params: Record<string, string>, cred: CredMeta = metaDePlataforma()) {
  const filas: any[] = []
  let after = ''
  for (let i = 0; i < 10; i++) {
    const d = await graph(path, { ...params, limit: '100', ...(after ? { after } : {}) }, cred)
    filas.push(...(d.data || []))
    after = d.paging?.next ? d.paging?.cursors?.after || '' : ''
    if (!after) break
  }
  return filas
}

const cache = new Map<string, { cuentas: CuentaMeta[]; hasta: number }>()

/** Todas las cuentas publicitarias a las que llega la conexión del CRM, la predeterminada primero y luego las que pueden publicar. */
export async function cuentasMeta(cred: CredMeta = metaDePlataforma()): Promise<CuentaMeta[]> {
  const g = cache.get(cred.token)
  if (g && g.hasta > Date.now()) return g.cuentas
  const pred = cuentaPredeterminada(cred)
  const filas = await todas('me/adaccounts', { fields: 'id,name,account_status,currency,amount_spent' }, cred)
  const cuentas = filas.map((c: any): CuentaMeta => ({
    id: c.id, nombre: c.name || c.id, estado: ESTADOS[c.account_status] || `Estado ${c.account_status}`,
    puede_publicar: c.account_status === 1, moneda: c.currency || 'USD',
    gastado: Number(c.amount_spent || 0) / 100, predeterminada: c.id === pred,
  })).sort((a, b) => Number(b.predeterminada) - Number(a.predeterminada) || Number(b.puede_publicar) - Number(a.puede_publicar) || a.nombre.localeCompare(b.nombre))
  cache.set(cred.token, { cuentas, hasta: Date.now() + VIGENCIA_MS })
  return cuentas
}

/**
 * La cuenta pedida, solo si la conexión del CRM llega a ella; sin pedido, la predeterminada.
 * Así nadie escribe a mano el id de una cuenta ajena y el CRM la usa.
 */
export async function cuentaValida(pedida?: string | null, cred: CredMeta = metaDePlataforma()): Promise<string> {
  if (!pedida) return cuentaPredeterminada(cred)
  const id = conAct(String(pedida).trim())
  if (!/^act_\d+$/.test(id)) throw new Error('Cuenta publicitaria inválida')
  if (id === cuentaPredeterminada(cred)) return id
  if (!(await cuentasMeta(cred)).some((c) => c.id === id)) throw new Error('El CRM no tiene acceso a esa cuenta publicitaria')
  return id
}

/** Páginas que la cuenta puede pautar (con su Instagram ligado), cuentas de Instagram disponibles y píxeles. */
export async function activosCuenta(cuenta: string, cred: CredMeta = metaDePlataforma()): Promise<ActivosCuenta> {
  const id = await cuentaValida(cuenta, cred)
  const [paginas, ig, pixeles] = await Promise.all([
    todas(`${id}/promote_pages`, { fields: 'id,name,instagram_business_account{id,username}' }, cred).catch(() => []),
    todas(`${id}/instagram_accounts`, { fields: 'id,username' }, cred).catch(() => []),
    todas(`${id}/adspixels`, { fields: 'id,name,last_fired_time' }, cred).catch(() => []),
  ])
  const deIg = (x: any) => (x?.id ? { id: String(x.id), usuario: x.username || String(x.id) } : null)
  const igs = new Map<string, { id: string; usuario: string }>()
  for (const p of paginas) { const i = deIg(p.instagram_business_account); if (i) igs.set(i.id, i) }
  for (const x of ig) { const i = deIg(x); if (i) igs.set(i.id, i) }
  return {
    paginas: paginas.map((p: any) => ({ id: p.id, nombre: p.name || p.id, instagram: deIg(p.instagram_business_account) })),
    instagram: [...igs.values()],
    pixeles: pixeles.map((p: any) => ({ id: p.id, nombre: p.name || p.id, ultimo_disparo: p.last_fired_time || null }))
      .sort((a, b) => String(b.ultimo_disparo || '').localeCompare(String(a.ultimo_disparo || ''))),
  }
}

/** Cuenta, página, Instagram y píxel con los que se creó una campaña del CRM (las viejas, sin dato, usan los predeterminados). */
export function destinoDeCampana(audiencia: any, cred: CredMeta = metaDePlataforma()) {
  const a = audiencia || {}
  return {
    cuenta: a.cuenta ? conAct(String(a.cuenta)) : cuentaPredeterminada(cred),
    pagina: String(a.pagina_id || cred.pagina || ''),
    instagram: String(a.instagram_id || cred.instagram || ''),
    pixel: String(a.pixel_id || cred.pixel || ''),
  }
}

/**
 * Cuentas en uso: la predeterminada más toda cuenta donde el CRM creó una campaña. Es lo que leen las tareas automáticas
 * (catálogo de anuncios, foto diaria, vigía): no se leen cuentas a las que solo se tiene acceso pero en las que no se trabaja.
 */
export async function cuentasEnUso(cred: CredMeta = metaDePlataforma(), empresaId: string = EMPRESA_PLATAFORMA_ID): Promise<string[]> {
  const { data } = await getServiceClient().from('campanas_meta').select('audiencia').eq('empresa_id', empresaId).not('meta_campaign_id', 'is', null)
  const ids = new Set<string>([cuentaPredeterminada(cred)])
  for (const c of data || []) { const x = (c.audiencia as { cuenta?: string } | null)?.cuenta; if (x) ids.add(conAct(x)) }
  return [...ids].filter((x) => x !== 'act_')
}
