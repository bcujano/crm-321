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
    <figure data-reel className="relative aspect-[9/16] w-44 shrink-0 snap-center overflow-hidden rounded-3xl border border-border bg-[#0b0b0d] sm:w-52">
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
  useEffect(() => {
    const el = pista.current
    if (!el || reels.length < 4 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let parado = false
    const parar = () => { parado = true }, seguir = () => { parado = false }
    el.addEventListener('pointerenter', parar); el.addEventListener('pointerleave', seguir); el.addEventListener('touchstart', parar, { passive: true }); el.addEventListener('touchend', () => window.setTimeout(seguir, 2500), { passive: true })
    const t = window.setInterval(() => {
      if (parado) return
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 2) el.scrollTo({ left: 0, behavior: 'smooth' }); else el.scrollLeft += 1
    }, 28)
    return () => { window.clearInterval(t); el.removeEventListener('pointerenter', parar); el.removeEventListener('pointerleave', seguir) }
  }, [reels.length])
  if (reels.length < 4) return null
  return (
    <div>
      <div className="mx-auto mb-8 max-w-3xl text-center">
        <p className="eyebrow">Lo que fabrica el sistema</p>
        <h2 className="mt-3 font-display text-3xl leading-[1.1] text-text sm:text-5xl">{reels.length} reels distintos, <em className="font-display italic text-accent">hechos por la fábrica</em></h2>
        <p className="mx-auto mt-4 max-w-2xl text-base text-text-muted sm:text-lg">Guion, voz y edición con IA. Estos son de 321 y ya están publicados; con el plan Empresas tu fábrica los produce en tu PC.</p>
      </div>
      <div ref={pista} className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-3 [scrollbar-width:none] md:mx-0 md:px-0" style={{ scrollSnapType: 'x proximity' }}>
        {reels.map((r) => <Tarjeta key={r.id} r={r} />)}
      </div>
      <p className="mt-3 text-center text-xs text-text-muted">{reels.length} reels reales, ya publicados, fabricados por el sistema de 321. Cada uno con otro estilo.</p>
    </div>
  )
}
