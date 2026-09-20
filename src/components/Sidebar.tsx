'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { useAuth } from '@/lib/auth-context'
import {
  Hammer,
  LineChart,
  PieChart,
  Send,
  ShieldCheck,
  FileText,
  ChevronDown,
  Bot,
  Crosshair,
  LayoutDashboard,
  Kanban,
  Users,
  Building2,
  Home,
  Phone,
  Settings,
  Menu,
  X,
  Shield,
  LogOut,
  BarChart3,
  Package,
  HardHat,
  CalendarDays,
  Calculator,
  TrendingUp,
  Wand2,
  Sparkles,
  Gauge,
  Newspaper,
  Scale,
} from 'lucide-react'

/* ── Navigation grouped by logical sections ── */

interface NavItem {
  href: string
  label: string
  icon: typeof LayoutDashboard
  soloAdmin?: boolean
  /** Marca las secciones donde trabaja la inteligencia artificial. */
  ia?: boolean
}

interface NavSection {
  title: string
  items: NavItem[]
}

// Barra lateral agrupada por el trabajo del día: primero lo que da plata, al final lo que se configura.
const navSections: NavSection[] = [
  {
    title: 'Hoy',
    items: [
      { href: '/', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/noticias', label: 'Noticias', icon: Newspaper, ia: true },
    ],
  },
  {
    title: 'Inteligencia',
    items: [
      { href: '/super-agente', label: 'Super Agente', icon: Bot, ia: true },
      { href: '/inteligencia?h=estudio', label: 'Estudio de mercado', icon: BarChart3, ia: true },
      { href: '/inteligencia?h=avaluos', label: 'Avalúos', icon: Scale, ia: true },
      { href: '/inteligencia?h=index', label: 'Index 321', icon: TrendingUp },
      { href: '/documentos', label: 'Documentos', icon: FileText, ia: true },
    ],
  },
  {
    title: 'Ventas',
    items: [
      { href: '/pipeline', label: 'Pipeline', icon: Kanban },
      { href: '/leads', label: 'Leads', icon: Users },
      { href: '/follow-ups', label: 'Seguimientos', icon: Send, ia: true },
      { href: '/citas', label: 'Citas', icon: CalendarDays },
      { href: '/prospeccion', label: 'Prospección', icon: Crosshair, ia: true },
    ],
  },
  {
    title: 'Inmuebles',
    items: [
      { href: '/properties', label: 'Propiedades', icon: Home },
      { href: '/catalogo-321', label: 'Catálogo 321', icon: Package },
      { href: '/admin-airbnb', label: 'Admin Airbnb', icon: Building2 },
    ],
  },
  {
    title: 'Construcción',
    items: [
      { href: '/obras', label: 'Obras', icon: HardHat, ia: true },
      { href: '/catalogo', label: 'Precios CAMICON', icon: Hammer },
      { href: '/calculadora-roi', label: 'Simulador de rentabilidad', icon: Calculator },
    ],
  },
  {
    title: 'Marketing',
    items: [
      { href: '/marketing-ia', label: 'Marketing', icon: Wand2, ia: true },
      { href: '/reportes/post-pro', label: 'Resultados de campañas', icon: LineChart },
    ],
  },
  {
    title: 'Dirección',
    items: [
      { href: '/panel', label: 'Panel de Control', icon: Gauge, soloAdmin: true },
      { href: '/registro-reuniones', label: 'Registro de reuniones', icon: Phone, soloAdmin: true },
      { href: '/reportes', label: 'Reportes', icon: PieChart },
      { href: '/admin', label: 'Equipo y accesos', icon: ShieldCheck, soloAdmin: true },
      { href: '/settings', label: 'Configuración', icon: Settings },
    ],
  },
]

const ROLE_LABELS: Record<string, string> = {
  superadmin: 'Super Admin',
  admin: 'Admin',
  agent: 'Agente',
}

function SidebarContent({ onNav }: { onNav?: () => void }) {
  const pathname = usePathname()
  const router = useRouter()
  const { agent, isAdmin, logout } = useAuth()
  // Cada categoría se puede contraer; se recuerda entre visitas.
  const [cerradas, setCerradas] = useState<Record<string, boolean>>({})
  useEffect(() => {
    try { setCerradas(JSON.parse(localStorage.getItem('sidebar-cerradas') || '{}')) } catch { /* sin preferencia guardada */ }
  }, [])
  const alternarSeccion = (titulo: string) => {
    setCerradas((p) => {
      const n = { ...p, [titulo]: !p[titulo] }
      try { localStorage.setItem('sidebar-cerradas', JSON.stringify(n)) } catch { /* modo privado */ }
      return n
    })
  }

  const handleLogout = async () => {
    await logout()
    router.push('/login')
  }

  return (
    <>
      <div className="p-6 border-b border-white/10 flex items-center justify-between">
        <div>
          <p className="font-display text-2xl leading-none">321</p>
          <p className="text-[11px] uppercase tracking-[0.12em] text-white/45 mt-1.5">Soluciones Inmobiliarias</p>
        </div>
        {onNav && (
          <button onClick={onNav} className="p-1">
            <X size={20} />
          </button>
        )}
      </div>
      <nav className="flex-1 p-4 overflow-y-auto sidebar-nav">
        {navSections.map((section, sIdx) => {
          const visibles = section.items.filter((i) => !i.soloAdmin || isAdmin)
          if (!visibles.length) return null
          const abierta = cerradas[section.title] !== true
          return (
            <div key={section.title} className={sIdx > 0 ? 'mt-4' : ''}>
              <button onClick={() => alternarSeccion(section.title)}
                className="w-full flex items-center justify-between px-3 mb-1.5 text-[10px] uppercase tracking-wider text-white/30 hover:text-white/60 font-semibold transition-colors">
                {section.title}
                <ChevronDown size={12} className={`transition-transform ${abierta ? '' : '-rotate-90'}`} />
              </button>
              {abierta && (
                <div className="space-y-0.5">
                  {visibles.map(({ href, label, icon: Icon, ia }) => {
                    const base = href.split('?')[0]
                    const active = pathname === base && (!href.includes('?') || typeof window === 'undefined' || window.location.search === '?' + href.split('?')[1])
                    return (
                      <Link
                        key={href}
                        href={href}
                        onClick={onNav}
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                          active
                            ? 'bg-white/[0.12] text-white font-medium shadow-[inset_3px_0_0_var(--color-accent)]'
                            : 'text-white/60 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        <Icon size={18} />
                        <span className="flex-1 truncate">{label}</span>
                        {ia && <span className="text-[9px] font-semibold tracking-wide rounded px-1 py-0.5 bg-accent/20 text-accent">iA</span>}
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </nav>

      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-sm font-bold">
            {agent?.nombre?.charAt(0).toUpperCase() || '?'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{agent?.nombre || 'Usuario'}</p>
            <p className="text-xs text-white/40">{ROLE_LABELS[agent?.role || 'agent']}</p>
          </div>
          <button
            onClick={handleLogout}
            className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors"
            title="Cerrar sesión"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </>
  )
}

export function Sidebar() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  useEffect(() => { setOpen(false) }, [pathname])

  return (
    <>
      {/* Desktop sidebar - always visible */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-screen w-64 bg-primary text-white flex-col z-50">
        <SidebarContent />
      </aside>

      {/* Mobile header bar */}
      <div className="fixed top-0 left-0 right-0 h-14 bg-primary text-white flex items-center px-4 z-40 lg:hidden">
        <button onClick={() => setOpen(true)} className="p-1">
          <Menu size={24} />
        </button>
        <p className="font-display text-xl ml-3">321</p>
      </div>

      {/* Mobile sidebar (overlay) */}
      {open && (
        <>
          <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setOpen(false)} />
          <aside className="fixed left-0 top-0 h-screen w-64 bg-primary text-white flex flex-col z-50 lg:hidden">
            <SidebarContent onNav={() => setOpen(false)} />
          </aside>
        </>
      )}
    </>
  )
}
