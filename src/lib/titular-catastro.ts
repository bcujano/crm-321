// Quién puede ver el nombre del titular de un predio cuando es una persona natural (LOPDP).
// El catastro es de acceso público, pero el sistema se vende a otras empresas: ellas NO reciben el nombre de personas naturales.
// Solo lo ve el superadministrador de la empresa dueña del sistema (321). La cédula de una persona natural nunca sale del servidor.
import { EMPRESA_321 } from '@/lib/empresa-solicitud'

export const puedeVerTitularNatural = (auth: { agent: { empresa_id?: string | null; role?: string } }) =>
  (auth.agent.empresa_id || EMPRESA_321) === EMPRESA_321 && auth.agent.role === 'superadmin'

/** Quita el nombre de una persona natural de una normativa que llegó del cliente (no se confía en lo que trae). */
export function ocultarTitularNatural<T extends { catastro?: { propietario?: { tipo?: string; nombre?: string | null; oculto?: boolean } | null } | null } | null | undefined>(normativa: T): T {
  const p = normativa?.catastro?.propietario
  if (p && p.tipo !== 'juridica') { p.nombre = null; p.oculto = true }
  return normativa
}
