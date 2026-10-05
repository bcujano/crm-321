'use client'

// Piezas compartidas por todos los estilos de landing de Academy (contador, animación al entrar, fotos y fechas).
import { useEffect, useRef, useState } from 'react'
import { totalTarjeta } from '@/lib/academy/precios'

export type TemaDef = { bg: string; surf: string; text: string; muted: string; borde: string; serif: boolean; heroBg: string; heroText: string; display: boolean; oscuro: boolean; papel: boolean }

export const esVideo = (u?: string | null) => !!u && /\.(mp4|webm|mov)(\?|$)/i.test(u)
/** Imagen o video (los videos se reproducen solos, sin sonido y en bucle). */
export function MediaCuadro({ src, className, style }: { src: string; className?: string; style?: React.CSSProperties }) {
  // eslint-disable-next-line @next/next/no-img-element
  return esVideo(src) ? <video src={src} autoPlay muted loop playsInline preload="metadata" className={className} style={style} aria-hidden /> : <img src={src} alt="" loading="lazy" className={className} style={style} />
}

export const dinero = (n: number) => new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD', minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n)
export const fechaLarga = (iso: string) => new Date(iso).toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Guayaquil' })
export const hora = (iso: string) => new Date(iso).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Guayaquil' })
export const diaMes = (iso: string) => new Date(iso).toLocaleDateString('es-EC', { day: 'numeric', month: 'long', timeZone: 'America/Guayaquil' })
export const diaClave = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
/** «21 al 23 de octubre · 14:00 a 17:00» si dura varios días; «martes, 21 de octubre · 14:00» si es uno solo. */
export const rangoFechas = (ini: string, fin?: string | null) => {
  if (fin && diaClave(fin) !== diaClave(ini)) {
    const mes = diaMes(fin).split(' de ')[1], dIni = diaMes(ini).split(' de ')[0]
    return `${dIni} al ${diaMes(fin)}${diaMes(ini).split(' de ')[1] !== mes ? ` (desde el ${diaMes(ini)})` : ''} · ${hora(ini)} a ${hora(fin)}`
  }
  return `${fechaLarga(ini)} · ${hora(ini)}`
}
export const cookie = (n: string) => document.cookie.split('; ').find((c) => c.startsWith(n + '='))?.split('=')[1] || ''

export function Cuenta({ hasta, grande = false }: { hasta: string; grande?: boolean }) {
  const [s, setS] = useState<number | null>(null)
  useEffect(() => {
    const t = () => setS(Math.max(0, Math.floor((new Date(hasta).getTime() - Date.now()) / 1000)))
    t(); const i = setInterval(t, 1000); return () => clearInterval(i)
  }, [hasta])
  if (s == null) return null
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), x = s % 60
  const caja = (v: number, e: string) => grande
    ? <div className="min-w-[64px] rounded-xl bg-black/25 px-2 py-2.5 text-center sm:min-w-[78px]"><div className="text-3xl font-bold tabular-nums sm:text-4xl">{String(v).padStart(2, '0')}</div><div className="text-[10px] font-semibold uppercase tracking-widest opacity-75">{e}</div></div>
    : <div className="text-center"><div className="text-2xl font-semibold tabular-nums">{String(v).padStart(2, '0')}</div><div className="text-[10px] uppercase opacity-70">{e}</div></div>
  return <div className={`flex justify-center ${grande ? 'gap-2 sm:gap-3' : 'gap-4'}`}>{caja(d, 'días')}{caja(h, 'horas')}{caja(m, 'min')}{caja(x, 'seg')}</div>
}

export const DISPLAY = { fontFamily: 'var(--font-anton), Impact, "Arial Black", sans-serif', textTransform: 'uppercase' as const, letterSpacing: '.01em', lineHeight: 1.02 }
/** Lo que cobra el link de pago: precio + recargo de tarjeta, a centavos (igual que en el servidor). */
export const conRecargo = (precio: number, pct: number) => totalTarjeta(precio, pct)
export const MANO = { fontFamily: 'var(--font-caveat), "Comic Sans MS", cursive' }

/** «21 al 23 de octubre» si dura varios días; «martes, 21 de octubre» si es uno solo. */
export const rangoDias = (ini: string, fin?: string | null) => {
  if (fin && diaClave(fin) !== diaClave(ini)) {
    const [dIni, mIni] = diaMes(ini).split(' de '), [, mFin] = diaMes(fin).split(' de ')
    return mIni === mFin ? `${dIni} al ${diaMes(fin)}` : `${diaMes(ini)} al ${diaMes(fin)}`
  }
  return fechaLarga(ini)
}
export const rangoHoras = (ini: string, fin?: string | null) => (fin ? `${hora(ini)} a ${hora(fin)}` : hora(ini))

/** Aparece suavemente al entrar en pantalla. */
export function Reveal({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!('IntersectionObserver' in window)) { el.classList.add('aca-in'); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('aca-in'); io.disconnect() } }, { threshold: 0.12 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return <div ref={ref} className={`aca-rev ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>
}

export function MedioHero({ video, src, alt }: { video?: string; src: string; alt: string }) {
  if (video) {
    return <video src={video} autoPlay muted loop playsInline preload="metadata" className="w-full aspect-[4/5] object-cover" aria-label={alt} />
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className="w-full aspect-[4/5] object-cover" style={{ objectPosition: '50% 18%' }} fetchPriority="high" />
}

