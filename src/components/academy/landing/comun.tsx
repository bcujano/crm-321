'use client'

// Piezas compartidas por todos los estilos de landing de Academy (contador, animación al entrar, fotos y fechas).
import { DOLORES_BASE } from '@/lib/academy/wizard'
import { useEffect, useRef, useState } from 'react'
import { totalTarjeta } from '@/lib/academy/precios'

export type TemaDef = { bg: string; surf: string; text: string; muted: string; borde: string; serif: boolean; heroBg: string; heroText: string; display: boolean; oscuro: boolean; papel: boolean }

export const esVideo = (u?: string | null) => !!u && /\.(mp4|webm|mov)(\?|$)/i.test(u)
/** Imagen o video (los videos se reproducen solos, sin sonido y en bucle). */
export function MediaCuadro({ src, className, style }: { src: string; className?: string; style?: React.CSSProperties }) {
  // eslint-disable-next-line @next/next/no-img-element
  return esVideo(src) ? <video src={src} autoPlay muted loop playsInline preload="metadata" className={className} style={style} aria-hidden /> : <img src={src} alt="" loading="lazy" className={className} style={style} />
}

export const dinero = (n: number) => (n === 0 ? 'Gratis' : new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD', minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n))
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


/** Lo que cada diseño recibe de la landing: datos y acciones. La lógica (inscribir, diagnóstico, pago, Pixel, barra) es una sola. */
export interface KitLanding {
  d: import('../LandingCurso').DatosLanding; t: TemaDef; acento: string; primario: string; pub: number; ahorro: number
  totalDe: (precio: number, tt?: number | null) => number
  heroRef: React.RefObject<HTMLElement | null>
  abrirWizard: () => void; pagar: () => void
  wa: () => { href: string; target: string; rel: string; onClick: (e: React.MouseEvent) => void }
  inscribir: (datos: Record<string, string | boolean>) => Promise<unknown>
  botonP: React.CSSProperties
}

/** Cuenta regresiva como datos, para que cada diseño la dibuje a su manera. */
export function useCuenta(hasta: string | null | undefined) {
  const [s, setS] = useState<number | null>(null)
  useEffect(() => {
    if (!hasta) return
    const t = () => setS(Math.max(0, Math.floor((new Date(hasta).getTime() - Date.now()) / 1000)))
    t(); const i = setInterval(t, 1000); return () => clearInterval(i)
  }, [hasta])
  if (s == null) return null
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 }
}
export const dos = (n: number) => String(n).padStart(2, '0')

/** Dolores reales del curso: las opciones de la pregunta «dolor» del diagnóstico (no se inventan). */
export const doloresDe = (k: KitLanding) => (k.d.preguntas.find((q) => q.id === 'dolor')?.opciones?.map((o) => o.etiqueta) || DOLORES_BASE).filter((x) => !/no sé por dónde/i.test(x)).slice(0, 4)

/** Etapas que todavía no empiezan (para «esperar te cuesta» / escalera). */
export const etapasFuturas = (k: KitLanding) => k.d.etapas.filter((e) => e.estado === 'proxima')

export const modalidadDe = (m: string) => (m === 'presencial' ? 'Presencial' : m === 'virtual' ? 'En vivo por internet' : m)
export const mayuscula = (x: string) => x.charAt(0).toUpperCase() + x.slice(1)

/** Paleta de la barra fija y del pie para cada diseño propio (así no queda una barra «ajena» al diseño). */
export const PALETAS_DISENO: Record<string, { fondo: string; texto: string; boton: string; botonTexto: string; borde: string; pie: string; chip: string; fuente?: string }> = {
  conversion: { fondo: 'rgba(11,18,32,.96)', texto: '#ffffff', boton: '', botonTexto: '#ffffff', borde: 'rgba(255,255,255,.14)', pie: '#ffffff', chip: 'rgba(255,255,255,.14)' },
  lujo: { fondo: 'rgba(10,10,11,.96)', texto: '#f4ede0', boton: '#c9a961', botonTexto: '#0a0a0b', borde: 'rgba(201,169,97,.25)', pie: '#0a0a0b', chip: 'rgba(201,169,97,.16)', fuente: 'var(--font-cormorant), Georgia, serif' },
  corporativo: { fondo: 'rgba(255,255,255,.97)', texto: '#0b1b3a', boton: '#1d4ed8', botonTexto: '#ffffff', borde: '#d9e0ee', pie: '#f4f6fa', chip: '#e8eefc', fuente: 'var(--font-plex), system-ui, sans-serif' },
  aurora: { fondo: 'rgba(9,6,28,.9)', texto: '#ffffff', boton: '#8b5cf6', botonTexto: '#ffffff', borde: 'rgba(255,255,255,.12)', pie: '#07051a', chip: 'rgba(139,92,246,.22)', fuente: 'var(--font-grotesk), system-ui, sans-serif' },
  vibrante: { fondo: '#fff4e6', texto: '#1d1135', boton: '#ff5a36', botonTexto: '#ffffff', borde: '#1d1135', pie: '#fff4e6', chip: '#ffd23f', fuente: 'var(--font-bricolage), system-ui, sans-serif' },
  kraft: { fondo: 'rgba(216,187,146,.97)', texto: '#1b1410', boton: '#e8501c', botonTexto: '#ffffff', borde: '#1b1410', pie: '#c9a777', chip: '#fde68a', fuente: 'var(--font-maquina), "Courier New", monospace' },
  tecnologico: { fondo: 'rgba(11,15,20,.95)', texto: '#d6deeb', boton: '#3ddc84', botonTexto: '#04140b', borde: '#1f2933', pie: '#0b0f14', chip: 'rgba(61,220,132,.14)', fuente: 'var(--font-mono-tec), ui-monospace, monospace' },
  editorial: { fondo: 'rgba(251,248,243,.97)', texto: '#161412', boton: '#161412', botonTexto: '#ffffff', borde: '#161412', pie: '#fbf8f3', chip: '#f1e6da', fuente: 'var(--font-newsreader), Georgia, serif' },
  minimalista: { fondo: 'rgba(255,255,255,.97)', texto: '#0a0a0a', boton: '#0a0a0a', botonTexto: '#ffffff', borde: '#0a0a0a', pie: '#ffffff', chip: '#f5f5f5', fuente: 'var(--font-inter), Helvetica, Arial, sans-serif' },
  sereno: { fondo: 'rgba(246,248,244,.97)', texto: '#1f3a2d', boton: '#2f5d46', botonTexto: '#ffffff', borde: '#dbe5dc', pie: '#f6f8f4', chip: '#e4ece4', fuente: 'var(--font-fraunces), Georgia, serif' },
}
