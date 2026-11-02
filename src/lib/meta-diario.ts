// Foto diaria de Meta (tabla meta_diario, SQL 041): seguidores, pauta y alcance del día anterior.
// Meta no guarda para siempre las métricas de la cuenta y los seguidores no tienen historial; una fila
// por día cuesta casi nada de disco y permite ver la tendencia meses después.
import { getServiceClient } from './supabase'
import { cuentasEnUso } from './meta-cuentas'

const GRAPH = 'https://graph.facebook.com/v22.0'
async function graph(path: string, params: Record<string, string>) {
  const token = process.env.META_PAGE_ACCESS_TOKEN || ''
  const d = await (await fetch(`${GRAPH}/${path}?${new URLSearchParams({ ...params, access_token: token })}`, { cache: 'no-store' })).json()
  if (d?.error) throw new Error(d.error.message)
  return d
}

export async function guardarFotoMeta() {
  const ig = process.env.META_INSTAGRAM_USER_ID || process.env.META_IG_USER_ID || ''
  const ayer = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
  const [cuentaIg, pagina, pauta, alcance] = await Promise.all([
    graph(ig, { fields: 'followers_count' }).catch(() => null),
    graph(process.env.META_PAGE_ID || '', { fields: 'followers_count' }).catch(() => null),
    // Pauta de todas las cuentas publicitarias en uso, sumada (el alcance sumado puede repetir personas entre cuentas).
    cuentasEnUso().then((cs) => Promise.all(cs.map((c) => graph(`${c}/insights`, { fields: 'spend,reach,actions', time_range: JSON.stringify({ since: ayer, until: ayer }) }).catch(() => null))))
      .then((rs) => {
        const filas = rs.map((r) => r?.data?.[0]).filter(Boolean)
        if (!filas.length) return null
        return { data: [{ spend: filas.reduce((t, f) => t + Number(f.spend || 0), 0), reach: filas.reduce((t, f) => t + Number(f.reach || 0), 0), actions: filas.flatMap((f) => f.actions || []) }] }
      })
      .catch(() => null),
    graph(`${ig}/insights`, { metric: 'reach', period: 'day', since: String(Math.floor(Date.parse(ayer) / 1000)), until: String(Math.floor(Date.parse(ayer) / 1000) + 86400) }).catch(() => null),
  ])
  const p = pauta?.data?.[0]
  const fila = {
    fecha: ayer,
    ig_seguidores: cuentaIg?.followers_count ?? null,
    fb_seguidores: pagina?.followers_count ?? null,
    gasto: p ? Number(p.spend) || 0 : 0,
    alcance_pauta: p ? Number(p.reach) || 0 : 0,
    conversaciones: p ? (p.actions || []).filter((a: any) => a.action_type === 'onsite_conversion.messaging_conversation_started_7d').reduce((t: number, a: any) => t + Number(a.value || 0), 0) : 0,
    ig_alcance: alcance?.data?.[0]?.values?.[0]?.value ?? null,
  }
  const { error } = await getServiceClient().from('meta_diario').upsert(fila, { onConflict: 'fecha' })
  if (error) throw new Error(error.message.includes('meta_diario') ? 'Falta aplicar la migración 041' : error.message)
  return fila
}
