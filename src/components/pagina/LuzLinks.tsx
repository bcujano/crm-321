'use client'

// La luz del link tree (doc 35 §45). Byron, 2026-10-31: «quiero destellos con rayos, que se vea profundidad, tipo Igloo de las
// referencias». Va en un lienzo 2D, no en CSS ni dentro del SVG: el navegador de Instagram en el iPhone no mostraba nada de lo
// anterior (y con «reducir movimiento» encendido se apagaba todo). Capas, de atrás hacia adelante:
//  · rayos de luz volumétrica que salen del centro y giran despacio, respirando;
//  · polvo dorado en 3D que viene hacia ti (profundidad: lo cercano es más grande, más rápido y más borroso);
//  · el núcleo que late;
//  · destellos con rayos (estrellas de cuatro puntas) que se encienden sobre los anillos de palabras, uno tras otro;
//  · al tocar: una onda de luz y una ráfaga de destellos donde cae el dedo.
import { useEffect, useRef } from 'react'

const CHAMPAN = [239, 220, 180]
const AMBAR = [210, 150, 70]
const BLANCO = [255, 248, 232]
const rgba = (c: number[], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`

interface Polvo { x: number; y: number; z: number; v: number }
interface Destello { x: number; y: number; t: number; vida: number; tam: number; giro: number }
interface Onda { x: number; y: number; t: number }

export default function LuzLinks({ caja, radios }: {
  /** El cuadrado de los anillos: de él salen el centro y la escala. */
  caja: React.RefObject<HTMLDivElement | null>
  /** Radios de los anillos en unidades del SVG (viewBox de 672 con centro en 336). */
  radios: number[]
}) {
  const lienzo = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const c = lienzo.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let W = 0, H = 0, cx = 0, cy = 0, escala = 1, vivo = true, raf = 0, antes = 0, proximo = 0
    const polvo: Polvo[] = []
    const destellos: Destello[] = []
    const ondas: Onda[] = []

    const medir = () => {
      const r = c.getBoundingClientRect()
      W = Math.max(1, r.width); H = Math.max(1, r.height)
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const b = caja.current?.getBoundingClientRect()
      if (b) { cx = b.left - r.left + b.width / 2; cy = b.top - r.top + b.height / 2; escala = b.width / 672 } else { cx = W / 2; cy = H / 2; escala = Math.min(W, H) / 672 }
      if (!polvo.length) for (let i = 0; i < (W < 600 ? 90 : 160); i++) polvo.push(nuevoPolvo(true))
    }
    const nuevoPolvo = (alAzar: boolean): Polvo => ({ x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2, z: alAzar ? Math.random() : 1, v: 0.04 + Math.random() * 0.06 })

    // Un destello sobre un anillo de palabras, en un ángulo al azar: así la luz «toca» los enlaces.
    const destelloEnAnillo = () => {
      const r = radios[Math.floor(Math.random() * radios.length)] * escala, a = Math.random() * Math.PI * 2
      destellos.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, t: 0, vida: 0.9 + Math.random() * 0.6, tam: (26 + Math.random() * 40) * Math.max(0.6, escala), giro: Math.random() * 0.6 })
    }

    const estrella = (d: Destello) => {
      const p = d.t / d.vida, a = Math.max(0, Math.sin(Math.PI * p)) ** 1.5, L = d.tam * (0.6 + 0.6 * Math.sin(Math.PI * p))
      ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.giro + p * 0.4)
      // Halo
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, L * 0.6)
      g.addColorStop(0, rgba(BLANCO, 0.9 * a)); g.addColorStop(0.25, rgba(CHAMPAN, 0.45 * a)); g.addColorStop(1, rgba(AMBAR, 0))
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, L * 0.6, 0, Math.PI * 2); ctx.fill()
      // Rayos: cuatro puntas largas y finas, la horizontal más larga (como un destello de lente)
      for (const [ang, largo, ancho] of [[0, 1.6, 1.6], [Math.PI / 2, 1, 1.3], [Math.PI / 4, 0.45, 0.8], [-Math.PI / 4, 0.45, 0.8]]) {
        ctx.save(); ctx.rotate(ang)
        const lg = ctx.createLinearGradient(-L * largo, 0, L * largo, 0)
        lg.addColorStop(0, rgba(CHAMPAN, 0)); lg.addColorStop(0.5, rgba(BLANCO, 0.95 * a)); lg.addColorStop(1, rgba(CHAMPAN, 0))
        ctx.fillStyle = lg; ctx.beginPath(); ctx.ellipse(0, 0, L * largo, ancho, 0, 0, Math.PI * 2); ctx.fill()
        ctx.restore()
      }
      ctx.restore()
    }

    const cuadro = (ahora: number) => {
      if (!vivo) return
      raf = requestAnimationFrame(cuadro)
      if (document.hidden) { antes = 0; return }
      const dt = antes ? Math.min(0.05, (ahora - antes) / 1000) : 0.016
      antes = ahora
      const t = ahora / 1000
      ctx.clearRect(0, 0, W, H)
      ctx.globalCompositeOperation = 'lighter'
      const R = Math.hypot(W, H)

      // 1 · Rayos volumétricos: cuñas de luz desde el centro, giran y respiran.
      const N = 12
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2 + t * 0.05 + Math.sin(i * 7.3) * 0.2
        const ancho = 0.07 + 0.05 * Math.sin(i * 3.1)
        const fuerza = 0.05 + 0.05 * (0.5 + 0.5 * Math.sin(t * 0.7 + i * 1.9))
        const g = ctx.createRadialGradient(cx, cy, 20 * escala, cx, cy, R * 0.8)
        g.addColorStop(0, rgba(CHAMPAN, fuerza * 1.6)); g.addColorStop(0.35, rgba(AMBAR, fuerza * 0.7)); g.addColorStop(1, rgba(AMBAR, 0))
        ctx.fillStyle = g
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, a - ancho, a + ancho); ctx.closePath(); ctx.fill()
      }

      // 2 · Núcleo que late (el aliento del iglú): crece y se apaga cada ~6 s.
      const latido = 0.5 + 0.5 * Math.sin(t * 1.05)
      const nucleo = ctx.createRadialGradient(cx, cy, 0, cx, cy, (180 + 90 * latido) * escala * 1.6)
      nucleo.addColorStop(0, rgba(BLANCO, 0.32 + 0.18 * latido)); nucleo.addColorStop(0.3, rgba(CHAMPAN, 0.16 + 0.1 * latido)); nucleo.addColorStop(1, rgba(AMBAR, 0))
      ctx.fillStyle = nucleo; ctx.fillRect(0, 0, W, H)

      // 3 · Polvo en 3D que viene hacia ti: perspectiva simple (x/z). Profundidad = tamaño, velocidad y desenfoque.
      for (const p of polvo) {
        p.z -= p.v * dt
        if (p.z <= 0.02) Object.assign(p, nuevoPolvo(false))
        const f = 0.35 / p.z, x = cx + p.x * f * W * 0.5, y = cy + p.y * f * H * 0.5
        if (x < -20 || x > W + 20 || y < -20 || y > H + 20) { Object.assign(p, nuevoPolvo(false)); continue }
        const cerca = 1 - p.z, s = 0.6 + cerca * cerca * 4.5, al = Math.min(1, cerca * 1.4) * (0.35 + 0.65 * (1 - cerca * 0.6))
        const g = ctx.createRadialGradient(x, y, 0, x, y, s * 2.4)
        g.addColorStop(0, rgba(cerca > 0.75 ? CHAMPAN : BLANCO, al * 0.9)); g.addColorStop(1, rgba(AMBAR, 0))
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, s * 2.4, 0, Math.PI * 2); ctx.fill()
      }

      // 4 · Destellos con rayos sobre los anillos, uno tras otro.
      if (t > proximo) { destelloEnAnillo(); proximo = t + 0.35 + Math.random() * 0.6 }
      for (let i = destellos.length - 1; i >= 0; i--) {
        const d = destellos[i]; d.t += dt
        if (d.t >= d.vida) { destellos.splice(i, 1); continue }
        // Los de la ráfaga del toque esperan su turno (t negativo): todavía no se dibujan.
        if (d.t > 0) estrella(d)
      }

      // 5 · Ondas del toque.
      for (let i = ondas.length - 1; i >= 0; i--) {
        const o = ondas[i]; o.t += dt
        if (o.t > 1.6) { ondas.splice(i, 1); continue }
        const p = o.t / 1.6, rr = 20 + p * Math.max(W, H) * 0.7
        const g = ctx.createRadialGradient(o.x, o.y, rr * 0.6, o.x, o.y, rr)
        g.addColorStop(0, rgba(CHAMPAN, 0)); g.addColorStop(0.8, rgba(BLANCO, 0.35 * (1 - p))); g.addColorStop(1, rgba(CHAMPAN, 0))
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, o.y, rr, 0, Math.PI * 2); ctx.fill()
      }
      ctx.globalCompositeOperation = 'source-over'
    }

    const tocar = (e: PointerEvent) => {
      const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top
      ondas.push({ x, y, t: 0 })
      for (let i = 0; i < 5; i++) destellos.push({ x: x + (Math.random() - 0.5) * 120, y: y + (Math.random() - 0.5) * 120, t: -i * 0.06, vida: 0.8 + Math.random() * 0.5, tam: 30 + Math.random() * 40, giro: Math.random() })
    }
    let medida = 0
    const alCambiar = () => { cancelAnimationFrame(medida); medida = requestAnimationFrame(medir) }
    medir()
    raf = requestAnimationFrame(cuadro)
    window.addEventListener('resize', alCambiar)
    window.addEventListener('pointerdown', tocar, { passive: true })
    return () => { vivo = false; cancelAnimationFrame(raf); cancelAnimationFrame(medida); window.removeEventListener('resize', alCambiar); window.removeEventListener('pointerdown', tocar) }
  }, [caja, radios.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps

  return <canvas ref={lienzo} aria-hidden className="pointer-events-none absolute inset-0" style={{ width: '100%', height: '100%' }} />
}
