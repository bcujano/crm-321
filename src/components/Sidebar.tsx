'use client'

import Link from 'next/link'
import Logo321 from '@/components/Logo321'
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
  Clapperboard,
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
  /** Subtítulo dentro de la categoría (Inteligencia agrupa Mercado y Municipio). */
  sub?: string
  /** Solo Academy: roles que lo ven (el superadmin siempre). Sin esta lista lo ven todos los de Academy. */
  rolesAcademy?: ('admin' | 'asesor' | 'facilitador')[]
}

interface NavSection {
  title: string
  items: NavItem[]
  /** Academy es un sistema aparte: solo lo ven quienes tienen acceso a él. */
  sistema?: 'academy'
}

// Barra lateral agrupada como siempre (Ventas · Mercado · Municipio · Operación · Marketing · Dirección · Academy) más una zona de Fijados arriba para lo que usas a diario.
// Para que sea corta sin esconder nada: solo se abre la categoría donde estás y se sacaron los repetidos, que siguen a un clic desde su pantalla:
//   · Anuncios → atajo dentro de Publicidad · Glosario y criterios → el icono de ayuda de cada término · Reuniones → Panel de Control y Configuración.
// Lo que no aparece aquí vive dentro de otra pantalla: Precios CAMICON en Obras y Equipo y accesos en Configuración.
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
      // Debajo del Index a propósito: el cruce vive de los datos del Index y se lee como su continuación natural.
      { href: '/cruce', label: 'Cruce de datos', icon: Combine, exclusivo: true },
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
      // Factibilidad empieza donde empieza un proyecto: en un lote y en lo que la ordenanza deja construir ahí.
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
      { href: '/marketing/animaciones', label: 'Animaciones', icon: Clapperboard, ia: true },
      { href: '/marketing/landings', label: 'Landings', icon: LayoutTemplate, ia: true },
      { href: '/marketing/resultados', label: 'Resultados', icon: LineChart },
    ],
  },
  {
    title: 'Dirección',
    items: [
      { href: '/panel', label: 'Panel de Control', icon: Gauge, soloAdmin: true },
      { href: '/reportes', label: 'Reportes', icon: PieChart },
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
      { href: '/academy/ebooks', label: 'Ebooks', icon: BookOpen, ia: true, rolesAcademy: ['admin'] },
      { href: '/academy/uso-ia', label: 'Uso de IA', icon: Cpu, rolesAcademy: ['admin'] },
      { href: '/academy/equipo', label: 'Equipo', icon: UsersRound, rolesAcademy: ['admin'] },
      { href: '/academy/configuracion', label: 'Configuración', icon: Settings, rolesAcademy: ['admin'] },
    ],
  },
]

/** Fijados que aparecen la primera vez (los que casi todos usan a diario). Cada persona los cambia con la estrella. */
const FIJADOS_INICIALES = ['/pipeline', '/leads', '/follow-ups', '/properties', '/marketing/landings']
const MAX_FIJADOS = 8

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
  const [pins, setPins] = useState<string[] | null>(null)
  useEffect(() => {
    try { setFijadas(JSON.parse(localStorage.getItem('sidebar-fijadas') || '{}')) } catch { /* sin preferencia guardada */ }
    try { const g = localStorage.getItem('sidebar-fijados'); setPins(g ? JSON.parse(g) : null) } catch { setPins(null) }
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
  const rolAcademy = agent?.role === 'superadmin' ? 'admin' : (agent?.academy_rol || 'asesor')
  const visiblesDe = (section: NavSection) => section.items.filter((i) => (!i.soloAdmin || isAdmin) && (!i.rolesAcademy || i.rolesAcademy.includes(rolAcademy)))
  // Cada quien ve los sistemas a los que tiene acceso, todos en la misma barra (Academy al final, como siempre).
  const secciones = navSections.filter((sec) => (sec.sistema === 'academy' ? verAcademy : verInmo))
  const seccionActiva = secciones.find((sec) => sec.items.some((i) => enRutaDe(i.href)))?.title
  const [editando, setEditando] = useState(false)

  // Fijados: de las pantallas de este sistema que la persona puede ver.
  const todos = secciones.flatMap((sec) => visiblesDe(sec))
  const pinsEfectivos = (pins ?? FIJADOS_INICIALES).filter((h) => todos.some((i) => i.href === h))
  const fijados = pinsEfectivos.map((h) => todos.find((i) => i.href === h)!).filter(Boolean)
  const alternarFijado = (href: string) => {
    const actual = pins ?? FIJADOS_INICIALES
    const n = actual.includes(href) ? actual.filter((h) => h !== href) : [...actual, href].slice(-MAX_FIJADOS)
    setPins(n)
    try { localStorage.setItem('sidebar-fijados', JSON.stringify(n)) } catch { /* modo privado */ }
  }

  const handleLogout = async () => {
    await logout()
    router.push('/login')
  }

  const fila = ({ href, label, icon: Icon, ia, exclusivo }: NavItem, prefijo: string) => {
    const active = estaActivo(href), esPin = pinsEfectivos.includes(href)
    return (
      <div key={`${prefijo}-${href}`} className="relative">
        <Link href={href} onClick={editando ? (e) => { e.preventDefault(); alternarFijado(href) } : onNav}
          className={`flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[13px] transition-colors ${
            active && !editando ? 'bg-white/[0.12] text-white font-medium shadow-[inset_3px_0_0_var(--color-accent)]' : 'text-white/60 hover:text-white hover:bg-white/5'
          }`}>
          <Icon size={16} />
          <span className="flex-1 truncate">{label}</span>
          {!editando && exclusivo && <span title="Solo 321: datos y herramientas que nadie más tiene" className="text-[9px] font-semibold tracking-wide rounded px-1 py-0.5 bg-white/15 text-white/80">321</span>}
          {!editando && ia && <span className="text-[9px] font-semibold tracking-wide rounded px-1 py-0.5 bg-accent/20 text-accent">iA</span>}
          {editando && <span aria-hidden className={`flex h-4 w-4 items-center justify-center rounded border text-[10px] ${esPin ? 'border-white bg-white text-primary' : 'border-white/30'}`}>{esPin ? '✓' : ''}</span>}
        </Link>
      </div>
    )
  }

  return (
    <>
      <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Logo321 variante="emblema-oscuro" alto={40} texto={null} />
          {/* Mismo alto que el emblema (40 px): «321» arriba, alineado con su borde superior; el nombre abajo, alineado con el inferior. */}
          <div className="flex h-10 flex-col justify-between py-[3px]">
            <p className="font-display text-[26px] leading-[0.8] tracking-tight">321</p>
            <p className="text-[9px] uppercase leading-none tracking-[0.14em] text-white/50">Soluciones Inmobiliarias</p>
          </div>
        </div>
        {onNav && (
          <button onClick={onNav} className="p-1">
            <X size={20} />
          </button>
        )}
      </div>
      <nav className="flex-1 px-3 py-3 overflow-y-auto sidebar-nav">
        {verInmo && <Link href={INICIO.href} onClick={onNav}
          className={`flex items-center gap-3 px-3 py-2 mb-3 rounded-lg text-sm border transition-colors ${
            estaActivo(INICIO.href)
              ? 'bg-white/[0.12] text-white font-medium border-accent'
              : 'text-white/75 hover:text-white border-white/15 hover:bg-white/5'
          }`}>
          <INICIO.icon size={18} />
          <span className="flex-1 truncate">{INICIO.label}</span>
        </Link>}

        {/* Fijados: lo que más usas, siempre a un clic. «Editar» marca o desmarca cualquier pantalla; sin adornos en cada fila. */}
        <div className="mb-2">
          <div className="flex items-center justify-between px-3 mb-1">
            <p className="text-[10px] uppercase tracking-wider text-white/30 font-semibold">Fijados</p>
            <button type="button" onClick={() => setEditando((e) => !e)} className="text-[10px] text-white/40 hover:text-white">{editando ? 'Listo' : 'Editar'}</button>
          </div>
          {editando && <p className="px-3 pb-1 text-[11px] leading-snug text-white/40">Toca una pantalla para fijarla o quitarla.</p>}
          {fijados.length === 0 && !editando ? <p className="px-3 text-[11px] leading-snug text-white/35">Pulsa «Editar» para elegir tus pantallas de cada día.</p> : <div className="space-y-px">{fijados.map((i) => fila(i, 'p'))}</div>}
        </div>

        {secciones.map((section) => {
          const visibles = visiblesDe(section)
          if (!visibles.length) return null
          const abierta = editando || section.title === seccionActiva || fijadas[section.title] === true
          return (
            <div key={section.title} className="mt-2">
              <button onClick={() => alternarSeccion(section.title)} aria-expanded={abierta}
                className="w-full flex items-center justify-between px-3 mb-1 text-[10px] uppercase tracking-wider text-white/30 hover:text-white/60 font-semibold transition-colors">
                <span>{section.title} <span className="font-normal normal-case tracking-normal text-white/25">{visibles.length}</span></span>
                <ChevronDown size={12} className={`transition-transform ${abierta ? '' : '-rotate-90'}`} />
              </button>
              {abierta && (
                <div className="space-y-px">
                  {visibles.map((item) => fila(item, 'n'))}
                </div>
              )}
            </div>
          )
        })}
      </nav>

      <div className="px-3 py-3 border-t border-white/10">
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
