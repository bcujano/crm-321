// CUENTAS PUBLICITARIAS DE META · en cuál se trabaja.
//
// Byron, 2026-11-02: «en el CRM, en todo lugar donde corresponda, poder elegir la cuenta en la que trabajar… desde el CRM debo
// poder lanzar campañas a cualquier cuenta que tenga acceso». La lista no se escribe en ningún lado: sale de Meta (las cuentas
// a las que llega la conexión del CRM). `META_AD_ACCOUNT_ID` queda como la cuenta que se abre por defecto.
//
// Cada campaña creada desde el CRM guarda su cuenta, su página, su Instagram y su píxel (campanas_meta.audiencia), así que sus
// conjuntos, anuncios y métricas siempre vuelven a la cuenta correcta aunque después se trabaje en otra.
import { getServiceClient } from './supabase'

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
export const cuentaPredeterminada = () => conAct(process.env.META_AD_ACCOUNT_ID || '')

async function graph(path: string, params: Record<string, string> = {}) {
  const token = process.env.META_PAGE_ACCESS_TOKEN
  if (!token) throw new Error('Falta la conexión con Meta')
  const d = await (await fetch(`${GRAPH}/${path}?${new URLSearchParams({ ...params, access_token: token })}`, { cache: 'no-store' })).json()
  if (d?.error) throw new Error(d.error.error_user_msg || d.error.message || 'Meta no respondió')
  return d
}

async function todas(path: string, params: Record<string, string>) {
  const filas: any[] = []
  let after = ''
  for (let i = 0; i < 10; i++) {
    const d = await graph(path, { ...params, limit: '100', ...(after ? { after } : {}) })
    filas.push(...(d.data || []))
    after = d.paging?.next ? d.paging?.cursors?.after || '' : ''
    if (!after) break
  }
  return filas
}

let cache: { cuentas: CuentaMeta[]; hasta: number } | null = null

/** Todas las cuentas publicitarias a las que llega la conexión del CRM, la predeterminada primero y luego las que pueden publicar. */
export async function cuentasMeta(): Promise<CuentaMeta[]> {
  if (cache && cache.hasta > Date.now()) return cache.cuentas
  const pred = cuentaPredeterminada()
  const filas = await todas('me/adaccounts', { fields: 'id,name,account_status,currency,amount_spent' })
  const cuentas = filas.map((c: any): CuentaMeta => ({
    id: c.id, nombre: c.name || c.id, estado: ESTADOS[c.account_status] || `Estado ${c.account_status}`,
    puede_publicar: c.account_status === 1, moneda: c.currency || 'USD',
    gastado: Number(c.amount_spent || 0) / 100, predeterminada: c.id === pred,
  })).sort((a, b) => Number(b.predeterminada) - Number(a.predeterminada) || Number(b.puede_publicar) - Number(a.puede_publicar) || a.nombre.localeCompare(b.nombre))
  cache = { cuentas, hasta: Date.now() + VIGENCIA_MS }
  return cuentas
}

/**
 * La cuenta pedida, solo si la conexión del CRM llega a ella; sin pedido, la predeterminada.
 * Así nadie escribe a mano el id de una cuenta ajena y el CRM la usa.
 */
export async function cuentaValida(pedida?: string | null): Promise<string> {
  if (!pedida) return cuentaPredeterminada()
  const id = conAct(String(pedida).trim())
  if (!/^act_\d+$/.test(id)) throw new Error('Cuenta publicitaria inválida')
  if (id === cuentaPredeterminada()) return id
  if (!(await cuentasMeta()).some((c) => c.id === id)) throw new Error('El CRM no tiene acceso a esa cuenta publicitaria')
  return id
}

/** Páginas que la cuenta puede pautar (con su Instagram ligado), cuentas de Instagram disponibles y píxeles. */
export async function activosCuenta(cuenta: string): Promise<ActivosCuenta> {
  const id = await cuentaValida(cuenta)
  const [paginas, ig, pixeles] = await Promise.all([
    todas(`${id}/promote_pages`, { fields: 'id,name,instagram_business_account{id,username}' }).catch(() => []),
    todas(`${id}/instagram_accounts`, { fields: 'id,username' }).catch(() => []),
    todas(`${id}/adspixels`, { fields: 'id,name,last_fired_time' }).catch(() => []),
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
export function destinoDeCampana(audiencia: any) {
  const a = audiencia || {}
  return {
    cuenta: a.cuenta ? conAct(String(a.cuenta)) : cuentaPredeterminada(),
    pagina: String(a.pagina_id || process.env.META_PAGE_ID || ''),
    instagram: String(a.instagram_id || process.env.META_IG_USER_ID || ''),
    pixel: String(a.pixel_id || process.env.META_PIXEL_ID || ''),
  }
}

/**
 * Cuentas en uso: la predeterminada más toda cuenta donde el CRM creó una campaña. Es lo que leen las tareas automáticas
 * (catálogo de anuncios, foto diaria, vigía): no se leen cuentas a las que solo se tiene acceso pero en las que no se trabaja.
 */
export async function cuentasEnUso(): Promise<string[]> {
  const { data } = await getServiceClient().from('campanas_meta').select('audiencia').not('meta_campaign_id', 'is', null)
  const ids = new Set<string>([cuentaPredeterminada()])
  for (const c of data || []) { const x = (c.audiencia as { cuenta?: string } | null)?.cuenta; if (x) ids.add(conAct(x)) }
  return [...ids].filter((x) => x !== 'act_')
}
