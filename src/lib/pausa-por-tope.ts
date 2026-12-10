// Pausa automática de campañas por regla fija (Byron, 2026-12-09: «pauta nueva, dale con el código de pausa»). Reemplaza la única acción que
// hacía la tarea de Claude «anuncios-lectura-diaria»: PAUSAR (nunca encender ni editar) una campaña que gasta fuera de sus fechas o pasa su tope.
// Regla C: solo cuentas sobre lo que dice Meta. Los límites viven en la configuración de «lectura_anuncios» (clave `limites`), no en el código:
//   { "pausa_auto": true, "limites": [{ "campana": "120249…", "nombre": "…", "tope_total": 14, "desde": "2026-11-24T06:00:00-05:00", "hasta": "2026-12-01T06:00:00-05:00" }] }
// Sin `pausa_auto: true` o sin límites, no hace nada.
import { config } from '@/lib/automatizaciones'
import { notificar } from '@/lib/notificar'

export interface Limite { campana: string; nombre?: string; tope_total?: number; desde?: string; hasta?: string }
export interface Estado { id: string; activa: boolean; gasto_total: number }
export interface Orden { campana: string; nombre: string; motivo: string }

const r2 = (n: number) => Math.round(n * 100) / 100

/** Pura: ¿hay que pausarla? Solo si está encendida y se pasó de fechas o de tope. */
export function debePausar(l: Limite, e: Estado, ahora: number): string | null {
  if (!e.activa) return null
  const desde = l.desde ? Date.parse(l.desde) : NaN
  const hasta = l.hasta ? Date.parse(l.hasta) : NaN
  if (!Number.isNaN(hasta) && ahora > hasta) return `ya pasó su fecha de cierre (${l.hasta})`
  if (!Number.isNaN(desde) && ahora < desde) return `todavía no empieza (${l.desde})`
  if (l.tope_total != null && e.gasto_total > l.tope_total) return `gastó $${r2(e.gasto_total).toFixed(2)}, más que su tope de $${r2(l.tope_total).toFixed(2)}`
  return null
}

export function ordenes(limites: Limite[], estados: Estado[], ahora: number): Orden[] {
  const out: Orden[] = []
  for (const l of limites) {
    const e = estados.find((x) => x.id === l.campana)
    const m = e && debePausar(l, e, ahora)
    if (m) out.push({ campana: l.campana, nombre: l.nombre || l.campana, motivo: m })
  }
  return out
}

const GRAPH = 'https://graph.facebook.com/v22.0'
const token = () => process.env.META_PAGE_ACCESS_TOKEN || ''
async function leer(path: string, q: Record<string, string>) {
  const d = await (await fetch(`${GRAPH}/${path}?${new URLSearchParams({ ...q, access_token: token() })}`, { cache: 'no-store' })).json()
  if (d?.error) throw new Error(d.error.message)
  return d
}

export interface Resultado { revisadas: number; pausadas: { campana: string; nombre: string; motivo: string; confirmada: boolean }[]; errores: string[] }

/** Lee cada campaña con límite, y pausa (y lo confirma leyéndola de vuelta) la que corresponda. Avisa a dirección si pausó algo. */
export async function aplicarPausas(ahora = Date.now()): Promise<Resultado> {
  const cfg = await config('lectura_anuncios')
  const r: Resultado = { revisadas: 0, pausadas: [], errores: [] }
  if (cfg.pausa_auto !== true || !Array.isArray(cfg.limites) || !cfg.limites.length) return r
  const estados: Estado[] = []
  for (const l of cfg.limites as Limite[]) {
    try {
      const [c, ins] = await Promise.all([
        leer(l.campana, { fields: 'effective_status' }),
        leer(`${l.campana}/insights`, { date_preset: 'maximum', fields: 'spend' }),
      ])
      estados.push({ id: l.campana, activa: c.effective_status === 'ACTIVE', gasto_total: Number(ins.data?.[0]?.spend || 0) })
      r.revisadas++
    } catch (e) { r.errores.push(`${l.campana}: ${(e as Error).message.slice(0, 120)}`) }
  }
  for (const o of ordenes(cfg.limites, estados, ahora)) {
    try {
      const p = await fetch(`${GRAPH}/${o.campana}`, { method: 'POST', body: new URLSearchParams({ status: 'PAUSED', access_token: token() }) })
      const j = await p.json()
      if (j?.error) throw new Error(j.error.message)
      const v = await leer(o.campana, { fields: 'status' })
      r.pausadas.push({ ...o, confirmada: v.status === 'PAUSED' })
    } catch (e) { r.errores.push(`pausar ${o.campana}: ${(e as Error).message.slice(0, 120)}`) }
  }
  if (r.pausadas.length || r.errores.length) {
    await notificar({ nivel: 'importante', departamento: 'general', clave: `pausa-tope-${new Date(ahora).toISOString().slice(0, 13)}`,
      titulo: r.pausadas.length ? `Pausé ${r.pausadas.length} campaña(s) por regla` : 'La pausa automática de campañas tuvo errores',
      detalle: [...r.pausadas.map((p) => `«${p.nombre}»: ${p.motivo}${p.confirmada ? '' : ' (sin confirmar en Meta)'}`), ...r.errores].join(' · ') }).catch(() => {})
  }
  return r
}
