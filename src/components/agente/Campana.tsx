'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Bell, Mail, Phone } from 'lucide-react'
import { accionNotificaciones, fetchNotificaciones } from '@/lib/api'

const PUNTO: Record<string, string> = { info: 'bg-slate-300', importante: 'bg-amber-500', critica: 'bg-accent' }

function hace(fecha: string) {
  const min = Math.round((Date.now() - new Date(fecha).getTime()) / 60000)
  if (min < 60) return `hace ${Math.max(min, 1)} min`
  if (min < 1440) return `hace ${Math.round(min / 60)} h`
  return new Date(fecha).toLocaleDateString('es-EC', { day: 'numeric', month: 'short' })
}

export function Campana() {
  const [lista, setLista] = useState<any[]>([])
  const [sinLeer, setSinLeer] = useState(0)
  const [abierta, setAbierta] = useState(false)
  const caja = useRef<HTMLDivElement>(null)

  const cargar = useCallback(() => {
    fetchNotificaciones().then((r) => { setLista(r.notificaciones || []); setSinLeer(r.sin_leer || 0) }).catch(() => {})
  }, [])
  useEffect(() => { cargar(); const t = setInterval(cargar, 60000); return () => clearInterval(t) }, [cargar])
  useEffect(() => {
    const fuera = (e: MouseEvent) => { if (caja.current && !caja.current.contains(e.target as Node)) setAbierta(false) }
    document.addEventListener('mousedown', fuera)
    return () => document.removeEventListener('mousedown', fuera)
  }, [])

  async function leerTodas() {
    await accionNotificaciones({ todas: true }).catch(() => {})
    setSinLeer(0); setLista((l) => l.map((n) => ({ ...n, leida: true })))
  }

  return (
    <div ref={caja} className="relative shrink-0">
      <button type="button" onClick={() => setAbierta((a) => !a)} aria-label="Notificaciones"
        className="relative h-11 w-11 flex items-center justify-center rounded-xl border border-border bg-white shadow-[var(--shadow-card)] text-text-muted hover:text-text transition">
        <Bell size={16} />
        {sinLeer > 0 && <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-accent ring-2 ring-white" />}
      </button>
      {abierta && (
        <div className="absolute right-0 top-12 z-30 w-[360px] max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-white shadow-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <p className="text-sm font-semibold">Notificaciones</p>
            {sinLeer > 0 && <button onClick={leerTodas} className="text-xs text-text-muted hover:text-accent">Marcar todo como leído</button>}
          </div>
          <div className="max-h-[420px] overflow-y-auto divide-y divide-border">
            {lista.length === 0 && <p className="px-4 py-8 text-center text-sm text-text-muted">Todo en orden. Aquí aparecen los avisos de tus gerentes IA.</p>}
            {lista.map((n) => {
              const cuerpo = (
                <div className={`flex gap-3 px-4 py-3 ${n.leida ? '' : 'bg-surface-alt/60'}`}>
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${PUNTO[n.nivel] || PUNTO.info}`} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium leading-snug">{n.titulo}</p>
                    {n.detalle && <p className="text-xs text-text-muted mt-0.5 line-clamp-2 whitespace-pre-line">{n.detalle}</p>}
                    <p className="text-[11px] text-text-muted mt-1 flex items-center gap-1.5">
                      {n.canal === 'llamada' && <Phone size={11} />}{n.canal === 'whatsapp' && <Mail size={11} />}
                      {hace(n.created_at)}{n.entrega === 'fallida' ? ' · no se pudo entregar' : ''}
                    </p>
                  </div>
                </div>
              )
              return n.enlace
                ? <Link key={n.id} href={n.enlace} onClick={() => setAbierta(false)} className="block hover:bg-surface-alt">{cuerpo}</Link>
                : <div key={n.id}>{cuerpo}</div>
            })}
          </div>
          <Link href="/registro-reuniones" onClick={() => setAbierta(false)}
            className="block px-4 py-2.5 text-center text-xs font-medium text-text-muted hover:text-accent border-t border-border">
            Ver registro de reuniones
          </Link>
        </div>
      )}
    </div>
  )
}
