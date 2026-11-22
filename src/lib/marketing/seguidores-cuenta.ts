// Seguidores nuevos por cuenta y por día (pedido del plan estratégico, 2026-11-20). Instagram no entrega «seguidores» por reel (sale 0 o vacío:
// era una falla de medición), pero sí por cuenta: follower_count con period=day, un valor por día. Cifras tal cual las da Meta; nada se estima.

export interface ValorDia { end_time: string; value: number }
export interface FilaSeguidores {
  cuenta: string
  /** Seguidores nuevos del último día que Meta ya entregó, y cuál fue ese día. */
  ultimo: number | null
  ultimoDia: string | null
  /** Suma de los últimos 7 días y de los 7 anteriores (null si Meta no entregó los 14). */
  semana: number | null
  previa: number | null
  dias: number
}

/** Día que mide un valor de Instagram: su end_time marca el final del día (medianoche del Pacífico = 08:00 UTC), así que el día medido es el anterior. */
export const diaDeValor = (end_time: string) => new Date(Date.parse(end_time) - 12 * 3600e3).toISOString().slice(0, 10)

export function resumirSeguidores(cuenta: string, valores: ValorDia[]): FilaSeguidores {
  const v = [...valores].filter((x) => typeof x.value === 'number').sort((a, b) => a.end_time.localeCompare(b.end_time))
  const suma = (xs: ValorDia[]) => xs.reduce((s, x) => s + x.value, 0)
  const ult = v[v.length - 1]
  return {
    cuenta, dias: v.length, ultimo: ult ? ult.value : null, ultimoDia: ult ? diaDeValor(ult.end_time) : null,
    semana: v.length >= 7 ? suma(v.slice(-7)) : null,
    previa: v.length >= 14 ? suma(v.slice(-14, -7)) : null,
  }
}

/** Lee follower_count por día de una cuenta de Instagram (últimos 16 días; Meta limita el rango a 30). */
export async function leerSeguidoresDia(ig: string, ahora = Date.now()): Promise<ValorDia[]> {
  const token = process.env.META_PAGE_ACCESS_TOKEN
  if (!token) throw new Error('Falta la conexión con Meta')
  const q = new URLSearchParams({ metric: 'follower_count', period: 'day', since: String(Math.floor((ahora - 16 * 86400e3) / 1000)), until: String(Math.floor(ahora / 1000)), access_token: token })
  const r = await fetch(`https://graph.facebook.com/v22.0/${ig}/insights?${q}`, { cache: 'no-store', signal: AbortSignal.timeout(20000) })
  const j = await r.json()
  if (j.error) throw new Error(String(j.error.message).slice(0, 140))
  return ((j.data?.[0]?.values || []) as { end_time: string; value: number }[]).map((x) => ({ end_time: x.end_time, value: Number(x.value) }))
}

/** Una fila por marca con cuenta de Instagram. Si una cuenta falla, se dice en `avisos` y las demás siguen. */
export async function seguidoresPorMarca(cuentas: { nombre: string; ig_id: string }[], ahora = Date.now()): Promise<{ filas: FilaSeguidores[]; avisos: string[] }> {
  const filas: FilaSeguidores[] = [], avisos: string[] = []
  for (const c of cuentas) {
    try { filas.push(resumirSeguidores(c.nombre, await leerSeguidoresDia(c.ig_id, ahora))) } catch (e) { avisos.push(`${c.nombre}: ${(e as Error).message}`) }
  }
  return { filas, avisos }
}

/** Seguidores nuevos por día de cada cuenta: nombre → { AAAA-MM-DD (end_time de Instagram) → valor }. Para «Seguir» en resultados por intención. */
export async function seguidoresPorDia(cuentas: { nombre: string; ig_id: string }[], ahora = Date.now()): Promise<Record<string, Record<string, number>>> {
  const out: Record<string, Record<string, number>> = {}
  for (const c of cuentas) {
    try { out[c.nombre] = Object.fromEntries((await leerSeguidoresDia(c.ig_id, ahora)).map((v) => [diaDeValor(v.end_time), v.value])) } catch { /* sin dato de esa cuenta: «Seguir» no se mide en ella */ }
  }
  return out
}
