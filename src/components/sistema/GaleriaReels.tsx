'use client'

// «Reels fabricados por el sistema»: hasta 25 reels reales (publicados) de la fábrica de 321, distintos entre sí, como prueba de lo que el sistema produce.
// Se cargan al acercarse a la pantalla, suenan apagados y se mueven solos; con «reducir movimiento» queda una fila quieta.
import { useEffect, useRef, useState } from 'react'
import { Play } from 'lucide-react'

interface Reel { id: string; url: string; titulo: string; estilo: string }

function Tarjeta({ r }: { r: Reel }) {
  const v = useRef<HTMLVideoElement>(null)
  const [src, setSrc] = useState('')
  const [roto, setRoto] = useState(false)
  useEffect(() => {
    const el = v.current
    if (!el) return
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { setSrc((s) => s || r.url); if (e.intersectionRatio > 0.6) el.play().catch(() => undefined); else el.pause() } else el.pause()
    }), { rootMargin: '300px', threshold: [0, 0.6] })
    io.observe(el)
    return () => io.disconnect()
  }, [r.url])
  if (roto) return null
  return (
    <figure data-reel className="relative aspect-[9/16] w-44 shrink-0 overflow-hidden rounded-3xl border border-border bg-[#0b0b0d] sm:w-52">
      <video ref={v} src={src || undefined} muted loop playsInline preload="metadata" onError={() => setRoto(true)} className="h-full w-full object-cover" />
      {!src && <span className="absolute inset-0 flex items-center justify-center text-white/40"><Play size={28} /></span>}
      {r.titulo && <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-3 pt-10 text-[11px] leading-snug text-white">{r.titulo}</figcaption>}
    </figure>
  )
}

export default function GaleriaReels() {
  const [reels, setReels] = useState<Reel[]>([])
  const pista = useRef<HTMLDivElement>(null)
  useEffect(() => { fetch('/api/publico/saas/reels-ejemplo').then((r) => r.json()).then((j) => setReels(j.reels || [])).catch(() => setReels([])) }, [])
  // Se desplaza sola, sin pausas ni saltos (sin «snap», que la frena): la lista va duplicada y al llegar a la mitad vuelve al inicio sin que se note.
  useEffect(() => {
    const el = pista.current
    if (!el || reels.length < 4 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let parado = false, pos = el.scrollLeft, id = 0, reanuda = 0
    const parar = () => { parado = true; window.clearTimeout(reanuda) }
    const seguir = () => { window.clearTimeout(reanuda); reanuda = window.setTimeout(() => { parado = false; pos = el.scrollLeft }, 1800) }
    const paso = () => {
      if (!parado) { pos += 0.7; const mitad = el.scrollWidth / 2; if (pos >= mitad) pos -= mitad; el.scrollLeft = pos }
      id = requestAnimationFrame(paso)
    }
    id = requestAnimationFrame(paso)
    el.addEventListener('pointerenter', parar); el.addEventListener('pointerleave', seguir)
    el.addEventListener('touchstart', parar, { passive: true }); el.addEventListener('touchend', seguir, { passive: true })
    return () => { cancelAnimationFrame(id); window.clearTimeout(reanuda); el.removeEventListener('pointerenter', parar); el.removeEventListener('pointerleave', seguir); el.removeEventListener('touchstart', parar); el.removeEventListener('touchend', seguir) }
  }, [reels.length])
  if (reels.length < 4) return null
  return (
    <div>
      <div className="mx-auto mb-8 max-w-3xl text-center">
        <p className="eyebrow">Contenido en piloto automático</p>
        <h2 className="mt-3 font-display text-3xl leading-[1.1] text-text sm:text-5xl">Reels reales, <em className="font-display italic text-accent">sin cámara ni editor</em></h2>
        <p className="mx-auto mt-4 max-w-2xl text-base text-text-muted sm:text-lg">Guion, voz y edición con IA, de principio a fin. Son {reels.length} reels distintos de 321, ya publicados; con el plan Empresas tu fábrica los produce en tu PC.</p>
      </div>
      <div ref={pista} className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-3 [scrollbar-width:none] md:mx-0 md:px-0">
        {[...reels, ...reels].map((r, i) => <Tarjeta key={`${r.id}-${i}`} r={r} />)}
      </div>
    </div>
  )
}
