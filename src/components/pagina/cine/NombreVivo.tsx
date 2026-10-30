'use client'

// El nombre de la portada hecho de partículas (doc 35 §31). Byron, 2026-10-30: «quiero que la primera pantalla, mi nombre, resalte
// más, que tenga animación, que se descomponga y forme otras palabras, o que interactúe con el mouse también… lo más chévere».
// Cada palabra se dibuja en un lienzo oculto y sus píxeles son los destinos de las partículas: el nombre se arma, se queda, estalla
// y se rearma en la siguiente frase, y vuelve. El cursor (o el dedo) empuja las partículas y las enciende en lima.
// El h1 real sigue en la página para lectores de pantalla y buscadores; con «reducir movimiento» se ve el h1 normal.
// Byron, 2026-10-30: «no me gusta la nueva letra de mi nombre, regresa a la anterior… solo los efectos siguen». En reposo (el
// nombre armado y nadie lo toca) se ve el h1 de siempre; las partículas aparecen solo cuando hay efecto: el cursor encima, el
// estallido o las otras frases. onReposo avisa para cruzar el h1 y el lienzo.
import { useEffect, useRef } from 'react'

interface Particula { x: number; y: number; vx: number; vy: number; tx: number; ty: number; linea: number; brillo: number }

export default function NombreVivo({ frases, fuente, colores, onListo, onReposo }: {
  /** «LÍNEA 1|LÍNEA 2». La primera es el nombre: dura más. */
  frases: string[]
  fuente: string
  colores: { texto: string; segunda: string; acento: string }
  onListo?: (ok: boolean) => void
  /** true cuando el nombre está armado y quieto: se muestra el h1 con su letra de siempre en lugar de las partículas. */
  onReposo?: (reposo: boolean) => void
}) {
  const caja = useRef<HTMLDivElement>(null)
  const lienzo = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const c = lienzo.current, contenedor = caja.current
    if (!c || !contenedor) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { onListo?.(false); return }
    const ctx = c.getContext('2d')
    if (!ctx) { onListo?.(false); return }
    // La fuente llega como «var(--font-anton), Impact»: el lienzo necesita el nombre real de la familia.
    const familia = fuente.replace(/var\((--[\w-]+)\)/g, (_, v) => getComputedStyle(contenedor).getPropertyValue(v).trim() || 'Impact')
    let vivo = true, raf = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let W = 0, H = 0, tam = 100
    let destinos: { x: number; y: number; linea: number }[][] = []
    let ps: Particula[] = []
    const raton = { x: -9999, y: -9999, activo: false }
    let reposo = false, quietoDesde = 0
    const avisar = (v: boolean) => { if (v !== reposo) { reposo = v; c.style.opacity = v ? '0' : '1'; onReposo?.(v) } }

    // Los píxeles de una frase, a la medida de la caja (cuantos menos px por punto, más fino y más caro).
    const muestrear = (frase: string, paso: number) => {
      const off = document.createElement('canvas'); off.width = W; off.height = H
      const o = off.getContext('2d')!
      const lineas = frase.split('|')
      // Ajusta el tamaño para que la línea más larga entre en el ancho.
      let t = tam
      o.font = `${t}px ${familia}`
      const anchoMax = Math.max(...lineas.map((l) => o.measureText(l).width))
      if (anchoMax > W * 0.98) t = Math.floor(t * (W * 0.98) / anchoMax)
      o.font = `${t}px ${familia}`; o.fillStyle = '#fff'; o.textBaseline = 'alphabetic'
      const alto = t * 0.86
      lineas.forEach((l, i) => o.fillText(l, 0, alto * (i + 1)))
      const data = o.getImageData(0, 0, W, H).data
      const pts: { x: number; y: number; linea: number }[] = []
      for (let y = 0; y < H; y += paso) for (let x = 0; x < W; x += paso) if (data[(y * W + x) * 4 + 3] > 128) pts.push({ x, y, linea: Math.min(lineas.length - 1, Math.floor(y / alto)) })
      return pts
    }

    let frase = 0, desde = 0, estallido = 0, antes = 0, tamPunto = 2.2
    const armar = () => {
      const r = contenedor.getBoundingClientRect()
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height))
      c.width = W * dpr; c.height = H * dpr; c.style.width = `${W}px`; c.style.height = `${H}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      tam = parseFloat(getComputedStyle(contenedor).fontSize) || 100
      const paso = W < 600 ? 3 : 5
      tamPunto = paso * 0.5
      destinos = frases.map((f) => muestrear(f, paso))
      const n = Math.max(...destinos.map((d) => d.length))
      const nuevos: Particula[] = []
      for (let i = 0; i < n; i++) {
        const v = ps[i]
        nuevos.push(v || { x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, tx: 0, ty: 0, linea: 0, brillo: 0 })
      }
      ps = nuevos
      apuntar(frase)
    }
    // Cada partícula toma un destino de la frase; si sobran partículas, se apilan en destinos al azar (se ve más denso).
    const apuntar = (k: number) => {
      const d = destinos[k] || []
      if (!d.length) return
      const orden = d.map((_, i) => i).sort(() => Math.random() - 0.5)
      ps.forEach((p, i) => { const q = d[i < d.length ? orden[i] : Math.floor(Math.random() * d.length)]; p.tx = q.x; p.ty = q.y; p.linea = q.linea })
    }

    const duracion = (k: number) => (k === 0 ? 5200 : 3000)
    const cuadro = (ahora: number) => {
      if (!vivo) return
      raf = requestAnimationFrame(cuadro)
      // Fuera de la pantalla (ya se bajó) no se dibuja.
      const r = contenedor.getBoundingClientRect()
      if (r.bottom < 0 || r.top > window.innerHeight || document.hidden) return
      if (!desde) desde = ahora
      // Física por tiempo, no por cuadro: en un equipo lento las letras se arman igual de rápido.
      const k = Math.min(4, antes ? (ahora - antes) / 16.7 : 1); antes = ahora
      // Cambio de frase: primero estalla (las partículas salen disparadas), después se arma la siguiente.
      if (ahora - desde > duracion(frase)) {
        frase = (frase + 1) % frases.length; desde = ahora; estallido = 1
        for (const p of ps) { const a = Math.random() * Math.PI * 2, f = 4 + Math.random() * 9; p.vx += Math.cos(a) * f; p.vy += Math.sin(a) * f - 2 }
        setTimeout(() => apuntar(frase), 260)
      }
      estallido *= 0.94
      // ¿Hay efecto? El cursor sobre el nombre (con su margen), otra frase o partículas todavía en camino.
      const radio0 = W < 600 ? 60 : 110
      const encima = raton.activo && raton.x > -radio0 && raton.x < W + radio0 && raton.y > -radio0 && raton.y < H + radio0
      let lejosMax = 0
      for (let i = 0; i < ps.length; i += 7) { const p = ps[i]; lejosMax = Math.max(lejosMax, Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y)) }
      if (frase === 0 && !encima && lejosMax < 1.5) { if (!quietoDesde) quietoDesde = ahora } else { quietoDesde = 0; avisar(false) }
      if (quietoDesde && ahora - quietoDesde > 250) avisar(true)
      ctx.clearRect(0, 0, W, H)
      const radio = W < 600 ? 60 : 110
      for (const p of ps) {
        // Resorte hacia su destino + empujón del cursor.
        const ax = (p.tx - p.x) * 0.045 * k, ay = (p.ty - p.y) * 0.045 * k, roce = Math.pow(0.82, k)
        p.vx = (p.vx + ax) * roce; p.vy = (p.vy + ay) * roce
        if (raton.activo) {
          const dx = p.x - raton.x, dy = p.y - raton.y, d2 = dx * dx + dy * dy
          if (d2 < radio * radio) {
            const d = Math.sqrt(d2) || 1, f = (1 - d / radio) * 7
            p.vx += (dx / d) * f; p.vy += (dy / d) * f; p.brillo = 1
          }
        }
        p.brillo *= Math.pow(0.96, k)
        p.x += p.vx * k; p.y += p.vy * k
        const lejos = Math.min(1, Math.hypot(p.tx - p.x, p.ty - p.y) / 40)
        ctx.globalAlpha = 0.55 + 0.45 * (1 - lejos)
        ctx.fillStyle = p.brillo > 0.15 ? colores.acento : p.linea ? colores.segunda : colores.texto
        const s = tamPunto + p.brillo * 1.6
        ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s)
      }
      ctx.globalAlpha = 1
    }

    const mover = (e: PointerEvent) => { const r = c.getBoundingClientRect(); raton.x = e.clientX - r.left; raton.y = e.clientY - r.top; raton.activo = true }
    const salir = () => { raton.activo = false }
    const toca = (e: PointerEvent) => {
      // Un clic o un toque sobre el nombre lo hace estallar y pasar a la siguiente frase.
      const r = c.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return
      desde = -1e9
    }
    let medida = 0
    const alCambiar = () => { cancelAnimationFrame(medida); medida = requestAnimationFrame(armar) }
    ;(document.fonts?.ready || Promise.resolve()).then(() => {
      if (!vivo) return
      armar()
      onListo?.(true)
      raf = requestAnimationFrame(cuadro)
      window.addEventListener('pointermove', mover, { passive: true })
      window.addEventListener('pointerdown', toca)
      document.documentElement.addEventListener('pointerleave', salir)
      window.addEventListener('resize', alCambiar)
    })
    return () => {
      vivo = false; cancelAnimationFrame(raf); cancelAnimationFrame(medida)
      window.removeEventListener('pointermove', mover); window.removeEventListener('pointerdown', toca)
      document.documentElement.removeEventListener('pointerleave', salir); window.removeEventListener('resize', alCambiar)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frases.join('~'), fuente])

  return (
    <div ref={caja} aria-hidden className="pointer-events-none absolute inset-0" style={{ fontSize: 'clamp(64px, 15vw, 220px)' }}>
      <canvas ref={lienzo} className="absolute inset-0 transition-opacity duration-300" />
    </div>
  )
}
