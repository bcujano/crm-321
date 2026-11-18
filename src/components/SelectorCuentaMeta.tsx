'use client'

// Cuenta publicitaria de Meta en la que se trabaja (Byron, 2026-11-02: «poder lanzar campañas a cualquier cuenta que tenga acceso»).
// Un solo selector arriba de Publicidad manda sobre todas sus pestañas: el Administrador lee esa cuenta y lo que se crea
// (con IA o a mano) se crea ahí, con la página, el Instagram y el píxel elegidos. La elección se recuerda en este navegador.
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AlertTriangle, Loader2 } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { fetchActivosCuentaMeta, fetchCuentasMeta } from '@/lib/api'
import type { ActivosCuenta, CuentaMeta } from '@/lib/meta-cuentas'

type Eleccion = { cuenta: string; pagina_id: string; instagram_id: string; pixel_id: string }
type Contexto = {
  cuentas: CuentaMeta[]
  activos: ActivosCuenta | null
  eleccion: Eleccion
  elegir: (cambio: Partial<Eleccion>) => void
  actual: CuentaMeta | null
  cargando: boolean
  error: string | null
}

const VACIA: Eleccion = { cuenta: '', pagina_id: '', instagram_id: '', pixel_id: '' }
const CLAVE = 'publicidad.cuenta-meta'
const Ctx = createContext<Contexto | null>(null)

/** Lo que va en cada creación de campaña: cuenta, página, Instagram y píxel elegidos (vacío = los predeterminados del servidor). */
export function useCuentaMeta() {
  const c = useContext(Ctx)
  const eleccion = c?.eleccion || VACIA
  return {
    cuenta: eleccion.cuenta || undefined,
    actual: c?.actual || null,
    destino: Object.fromEntries(Object.entries(eleccion).filter(([, v]) => v)) as Partial<Eleccion>,
    nombreDe: (id?: string | null) => (id && c?.cuentas.find((x) => x.id === id)?.nombre) || null,
  }
}

const leer = (): Partial<Eleccion> => { try { return JSON.parse(localStorage.getItem(CLAVE) || '{}') } catch { return {} } }

export function CuentaMetaProvider({ children }: { children: ReactNode }) {
  const [cuentas, setCuentas] = useState<CuentaMeta[]>([])
  const [activos, setActivos] = useState<ActivosCuenta | null>(null)
  const [eleccion, setEleccion] = useState<Eleccion>(VACIA)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchCuentasMeta().then(({ cuentas }) => {
      setCuentas(cuentas)
      const guardada = leer()
      const cuenta = cuentas.find((c) => c.id === guardada.cuenta) ? guardada.cuenta! : cuentas[0]?.id || ''
      setEleccion({ ...VACIA, ...(guardada.cuenta === cuenta ? guardada : {}), cuenta })
    }).catch((e) => setError(e.message)).finally(() => setCargando(false))
  }, [])

  // Al cambiar de cuenta: sus páginas, Instagram y píxeles; lo elegido que no exista en la cuenta nueva se reemplaza por lo primero que sí.
  useEffect(() => {
    if (!eleccion.cuenta) return
    let vigente = true
    setActivos(null)
    fetchActivosCuentaMeta(eleccion.cuenta).then((a) => {
      if (!vigente) return
      setActivos(a)
      setEleccion((e) => {
        const pagina = a.paginas.find((p) => p.id === e.pagina_id) || a.paginas[0]
        const ig = a.instagram.find((i) => i.id === e.instagram_id) || pagina?.instagram || a.instagram[0]
        const px = a.pixeles.find((p) => p.id === e.pixel_id) || a.pixeles[0]
        return { ...e, pagina_id: pagina?.id || '', instagram_id: ig?.id || '', pixel_id: px?.id || '' }
      })
    }).catch((e) => vigente && setError(e.message))
    return () => { vigente = false }
  }, [eleccion.cuenta])

  useEffect(() => { if (eleccion.cuenta) try { localStorage.setItem(CLAVE, JSON.stringify(eleccion)) } catch { /* sin almacenamiento */ } }, [eleccion])

  const valor = useMemo<Contexto>(() => ({
    cuentas, activos, eleccion, cargando, error,
    actual: cuentas.find((c) => c.id === eleccion.cuenta) || null,
    elegir: (cambio) => setEleccion((e) => {
      if (cambio.cuenta && cambio.cuenta !== e.cuenta) return { ...VACIA, cuenta: cambio.cuenta }
      // Cambiar de página trae su Instagram ligado.
      if (cambio.pagina_id && cambio.pagina_id !== e.pagina_id && !cambio.instagram_id) {
        const ig = activos?.paginas.find((p) => p.id === cambio.pagina_id)?.instagram
        if (ig) return { ...e, ...cambio, instagram_id: ig.id }
      }
      return { ...e, ...cambio }
    }),
  }), [cuentas, activos, eleccion, cargando, error])

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}

export function SelectorCuentaMeta() {
  const c = useContext(Ctx)
  if (!c) return null
  const { cuentas, activos, eleccion, elegir, actual, cargando, error } = c
  const sel = 'w-full rounded-lg border border-border bg-white px-2.5 py-2 text-sm disabled:opacity-50'
  const etiqueta = 'block text-[11px] font-medium uppercase tracking-wide text-text-muted mb-1'

  if (cargando) return <div className="rounded-xl border border-border bg-white p-4 text-sm text-text-muted flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Buscando tus cuentas publicitarias…</div>
  if (error && !cuentas.length) return <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">No pude leer las cuentas publicitarias: {error}</div>

  return (
    <div className="rounded-xl border border-border bg-white p-4 space-y-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block">
          <span className={etiqueta}>Cuenta publicitaria <Ayuda termino="cuenta_publicitaria" /></span>
          <select className={sel} value={eleccion.cuenta} onChange={(e) => elegir({ cuenta: e.target.value })}>
            {cuentas.map((x) => (
              <option key={x.id} value={x.id}>
                {x.nombre}{x.predeterminada ? ' (predeterminada)' : ''}{x.puede_publicar ? '' : ` · ${x.estado.toLowerCase()}`}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={etiqueta}>Página de Facebook</span>
          <select className={sel} value={eleccion.pagina_id} disabled={!activos?.paginas.length} onChange={(e) => elegir({ pagina_id: e.target.value })}>
            {!activos ? <option>Cargando…</option> : !activos.paginas.length ? <option value="">Esta cuenta no puede pautar ninguna página</option>
              : activos.paginas.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </label>
        <label className="block">
          <span className={etiqueta}>Instagram</span>
          <select className={sel} value={eleccion.instagram_id} disabled={!activos?.instagram.length} onChange={(e) => elegir({ instagram_id: e.target.value })}>
            {!activos ? <option>Cargando…</option> : !activos.instagram.length ? <option value="">Sin Instagram en esta cuenta</option>
              : activos.instagram.map((i) => <option key={i.id} value={i.id}>@{i.usuario}</option>)}
          </select>
        </label>
        <label className="block">
          <span className={etiqueta}>Píxel <Ayuda termino="pixel_meta" lado="izquierda" /></span>
          <select className={sel} value={eleccion.pixel_id} disabled={!activos?.pixeles.length} onChange={(e) => elegir({ pixel_id: e.target.value })}>
            {!activos ? <option>Cargando…</option> : !activos.pixeles.length ? <option value="">Sin píxel en esta cuenta</option>
              : activos.pixeles.map((p) => <option key={p.id} value={p.id}>{p.nombre}{p.ultimo_disparo ? '' : ' · nunca midió'}</option>)}
          </select>
        </label>
      </div>
      {actual && !actual.puede_publicar && (
        <p className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          «{actual.nombre}» está {actual.estado.toLowerCase()}: puedes ver lo que tiene, pero Meta no entregará anuncios nuevos hasta que se regularice el pago en el Administrador de anuncios.
        </p>
      )}
      {activos && eleccion.pagina_id && eleccion.instagram_id && activos.paginas.find((p) => p.id === eleccion.pagina_id)?.instagram?.id !== eleccion.instagram_id && (
        <p className="text-xs text-text-muted">Ojo: ese Instagram no es el que está ligado a la página elegida. Meta lo acepta solo si la página tiene permiso sobre esa cuenta de Instagram.</p>
      )}
    </div>
  )
}
