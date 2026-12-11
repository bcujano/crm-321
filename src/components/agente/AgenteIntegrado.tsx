'use client'

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { Plus, Sparkles, X } from 'lucide-react'
import { departamentoDe, GERENTES, MODULO_DE_GERENTE, type Departamento } from '@/lib/agente/gerentes'
import { useAuth } from '@/lib/auth-context'
import { ChatAgente } from './ChatAgente'
import { Campana } from './Campana'

// Gerente IA integrado en la estructura del CRM (sin burbujas flotantes):
// una barra de pregunta arriba del contenido y un panel acoplado a la derecha que desplaza el contenido.
type Estado = { abierto: boolean; abrir: (pregunta?: string) => void; cerrar: () => void }
const Ctx = createContext<Estado>({ abierto: false, abrir: () => {}, cerrar: () => {} })
export const useAgente = () => useContext(Ctx)

function useDepartamento(): Departamento {
  const ruta = usePathname()
  const { agent } = useAuth()
  const [dep, setDep] = useState<Departamento>(departamentoDe(ruta))
  useEffect(() => { setDep(departamentoDe(ruta + window.location.search)) }, [ruta])
  // Si el gerente de esta pantalla no está en el plan de la empresa, atiende el Gerente de Ventas (lo tienen todos los planes).
  return agent?.modulos && agent.role !== 'superadmin' && !agent.modulos.includes(MODULO_DE_GERENTE[dep]) ? 'ventas' : dep
}

export function AgenteProvider({ children }: { children: ReactNode }) {
  const ruta = usePathname()
  const dep = useDepartamento()
  const [abierto, setAbierto] = useState(false)
  const [pregunta, setPregunta] = useState<{ texto: string; id: number } | null>(null)
  const [reinicio, setReinicio] = useState(0)
  const [conversaciones, setConversaciones] = useState<Partial<Record<Departamento, string>>>({})
  const oculto = ruta.startsWith('/super-agente')

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAbierto(false); setPregunta(null) } }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])

  const g = GERENTES[dep]
  const valor: Estado = {
    abierto: abierto && !oculto,
    abrir: (p) => { setAbierto(true); if (p) setPregunta({ texto: p, id: Date.now() }) },
    cerrar: () => { setAbierto(false); setPregunta(null) },
  }

  return (
    <Ctx.Provider value={valor}>
      <div className={`transition-[margin] duration-300 ${valor.abierto ? 'lg:mr-[420px]' : ''}`}>{children}</div>
      {valor.abierto && (
        <aside className="fixed inset-0 lg:inset-auto lg:right-0 lg:top-0 lg:h-screen lg:w-[420px] z-40 bg-white lg:border-l border-border flex flex-col shadow-[-8px_0_24px_-12px_rgba(16,24,40,0.12)]">
          <div className="flex items-center gap-3 px-5 h-16 border-b border-border shrink-0">
            <div className="h-8 w-8 rounded-full bg-accent/10 text-accent flex items-center justify-center"><Sparkles size={15} /></div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold truncate">{g.cargo}</p>
              <p className="text-[11px] text-text-muted">Con los datos del CRM en tiempo real</p>
            </div>
            <button onClick={() => { setConversaciones((c) => ({ ...c, [dep]: undefined })); setReinicio((n) => n + 1) }} title="Nueva conversación"
              className="rounded-lg p-2 text-text-muted hover:bg-surface-alt hover:text-text"><Plus size={16} /></button>
            <button onClick={() => { setAbierto(false); setPregunta(null) }} title="Cerrar (Esc)"
              className="rounded-lg p-2 text-text-muted hover:bg-surface-alt hover:text-text"><X size={16} /></button>
          </div>
          <div className="flex-1 min-h-0">
            <ChatAgente key={`${dep}-${reinicio}`} compacto
              conversacionId={conversaciones[dep] || null}
              onConversacion={(id) => setConversaciones((c) => ({ ...c, [dep]: id }))}
              pantalla={ruta} departamento={dep} sugerencias={g.sugerencias}
              preguntaInicial={pregunta} />
          </div>
        </aside>
      )}
    </Ctx.Provider>
  )
}

/** Barra de pregunta fija arriba del contenido de cada pantalla. */
export function BarraAgente() {
  const ruta = usePathname()
  const dep = useDepartamento()
  const { abrir, abierto } = useAgente()
  const [texto, setTexto] = useState('')
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.current?.focus() }
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])

  if (ruta.startsWith('/super-agente')) return null
  const g = GERENTES[dep]
  return (
    <div className="mb-6 flex items-center gap-2">
    <form onSubmit={(e) => { e.preventDefault(); if (texto.trim()) { abrir(texto.trim()); setTexto('') } else abrir() }}
      className="flex-1 min-w-0 flex items-center gap-3 rounded-xl border border-border bg-white px-4 h-11 shadow-[var(--shadow-card)] focus-within:border-accent/40 focus-within:ring-2 focus-within:ring-accent/10 transition">
      <Sparkles size={15} className="text-accent shrink-0" />
      <input ref={input} value={texto} onChange={(e) => setTexto(e.target.value)} onFocus={() => {}}
        placeholder={`Pregúntale al ${g.cargo.replace(' IA', '').replace(/\s*\(.*\)/, '')}…`}
        className="flex-1 bg-transparent text-sm outline-none placeholder:text-text-muted/80 min-w-0" />
      {!abierto && (
        <button type="button" onClick={() => abrir()} className="hidden sm:inline text-xs text-text-muted hover:text-accent whitespace-nowrap">
          Abrir conversación
        </button>
      )}
      <kbd className="hidden md:inline text-[10px] text-text-muted border border-border rounded px-1.5 py-0.5">Ctrl K</kbd>
    </form>
    <Campana />
    </div>
  )
}
