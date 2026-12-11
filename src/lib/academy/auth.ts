// Acceso a Academy. Es un sistema aparte dentro del CRM: cada usuario (`agents`) tiene un interruptor
// para INMO y otro para Academy, y un rol propio de Academy. El superadmin entra a todo.
import { getServiceClient } from '@/lib/supabase'
import type { RolAcademy } from './tipos'
import { esPlataforma } from '@/lib/ia-llaves'

export interface UsuarioAcademy {
  id: string
  nombre: string
  email: string
  role: 'superadmin' | 'admin' | 'agent'
  rol: RolAcademy            // rol efectivo dentro de Academy
  esAdmin: boolean           // administra todo Academy (superadmin o rol admin)
}

/** Verifica el token y devuelve el usuario con acceso a Academy, o null. No exige acceso a INMO. */
export async function verifyAcademyAuth(request: Request): Promise<UsuarioAcademy | null> {
  const h = request.headers.get('authorization')
  if (!h?.startsWith('Bearer ')) return null
  const db = getServiceClient()
  const { data: { user }, error } = await db.auth.getUser(h.slice(7))
  if (error || !user) return null
  const { data: a } = await db.from('agents').select('id,nombre,email,role,active,acceso_academy,academy_rol,empresa_id').eq('auth_user_id', user.id).single()
  if (!a || !a.active) return null
  // Academy es de la plataforma: una empresa que se suscribe al CRM nunca entra, aunque alguien le marque el acceso.
  if (!esPlataforma(a.empresa_id as string | null)) return null
  const esSuper = a.role === 'superadmin'
  if (!esSuper && !a.acceso_academy) return null
  const rol: RolAcademy = esSuper ? 'admin' : (['admin', 'asesor', 'facilitador'].includes(a.academy_rol) ? a.academy_rol : 'asesor')
  return { id: a.id, nombre: a.nombre, email: a.email, role: a.role, rol, esAdmin: esSuper || rol === 'admin' }
}

/** La economía del curso (costos, honorarios, ganancia) es de dirección: se quita para facilitadores y asesores. */
export function sinEconomia<T extends { contenido?: unknown }>(curso: T, u: UsuarioAcademy): T {
  if (u.esAdmin || !curso.contenido || typeof curso.contenido !== 'object') return curso
  const resto = { ...(curso.contenido as Record<string, unknown>) }
  delete resto.economia
  return { ...curso, contenido: resto }
}

export const sinAcceso = (status = 401) =>
  Response.json({ error: status === 403 ? 'No tienes permiso para esto' : 'No autorizado' }, { status })

/** Cursos que un usuario puede ver: el admin todos; el facilitador solo los suyos; el asesor todos los publicados. */
export async function cursosVisibles(u: UsuarioAcademy): Promise<string[] | 'todos'> {
  if (u.esAdmin || u.rol === 'asesor') return 'todos'
  // Un facilitador ve los cursos donde su PERFIL de facilitador figura (también se acepta el id de usuario del formato antiguo).
  const { data: perfiles } = await getServiceClient().from('academy_facilitadores').select('id').eq('agent_id', u.id)
  const ids = [...(perfiles || []).map((p) => p.id), u.id]
  const { data } = await getServiceClient().from('academy_cursos').select('id').overlaps('facilitador_ids', ids)
  return (data || []).map((c) => c.id)
}

/** ¿Puede este usuario ver los materiales del curso? Administradores y facilitadores del curso. El asesor no. */
export async function puedeVerMateriales(u: UsuarioAcademy, cursoId: string): Promise<boolean> {
  if (u.esAdmin) return true
  if (u.rol !== 'facilitador') return false
  const v = await cursosVisibles(u)
  return v !== 'todos' && v.includes(cursoId)
}
