'use client'

import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useState, useEffect } from 'react'
import { useAuth } from '@/lib/auth-context'
import { PenTool, PiggyBank,
  LineChart,
  Send,
  FileText,
  ChevronDown,
  Bot,
  Crosshair,
  LayoutDashboard,
  Kanban,
  Users,
  Building2,
  Home,
  Settings,
  Menu,
  X,
  LogOut,
  BarChart3,
  Package,
  HardHat,
  CalendarDays,
  Calculator,
  TrendingUp,
  Wand2,
  LayoutTemplate,
  Sparkles,
  Gauge,
  Coins,
  Landmark,
  MapPinned,
  Newspaper,
  Scale,
  Blocks,
  PieChart,
  NotebookPen,
  Combine,
  BookOpen,
  Megaphone,
  Images,
  GraduationCap,
  Presentation,
  Library,
  Mic,
  Wallet,
  Cpu,
  UsersRound,
  ListChecks,
} from 'lucide-react'

/* ── Navigation grouped by logical sections ── */

interface NavItem {
  href: string
  label: string
  icon: typeof LayoutDashboard
  soloAdmin?: boolean
  /** Marca las secciones donde trabaja la inteligencia artificial. */
  ia?: boolean
  /** Marca lo que solo tiene 321: datos y herramientas que nadie más puede replicar. */
  exclusivo?: boolean
  /** Solo Academy: roles que lo ven (el superadmin siempre). Sin esta lista lo ven todos los de Academy. */
  rolesAcademy?: ('admin' | 'asesor' | 'facilitador')[]
}

interface NavSection {
  title: string
  items: NavItem[]
  /** Academy es un sistema aparte: solo lo ven quienes tienen acceso a él. */
  sistema?: 'academy'
}

// Barra lateral agrupada por el trabajo del día: primero lo que da plata, al final lo que se configura.
// Reglas: máximo 6 categorías, iconos sin repetir, y solo se abre la categoría donde estás
// (así nunca hace falta hacer scroll, sin esconder nada).
//
// Lo que no aparece aquí vive dentro de otra pantalla: Precios CAMICON en Obras, Reportes en el
// Panel de Control, y Equipo y accesos y Registro de reuniones en Configuración.
// **Hoy** es lo primero que se abre y lo primero de la barra: de un vistazo, cómo está la empresa.
// Va suelto arriba, fuera de toda categoría, porque no es una herramienta de ventas: es el resumen del negocio.
const INICIO: NavItem = { href: '/', label: 'Hoy', icon: LayoutDashboard }
// El **Super Agente** va al pie, pegado al nombre de usuario: se usa mucho, pero no es por donde se empieza el día.
const ATAJO: NavItem = { href: '/super-agente', label: 'Super Agente', icon: Bot, ia: true }

const navSections: NavSection[] = [
  {
    title: 'Ventas',
    items: [
      { href: '/pipeline', label: 'Pipeline', icon: Kanban },
      { href: '/leads', label: 'Leads', icon: Users },
      { href: '/follow-ups', label: 'Seguimientos', icon: Send, ia: true },
      { href: '/citas', label: 'Agenda', icon: CalendarDays },
      { href: '/prospeccion', label: 'Prospección', icon: Crosshair, ia: true, exclusivo: true },
    ],
  },
  {
    title: 'Mercado',
    items: [
      { href: '/mercado/acm', label: 'Estudio ACM', icon: BarChart3, ia: true },
      { href: '/mercado/avaluo', label: 'Avalúos', icon: Scale, ia: true, exclusivo: true },
      { href: '/mercado/index', label: 'Index 321', icon: TrendingUp, exclusivo: true },
      // Debajo del Index a propósito: el cruce vive de los datos del Index y se lee como su
      // continuación natural («ya tengo los precios… ¿y ahora qué decido con ellos?»).
      { href: '/cruce', label: 'Cruce de datos', icon: Combine, exclusivo: true },
      { href: '/glosario', label: 'Glosario y criterios', icon: BookOpen },
      { href: '/mercado/simulador', label: 'Simulador', icon: Calculator },
      { href: '/mercado/inversion', label: 'Inversión', icon: PiggyBank },
      { href: '/noticias', label: 'Noticias', icon: Newspaper, ia: true },
    ],
  },
  {
    title: 'Municipio',
    items: [
      { href: '/municipio/predio', label: 'Consulta de predio', icon: Landmark, exclusivo: true },
      { href: '/municipio/lotes', label: 'Oportunidades', icon: MapPinned, exclusivo: true },
      { href: '/municipio/suelo', label: 'Valor del suelo', icon: Coins, exclusivo: true },
      // Factibilidad vive en Municipio, no en Mercado, porque empieza donde empieza un proyecto:
      // en un lote y en lo que la ordenanza deja construir ahí. Y Mercado ya tiene sus 5 ítems.
      { href: '/municipio/factibilidad', label: 'Factibilidad', icon: Blocks, exclusivo: true },
    ],
  },
  {
    title: 'Operación',
    items: [
      { href: '/properties', label: 'Propiedades', icon: Home },
      { href: '/catalogo-321', label: 'Catálogo 321', icon: Package },
      { href: '/admin-airbnb', label: 'Admin Airbnb', icon: Building2 },
      { href: '/obras', label: 'Obras', icon: HardHat, ia: true },
    ],
  },
  {
    title: 'Marketing',
    items: [
      { href: '/marketing/contenido', label: 'Contenido', icon: Wand2, ia: true },
      { href: '/marketing/publicidad', label: 'Publicidad', icon: Sparkles, ia: true },
      { href: '/marketing/vectorial', label: 'Diseño vectorial', icon: PenTool },
      { href: '/marketing/landings', label: 'Landings 321', icon: LayoutTemplate, ia: true },
      { href: '/marketing/anuncios', label: 'Anuncios', icon: Megaphone },
      { href: '/marketing/resultados', label: 'Resultados', icon: LineChart },
    ],
  },
  {
    title: 'Dirección',
    items: [
      { href: '/panel', label: 'Panel de Control', icon: Gauge, soloAdmin: true },
      { href: '/reportes', label: 'Reportes', icon: PieChart },
      { href: '/registro-reuniones', label: 'Reuniones', icon: NotebookPen },
      { href: '/documentos', label: 'Documentos', icon: FileText, ia: true },
      { href: '/settings', label: 'Configuración', icon: Settings },
    ],
  },
  {
    title: 'Academy (AiUDA)',
    sistema: 'academy',
    items: [
      { href: '/academy', label: 'Panel', icon: GraduationCap },
      { href: '/academy/cursos', label: 'Cursos', icon: Library, rolesAcademy: ['admin', 'facilitador'] },
      { href: '/academy/materiales', label: 'Materiales', icon: Presentation, ia: true, rolesAcademy: ['admin', 'facilitador'] },
      { href: '/academy/pipeline', label: 'Pipeline', icon: Kanban, rolesAcademy: ['admin', 'asesor'] },
      { href: '/academy/leads', label: 'Personas', icon: ListChecks },
      { href: '/academy/facilitadores', label: 'Facilitadores', icon: Mic, rolesAcademy: ['admin'] },
      { href: '/academy/economia', label: 'Economía', icon: Wallet, rolesAcademy: ['admin'] },
      { href: '/academy/ebooks-estudio', label: 'Estudio de ebooks', icon: BookOpen, ia: true, rolesAcademy: ['admin'] },
      { href: '/academy/ebooks-negocio', label: 'Ebooks (negocio)', icon: BookOpen, rolesAcademy: ['admin'] },
      { href: '/academy/uso-ia', label: 'Uso de IA', icon: Cpu, rolesAcademy: ['admin'] },
      { href: '/academy/equipo', label: 'Equipo', icon: UsersRound, rolesAcademy: ['admin'] },
      { href: '/academy/configuracion', label: 'Configuración', icon: Settings, rolesAcademy: ['admin'] },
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
  const searchParams = useSearchParams()
  const router = useRouter()
  const { agent, isAdmin, logout } = useAuth()
  // Solo se abre la categoría donde estás: así la barra entra siempre sin scroll.
  // Si abres otra a mano, queda fijada hasta que la cierres (se recuerda entre visitas).
  const [fijadas, setFijadas] = useState<Record<string, boolean>>({})
  useEffect(() => {
    try { setFijadas(JSON.parse(localStorage.getItem('sidebar-fijadas') || '{}')) } catch { /* sin preferencia guardada */ }
  }, [])
  const alternarSeccion = (titulo: string) => {
    setFijadas((p) => {
      const n = { ...p, [titulo]: !p[titulo] }
      try { localStorage.setItem('sidebar-fijadas', JSON.stringify(n)) } catch { /* modo privado */ }
      return n
    })
  }
  /**
   * Un item está activo si estas en su ruta. Si el enlace lleva un parámetro (Marketing usa
   * ?seccion=), también tiene que coincidir ese parámetro: si no, Contenido y Publicidad se
   * encienden los dos a la vez.
   */
  const estaActivo = (href: string) => {
    const [base, query] = href.split('?')
    // «/» y el panel de Academy solo se encienden en su propia pantalla (si no, se encenderían con todas las demás).
    const enRuta = base === '/' || base === '/academy' ? pathname === base : pathname === base || pathname.startsWith(base + '/')
    if (!enRuta) return false
    if (!query) return true
    const [clave, valor] = query.split('=')
    return searchParams.get(clave) === valor
  }
  /** Para la categoría basta con estar en la ruta, sin mirar el parámetro. */
  const enRutaDe = (href: string) => {
    const base = href.split('?')[0]
    return base === '/' ? pathname === '/' : pathname === base || pathname.startsWith(base + '/')
  }
  // Cada usuario ve solo los sistemas a los que tiene acceso: 321 INMO, Academy o los dos.
  const verInmo = agent?.role === 'superadmin' || agent?.acceso_inmo !== false
  const verAcademy = agent?.role === 'superadmin' || !!agent?.acceso_academy
  const secciones = navSections.filter((sec) => (sec.sistema === 'academy' ? verAcademy : verInmo))
  const seccionActiva = secciones.find((sec) => sec.items.some((i) => enRutaDe(i.href)))?.title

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
        {verInmo && <Link href={INICIO.href} onClick={onNav}
          className={`flex items-center gap-3 px-3 py-2 mb-3 rounded-lg text-sm border transition-colors ${
            estaActivo(INICIO.href)
              ? 'bg-white/[0.12] text-white font-medium border-accent'
              : 'text-white/75 hover:text-white border-white/15 hover:bg-white/5'
          }`}>
          <INICIO.icon size={18} />
          <span className="flex-1 truncate">{INICIO.label}</span>
        </Link>}
        {secciones.map((section, sIdx) => {
          const rolAcademy = agent?.role === 'superadmin' ? 'admin' : (agent?.academy_rol || 'asesor')
          const visibles = section.items.filter((i) => (!i.soloAdmin || isAdmin) && (!i.rolesAcademy || i.rolesAcademy.includes(rolAcademy)))
          if (!visibles.length) return null
          const abierta = section.title === seccionActiva || fijadas[section.title] === true
          return (
            <div key={section.title} className={sIdx > 0 ? 'mt-3' : ''}>
              <button onClick={() => alternarSeccion(section.title)}
                className="w-full flex items-center justify-between px-3 mb-1.5 text-[10px] uppercase tracking-wider text-white/30 hover:text-white/60 font-semibold transition-colors">
                {section.title}
                <ChevronDown size={12} className={`transition-transform ${abierta ? '' : '-rotate-90'}`} />
              </button>
              {abierta && (
                <div className="space-y-0.5">
                  {visibles.map(({ href, label, icon: Icon, ia, exclusivo }) => {
                    const active = estaActivo(href)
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
                        {exclusivo && <span title="Solo 321: datos y herramientas que nadie más tiene" className="text-[9px] font-semibold tracking-wide rounded px-1 py-0.5 bg-white/15 text-white/80">321</span>}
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
        {verInmo && <Link href={ATAJO.href} onClick={onNav}
          className={`flex items-center gap-3 px-3 py-2 mb-3 rounded-lg text-sm border transition-colors ${
            estaActivo(ATAJO.href)
              ? 'bg-white/[0.12] text-white font-medium border-accent'
              : 'text-white/75 hover:text-white border-white/15 hover:bg-white/5'
          }`}>
          <ATAJO.icon size={18} />
          <span className="flex-1 truncate">{ATAJO.label}</span>
          <span className="text-[9px] font-semibold tracking-wide rounded px-1 py-0.5 bg-accent/20 text-accent">iA</span>
        </Link>}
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
