'use client'

// Muestra de una pieza: si tiene video, se reproduce solo (en silencio y en bucle) mientras la tarjeta está a la vista, para ver cómo es el efecto.
// Si el video o la imagen no cargan, se muestra la ficha de texto: nunca un cuadro roto.
import { useEffect, useRef, useState } from 'react'

export function Muestra({ vid, img, titulo, ajuste = 'contain' }: { vid?: string | null; img?: string | null; titulo: string; ajuste?: 'contain' | 'cover' }) {
  const ref = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [visible, setVisible] = useState(false)
  const [malVid, setMalVid] = useState(false)
  const [malImg, setMalImg] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const o = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '120px' })
    o.observe(el)
    return () => o.disconnect()
  }, [])
  useEffect(() => {
    const v = video.current
    if (!v) return
    if (visible) v.play().catch(() => undefined)
    else v.pause()
  }, [visible])
  const cls = `h-full w-full ${ajuste === 'cover' ? 'object-cover' : 'object-contain'}`
  return (
    <div ref={ref} className="flex h-full w-full items-center justify-center bg-black">
      {vid && !malVid && visible ? <video ref={video} src={vid} poster={img || undefined} muted loop playsInline preload="metadata" onError={() => setMalVid(true)} className={cls} />
        : img && !malImg ? <img src={img} alt="" loading="lazy" onError={() => setMalImg(true)} className={cls} />
        : <span className="px-2 text-center text-[10px] leading-tight text-white/70">{titulo}</span>}
    </div>
  )
}
