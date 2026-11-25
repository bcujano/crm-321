'use client'

// Frase gigante que se «enciende» palabra por palabra mientras bajas (pegada ~2,5 pantallas). Sin cifras. Con «reducir movimiento»
// se muestra entera y quieta.
import { useEffect, useRef, useState } from 'react'

const FRASE = 'Tu terreno no está parado. Está esperando a la persona que lo ponga a trabajar. Esa persona puedes ser tú.'
const marca = { fontFamily: 'var(--font-bricolage), var(--font-inter), sans-serif', fontWeight: 800 }

export default function Manifiesto() {
  const caja = useRef<HTMLElement>(null)
  const [p, setP] = useState(1)
  const [quieto, setQuieto] = useState(false)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setQuieto(true); return }
    let raf = 0
    const medir = () => {
      raf = 0
      const el = caja.current
      if (!el) return
      const r = el.getBoundingClientRect()
      setP(Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight))))
    }
    const pedir = () => { if (!raf) raf = requestAnimationFrame(medir) }
    medir()
    window.addEventListener('scroll', pedir, { passive: true }); window.addEventListener('resize', pedir)
    return () => { window.removeEventListener('scroll', pedir); window.removeEventListener('resize', pedir); cancelAnimationFrame(raf) }
  }, [])
  const palabras = FRASE.split(' ')
  const cuerpo = (
    <p className="mx-auto max-w-[16ch] sm:max-w-[22ch] text-center uppercase leading-[0.95] tracking-[-0.04em] text-[clamp(38px,9.4vw,120px)]" style={marca}>
      {palabras.map((w, i) => {
        const v = quieto ? 1 : Math.min(1, Math.max(0, (p * 1.15 * palabras.length - i) / 1.2))
        return <span key={i} className="mr-[0.22em] inline-block" style={{ opacity: 0.14 + 0.86 * v, color: v > 0.95 && i >= palabras.length - 5 ? '#fcbd1c' : undefined, transform: `translateY(${(1 - v) * 14}px)` }}>{w}</span>
      })}
    </p>
  )
  if (quieto) return <section className="px-4 sm:px-8 py-24" style={{ background: '#23212c', color: '#fdf8ec' }}>{cuerpo}</section>
  return (
    <section ref={caja} className="relative h-[260vh]" style={{ background: '#23212c', color: '#fdf8ec' }} aria-label={FRASE}>
      <div className="sticky top-0 flex h-[100svh] items-center justify-center overflow-hidden px-4 sm:px-8">{cuerpo}</div>
    </section>
  )
}
