// Reglas puras de la lectura diaria de la pauta (las usan el cron y la pantalla). Regla C: solo cuentas sobre lo leído de Meta y del CRM.
export const CONV = 'onsite_conversion.messaging_conversation_started_7d'

export interface Metricas { gasto: number; impresiones: number; alcance: number; clics: number; conversaciones: number; frecuencia: number | null }
export interface AnuncioLeido { id: string; nombre: string; campana: string; estado: string | null; motivo_rechazo: string | null
  ayer: Metricas; semana: Metricas; leads_7d: number; calificados_7d: number; videollamadas_7d: number }
export interface CuentaLeida { id: string; nombre: string; saldo_pendiente: boolean; error: string | null; ayer: Metricas; semana: Metricas; anuncios: AnuncioLeido[] }
export interface Propuesta { tipo: 'apagar' | 'revisar' | 'alerta'; texto: string; razon: string; cuenta?: string; anuncio?: string }
export interface Lectura { generado: string; cuentas: CuentaLeida[]; propuestas: Propuesta[]; eventos_meta_7d: Record<string, { enviados: number; fallidos: number }>
  techo_diario: number | null; gasto_ayer: number; conversaciones_7d: number; pocos_datos: boolean }

export interface Reglas { techo_diario: number | null; gasto_sin_conversacion: number; factor_costo: number; minimo_conversaciones: number }
export const REGLAS_POR_DEFECTO: Reglas = { techo_diario: null, gasto_sin_conversacion: 3, factor_costo: 2, minimo_conversaciones: 10 }

export const vacia = (): Metricas => ({ gasto: 0, impresiones: 0, alcance: 0, clics: 0, conversaciones: 0, frecuencia: null })
export const r2 = (n: number) => Math.round(n * 100) / 100

export function metricas(fila: any): Metricas {
  if (!fila) return vacia()
  return {
    gasto: Number(fila.spend || 0), impresiones: Number(fila.impressions || 0), alcance: Number(fila.reach || 0), clics: Number(fila.clicks || 0),
    conversaciones: (fila.actions || []).filter((a: any) => a.action_type === CONV).reduce((t: number, a: any) => t + Number(a.value || 0), 0),
    frecuencia: fila.frequency != null ? r2(Number(fila.frequency)) : null,
  }
}
export const sumar = (xs: Metricas[]): Metricas => xs.reduce((t, m) => ({ gasto: r2(t.gasto + m.gasto), impresiones: t.impresiones + m.impresiones, alcance: t.alcance + m.alcance,
  clics: t.clics + m.clics, conversaciones: t.conversaciones + m.conversaciones, frecuencia: null }), vacia())
export const costoPorConversacion = (m: Metricas) => (m.conversaciones ? r2(m.gasto / m.conversaciones) : null)

/** Propuestas por regla fija. Pura: recibe lo leído y las reglas. */
export function proponer(cuentas: CuentaLeida[], reglas: Reglas): Propuesta[] {
  const out: Propuesta[] = []
  for (const c of cuentas) if (c.saldo_pendiente && (c.semana.gasto > 0 || c.anuncios.some((a) => a.estado === 'ACTIVE'))) out.push({
    tipo: 'alerta', cuenta: c.nombre, texto: `${c.nombre} tiene saldo pendiente con Meta`,
    razon: 'Mientras no se pague, Meta no entrega sus anuncios y puede frenar también las plantillas de WhatsApp.',
  })
  const gastoAyer = r2(cuentas.reduce((t, c) => t + c.ayer.gasto, 0))
  if (reglas.techo_diario != null && gastoAyer > reglas.techo_diario) out.push({
    tipo: 'alerta', texto: `Ayer se gastaron $${gastoAyer.toFixed(2)}, más que el techo aprobado de $${reglas.techo_diario.toFixed(2)} al día`,
    razon: 'Revisa qué campaña subió su presupuesto o cuál se encendió sin aprobación.',
  })
  for (const c of cuentas) {
    // Comparar costos solo entre anuncios con 3 o más conversaciones: con 1 o 2, la diferencia es suerte.
    const conCosto = c.anuncios.filter((a) => a.semana.conversaciones >= 3 && a.semana.gasto > 0)
    const mejor = conCosto.length >= 2 ? Math.min(...conCosto.map((a) => costoPorConversacion(a.semana)!)) : null
    for (const a of c.anuncios) {
      if (a.motivo_rechazo || a.estado === 'DISAPPROVED' || a.estado === 'WITH_ISSUES') {
        out.push({ tipo: 'revisar', cuenta: c.nombre, anuncio: a.nombre, texto: `«${a.nombre}» está ${a.estado === 'DISAPPROVED' ? 'rechazado' : 'con problemas'} en Meta`,
          razon: a.motivo_rechazo || 'Meta no dio el motivo; ábrelo en el Administrador de anuncios.' })
        continue
      }
      if (a.estado !== 'ACTIVE') continue   // lo que ya está apagado no se propone apagar
      if (a.semana.gasto >= reglas.gasto_sin_conversacion && a.semana.conversaciones === 0) out.push({
        tipo: 'apagar', cuenta: c.nombre, anuncio: a.nombre, texto: `Apagar «${a.nombre}»`,
        razon: `Gastó $${a.semana.gasto.toFixed(2)} en 7 días sin ninguna conversación de WhatsApp.`,
      })
      else if (mejor != null && a.semana.conversaciones >= 3) {
        const cpc = costoPorConversacion(a.semana)!
        if (cpc > mejor * reglas.factor_costo) out.push({
          tipo: 'apagar', cuenta: c.nombre, anuncio: a.nombre, texto: `Apagar «${a.nombre}» o bajarle presupuesto`,
          razon: `Cada conversación le cuesta $${cpc.toFixed(2)}, más del doble que el mejor de la cuenta ($${mejor.toFixed(2)}).`,
        })
      }
    }
  }
  return out
}

