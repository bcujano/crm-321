// Comisión de cada aliado, calculada con datos del CRM (regla C: nada estimado; si falta el dato, se dice).
//  · Contrato firmado = la cotización ACEPTADA más reciente del cliente. La comisión es el 3 % del COSTO DEL PROYECTO (subtotal sin IVA de esa
//    cotización) y ese 3 % ya incluye el IVA del pago al aliado (Byron, 2026-12-05). El total con IVA solo sirve para medir cuánto ha pagado el cliente.
//  · Lo que pagó el cliente = sus cobros pagados en el CRM (sin reembolsados).
//  · Cada mitad se puede pagar cuando el cliente lleva pagado, en total, el porcentaje del contrato que dice el programa
//    (50 % de inicio; 50 + 30 = 80 %). Sin inicio no hay comisión.
// Las reglas salen de src/data/aliados-programa.json. Función pura: la usan la ruta /api/aliados y sus pruebas.
import programa from '@/data/aliados-programa.json'

export interface AliadoFila { id: string; nombre: string; empresa: string | null; tipo: string; telefono: string; email: string | null; estado: string; created_at: string }
export interface LeadReferido { id: string; nombre: string | null; stage: string; aliado_id: string; aliado_at: string | null; created_at: string; es_prueba?: boolean | null }
export interface ContratoLead { lead_id: string; numero: string; total: number | null; subtotal?: number | null; fecha: string }
export interface PagoLead { lead_id: string; monto: number }

export interface Mitad { monto: number | null; habilitada: boolean; requisito: string }
export interface Referido {
  leadId: string; nombre: string; etapa: string; registrado: string
  contrato: number | null; contratoOrigen: string
  pagado: number; pagadoPct: number | null
  comision: number | null; mitades: Mitad[]
  estado: 'sin_contrato' | 'esperando_inicio' | 'primera' | 'completa'
}
export interface ResumenAliado extends AliadoFila { referidos: Referido[]; firmados: number; habilitada: number; porHabilitar: number; sinContrato: number }

export const ESTADO_COMISION: Record<Referido['estado'], string> = {
  sin_contrato: 'Sin contrato firmado',
  esperando_inicio: 'Firmado: falta el pago de inicio',
  primera: '1.ª mitad lista para pagar',
  completa: 'Las dos mitades listas para pagar',
}
const r2 = (n: number) => Math.round(n * 100) / 100

export function calcularReferido(l: LeadReferido, contratos: ContratoLead[], pagos: PagoLead[]): Referido {
  const c = contratos.filter((x) => x.lead_id === l.id && Number(x.total) > 0).sort((a, b) => b.fecha.localeCompare(a.fecha))[0]
  const pagado = r2(pagos.filter((p) => p.lead_id === l.id).reduce((s, p) => s + (Number(p.monto) || 0), 0))
  const contrato = c ? r2(Number(c.total)) : null
  const costo = c && Number(c.subtotal) > 0 ? r2(Number(c.subtotal)) : null
  const comision = costo != null ? r2(costo * programa.comision_pct / 100) : null
  const pagadoPct = contrato ? Math.round((pagado / contrato) * 1000) / 10 : null
  const mitades: Mitad[] = programa.pagos.map((p) => ({
    monto: comision != null ? r2(comision * p.parte_pct / 100) : null,
    habilitada: pagadoPct != null && pagadoPct >= p.cliente_pct_acumulado,
    requisito: `El cliente debe llevar pagado el ${p.cliente_pct_acumulado} % del contrato`,
  }))
  const listas = mitades.filter((m) => m.habilitada).length
  return {
    leadId: l.id, nombre: l.nombre || 'Sin nombre', etapa: l.stage, registrado: l.aliado_at || l.created_at,
    contrato, contratoOrigen: c ? `Cotización ${c.numero} aceptada (total con IVA). Comisión sobre el costo del proyecto sin IVA: ${costo != null ? '$' + costo.toFixed(2) : 'sin dato'}` : 'Sin dato: el cliente no tiene una cotización aceptada en el CRM',
    pagado, pagadoPct, comision, mitades,
    estado: contrato == null ? 'sin_contrato' : listas === 0 ? 'esperando_inicio' : listas < mitades.length ? 'primera' : 'completa',
  }
}

export function resumirAliados(aliados: AliadoFila[], leads: LeadReferido[], contratos: ContratoLead[], pagos: PagoLead[]): ResumenAliado[] {
  return aliados.map((a) => {
    const referidos = leads.filter((l) => l.aliado_id === a.id && !l.es_prueba).map((l) => calcularReferido(l, contratos, pagos))
    const suma = (f: (m: Mitad) => boolean) => r2(referidos.reduce((s, r) => s + r.mitades.filter(f).reduce((t, m) => t + (m.monto || 0), 0), 0))
    return {
      ...a, referidos,
      firmados: referidos.filter((r) => r.contrato != null).length,
      habilitada: suma((m) => m.habilitada), porHabilitar: suma((m) => !m.habilitada),
      sinContrato: referidos.filter((r) => r.contrato == null).length,
    }
  })
}
