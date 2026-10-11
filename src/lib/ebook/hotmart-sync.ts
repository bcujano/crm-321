// Sincroniza las ventas de Hotmart con la pestaña Negocio de Ebooks: por cada publicación vinculada a un producto de Hotmart, cuenta las ventas de cada mes y las guarda en `ebook_ventas`.
// Es idempotente (recalcula el mes completo cada vez) y respeta los meses que la persona cargó a mano.
import { getServiceClient } from '@/lib/supabase'
import { ventasDelMes } from './hotmart'

export interface Vinculos { [publicacionId: string]: { product_id: number; nombre?: string } }
const CLAVE = 'hotmart_vinculos'

export async function leerVinculos(): Promise<Vinculos> {
  const { data } = await getServiceClient().from('academy_config').select('valor').eq('clave', CLAVE).maybeSingle()
  return (data?.valor as Vinculos) || {}
}
export async function guardarVinculos(v: Vinculos) {
  await getServiceClient().from('academy_config').upsert({ clave: CLAVE, valor: v, updated_at: new Date().toISOString() })
}

export const mesesAtras = (n: number): string[] => {
  const hoy = new Date(Date.now() - 5 * 3600_000), out: string[] = []
  for (let i = 0; i < n; i++) { const d = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth() - i, 1)); out.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`) }
  return out
}

export async function sincronizarPublicacion(publicacionId: string, productId: number, meses: string[]): Promise<{ mes: string; unidades: number; devoluciones: number; estado: 'guardado' | 'respetado' | 'sin_ventas'; nota?: string }[]> {
  const db = getServiceClient(), out: Awaited<ReturnType<typeof sincronizarPublicacion>> = []
  for (const mes of meses) {
    const periodo = `${mes}-01`
    const v = await ventasDelMes(productId, mes)
    const { data: previo } = await db.from('ebook_ventas').select('id,nota').eq('publicacion_id', publicacionId).eq('periodo', periodo).maybeSingle()
    if (previo && previo.nota && !/^Hotmart/i.test(previo.nota)) { out.push({ mes, unidades: v.unidades, devoluciones: v.devoluciones, estado: 'respetado', nota: 'Ese mes lo cargaste a mano: no se tocó.' }); continue }
    if (!v.unidades && !v.devoluciones && !previo) { out.push({ mes, unidades: 0, devoluciones: 0, estado: 'sin_ventas' }); continue }
    const nota = `Hotmart (sincronizado)${v.moneda_distinta ? ' · hay ventas en otra moneda: revisa el neto' : ''}`
    const { error } = await db.from('ebook_ventas').upsert({ publicacion_id: publicacionId, periodo, unidades: v.unidades, devoluciones: v.devoluciones, bruto_usd: v.bruto_usd, neto_usd: v.neto_usd, nota }, { onConflict: 'publicacion_id,periodo' })
    if (error) throw new Error(error.message)
    out.push({ mes, unidades: v.unidades, devoluciones: v.devoluciones, estado: 'guardado' })
  }
  return out
}
