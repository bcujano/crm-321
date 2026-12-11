'use client'

// Campo de puntos que flotan y se unen con líneas cuando están cerca; se apartan del mouse. Va detrás del contenido de cada sección.
// Se pausa fuera de pantalla y, si el equipo pide «reducir movimiento», se dibuja quieto.
import { useEffect, useRef } from 'react'

export default function Puntos({ color = '#ff8a45', densidad = 1, lineas = true, className = '' }: { color?: string; densidad?: number; lineas?: boolean; className?: string }) {
  const caja = useRef<HTMLDivElement>(null)
  const lienzo = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const wrap = caja.current, cv = lienzo.current
    const ctx = cv?.getContext('2d')
    if (!wrap || !cv || !ctx) return
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0, h = 0, raf = 0, visible = true
    type Pt = { x: number; y: number; vx: number; vy: number; r: number }
    let pts: Pt[] = []
    const mouse = { x: -9999, y: -9999 }

    const medir = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = wrap.clientWidth; h = wrap.clientHeight
      if (w < 10 || h < 10) return
      cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const n = Math.min(110, Math.round((w * h) / 11000 * densidad))
      pts = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35, r: 0.8 + Math.random() * 1.6 }))
      if (quieto) pintar()
    }
    const pintar = () => {
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = color
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i]
        if (!quieto) {
          const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy
          if (d2 < 14000) { const d = Math.sqrt(d2) || 1; p.vx += (dx / d) * 0.12; p.vy += (dy / d) * 0.12 }
          p.vx *= 0.985; p.vy *= 0.985
          p.x += p.vx; p.y += p.vy
          if (p.x < 0 || p.x > w) p.vx *= -1
          if (p.y < 0 || p.y > h) p.vy *= -1
        }
        ctx.globalAlpha = 0.55
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill()
        if (lineas) for (let j = i + 1; j < pts.length; j++) {
          const q = pts[j], dx = p.x - q.x, dy = p.y - q.y, d2 = dx * dx + dy * dy
          if (d2 < 11000) { ctx.globalAlpha = (1 - d2 / 11000) * 0.28; ctx.strokeStyle = color; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke() }
        }
      }
      ctx.globalAlpha = 1
    }
    const bucle = () => { if (visible) pintar(); raf = requestAnimationFrame(bucle) }
    const alMouse = (e: PointerEvent) => { const r = wrap.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
    const ro = new ResizeObserver(medir)
    medir(); io.observe(wrap); ro.observe(wrap)
    if (!quieto) { raf = requestAnimationFrame(bucle); window.addEventListener('pointermove', alMouse, { passive: true }) }
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); window.removeEventListener('pointermove', alMouse) }
  }, [color, densidad, lineas])

  return <div ref={caja} className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden><canvas ref={lienzo} className="block" /></div>
}
