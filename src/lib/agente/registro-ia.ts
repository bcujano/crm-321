// Registro de cada respuesta o decisión de IA (norma SPDP-SPD-2026-0009-R: trazabilidad de decisiones automatizadas).
// Sin tablas nuevas: el costo va a `ia_uso` (como siempre) y la decisión a `trazas` (entidad 'ia'), con el modelo, la versión de las
// instrucciones, la entrada YA enmascarada y la salida. Nunca rompe el flujo que lo llama.
import { getServiceClient } from '@/lib/supabase'
import { sinDatosPersonales } from './privacidad'

export interface DecisionIA {
  /** Qué parte del sistema respondió: 'agente_whatsapp', 'setter_redes', 'respuestas_redes', 'supervisor', 'gerente_ventas'… */
  modulo: string
  modelo: string
  /** Versión de las instrucciones con que se escribió (p. ej. VERSION_PROMPT_AGENTE). */
  versionPrompt: string
  /** Lo que entró al modelo (mensaje de la persona o texto revisado). Se enmascara aquí otra vez por si llegó sin enmascarar. */
  entrada: string
  /** Lo que salió (respuesta o decisión). También se enmascara: puede citar un dato de la ficha. */
  salida: string
  leadId?: string | null
  /** Decisión tomada por el sistema con esa salida: aprobar, reescribir, bloquear, escalar, baja… */
  decision?: string | null
  motivo?: string | null
  tokensEntrada?: number
  tokensSalida?: number
  costoUsd?: number
}

/** Guarda la traza (y el costo, si lo hubo). `costo: false` cuando el costo ya se anotó en `ia_uso` por otro lado. */
export async function registrarDecisionIA(d: DecisionIA, opciones: { costo?: boolean } = {}) {
  const s = getServiceClient()
  try {
    await s.from('trazas').insert({
      entidad: 'ia', entidad_id: d.leadId || null, evento: d.modulo, actor: 'ia',
      detalle: {
        modelo: d.modelo, version_prompt: d.versionPrompt, decision: d.decision || null, motivo: d.motivo || null,
        entrada: sinDatosPersonales(d.entrada).slice(0, 4000), salida: sinDatosPersonales(d.salida).slice(0, 4000),
        tokens_entrada: d.tokensEntrada ?? null, tokens_salida: d.tokensSalida ?? null,
      },
    })
    if (opciones.costo !== false && (d.tokensEntrada || d.tokensSalida || d.costoUsd)) {
      await s.from('ia_uso').insert({ modulo: d.modulo, modelo: d.modelo, tokens_entrada: d.tokensEntrada || 0, tokens_salida: d.tokensSalida || 0, costo_usd: d.costoUsd || 0, accion: d.decision || null })
    }
  } catch (e) {
    console.error('[registro-ia]', e)
  }
}

const ult9 = (t: string | null | undefined) => String(t || '').replace(/\D/g, '').slice(-9)

/** A qué se ata la traza de una respuesta del agente: la ficha si existe; si no, el teléfono («tel:» + últimos 9 dígitos). */
export const claveConversacion = (leadId: string | null | undefined, telefono?: string | null) =>
  leadId || (ult9(telefono).length === 9 ? `tel:${ult9(telefono)}` : null)

/**
 * ¿Es el primer mensaje de la conversación? Sí, si el agente no respondió en las últimas 24 h a esta ficha ni a este teléfono (cada
 * respuesta queda en `trazas` desde el supervisor en vivo). Una conversación reabierta tras 24 h vuelve a llevar el aviso.
 */
export async function esPrimerMensaje(leadId: string | null | undefined, telefono?: string | null): Promise<boolean> {
  const claves = [leadId, ult9(telefono).length === 9 ? `tel:${ult9(telefono)}` : null].filter(Boolean) as string[]
  if (!claves.length) return true
  const desde = new Date(Date.now() - 24 * 3600e3).toISOString()
  const { data } = await getServiceClient().from('trazas').select('id').eq('entidad', 'ia').in('entidad_id', claves).eq('evento', 'agente_whatsapp').gte('created_at', desde).limit(1)
  return !data?.length
}
