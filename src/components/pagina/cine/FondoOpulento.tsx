'use client'

// Fondo de la portada (doc 35 §33). Byron, 2026-10-30: «quiero algo al fondo que inyecte al subconsciente opulencia, dinero,
// negocios, pero sin mostrar dinero ni opulencia» → «combina 1 y 3»:
//  1 · Guilloché: las líneas finas entrelazadas de los billetes, los cheques y las esferas de reloj. El ojo las asocia con dinero
//      y valor sin reconocerlas. Una roseta en champán muy tenue que gira lento y se ondula con el cursor.
//  3 · La ciudad de noche vista desde arriba: una retícula de manzanas con ventanas que se encienden y apagan (actividad,
//      economía en marcha) y luces de autos que corren por las calles.
// Va detrás del nombre, solo en la versión nueva. Se apaga sola al bajar y con «reducir movimiento» queda quieta.
import { useEffect, useRef } from 'react'

const CHAMPAN = '214,190,140'
const AMBAR = '255,196,120'
const BLANCO = '220,236,255'

export default function FondoOpulento() {
  const lienzo = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const c = lienzo.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let W = 0, H = 0, movil = false, vivo = true, raf = 0, antes = 0
    const raton = { x: -9999, y: -9999, f: 0 }

    // Ciudad: manzanas sobre una retícula girada (como una foto aérea), ventanas y autos.
    type Ventana = { x: number; y: number; fase: number; vel: number; tono: string; t: number }
    type Auto = { calle: number; vertical: boolean; p: number; vel: number; tono: string }
    let ventanas: Ventana[] = [], autos: Auto[] = [], paso = 60, n = 0
    const giro = -0.21

    const armar = () => {
      const r = c.getBoundingClientRect()
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height))
      c.width = W * dpr; c.height = H * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      movil = W < 700
      paso = movil ? 46 : 64
      // La retícula cubre la diagonal para que, girada, no deje esquinas vacías.
      const lado = Math.hypot(W, H) * 1.1
      n = Math.ceil(lado / paso)
      ventanas = []
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        // Cada manzana tiene entre 0 y 4 luces; las del centro de la ciudad, más.
        const cx = (i - n / 2) * paso, cy = (j - n / 2) * paso
        const centro = 1 - Math.min(1, Math.hypot(cx, cy) / (lado * 0.5))
        const k = Math.random() < 0.25 + centro * 0.5 ? 1 + Math.floor(Math.random() * (2 + centro * 3)) : 0
        for (let q = 0; q < k; q++) ventanas.push({
          x: cx + 8 + Math.random() * (paso - 16), y: cy + 8 + Math.random() * (paso - 16),
          fase: Math.random() * Math.PI * 2, vel: 0.15 + Math.random() * 0.5, tono: Math.random() < 0.78 ? AMBAR : BLANCO, t: 0.6 + Math.random() * 0.9,
        })
      }
      autos = Array.from({ length: movil ? 10 : 22 }, () => ({
        calle: Math.floor(Math.random() * n) - n / 2, vertical: Math.random() < 0.5, p: Math.random(), vel: (0.012 + Math.random() * 0.03) * (Math.random() < 0.5 ? 1 : -1),
        tono: Math.random() < 0.6 ? AMBAR : BLANCO,
      }))
      if (quieto) dibujar(0, 0)
    }

    // Guilloché: muchas curvas cerradas, cada una un radio con ondas, corridas un poco entre sí. Juntas tejen la banda de la
    // esfera de un reloj o del borde de un billete. El cursor las ondula cerca suyo, como un relieve que se mueve con la luz.
    const roseta = (cx: number, cy: number, R: number, t: number) => {
      const curvas = movil ? 22 : 36
      const puntos = movil ? 480 : 720
      const L = 24, L2 = 7
      ctx.lineWidth = 0.75
      for (let k = 0; k < curvas; k++) {
        const u = k / curvas
        const base = R * (0.5 + 0.42 * u), A = R * 0.05, A2 = R * 0.03
        const fi = u * Math.PI * 2 + t * 0.05, fi2 = -u * Math.PI * 1.5 + t * 0.03
        ctx.beginPath()
        for (let i = 0; i <= puntos; i++) {
          const a = (i / puntos) * Math.PI * 2
          const r = base + A * Math.sin(L * a + fi) + A2 * Math.sin(L2 * a + fi2)
          let x = cx + r * Math.cos(a), y = cy + r * Math.sin(a)
          if (raton.f > 0.01) {
            const dx = x - raton.x, dy = y - raton.y, d = Math.hypot(dx, dy), rad = movil ? 110 : 190
            if (d < rad) { const f = (1 - d / rad) * 12 * raton.f * Math.sin(d * 0.07 - t * 2.4); x += (dx / (d || 1)) * f; y += (dy / (d || 1)) * f }
          }
          if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y)
        }
        // Las del medio de la banda brillan un poco más: la banda tiene volumen.
        ctx.strokeStyle = `rgba(${CHAMPAN},${0.05 + 0.07 * Math.sin(u * Math.PI)})`
        ctx.stroke()
      }
    }

    const dibujar = (t: number, dt: number) => {
      ctx.clearRect(0, 0, W, H)
      // Ciudad.
      ctx.save()
      ctx.translate(W * 0.5, H * 0.62)
      ctx.rotate(giro)
      const mitad = (n / 2) * paso
      ctx.strokeStyle = 'rgba(159,216,255,.07)'
      ctx.lineWidth = 1
      ctx.beginPath()
      for (let i = 0; i <= n; i++) { const v = (i - n / 2) * paso; ctx.moveTo(v, -mitad); ctx.lineTo(v, mitad); ctx.moveTo(-mitad, v); ctx.lineTo(mitad, v) }
      ctx.stroke()
      for (const v of ventanas) {
        // Se encienden y apagan despacio, cada una a su ritmo.
        const b = Math.max(0, Math.sin(t * v.vel + v.fase)) ** 3
        if (b < 0.04) continue
        ctx.fillStyle = `rgba(${v.tono},${0.12 + b * 0.5})`
        ctx.fillRect(v.x, v.y, 2.6 * v.t, 2.6 * v.t)
      }
      for (const a of autos) {
        a.p += a.vel * dt * 0.06
        if (a.p > 1) a.p -= 1; if (a.p < 0) a.p += 1
        const s = -mitad + a.p * mitad * 2, calle = a.calle * paso
        const x = a.vertical ? calle : s, y = a.vertical ? s : calle
        const largo = 14, dx = a.vertical ? 0 : -Math.sign(a.vel) * largo, dy = a.vertical ? -Math.sign(a.vel) * largo : 0
        const g = ctx.createLinearGradient(x, y, x + dx, y + dy)
        g.addColorStop(0, `rgba(${a.tono},.55)`); g.addColorStop(1, `rgba(${a.tono},0)`)
        ctx.strokeStyle = g; ctx.lineWidth = 1.4
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke()
      }
      ctx.restore()
      // La ciudad se desvanece hacia arriba y hacia los bordes: el nombre queda sobre cielo limpio.
      ctx.globalCompositeOperation = 'destination-in'
      const m = ctx.createRadialGradient(W * 0.5, H * 0.85, 0, W * 0.5, H * 0.85, Math.max(W, H) * 0.75)
      m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(0.55, 'rgba(0,0,0,.55)'); m.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = m; ctx.fillRect(0, 0, W, H)
      ctx.globalCompositeOperation = 'source-over'
      // Roseta: detrás del nombre en escritorio, centrada y más chica en el celular.
      const R = movil ? W * 0.62 : Math.min(W, H) * 0.52
      roseta(movil ? W * 0.5 : W * 0.4, movil ? H * 0.34 : H * 0.46, R, t)
    }

    const cuadro = (ahora: number) => {
      if (!vivo) return
      raf = requestAnimationFrame(cuadro)
      const r = c.getBoundingClientRect()
      if (r.bottom < 0 || r.top > window.innerHeight || document.hidden) { antes = 0; return }
      // Unos 30 cuadros por segundo bastan para algo tan lento, y cuidan la batería.
      if (antes && ahora - antes < 32) return
      const dt = antes ? Math.min(4, (ahora - antes) / 16.7) : 1
      antes = ahora
      raton.f += ((raton.x > -9000 ? 1 : 0) - raton.f) * 0.06 * dt
      dibujar(ahora / 1000, dt)
    }

    const mover = (e: PointerEvent) => { const r = c.getBoundingClientRect(); raton.x = e.clientX - r.left; raton.y = e.clientY - r.top }
    const salir = () => { raton.x = -9999; raton.y = -9999 }
    let medida = 0
    const alCambiar = () => { cancelAnimationFrame(medida); medida = requestAnimationFrame(armar) }
    armar()
    window.addEventListener('resize', alCambiar)
    if (!quieto) {
      raf = requestAnimationFrame(cuadro)
      window.addEventListener('pointermove', mover, { passive: true })
      document.documentElement.addEventListener('pointerleave', salir)
    }
    return () => {
      vivo = false; cancelAnimationFrame(raf); cancelAnimationFrame(medida)
      window.removeEventListener('resize', alCambiar); window.removeEventListener('pointermove', mover)
      document.documentElement.removeEventListener('pointerleave', salir)
    }
  }, [])

  return <canvas ref={lienzo} aria-hidden className="pointer-events-none absolute inset-0" style={{ width: '100%', height: '100%' }} />
}
