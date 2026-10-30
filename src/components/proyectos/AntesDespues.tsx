'use client'

// Antes y después: la foto de la obra y encima la terminada; el visitante arrastra la línea (o toca) para ver la
// transformación. Mientras nadie la toca, la línea se mueve sola una vez para enseñar que se puede arrastrar.
import { useEffect, useRef, useState } from 'react'

export type Par = { nombre: string; antes: string; despues: string; textoAntes: string; textoDespues: string; nota?: string }

/** Foto que no deja el texto alternativo encima de la otra si tarda o falla: se reintenta una vez (una carga que
 *  coincide con un despliegue puede fallar) y mientras tanto se ve el fondo de la caja. */
function Foto({ src, alt, className }: { src: string; alt: string; className: string }) {
  const [intento, setIntento] = useState(0)
  useEffect(() => { setIntento(0) }, [src])
  return (
    <img key={`${src}-${intento}`} src={intento ? `${src}?r=${intento}` : src} alt={alt} draggable={false} className={className} style={{ color: 'transparent' }}
      onError={() => setIntento((k) => (k < 1 ? k + 1 : k))} />
  )
}

export default function AntesDespues({ pares }: { pares: Par[] }) {
  const [i, setI] = useState(0)
  const [pos, setPos] = useState(50)
  const caja = useRef<HTMLDivElement>(null)
  const arrastrando = useRef(false)
  const tocado = useRef(false)
  const par = pares[i]

  // Pista inicial: la línea va y vuelve una vez cuando la sección entra en pantalla.
  useEffect(() => {
    const el = caja.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || tocado.current) return
      io.disconnect()
      const t0 = performance.now()
      const paso = (t: number) => {
        if (tocado.current) return
        const k = Math.min(1, (t - t0) / 2200)
        setPos(50 + Math.sin(k * Math.PI * 2) * 32)
        if (k < 1) requestAnimationFrame(paso)
      }
      requestAnimationFrame(paso)
    }, { threshold: 0.6 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const mover = (clientX: number) => {
    const r = caja.current?.getBoundingClientRect()
    if (!r) return
    setPos(Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100)))
  }

  return (
    <div>
      {pares.length > 1 && (
        <div className="mb-5 flex flex-wrap gap-2">
          {pares.map((p, k) => (
            <button key={p.nombre} onClick={() => { setI(k); setPos(50) }} className="rounded-full border px-4 py-1.5 text-[14px] font-normal transition-colors"
              style={k === i ? { background: '#23212c', color: '#fff', borderColor: '#23212c' } : { borderColor: '#23212c' }}>{p.nombre}</button>
          ))}
        </div>
      )}
      <div ref={caja} data-cursor="Arrastra" className="relative aspect-[16/9] w-full max-w-[1400px] select-none overflow-hidden rounded-[40px_4px_4px_4px] sm:rounded-[72px_4px_4px_4px] touch-none cursor-ew-resize"
        onPointerDown={(e) => { arrastrando.current = true; tocado.current = true; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); mover(e.clientX) }}
        onPointerMove={(e) => { if (arrastrando.current) mover(e.clientX) }}
        onPointerUp={() => { arrastrando.current = false }}
        onPointerCancel={() => { arrastrando.current = false }} style={{ background: '#e9e2d3' }}>
        <Foto src={par.despues} alt={`${par.nombre} terminado`} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          <Foto src={par.antes} alt={`${par.nombre} en obra`} className="absolute inset-0 h-full w-full object-cover grayscale-[35%]" />
        </div>
        <span className="absolute left-4 top-4 rounded-[10px] bg-white/90 px-3 py-1.5 text-[13px] font-normal uppercase">{par.textoAntes}</span>
        <span className="absolute right-4 top-4 rounded-[10px] px-3 py-1.5 text-[13px] font-normal uppercase" style={{ background: '#fcbd1c' }}>{par.textoDespues}</span>
        {par.nota && <span className="absolute bottom-4 left-4 rounded-[10px] bg-black/55 px-3 py-1.5 text-[12px] font-normal text-white">{par.nota}</span>}
        <div className="absolute inset-y-0 w-[3px] bg-white" style={{ left: `calc(${pos}% - 1.5px)` }}>
          <span className="absolute top-1/2 left-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[18px] shadow-[0_0_0_6px_rgba(255,255,255,.35)]" style={{ color: '#23212c' }}>⟷</span>
        </div>
      </div>
    </div>
  )
}
