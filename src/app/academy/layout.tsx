'use client'

// Academy dentro del CRM: sistema aparte, con su propio menú lateral y sus propios permisos.
import { GraduationCap, Loader2 } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'

export default function AcademyLayout({ children }: { children: React.ReactNode }) {
  const { agent, loading } = useAuth()
  if (loading || !agent) return <div className="flex h-64 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>
  const esSuper = agent.role === 'superadmin'
  if (!esSuper && !agent.acceso_academy) {
    return <div className="max-w-md mx-auto mt-20 text-center"><GraduationCap className="mx-auto text-text-muted" size={36} /><h1 className="text-xl font-semibold mt-3">No tienes acceso a Academy</h1><p className="text-sm text-text-muted mt-2">Pídele a un administrador que te lo active en Configuración → Equipo y accesos.</p></div>
  }
  return <div>{children}</div>
}
