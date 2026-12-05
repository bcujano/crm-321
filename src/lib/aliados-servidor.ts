// Datos de la pantalla Ventas → Aliados: aliados, sus clientes referidos, el contrato firmado de cada uno y lo que pagó.
// Lee en lotes (regla H) y con el cliente de la empresa de la sesión. El cálculo vive en lib/aliados-comision.ts.
import type { SupabaseClient } from '@supabase/supabase-js'
import { totalesOpcion, opcionRecomendada, type Cotizacion } from '@/lib/cotizacion'
import { resumirAliados, type AliadoFila, type ContratoLead, type LeadReferido, type PagoLead } from '@/lib/aliados-comision'

type Db = SupabaseClient
const trozos = <T,>(xs: T[], n = 150) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n))

export async function cargarAliados(db: Db) {
  const { data: aliados, error } = await db.from('aliados').select('id,nombre,empresa,tipo,telefono,email,estado,created_at').order('created_at', { ascending: false }).limit(1000)
  if (error) throw error
  const { data: leads, error: e2 } = await db.from('leads').select('id,nombre,stage,aliado_id,aliado_at,created_at,es_prueba').not('aliado_id', 'is', null).limit(5000)
  if (e2) throw e2
  const ids = (leads || []).map((l) => l.id as string)
  const contratos: ContratoLead[] = [], pagos: PagoLead[] = []
  for (const t of trozos(ids)) {
    const [c, p] = await Promise.all([
      db.from('cotizaciones').select('lead_id,numero,estado,opciones,iva_modo,costo_tarjeta_pct,hitos,monto_referencia,updated_at').in('lead_id', t).eq('estado', 'aceptada'),
      db.from('cobros').select('lead_id,monto').in('lead_id', t).eq('estado', 'pagado'),
    ])
    for (const x of c.data || []) {
      let total: number | null = null, subtotal: number | null = null
      try { const t = totalesOpcion(opcionRecomendada(x as unknown as Cotizacion), x as unknown as Cotizacion); total = t.total || null; subtotal = t.subtotal || null } catch { total = null; subtotal = null }
      contratos.push({ lead_id: x.lead_id, numero: x.numero, total: total || Number(x.monto_referencia) || null, subtotal, fecha: x.updated_at })
    }
    pagos.push(...((p.data || []) as PagoLead[]))
  }
  return resumirAliados((aliados || []) as AliadoFila[], (leads || []) as LeadReferido[], contratos, pagos)
}
