'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { AuthProvider, useAuth } from '@/lib/auth-context'
import { Sidebar } from '@/components/Sidebar'
import { Loader2 } from 'lucide-react'

function AuthGate({ children }: { children: React.ReactNode }) {
  const { agent, loading } = useAuth()
  const pathname = usePathname()
  const router = useRouter()

  const isLoginPage = pathname === '/login'

  useEffect(() => {
    if (!loading && !agent && !isLoginPage) {
      router.push('/login')
    }
  }, [loading, agent, isLoginPage, router])

  // Loading state
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="animate-spin text-accent" size={32} />
      </div>
    )
  }

  // Login page renders without shell
  if (isLoginPage) {
    return <>{children}</>
  }

  // Not authenticated - will redirect
  if (!agent) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="animate-spin text-accent" size={32} />
      </div>
    )
  }

  // Authenticated - show full app shell
  return (
    <>
      <Sidebar />
      <main className="pt-14 px-4 pb-4 lg:pt-6 lg:px-6 lg:pb-6 lg:ml-64">
        {children}
      </main>
    </>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <AuthGate>{children}</AuthGate>
    </AuthProvider>
  )
}
