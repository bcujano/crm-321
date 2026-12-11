'use client'

// Enjambre de partículas que forma una palabra y cambia a la siguiente al avanzar el scroll (referencia: Murmur). Responde al mouse.
// Sin dependencias: canvas 2D. Si el equipo pide «reducir movimiento», se dibuja la palabra quieta.
import { useEffect, useRef } from 'react'

type P = { x: number; y: number; vx: number; vy: number; tx: number; ty: number; a: number; acento: boolean }

export default function Enjambre({ palabras, className = '' }: { palabras: string[]; className?: string }) {
  const caja = useRef<HTMLDivElement>(null)
  const lienzo = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = lienzo.current, wrap = caja.current
    if (!cv || !wrap) return
    const ctx = cv.getContext('2d')
    if (!ctx) return
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0, h = 0, dpr = 1, raf = 0, visible = true, indice = -1
    let particulas: P[] = []
    const mouse = { x: -9999, y: -9999 }
    let colorTexto = '#e6e8ee', colorAcento = '#818cf8'

    const leerColores = () => {
      const cs = getComputedStyle(document.body)
      colorTexto = cs.getPropertyValue('--color-text').trim() || colorTexto
      colorAcento = cs.getPropertyValue('--color-accent-light').trim() || colorAcento
    }

    // Puntos de una palabra: se dibuja en un lienzo aparte y se muestrean los píxeles pintados.
    const puntosDe = (texto: string) => {
      const o = document.createElement('canvas'); o.width = w; o.height = h
      const c = o.getContext('2d')!
      let tam = Math.min(h * 0.92, w * 0.34)
      c.font = `800 ${tam}px Inter, system-ui, sans-serif`
      while (c.measureText(texto).width > w * 0.94 && tam > 40) { tam -= 8; c.font = `800 ${tam}px Inter, system-ui, sans-serif` }
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'
      c.fillText(texto, w / 2, h * 0.54)
      const d = c.getImageData(0, 0, w, h).data
      const paso = w < 640 ? 4 : 5
      const pts: [number, number][] = []
      for (let y = 0; y < h; y += paso) for (let x = 0; x < w; x += paso) if (d[(y * w + x) * 4 + 3] > 128) pts.push([x, y])
      return pts
    }

    const asignar = (i: number) => {
      indice = i
      const pts = puntosDe(palabras[i])
      for (let k = pts.length - 1; k > 0; k--) { const j = (Math.random() * (k + 1)) | 0; [pts[k], pts[j]] = [pts[j], pts[k]] }
      if (!particulas.length) particulas = Array.from({ length: Math.min(3600, Math.max(pts.length, 1200)) }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: 0, vy: 0, tx: 0, ty: 0, a: 0.45 + Math.random() * 0.55, acento: Math.random() < 0.12 }))
      particulas.forEach((p, k) => { const t = pts[k % pts.length] || [w / 2, h / 2]; p.tx = t[0] + (Math.random() - 0.5) * 1.5; p.ty = t[1] + (Math.random() - 0.5) * 1.5 })
    }

    const medir = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = wrap.clientWidth; h = wrap.clientHeight
      if (w < 10 || h < 10) return // oculto o sin tamaño todavía: el ResizeObserver avisará cuando lo tenga
      cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      particulas = []; asignar(Math.max(indice, 0))
      if (quieto) pintar(true)
    }

    const pintar = (fijo = false) => {
      ctx.clearRect(0, 0, w, h)
      for (const p of particulas) {
        if (fijo) { p.x = p.tx; p.y = p.ty } else {
          const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy
          if (d2 < 9000) { const f = (1 - d2 / 9000) * 7; const d = Math.sqrt(d2) || 1; p.vx += (dx / d) * f; p.vy += (dy / d) * f }
          p.vx += (p.tx - p.x) * 0.055; p.vy += (p.ty - p.y) * 0.055
          p.vx *= 0.84; p.vy *= 0.84; p.x += p.vx; p.y += p.vy
        }
        ctx.globalAlpha = p.a
        ctx.fillStyle = p.acento ? colorAcento : colorTexto
        ctx.fillRect(p.x, p.y, 1.7, 1.7)
      }
      ctx.globalAlpha = 1
    }

    const bucle = () => { if (visible) pintar(); raf = requestAnimationFrame(bucle) }

    // La palabra sigue al scroll de la portada y, quieto arriba, rota sola cada pocos segundos.
    let ultimoCambio = performance.now()
    const alScroll = () => {
      const i = Math.min(palabras.length - 1, Math.floor(window.scrollY / (window.innerHeight * 0.32)))
      if (i !== indice) { asignar(i); ultimoCambio = performance.now() }
    }
    const rotar = window.setInterval(() => {
      if (window.scrollY < 20 && performance.now() - ultimoCambio > 3200 && !quieto) { asignar((indice + 1) % palabras.length); ultimoCambio = performance.now() }
    }, 800)
    const alMouse = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top }
    const alSalir = () => { mouse.x = mouse.y = -9999 }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting }, { rootMargin: '100px' })
    const ro = new ResizeObserver(medir)
    const tema = new MutationObserver(leerColores)

    leerColores(); medir(); io.observe(wrap); ro.observe(wrap)
    tema.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    tema.observe(document.body, { attributes: true, attributeFilter: ['class'] })
    if (!quieto) {
      raf = requestAnimationFrame(bucle)
      window.addEventListener('scroll', alScroll, { passive: true })
      wrap.addEventListener('pointermove', alMouse); wrap.addEventListener('pointerleave', alSalir)
    }
    return () => {
      cancelAnimationFrame(raf); window.clearInterval(rotar); io.disconnect(); ro.disconnect(); tema.disconnect()
      window.removeEventListener('scroll', alScroll); wrap.removeEventListener('pointermove', alMouse); wrap.removeEventListener('pointerleave', alSalir)
    }
  }, [palabras])

  return (
    <div ref={caja} className={`relative ${className}`} aria-hidden>
      <canvas ref={lienzo} className="block" />
    </div>
  )
}
