'use client'

import Link from 'next/link'
import Logo321 from '@/components/Logo321'
import TemaToggle from '@/components/TemaToggle'
import MarcaInmo from '@/components/MarcaInmo'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useState, useEffect } from 'react'
import { useAuth } from '@/lib/auth-context'
import { PenTool, PiggyBank, UserRound, Handshake,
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
  Film,
  Scissors,
  Flame,
  GalleryHorizontalEnd,
  Radar,
  KeyRound,
  MessagesSquare,
  Globe2,
  Tags,
  CreditCard,
  Lock,
} from 'lucide-react'
import { moduloDeRuta, puedeUsarRuta } from '@/lib/suscripciones/reglas'

/* ── Navigation grouped by logical sections ── */

interface NavItem {
  href: string
  label: string
  icon: typeof LayoutDashboard
  soloAdmin?: boolean
  /** Solo el superadmin (p. ej. la página personal del fundador). */
  soloSuperadmin?: boolean
  /** Marca las secciones donde trabaja la inteligencia artificial. */
  ia?: boolean
  /** Marca lo que solo tiene 321: datos y herramientas que nadie más puede replicar. */
  exclusivo?: boolean
  /** Subtítulo dentro de la categoría (Inteligencia agrupa Mercado y Municipio). */
  sub?: string
  /** Un grupo que se despliega (Reels: motion graphics y Higgsfield). Su enlace abre la primera opción; las hijas llevan cada una a su pantalla. */
  hijos?: NavItem[]
  /** Solo Academy: roles que lo ven (el superadmin siempre). Sin esta lista lo ven todos los de Academy. */
  rolesAcademy?: ('admin' | 'asesor' | 'facilitador')[]
}

interface NavSection {
  title: string
  items: NavItem[]
  /** Academy es un sistema aparte: solo lo ven quienes tienen acceso a él. */
  sistema?: 'academy'
}

// Barra lateral agrupada (Ventas · Mercado · Municipio · Operación · Marketing · Dirección · Academy).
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
      { href: '/leads/aliados', label: 'Aliados', icon: Handshake, soloAdmin: true },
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
      { href: '/precios', label: 'Lista de precios', icon: Tags },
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
      { href: '/marketing/animaciones', label: 'Reels', icon: Clapperboard, ia: true, hijos: [
        { href: '/marketing/animaciones', label: 'Motion graphics', icon: Clapperboard, ia: true },
        { href: '/marketing/higgsfield', label: 'Higgsfield', icon: Film, ia: true },
      ] },
      { href: '/marketing/clipping', label: 'Clipping', icon: Scissors, ia: true },
      { href: '/marketing/yapping', label: 'Yapping', icon: Mic, ia: true },
      { href: '/marketing/viralidad', label: 'Viralidad', icon: Flame, ia: true },
      { href: '/marketing/carruseles', label: 'Carruseles', icon: GalleryHorizontalEnd, ia: true },
      { href: '/marketing/landings', label: 'Landings', icon: LayoutTemplate, ia: true },
      { href: '/marketing/radar', label: 'Radar de referentes', icon: Radar },
      { href: '/marketing/recursos', label: 'ADN de Marca', icon: KeyRound },
      { href: '/marketing/respuestas', label: 'Respuestas en redes', icon: MessagesSquare, ia: true },
      { href: '/marketing/sitio-web', label: 'Sitio web', icon: Globe2, soloAdmin: true },
      { href: '/marketing/mi-pagina', label: 'Mi página', icon: UserRound, soloSuperadmin: true },
      { href: '/marketing/resultados', label: 'Resultados', icon: LineChart },
    ],
  },
  {
    title: 'Dirección',
    items: [
      { href: '/direccion/decisiones', label: 'Decisiones', icon: ListChecks, soloAdmin: true },
      { href: '/panel', label: 'Panel de Control', icon: Gauge, soloAdmin: true },
      { href: '/reportes', label: 'Reportes', icon: PieChart },
      { href: '/documentos', label: 'Documentos', icon: FileText, ia: true },
      { href: '/settings', label: 'Configuración', icon: Settings },
    ],
  },
  {
    title: 'SaaS inmo',
    items: [
      { href: '/saas-inmo?vista=resumen', label: 'Resumen', icon: PieChart, soloSuperadmin: true },
      { href: '/saas-inmo?vista=suscriptores', label: 'Suscriptores', icon: UsersRound, soloSuperadmin: true },
      { href: '/saas-inmo?vista=planes', label: 'Planes y precios', icon: CreditCard, soloSuperadmin: true },
      { href: '/sistema', label: 'Página de venta', icon: Globe2, soloSuperadmin: true },
      { href: '/demo', label: 'Demo público', icon: Presentation, soloSuperadmin: true },
      { href: '/registro', label: 'Registro', icon: UserRound, soloSuperadmin: true },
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
  const [gruposAbiertos, setGruposAbiertos] = useState<Record<string, boolean>>({})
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
  // Academy es de la plataforma: una empresa suscrita (con plan) nunca la ve.
  const verAcademy = agent?.role === 'superadmin' || (!agent?.modulos && !!agent?.acceso_academy) || !!agent?.modulos   // las empresas cliente la ven bloqueada: así saben que existe (plan Empresas)
  const rolAcademy = agent?.role === 'superadmin' ? 'admin' : (agent?.academy_rol || 'asesor')
  const visiblesDe = (section: NavSection) => section.items.filter((i) => (!i.soloAdmin || isAdmin) && (!i.soloSuperadmin || agent?.role === 'superadmin') && (!i.rolesAcademy || !!agent?.modulos || i.rolesAcademy.includes(rolAcademy)) && (moduloDeRuta(i.href.split('?')[0]) !== 'plataforma' || agent?.role === 'superadmin' || !agent?.modulos || i.href.startsWith('/academy')))
  // Cada quien ve los sistemas a los que tiene acceso, todos en la misma barra (Academy al final, como siempre).
  const secciones = navSections.filter((sec) => (sec.sistema === 'academy' ? verAcademy : verInmo))
  const seccionActiva = secciones.find((sec) => sec.items.some((i) => enRutaDe(i.href) || (i.hijos || []).some((h) => enRutaDe(h.href))))?.title

  const handleLogout = async () => {
    await logout()
    router.push('/login')
  }

  const fila = ({ href, label, icon: Icon, ia, exclusivo, hijos }: NavItem, prefijo: string): React.ReactNode => {
    if (hijos?.length) {
      const hijoActivo = hijos.some((h) => estaActivo(h.href))
      const abierto = gruposAbiertos[href] ?? hijoActivo
      return (
        <div key={`${prefijo}-g-${href}`} className="relative">
          <button type="button" onClick={() => setGruposAbiertos((g) => ({ ...g, [href]: !abierto }))} aria-expanded={abierto}
            className={`flex w-full items-center gap-2.5 px-3 py-1.5 rounded-lg text-[13px] transition-colors ${hijoActivo ? 'text-white font-medium' : 'text-white/60 hover:text-white hover:bg-white/5'}`}>
            <Icon size={16} /><span className="flex-1 truncate text-left">{label}</span>
            {ia && <span className="text-[9px] font-semibold tracking-wide rounded px-1 py-0.5 bg-accent/20 text-accent">iA</span>}
            <ChevronDown size={13} className={`transition-transform ${abierto ? 'rotate-180' : ''}`} />
          </button>
          {abierto && <div className="ml-5 border-l border-white/10 pl-1">{hijos.map((h) => fila(h, `${prefijo}-h`))}</div>}
        </div>
      )
    }
    const active = estaActivo(href)
    // Módulo que el plan no incluye: se ve (para que sepan qué hay) pero lleva a mejorar el plan.
    const cerrado = !!agent?.modulos && agent.role !== 'superadmin' && !puedeUsarRuta(agent.modulos, href.split('?')[0])
    if (cerrado) return (
      <div key={`${prefijo}-${href}`} className="relative">
        <Link href={href} onClick={onNav} title="Este módulo no está en tu plan: puedes explorarlo en modo demo." className={`flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[13px] transition-colors ${active ? 'bg-white/[0.08] text-white/80' : 'text-white/45 hover:text-white/75 hover:bg-white/5'}`}>
          <Icon size={16} /><span className="flex-1 truncate">{label}</span><Lock size={12} />
        </Link>
      </div>
    )
    return (
      <div key={`${prefijo}-${href}`} className="relative">
        <Link href={href} onClick={onNav}
          className={`flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[13px] transition-colors ${
            active ? 'bg-white/[0.12] text-white font-medium shadow-[inset_3px_0_0_var(--color-accent)]' : 'text-white/60 hover:text-white hover:bg-white/5'
          }`}>
          <Icon size={16} />
          <span className="flex-1 truncate">{label}</span>
          {exclusivo && !agent?.modulos && <span title="Solo 321: datos y herramientas que nadie más tiene" className="text-[9px] font-semibold tracking-wide rounded px-1 py-0.5 bg-white/15 text-white/80">321</span>}
          {ia && <span className="text-[9px] font-semibold tracking-wide rounded px-1 py-0.5 bg-accent/20 text-accent">iA</span>}
        </Link>
      </div>
    )
  }

  return (
    <>
      <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
        {agent?.modulos ? <MarcaInmo sobreOscuro /> : (
        <div className="flex items-center gap-3">
          <Logo321 variante="emblema-oscuro" alto={40} texto={null} />
          {/* Mismo alto que el emblema (40 px): «321» arriba, alineado con su borde superior; el nombre abajo, alineado con el inferior. */}
          <div className="flex h-10 flex-col justify-between py-[3px]">
            <p className="font-display text-[26px] leading-[0.8] tracking-tight">321</p>
            <p className="text-[9px] uppercase leading-none tracking-[0.14em] text-white/50">Soluciones Inmobiliarias</p>
          </div>
        </div>
        )}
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

        {secciones.map((section) => {
          const visibles = visiblesDe(section)
          if (!visibles.length) return null
          const abierta = section.title === seccionActiva || fijadas[section.title] === true
          return (
            <div key={section.title} className="mt-2">
              <button onClick={() => alternarSeccion(section.title)} aria-expanded={abierta}
                className="w-full flex items-center justify-between px-3 mb-1 text-[10px] uppercase tracking-wider text-white/30 hover:text-white/60 font-semibold transition-colors">
                <span>{section.title === 'Dirección' && agent?.modulos && agent.role !== 'superadmin' ? 'Mi empresa' : section.title}</span>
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
          {!!agent?.modulos && agent.role !== 'superadmin' && !puedeUsarRuta(agent.modulos, ATAJO.href) ? <Lock size={12} className="text-white/40" /> : <span className="text-[9px] font-semibold tracking-wide rounded px-1 py-0.5 bg-accent/20 text-accent">iA</span>}
        </Link>}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-sm font-bold">
            {agent?.nombre?.charAt(0).toUpperCase() || '?'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{agent?.nombre || 'Usuario'}</p>
            <p className="text-xs text-white/40">{ROLE_LABELS[agent?.role || 'agent']}</p>
          </div>
          <TemaToggle className="!h-8 !w-8 !border-white/15 !bg-transparent !text-white/60 hover:!text-white" />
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
  const { agent } = useAuth()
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
        <span className="ml-3">{agent?.modulos ? <MarcaInmo subtitulo={false} sobreOscuro /> : <p className="font-display text-xl">321</p>}</span>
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
