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
  Star,
  ArrowLeftRight,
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

// Barra lateral por flujo de trabajo (propuesta A, elegida por Byron 2026-10-11):
//   Hoy · Fijados (lo que tú usas todos los días, 1 clic) · Captar → Vender → Operar → Inteligencia → Dirección · Academy (sistema aparte, se cambia con un botón).
// Cada categoría se abre sola donde estás; lo demás está a 2 clics. Se fija con la estrella lo que más usas (se recuerda en este navegador).
// Lo que no aparece aquí vive dentro de otra pantalla: Precios CAMICON en Obras, Reportes en el Panel de Control, y Equipo y accesos y Registro de reuniones en Configuración.
const INICIO: NavItem = { href: '/', label: 'Hoy', icon: LayoutDashboard }
// El **Super Agente** va al pie, pegado al nombre de usuario: se usa mucho, pero no es por donde se empieza el día.
const ATAJO: NavItem = { href: '/super-agente', label: 'Super Agente', icon: Bot, ia: true }

const navSections: NavSection[] = [
  {
    title: 'Captar',
    items: [
      { href: '/prospeccion', label: 'Prospección', icon: Crosshair, ia: true, exclusivo: true },
      { href: '/marketing/contenido', label: 'Contenido', icon: Wand2, ia: true },
      { href: '/marketing/publicidad', label: 'Publicidad', icon: Sparkles, ia: true },
      { href: '/marketing/vectorial', label: 'Diseño vectorial', icon: PenTool },
      { href: '/marketing/landings', label: 'Landings', icon: LayoutTemplate, ia: true },
      { href: '/marketing/anuncios', label: 'Anuncios', icon: Megaphone },
      { href: '/marketing/resultados', label: 'Resultados', icon: LineChart },
    ],
  },
  {
    title: 'Vender',
    items: [
      { href: '/pipeline', label: 'Pipeline', icon: Kanban },
      { href: '/leads', label: 'Leads', icon: Users },
      { href: '/follow-ups', label: 'Seguimientos', icon: Send, ia: true },
      { href: '/citas', label: 'Agenda', icon: CalendarDays },
    ],
  },
  {
    title: 'Operar',
    items: [
      { href: '/properties', label: 'Propiedades', icon: Home },
      { href: '/catalogo-321', label: 'Catálogo 321', icon: Package },
      { href: '/admin-airbnb', label: 'Admin Airbnb', icon: Building2 },
      { href: '/obras', label: 'Obras', icon: HardHat, ia: true },
    ],
  },
  {
    title: 'Inteligencia',
    items: [
      { href: '/mercado/acm', label: 'Estudio ACM', icon: BarChart3, ia: true, sub: 'Mercado' },
      { href: '/mercado/avaluo', label: 'Avalúos', icon: Scale, ia: true, exclusivo: true, sub: 'Mercado' },
      { href: '/mercado/index', label: 'Index 321', icon: TrendingUp, exclusivo: true, sub: 'Mercado' },
      // Debajo del Index a propósito: el cruce vive de los datos del Index y se lee como su continuación natural.
      { href: '/cruce', label: 'Cruce de datos', icon: Combine, exclusivo: true, sub: 'Mercado' },
      { href: '/mercado/simulador', label: 'Simulador', icon: Calculator, sub: 'Mercado' },
      { href: '/mercado/inversion', label: 'Inversión', icon: PiggyBank, sub: 'Mercado' },
      { href: '/noticias', label: 'Noticias', icon: Newspaper, ia: true, sub: 'Mercado' },
      { href: '/glosario', label: 'Glosario y criterios', icon: BookOpen, sub: 'Mercado' },
      { href: '/municipio/predio', label: 'Consulta de predio', icon: Landmark, exclusivo: true, sub: 'Municipio' },
      { href: '/municipio/lotes', label: 'Oportunidades', icon: MapPinned, exclusivo: true, sub: 'Municipio' },
      { href: '/municipio/suelo', label: 'Valor del suelo', icon: Coins, exclusivo: true, sub: 'Municipio' },
      // Factibilidad empieza donde empieza un proyecto: en un lote y en lo que la ordenanza deja construir ahí.
      { href: '/municipio/factibilidad', label: 'Factibilidad', icon: Blocks, exclusivo: true, sub: 'Municipio' },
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
  // Dos sistemas, una barra: se ve uno a la vez y se cambia con el botón de abajo (en Academy se ve Academy; si solo tienes Academy, solo ese).
  const enAcademy = pathname === '/academy' || pathname.startsWith('/academy/')
  const sistemaActual: 'inmo' | 'academy' = !verInmo ? 'academy' : !verAcademy ? 'inmo' : enAcademy ? 'academy' : 'inmo'
  const secciones = navSections.filter((sec) => (sec.sistema === 'academy') === (sistemaActual === 'academy'))
  const seccionActiva = secciones.find((sec) => sec.items.some((i) => enRutaDe(i.href)))?.title
  const hayAmbos = verInmo && verAcademy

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
      <div key={`${prefijo}-${href}`} className="group relative">
        <Link href={href} onClick={onNav}
          className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
            active ? 'bg-white/[0.12] text-white font-medium shadow-[inset_3px_0_0_var(--color-accent)]' : 'text-white/60 hover:text-white hover:bg-white/5'
          }`}>
          <Icon size={18} />
          <span className="flex-1 truncate">{label}</span>
          {exclusivo && <span title="Solo 321: datos y herramientas que nadie más tiene" className="text-[9px] font-semibold tracking-wide rounded px-1 py-0.5 bg-white/15 text-white/80">321</span>}
          {ia && <span className="text-[9px] font-semibold tracking-wide rounded px-1 py-0.5 bg-accent/20 text-accent">iA</span>}
        </Link>
        <button type="button" onClick={() => alternarFijado(href)} aria-pressed={esPin} aria-label={esPin ? `Quitar ${label} de Fijados` : `Fijar ${label}`} title={esPin ? 'Quitar de Fijados' : 'Fijar arriba'}
          className={`absolute top-1/2 -translate-y-1/2 rounded p-1 transition ${esPin ? 'text-amber-300 opacity-100' : 'text-white/40 opacity-0 hover:text-white group-hover:opacity-100 focus-visible:opacity-100'}`}
          style={{ right: ia || exclusivo ? 34 : 6 }}>
          <Star size={13} fill={esPin ? 'currentColor' : 'none'} />
        </button>
      </div>
    )
  }

  return (
    <>
      <div className="p-6 border-b border-white/10 flex items-center justify-between">
        <div>
          <p className="font-display text-2xl leading-none">321</p>
          <p className="text-[11px] uppercase tracking-[0.12em] text-white/45 mt-1.5">{sistemaActual === 'academy' ? 'Academy · AiUDA' : 'Soluciones Inmobiliarias'}</p>
        </div>
        {onNav && (
          <button onClick={onNav} className="p-1">
            <X size={20} />
          </button>
        )}
      </div>
      <nav className="flex-1 p-4 overflow-y-auto sidebar-nav">
        {sistemaActual === 'inmo' && <Link href={INICIO.href} onClick={onNav}
          className={`flex items-center gap-3 px-3 py-2 mb-3 rounded-lg text-sm border transition-colors ${
            estaActivo(INICIO.href)
              ? 'bg-white/[0.12] text-white font-medium border-accent'
              : 'text-white/75 hover:text-white border-white/15 hover:bg-white/5'
          }`}>
          <INICIO.icon size={18} />
          <span className="flex-1 truncate">{INICIO.label}</span>
        </Link>}

        {/* Fijados: lo que más usas, siempre a un clic. Se agrega con la estrella de cualquier pantalla. */}
        {(sistemaActual === 'inmo' || fijados.length > 0) && <div className="mb-3">
          <p className="flex items-center gap-1.5 px-3 mb-1.5 text-[10px] uppercase tracking-wider text-white/30 font-semibold"><Star size={10} fill="currentColor" />Fijados</p>
          {fijados.length === 0 ? <p className="px-3 text-[11px] leading-snug text-white/35">Toca la estrella de una pantalla para dejarla aquí.</p> : <div className="space-y-0.5">{fijados.map((i) => fila(i, 'p'))}</div>}
        </div>}

        {secciones.map((section) => {
          const visibles = visiblesDe(section)
          if (!visibles.length) return null
          const abierta = section.title === seccionActiva || fijadas[section.title] === true
          return (
            <div key={section.title} className="mt-3">
              <button onClick={() => alternarSeccion(section.title)} aria-expanded={abierta}
                className="w-full flex items-center justify-between px-3 mb-1.5 text-[10px] uppercase tracking-wider text-white/30 hover:text-white/60 font-semibold transition-colors">
                <span>{section.title} <span className="font-normal normal-case tracking-normal text-white/25">{visibles.length}</span></span>
                <ChevronDown size={12} className={`transition-transform ${abierta ? '' : '-rotate-90'}`} />
              </button>
              {abierta && (
                <div className="space-y-0.5">
                  {visibles.map((item, k) => (
                    <div key={item.href}>
                      {item.sub && item.sub !== visibles[k - 1]?.sub && <p className="px-3 pb-0.5 pt-2 text-[10px] font-semibold uppercase tracking-wider text-white/25">{item.sub}</p>}
                      {fila(item, 'n')}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </nav>

      <div className="p-4 border-t border-white/10">
        {hayAmbos && <Link href={sistemaActual === 'academy' ? '/' : '/academy'} onClick={onNav}
          className="flex items-center gap-3 px-3 py-2 mb-2 rounded-lg text-sm border border-white/15 text-white/75 hover:text-white hover:bg-white/5 transition-colors">
          <ArrowLeftRight size={16} />
          <span className="flex-1 truncate">{sistemaActual === 'academy' ? 'Volver a 321 INMO' : 'Ir a Academy (AiUDA)'}</span>
        </Link>}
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
