import type { AuthContext } from '@/lib/auth-helpers'

// Aislamiento por empresa (paso 2 de multiempresa). Se activa solo cuando la sesión trae `empresa_id`,
// es decir, cuando la migración 060 (multiempresa) ya está aplicada: sin ella todo sigue funcionando como antes.

/** Empresa de quien inició sesión, o undefined si la base aún no tiene el dato. */
export const empresaDe = (auth: AuthContext) => auth.agent.empresa_id || undefined

/** ¿Esta fila pertenece a otra empresa distinta de la de la sesión? */
export function esDeOtraEmpresa(auth: AuthContext, fila: { empresa_id?: string | null } | null | undefined) {
  const mia = empresaDe(auth)
  return !!(mia && fila?.empresa_id && fila.empresa_id !== mia)
}
