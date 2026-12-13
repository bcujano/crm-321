'use client'

// Dos ángulos de venta juntos: (1) «el CRM es solo UNA herramienta de todo un sistema de gestión» (cuenta real sobre el catálogo de ítems) y
// (2) «tus gerentes de IA te reportan por WhatsApp en segundos» (mensajes de EJEMPLO, rotulados). Nada de cifras inventadas.
import { useEffect, useState } from 'react'
import { AREAS, ITEMS } from '@/lib/suscripciones/catalogo-items'

const VISIBLES = ITEMS.filter((i) => i.rec !== 'NINGUNO')
const AREA_COLOR = ['#ff8a45', '#ff6a1a', '#fbbf24', '#34d399', '#f472b6', '#a78bfa', '#2dd4bf', '#ea580c', '#60a5fa', '#ffab72']

const MENSAJES = [
  ['Gerente de Ventas', 'Buenos días. Hoy tienes 3 leads calientes sin respuesta y una cotización que vence mañana. ¿Llamo a la Familia Torres primero?'],
  ['Gerente de Obras', 'Alerta: la obra Los Pinos va 6 días atrasada en mampostería. Propongo mover el pago del contratista. ¿Lo reviso contigo?'],
  ['Gerente de Publicidad', 'El anuncio de terrenos en Tumbaco bajó su costo por lead esta semana. Sugiero subirle el presupuesto un 20 %.'],
  ['Super Agente', 'Resumen de las 8:00: 5 visitas hoy, 2 avalúos por entregar y 1 pago por confirmar. Lo más urgente: la cotización de Grupo Andes.'],
] as const

export default function SistemaCompleto() {
  const [k, setK] = useState(0)
  useEffect(() => { const t = window.setInterval(() => setK((x) => (x + 1) % MENSAJES.length), 4200); return () => window.clearInterval(t) }, [])
  const porArea = AREAS.map((a) => [a, VISIBLES.filter((i) => i.area === a).length] as const).filter(([, n]) => n > 0)
  return (
    <div className="grid items-stretch gap-5 lg:grid-cols-5">
      {/* El CRM es una sola herramienta */}
      <div data-rev className="relative overflow-hidden rounded-[2rem] border border-border bg-surface p-6 sm:p-8 lg:col-span-3">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-orange-500/20 blur-3xl" />
        <p className="relative text-xs font-semibold uppercase tracking-[0.2em] text-accent">No es solo un CRM</p>
        <h3 className="relative mt-3 font-display text-3xl leading-tight text-text sm:text-5xl">El CRM es <em className="italic text-accent">1</em> de las <span className="text-accent">{VISIBLES.length}</span> herramientas de tu sistema de gestión</h3>
        <p className="relative mt-3 text-sm text-text-muted sm:text-base">Ventas es solo el comienzo: también administra tu mercado, tus propiedades y obras, los datos oficiales de Quito y tu marketing. Todo conectado, en un solo lugar.</p>
        <ul className="relative mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {porArea.map(([a, n], idx) => (
            <li key={a} className="rounded-2xl border border-border bg-surface-alt p-3 transition-transform hover:-translate-y-0.5" style={{ borderColor: AREA_COLOR[idx % AREA_COLOR.length] + '55' }}>
              <b className="block font-display text-3xl leading-none" style={{ color: AREA_COLOR[idx % AREA_COLOR.length] }}>{n}</b>
              <span className="mt-1 block text-xs leading-snug text-text-muted">{a}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Reportes por WhatsApp */}
      <div data-rev className="relative overflow-hidden rounded-[2rem] border border-border bg-surface p-6 sm:p-8 lg:col-span-2">
        <div className="pointer-events-none absolute -bottom-20 -left-16 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl" />
        <p className="relative text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">Tu empresa en tu celular</p>
        <h3 className="relative mt-3 font-display text-2xl leading-tight text-text sm:text-4xl">Tus gerentes de IA te reportan <em className="italic text-accent">por WhatsApp</em> en segundos</h3>
        <div className="relative mt-5 space-y-2">
          {MENSAJES.map(([quien, txt], idx) => (
            <div key={quien} className={`rounded-2xl rounded-tl-sm border p-3 text-sm transition-all duration-500 ${idx === k ? '' : 'hidden sm:block '}${idx === k ? 'scale-100 border-emerald-400/60 bg-emerald-400/10 opacity-100' : 'scale-95 border-border bg-surface-alt opacity-40'}`}>
              <b className="block text-xs text-emerald-400">{quien}</b><span className="text-text">{txt}</span>
            </div>
          ))}
        </div>
        <p className="relative mt-3 text-[11px] text-text-muted">Mensajes de ejemplo. Viene con el iAgente de WhatsApp (plan Leyenda).</p>
      </div>
    </div>
  )
}
