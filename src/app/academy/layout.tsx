'use client'

// Academy dentro del CRM: sistema aparte, con su propia navegación y sus propios permisos.
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { GraduationCap, Loader2 } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import Ayuda from '@/components/Ayuda'

const PESTANAS = [
  { href: '/academy', label: 'Panel', roles: ['admin', 'asesor', 'facilitador'] },
  { href: '/academy/cursos', label: 'Cursos', roles: ['admin', 'facilitador'] },
  { href: '/academy/pipeline', label: 'Pipeline', roles: ['admin', 'asesor'] },
  { href: '/academy/leads', label: 'Personas', roles: ['admin', 'asesor', 'facilitador'] },
  { href: '/academy/equipo', label: 'Equipo', roles: ['admin'] },
  { href: '/academy/configuracion', label: 'Configuración', roles: ['admin'] },
]

export default function AcademyLayout({ children }: { children: React.ReactNode }) {
  const { agent, loading } = useAuth()
  const pathname = usePathname()
  if (loading || !agent) return <div className="flex h-64 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>
  const esSuper = agent.role === 'superadmin'
  if (!esSuper && !agent.acceso_academy) {
    return <div className="max-w-md mx-auto mt-20 text-center"><GraduationCap className="mx-auto text-text-muted" size={36} /><h1 className="text-xl font-semibold mt-3">No tienes acceso a Academy</h1><p className="text-sm text-text-muted mt-2">Pídele a un administrador que te lo active en Configuración → Equipo y accesos.</p></div>
  }
  const rol = esSuper ? 'admin' : (agent.academy_rol || 'asesor')
  const visibles = PESTANAS.filter((p) => p.roles.includes(rol))
  const activa = (h: string) => (h === '/academy' ? pathname === h : pathname.startsWith(h))
  return (
    <div>
      <div className="flex items-center gap-3 mb-5 flex-wrap">
        <span className="inline-flex items-center gap-2 text-sm font-semibold rounded-full bg-primary text-white px-3 py-1.5"><GraduationCap size={15} /> AiUDA Academy <Ayuda termino="academy" lado="izquierda" /></span>
        <nav className="flex gap-1 flex-wrap">
          {visibles.map((p) => (
            <Link key={p.href} href={p.href} className={`px-3 py-1.5 rounded-lg text-sm transition ${activa(p.href) ? 'bg-accent/10 text-accent font-medium' : 'text-text-muted hover:text-text hover:bg-white'}`}>{p.label}</Link>
          ))}
        </nav>
      </div>
      {children}
    </div>
  )
}
