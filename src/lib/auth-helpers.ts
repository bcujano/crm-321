import { getServiceClient } from '@/lib/supabase'
import { bloqueadaPorPago } from '@/lib/suscripciones/cuenta'

export interface Agent {
  id: string
  auth_user_id: string | null
  nombre: string
  email: string
  role: 'superadmin' | 'admin' | 'agent'
  active: boolean
  created_at: string
  telefono: string | null
  avatar_url: string | null
  bio: string | null
  /** Acceso por sistema: INMO y Academy son sistemas separados dentro del mismo CRM. */
  acceso_inmo?: boolean
  acceso_academy?: boolean
  academy_rol?: 'admin' | 'asesor' | 'facilitador' | null
  /** Empresa a la que pertenece (existe desde la migración 060 (multiempresa)). */
  empresa_id?: string | null
  /** Estado de pago de su empresa (suscripción): lo agrega /api/auth/me. */
  cuenta_estado?: 'activa' | 'por_pagar' | 'suspendida' | 'cancelada'
}

export interface AuthContext {
  agent: Agent
  isAdmin: boolean
}

export async function verifyAuth(request: Request): Promise<AuthContext | null> {
  const authHeader = request.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) return null

  const token = authHeader.slice(7)
  const db = getServiceClient()

  const { data: { user }, error } = await db.auth.getUser(token)
  if (error || !user) return null

  const { data: agent } = await db
    .from('agents')
    .select('*')
    .eq('auth_user_id', user.id)
    .single()

  if (!agent || !agent.active) return null
  // Quien solo tiene acceso a Academy no entra a las rutas de 321 INMO (Academy usa verifyAcademyAuth).
  if (agent.acceso_inmo === false && agent.role !== 'superadmin') return null
  // Empresa cliente suspendida o cancelada por falta de pago: solo ve su suscripción (lib/suscripciones/cuenta.ts).
  if (agent.role !== 'superadmin' && await bloqueadaPorPago(agent.empresa_id, new URL(request.url).pathname)) return null

  return {
    agent: agent as Agent,
    isAdmin: agent.role === 'superadmin' || agent.role === 'admin',
  }
}
