import { getServiceClient } from '@/lib/supabase'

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

  return {
    agent: agent as Agent,
    isAdmin: agent.role === 'superadmin' || agent.role === 'admin',
  }
}
