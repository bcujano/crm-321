'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { useAuth } from '@/lib/auth-context'
import {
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
      { href: '/super-agente', label: 'Super Agente', icon: Sparkles },
      { href: '/noticias', label: 'Noticias', icon: Newspaper },
    ],
  },
  {
    title: 'Ventas',
    items: [
      { href: '/pipeline', label: 'Pipeline', icon: Kanban },
      { href: '/leads', label: 'Leads', icon: Users },
      { href: '/follow-ups', label: 'Seguimientos', icon: Phone },
      { href: '/citas', label: 'Citas', icon: CalendarDays },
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
    title: 'Obra y presupuestos',
    items: [
      { href: '/obras', label: 'Obras', icon: HardHat },
      { href: '/catalogo', label: 'Base de precios', icon: Package },
      { href: '/calculadora-roi', label: 'Calculadora ROI', icon: Calculator },
    ],
  },
  {
    title: 'Mercado',
    items: [
      { href: '/inteligencia?h=estudio', label: 'Estudio de mercado', icon: BarChart3 },
      { href: '/inteligencia?h=avaluos', label: 'Avalúos', icon: Scale },
      { href: '/inteligencia?h=index', label: 'Index 321', icon: TrendingUp },
    ],
  },
  {
    title: 'Marketing',
    items: [
      { href: '/marketing-ia', label: 'Marketing iA', icon: Wand2 },
      { href: '/ads-manager', label: 'Publicidad iA', icon: TrendingUp },
      { href: '/reportes/post-pro', label: 'Resultados de marketing', icon: BarChart3 },
    ],
  },
  {
    title: 'Dirección',
    items: [
      { href: '/panel', label: 'Panel de Control', icon: Gauge, soloAdmin: true },
      { href: '/registro-reuniones', label: 'Registro de reuniones', icon: Phone, soloAdmin: true },
      { href: '/reportes', label: 'Reportes', icon: BarChart3 },
      { href: '/settings', label: 'Configuración', icon: Settings },
    ],
  },
]

// Admin-only nav items
const adminNav: NavItem[] = [
  { href: '/admin', label: 'Administración', icon: Settings },
  { href: '/admin/roi-units', label: 'Unidades ROI', icon: Calculator },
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
        {navSections.map((section, sIdx) => (
          <div key={section.title} className={sIdx > 0 ? 'mt-4' : ''}>
            <p className="px-3 mb-1.5 text-[10px] uppercase tracking-wider text-white/30 font-semibold">
              {section.title}
            </p>
            <div className="space-y-0.5">
              {section.items.filter((i) => !i.soloAdmin || isAdmin).map(({ href, label, icon: Icon }) => {
                const active = pathname === href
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
                    {label}
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
        {isAdmin && (
          <div className="mt-4">
            <p className="px-3 mb-1.5 text-[10px] uppercase tracking-wider text-white/30 font-semibold">
              Admin
            </p>
            <div className="space-y-0.5">
              {adminNav.map(({ href, label, icon: Icon }) => {
                const active = pathname === href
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
                    {label}
                  </Link>
                )
              })}
              <Link
                href="/admin"
                onClick={onNav}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                  pathname === '/admin'
                    ? 'bg-white/[0.12] text-white font-medium shadow-[inset_3px_0_0_var(--color-accent)]'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                <Shield size={18} />
                Agentes
              </Link>
            </div>
          </div>
        )}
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
