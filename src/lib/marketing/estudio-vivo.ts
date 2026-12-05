// Una sola regla para «el estudio local está encendido»: su señal de vida (estudio_estado → estudio_local) es de hace menos de 2 minutos
// y no se cerró a propósito. La PC avisa cada minuto: 2 minutos toleran un aviso perdido y no muestran «lista» a una PC ya apagada.
// El aviso a dirección por WhatsApp espera más (30 min, lib/agente/aviso-estudio.ts) para no escribir por un corte corto.
export const VIVO_MS = 120_000

export function estudioVivo(updatedAt: string | null | undefined, valor?: { estado?: string } | null, ahora: number = Date.now()): boolean {
  if (!updatedAt) return false
  const t = new Date(updatedAt).getTime()
  return Number.isFinite(t) && ahora - t < VIVO_MS && valor?.estado !== 'apagado'
}
