'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { AuthProvider, useAuth } from '@/lib/auth-context'
import { Sidebar } from '@/components/Sidebar'
import { Toaster } from '@/components/Toaster'
import { Loader2 } from 'lucide-react'
import { AgenteProvider, BarraAgente } from '@/components/agente/AgenteIntegrado'
import { AvisoPago } from '@/components/suscripcion/AvisoPago'
import { FranjaSoporte } from '@/components/suscripcion/FranjaSoporte'

// Página personal del fundador (doc 35): pública, sin barra lateral ni sesión.
const PAGINA_PERSONAL = `/${(process.env.NEXT_PUBLIC_PAGINA_PERSONAL || 'byroncujano').toLowerCase()}`

function AuthGate({ children }: { children: React.ReactNode }) {
  const { agent, loading } = useAuth()
  const pathname = usePathname()
  const router = useRouter()

  const isLoginPage = pathname === '/login'
  const isPublicPage = pathname.startsWith('/obra-publica') || pathname.startsWith('/admin-publica') || pathname.startsWith('/calculadora-roi') || pathname.startsWith('/catalogo-publico') || pathname.startsWith('/proyectos') || pathname.startsWith('/cargotectura') || pathname.startsWith('/aportantes') || pathname.startsWith('/aliados') || pathname === '/a' || pathname.startsWith('/a/') || pathname.startsWith('/l/') || pathname.startsWith('/regalo/') || pathname.startsWith('/recurso/') || pathname.startsWith('/cobro/') || pathname === '/registro' || pathname === '/sistema' || pathname === '/privacidad' || pathname === '/terminos' || pathname.startsWith('/p/') || pathname === PAGINA_PERSONAL || pathname.startsWith(`${PAGINA_PERSONAL}/`)

  useEffect(() => {
    if (!loading && !agent && !isLoginPage && !isPublicPage) {
      router.push('/login')
    }
  }, [loading, agent, isLoginPage, isPublicPage, router])

  // Quien solo tiene Academy no entra a las pantallas de 321 INMO: va directo a Academy.
  const soloAcademy = !!agent && agent.role !== 'superadmin' && agent.acceso_inmo === false
  useEffect(() => {
    if (soloAcademy && !pathname.startsWith('/academy') && !isLoginPage && !isPublicPage) router.replace('/academy')
  }, [soloAcademy, pathname, isLoginPage, isPublicPage, router])

  // Empresa cliente suspendida o cancelada por falta de pago: solo ve «Mi suscripción» (el servidor ya le corta lo demás).
  const sinCuenta = !!agent && (agent.cuenta_estado === 'suspendida' || agent.cuenta_estado === 'cancelada')
  useEffect(() => {
    if (sinCuenta && pathname !== '/suscripcion' && !isLoginPage && !isPublicPage) router.replace('/suscripcion')
  }, [sinCuenta, pathname, isLoginPage, isPublicPage, router])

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

  // Sin acceso por falta de pago: solo la pantalla de suscripción, sin menú.
  if (sinCuenta) return <main className="px-4 py-6">{pathname === '/suscripcion' ? children : null}</main>

  // Authenticated - show full app shell
  return (
    <>
      <Sidebar />
      <AgenteProvider>
        <main className="pt-16 px-4 pb-20 lg:pt-8 lg:px-8 lg:pb-8 lg:ml-64 overflow-x-hidden min-w-0">
          <FranjaSoporte />
          {pathname !== '/suscripcion' && <AvisoPago />}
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
