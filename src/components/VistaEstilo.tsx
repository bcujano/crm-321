'use client'

// Mini vista previa de un estilo al pasar el mouse (Byron, 2026-11-02: «los estilos y sus nombres me confunden… debería cargar una mini
// previsualización tipo Revit cuando carga el mini tutorial de una herramienta»): la referencia que copia y cómo sale, en bucle y sin sonido.
import { useRef, useState, type ReactNode } from 'react'

export interface MediosEstilo { referencia?: string | null; ejemplo?: string | null; imagenes?: string[] }

const esVideo = (u: string) => /\.(mp4|mov|webm|m4v)(\?|$)/i.test(u)

function Medio({ url, titulo }: { url: string; titulo: string }) {
  return (
    <span className="block w-[132px]">
      {esVideo(url)
        ? <video src={url} autoPlay muted loop playsInline preload="auto" className="block aspect-[9/16] w-full rounded bg-black object-cover" />
        : <img src={url} alt="" className="block aspect-[4/5] w-full rounded bg-black object-cover" />}
      <span className="mt-0.5 block text-center text-[10px] text-white/80">{titulo}</span>
    </span>
  )
}

export default function VistaEstilo({ nombre, medios, children, className = '' }: { nombre: string; medios: MediosEstilo; children: ReactNode; className?: string }) {
  const [pos, setPos] = useState<{ x: number; y: number; arriba: boolean } | null>(null)
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null)
  const ref = medios.referencia || medios.imagenes?.[0] || null
  const ej = medios.ejemplo && medios.ejemplo !== ref ? medios.ejemplo : null
  if (!ref && !ej) return <>{children}</>
  const abrir = (el: HTMLElement) => {
    espera.current = setTimeout(() => {
      const r = el.getBoundingClientRect()
      const ancho = ref && ej ? 290 : 150
      const arriba = r.top > window.innerHeight / 2
      setPos({ x: Math.max(8, Math.min(window.innerWidth - ancho - 8, r.left + r.width / 2 - ancho / 2)), y: arriba ? r.top - 8 : r.bottom + 8, arriba })
    }, 250)
  }
  const cerrar = () => { if (espera.current) clearTimeout(espera.current); setPos(null) }
  return (
    <span className={`inline-flex ${className}`} onMouseEnter={(e) => abrir(e.currentTarget)} onMouseLeave={cerrar} onFocus={(e) => abrir(e.currentTarget)} onBlur={cerrar}>
      {children}
      {pos && (
        <span role="tooltip" className="pointer-events-none fixed z-[80] rounded-lg bg-neutral-900/95 p-2 shadow-xl"
          style={{ left: pos.x, top: pos.y, transform: pos.arriba ? 'translateY(-100%)' : undefined }}>
          <span className="mb-1 block max-w-[280px] truncate text-[11px] font-medium text-white">{nombre}</span>
          <span className="flex gap-2">
            {ref && <Medio url={ref} titulo="Referencia que copia" />}
            {ej && <Medio url={ej} titulo="Así sale" />}
          </span>
        </span>
      )}
    </span>
  )
}

// Versión fija para debajo de un selector (las opciones de un <select> no se pueden pasar con el mouse): el estilo elegido a la vista
export function MiniVistaEstilo({ medios }: { medios: MediosEstilo }) {
  const ref = medios.referencia || medios.imagenes?.[0] || null
  const ej = medios.ejemplo && medios.ejemplo !== ref ? medios.ejemplo : null
  if (!ref && !ej) return null
  const chico = (url: string, titulo: string) => (
    <span className="block w-[84px]">
      {esVideo(url)
        ? <video src={url} autoPlay muted loop playsInline preload="metadata" className="block aspect-[9/16] w-full rounded bg-black object-cover" />
        : <img src={url} alt="" className="block aspect-[4/5] w-full rounded bg-black object-cover" />}
      <span className="mt-0.5 block text-center text-[10px] text-text-muted">{titulo}</span>
    </span>
  )
  return <div className="flex gap-2">{ref && chico(ref, 'Referencia')}{ej && chico(ej, 'Así sale')}</div>
}
