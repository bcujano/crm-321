import { getServiceClient } from '@/lib/supabase'
import { leerPlanesVisibles } from './servidor'
import { precioDeExtra, type Mercado } from './mercado'
import { PRECIOS_BASE, dolares, type PreciosVitrina } from './vitrina'

export async function leerVitrina(mercado: Mercado): Promise<PreciosVitrina> {
  try {
    const db = getServiceClient()
    const [planes, { data: extras }] = await Promise.all([leerPlanesVisibles(db, mercado), db.from('extras_saas').select('*').eq('publicado', true)])
    const plan = (c: string) => planes.find((p) => p.codigo === c)
    const precios = (extras || []).map((e) => precioDeExtra(e, mercado)).filter((n): n is number => n != null && n > 0)
    return {
      basico: plan('BASICO')?.precio_mensual || PRECIOS_BASE.basico,
      empresasInstalacion: plan('EMPRESAS')?.cuota_inicial || PRECIOS_BASE.empresasInstalacion,
      empresasMes: plan('EMPRESAS')?.precio_mensual || PRECIOS_BASE.empresasMes,
      extras: precios.length ? `de ${dolares(Math.min(...precios))} a ${dolares(Math.max(...precios))}` : PRECIOS_BASE.extras,
    }
  } catch {
    return PRECIOS_BASE
  }
}
