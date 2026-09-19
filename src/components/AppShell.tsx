'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { AuthProvider, useAuth } from '@/lib/auth-context'
import { Sidebar } from '@/components/Sidebar'
import { Toaster } from '@/components/Toaster'
import { Loader2 } from 'lucide-react'
import { AgenteProvider, BarraAgente } from '@/components/agente/AgenteIntegrado'

function AuthGate({ children }: { children: React.ReactNode }) {
  const { agent, loading } = useAuth()
  const pathname = usePathname()
  const router = useRouter()

  const isLoginPage = pathname === '/login'
  const isPublicPage = pathname.startsWith('/obra-publica') || pathname.startsWith('/admin-publica') || pathname.startsWith('/calculadora-roi') || pathname.startsWith('/catalogo-publico')

  useEffect(() => {
    if (!loading && !agent && !isLoginPage && !isPublicPage) {
      router.push('/login')
    }
  }, [loading, agent, isLoginPage, isPublicPage, router])

  // Loading state (skip for public pages)
  if (loading && !isPublicPage) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="animate-spin text-accent" size={32} />
      </div>
    )
  }

  // Public pages and login page render without shell
  if (isLoginPage || isPublicPage) {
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
      <AgenteProvider>
        <main className="pt-16 px-4 pb-20 lg:pt-8 lg:px-8 lg:pb-8 lg:ml-64 overflow-x-hidden min-w-0">
          <BarraAgente />
          {children}
        </main>
      </AgenteProvider>
    </>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <AuthGate>{children}</AuthGate>
      <Toaster />
    </AuthProvider>
  )
}
