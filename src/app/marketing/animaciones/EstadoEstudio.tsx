'use client'

// Estado de la cadena que arma los reels: tu PC (Claude Code con plan Max) → Claude por API → OpenAI Codex → motor clásico.
import { useEffect, useState } from 'react'
import Ayuda from '@/components/Ayuda'
import { acaFetch } from '@/lib/academy/cliente'

interface Estado { local: { vivo: boolean; desde: string | null; equipo?: string; estado?: string; claude?: boolean }; llaves: { anthropic: boolean; openai: boolean; google: boolean; github: boolean } }

export function EstadoEstudio() {
  const [e, setE] = useState<Estado | null>(null)
  useEffect(() => {
    const leer = () => acaFetch<{ estado: Estado }>('/api/marketing/estudio').then((r) => setE(r.estado)).catch(() => undefined)
    leer()
    const t = setInterval(leer, 30000)
    return () => clearInterval(t)
  }, [])
  const [pedido, setPedido] = useState<'' | 'enviando' | 'pedido' | 'error'>('')
  const reiniciar = () => {
    setPedido('enviando')
    acaFetch('/api/marketing/estudio', { body: { accion: 'reiniciar' } }).then(() => setPedido('pedido')).catch(() => setPedido('error'))
  }
  if (!e) return null
  const punto = (ok: boolean) => <span className={`inline-block h-2 w-2 rounded-full ${ok ? 'bg-emerald-500' : 'bg-gray-300'}`} />
  const sale = e.local.vivo ? 'tu PC (plan Max, sin costo de Claude)' : e.llaves.anthropic ? 'la nube con Claude por API (cobra según uso, con tope)' : e.llaves.openai ? 'la nube con OpenAI Codex' : 'el motor clásico'
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-border bg-white px-3 py-2 text-[11px] text-text-muted">
      <span className="font-medium text-text">Estudio <Ayuda termino="estado_estudio" /></span>
      <span className="inline-flex items-center gap-1">{punto(e.local.vivo)} Tu PC {e.local.vivo ? (e.local.estado === 'trabajando' ? 'trabajando (armando un reel)' : e.local.estado === 'creando estilo' ? 'trabajando (creando un estilo)' : 'lista') : 'apagada'}</span>
      <span className="inline-flex items-center gap-1">{punto(e.llaves.anthropic)} Claude por API</span>
      <span className="inline-flex items-center gap-1">{punto(e.llaves.openai)} OpenAI</span>
      <span className="inline-flex items-center gap-1">{punto(e.llaves.google)} Voz de Google</span>
      <span className="inline-flex items-center gap-1">{punto(e.llaves.github)} Arranque inmediato en la nube</span>
      {e.local.vivo && (
        <button type="button" onClick={reiniciar} disabled={pedido === 'enviando' || pedido === 'pedido'} className="rounded border border-border px-2 py-0.5 hover:border-accent hover:text-text disabled:opacity-60">
          {pedido === 'pedido' ? 'Reinicio pedido: se hace al terminar lo que está armando' : pedido === 'error' ? 'No se pudo pedir el reinicio' : 'Reiniciar y actualizar'}
        </button>
      )}
      <span className="ml-auto">El próximo reel sale por <b className="text-text">{sale}</b>.</span>
    </div>
  )
}
