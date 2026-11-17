'use client'

// Icono de ayuda: al pasar el cursor (o al tocarlo en el celular) explica el término (qué es, de dónde sale el dato y cómo afecta).
// La tarjeta se ubica siempre dentro de la pantalla y va al body (Byron, 2026-11-04: «que no se desborde»): se mide el icono y se coloca fija,
// a su derecha o izquierda según quepa, y arriba si no cabe abajo. No hereda mayúsculas ni espaciado del texto donde está.
import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { HelpCircle } from 'lucide-react'
import { GLOSARIO } from '@/lib/glosario'

const MARGEN = 12

export default function Ayuda({ termino, lado = 'derecha' }: { termino: string; lado?: 'derecha' | 'izquierda' }) {
  const [abierto, setAbierto] = useState(false)
  const [pos, setPos] = useState<{ left: number; top: number; width: number } | null>(null)
  const boton = useRef<HTMLButtonElement>(null)
  const tarjeta = useRef<HTMLSpanElement>(null)
  const t = GLOSARIO[termino]

  useLayoutEffect(() => {
    if (!abierto) { setPos(null); return }
    const colocar = () => {
      const b = boton.current?.getBoundingClientRect()
      if (!b) return
      const vw = document.documentElement.clientWidth, vh = window.innerHeight
      const width = Math.min(288, vw - 2 * MARGEN)
      const deseado = lado === 'derecha' ? b.left : b.right - width
      const left = Math.max(MARGEN, Math.min(deseado, vw - width - MARGEN))
      const alto = Math.min(tarjeta.current?.offsetHeight || 0, vh - 2 * MARGEN)
      const abajo = b.bottom + 6, arriba = b.top - 6 - alto
      // Abajo si cabe; si no, arriba; si tampoco, pegada al borde de abajo de la pantalla (nunca afuera)
      const top = abajo + alto <= vh - MARGEN ? abajo : arriba >= MARGEN ? arriba : Math.max(MARGEN, vh - MARGEN - alto)
      setPos({ left, top, width })
    }
    colocar()
    const id = requestAnimationFrame(() => { colocar(); requestAnimationFrame(colocar) }) // ya con el ancho y el alto reales de la tarjeta
    const cerrar = () => setAbierto(false)
    // Un toque fuera del icono la cierra (en el celular no hay «quitar el cursor»).
    const fuera = (e: PointerEvent) => { if (!boton.current?.contains(e.target as Node)) setAbierto(false) }
    window.addEventListener('scroll', cerrar, { passive: true, capture: true }); window.addEventListener('resize', cerrar)
    document.addEventListener('pointerdown', fuera)
    return () => { cancelAnimationFrame(id); window.removeEventListener('scroll', cerrar, { capture: true }); window.removeEventListener('resize', cerrar); document.removeEventListener('pointerdown', fuera) }
  }, [abierto, lado])

  if (!t) return null
  return (
    <span className="relative inline-flex items-center align-middle"
      // Solo el mouse abre al pasar: en el celular el toque abre y cierra (antes el toque abría y cerraba a la vez).
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setAbierto(true) }} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setAbierto(false) }}>
      <button ref={boton} type="button" onClick={() => setAbierto((v) => !v)} aria-label={`Qué es ${t.titulo}`} aria-expanded={abierto}
        className="text-text-muted hover:text-accent transition-colors">
        <HelpCircle size={13} />
      </button>
      {/* Al body: así ningún bloque animado (transform) ni recortado (overflow) la mueve o la corta */}
      {abierto && createPortal(
        <span ref={tarjeta} role="tooltip" className="fixed z-[70] rounded-xl border border-border bg-white p-3 shadow-lg text-left normal-case tracking-normal font-normal leading-normal whitespace-normal break-words"
          style={{ left: pos?.left ?? -9999, top: pos?.top ?? 0, width: pos?.width ?? 288, visibility: pos ? 'visible' : 'hidden', maxHeight: `calc(100vh - ${2 * MARGEN}px)`, overflowY: 'auto', fontFamily: 'var(--font-inter), system-ui, sans-serif' }}>
          <span className="block text-xs font-semibold text-text">{t.titulo}</span>
          <span className="block text-xs text-text-muted mt-1.5 leading-relaxed">{t.que_es}</span>
          <span className="block text-[11px] text-text-muted mt-2"><b className="text-text">De dónde sale:</b> {t.de_donde}</span>
          {t.efecto && <span className="block text-[11px] text-text-muted mt-1"><b className="text-text">Cómo afecta:</b> {t.efecto}</span>}
          {t.ejemplo && <span className="block text-[11px] text-accent mt-1.5">Ejemplo: {t.ejemplo}</span>}
        </span>,
        document.body,
      )}
    </span>
  )
}
