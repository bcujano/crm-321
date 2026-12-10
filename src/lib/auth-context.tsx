'use client'

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react'
import { supabase } from '@/lib/supabase'
import type { User, Session } from '@supabase/supabase-js'

// Re-export Agent type from auth-helpers so client code can import from here
export type { Agent } from '@/lib/auth-helpers'
import type { Agent } from '@/lib/auth-helpers'

interface AuthState {
  user: User | null
  agent: Agent | null
  loading: boolean
  isAdmin: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthState | undefined>(undefined)

/**
 * Returns Authorization headers with the current session access token.
 * Safe to call from client components; returns empty object if no session.
 */
export async function getAuthHeaders(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session?.access_token) return {}
  // Soporte de plataforma: si el superadmin entró «como» una empresa, todas sus llamadas lo declaran (el servidor lo valida).
  const activa = typeof window !== 'undefined' ? window.sessionStorage.getItem('empresa_activa_id') : null
  return { Authorization: `Bearer ${session.access_token}`, ...(activa ? { 'x-empresa-activa': activa } : {}) }
}

async function fetchAgentProfile(accessToken: string): Promise<Agent | null> {
  try {
    const res = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    if (!res.ok) return null
    const data = await res.json()
    return data.agent ?? null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [agent, setAgent] = useState<Agent | null>(null)
  const [loading, setLoading] = useState(true)

  const isAdmin = agent?.role === 'superadmin' || agent?.role === 'admin'

  // Hydrate session on mount
  useEffect(() => {
    let cancelled = false

    async function init() {
      const { data: { session } } = await supabase.auth.getSession()
      if (cancelled) return

      if (session?.user) {
        setUser(session.user)
        const profile = await fetchAgentProfile(session.access_token)
        if (!cancelled) setAgent(profile)
      }
      if (!cancelled) setLoading(false)
    }

    init()

    // Listen for auth changes (login, logout, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event: string, session: Session | null) => {
        if (session?.user) {
          setUser(session.user)
          const profile = await fetchAgentProfile(session.access_token)
          setAgent(profile)
        } else {
          setUser(null)
          setAgent(null)
        }
        setLoading(false)
      },
    )

    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    // onAuthStateChange will handle setting user/agent
  }, [])

  const logout = useCallback(async () => {
    await supabase.auth.signOut()
    setUser(null)
    setAgent(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, agent, loading, isAdmin, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
