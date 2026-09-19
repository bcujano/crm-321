'use client'

import { useCallback, useEffect, useState } from 'react'
import { MessageSquare, Plus, Sparkles } from 'lucide-react'
import { fetchAgente } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { GERENTES } from '@/lib/agente/gerentes'
import { ChatAgente } from '@/components/agente/ChatAgente'
import { saludo } from '@/components/ui'

type Conv = { id: string; titulo: string | null; departamento: string; updated_at: string }

export default function SuperAgentePage() {
  const { agent } = useAuth()
  const [convs, setConvs] = useState<Conv[]>([])
  const [actual, setActual] = useState<string | null>(null)
  const [reinicio, setReinicio] = useState(0)

  const cargar = useCallback(() => { fetchAgente().then((r) => setConvs(r.conversaciones || [])).catch(() => {}) }, [])
  useEffect(() => { cargar() }, [cargar])

  const nueva = () => { setActual(null); setReinicio((n) => n + 1) }
  const g = GERENTES.general

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <p className="eyebrow mb-2 flex items-center gap-1.5"><Sparkles size={13} className="text-accent" /> Inteligencia</p>
        <h1 className="font-display text-3xl sm:text-[2.1rem] leading-tight">Super Agente</h1>
        <p className="text-sm text-text-muted mt-1.5">
          {saludo(agent?.nombre)}. Soy tu Gerente General IA: conozco toda la empresa con los datos del CRM en tiempo real.
        </p>
      </div>

      <div className="grid lg:grid-cols-[260px_1fr] gap-4 h-[calc(100vh-220px)] min-h-[520px]">
        <div className="bg-white rounded-xl border border-border flex flex-col min-h-0">
          <div className="p-3 border-b border-border">
            <button onClick={nueva}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-primary text-white px-3 py-2 text-sm font-medium hover:opacity-90">
              <Plus size={15} /> Nueva conversación
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
            {convs.length === 0 && <p className="text-xs text-text-muted px-2 py-4">Tus conversaciones con los gerentes aparecen aquí.</p>}
            {convs.map((c) => (
              <button key={c.id} onClick={() => { setActual(c.id); setReinicio((n) => n + 1) }}
                className={`w-full text-left rounded-lg px-3 py-2 transition ${actual === c.id ? 'bg-surface-alt' : 'hover:bg-surface-alt/70'}`}>
                <p className="text-sm truncate flex items-center gap-2"><MessageSquare size={13} className="text-text-muted shrink-0" /> {c.titulo || 'Conversación'}</p>
                <p className="text-[11px] text-text-muted pl-5">
                  {(GERENTES as any)[c.departamento]?.cargo.replace(' IA', '').replace(/\s*\(.*\)/, '') || 'General'} · {new Date(c.updated_at).toLocaleDateString('es-EC', { day: 'numeric', month: 'short' })}
                </p>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-border min-h-0 overflow-hidden">
          <ChatAgente key={reinicio} conversacionId={actual} pantalla="/super-agente" departamento="general"
            sugerencias={g.sugerencias} onConversacion={(id) => { setActual(id); cargar() }} />
        </div>
      </div>
    </div>
  )
}
