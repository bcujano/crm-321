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
import ModoDemo from '@/components/suscripcion/ModoDemo'
import VitrinaAcademy from '@/components/suscripcion/VitrinaAcademy'
import { moduloDeRuta, planQueIncluye, puedeUsarRuta, ETIQUETA_MODULO } from '@/lib/suscripciones/reglas'
import Link from 'next/link'
import { Lock } from 'lucide-react'

// Página personal del fundador (doc 35): pública, sin barra lateral ni sesión.
const PAGINA_PERSONAL = `/${(process.env.NEXT_PUBLIC_PAGINA_PERSONAL || 'byroncujano').toLowerCase()}`

function AuthGate({ children }: { children: React.ReactNode }) {
  const { agent, loading } = useAuth()
  const pathname = usePathname()
  const router = useRouter()

  const isLoginPage = pathname === '/login'
  const isPublicPage = pathname.startsWith('/hub') || pathname.startsWith('/obra-publica') || pathname.startsWith('/admin-publica') || pathname.startsWith('/calculadora-roi') || pathname.startsWith('/catalogo-publico') || pathname.startsWith('/proyectos') || pathname.startsWith('/cargotectura') || pathname.startsWith('/aportantes') || pathname.startsWith('/aliados') || pathname === '/a' || pathname.startsWith('/a/') || pathname.startsWith('/l/') || pathname.startsWith('/regalo/') || pathname.startsWith('/recurso/') || pathname.startsWith('/cobro/') || pathname === '/registro' || pathname === '/demo' || pathname.startsWith('/sistema') || pathname === '/privacidad' || pathname === '/terminos' || pathname.startsWith('/p/') || pathname === PAGINA_PERSONAL || pathname.startsWith(`${PAGINA_PERSONAL}/`)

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

  // Tema único del sistema (claro/oscuro): el CRM, el login y las páginas de venta del sistema lo usan; las landings de proyectos y Academy conservan su propio diseño.
  const conTema = !isPublicPage || pathname === '/registro' || pathname === '/demo' || pathname.startsWith('/sistema')
  useEffect(() => {
    document.body.classList.toggle('tema-crm', conTema)
    return () => document.body.classList.remove('tema-crm')
  }, [conTema])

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

  // Módulo que el plan de la empresa no incluye: en vez de la pantalla, se le dice qué plan lo abre.
  const modulo = moduloDeRuta(pathname)
  const cerrado = !!agent.modulos && agent.role !== 'superadmin' && !puedeUsarRuta(agent.modulos, pathname)

  // Authenticated - show full app shell
  return (
    <>
      <Sidebar />
      <AgenteProvider>
        <main className="pt-16 px-4 pb-20 lg:pt-8 lg:px-8 lg:pb-8 lg:ml-64 overflow-x-hidden min-w-0">
          <FranjaSoporte />
          {pathname !== '/suscripcion' && <AvisoPago />}
          <BarraAgente />
          {cerrado && modulo === 'plataforma' && pathname.startsWith('/academy') ? <VitrinaAcademy /> : agent.demo_visita && !(cerrado && modulo === 'plataforma') ? <ModoDemo visita pathname={pathname}>{children}</ModoDemo> : cerrado && modulo && modulo !== 'plataforma' ? <ModoDemo modulo={modulo} pathname={pathname}>{children}</ModoDemo> : cerrado ? (
            <div className="mx-auto mt-16 max-w-md rounded-2xl border border-border bg-surface p-8 text-center">
              <Lock className="mx-auto text-accent" size={32} />
              <h1 className="mt-4 text-xl font-semibold text-text">{modulo && modulo !== 'plataforma' ? `${ETIQUETA_MODULO[modulo]} no está en tu plan` : 'Esta sección no está disponible'}</h1>
              <p className="mt-2 text-sm text-text-muted">{modulo && modulo !== 'plataforma' ? `Lo abre el plan ${planQueIncluye(modulo)}. Mejoras tu plan en un minuto y sigues con todos tus datos.` : 'Es una sección interna de la plataforma.'}</p>
              {modulo && modulo !== 'plataforma' && <Link href="/suscripcion#planes" className="btn btn-primario mt-5">Ver planes</Link>}
            </div>
          ) : children}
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
