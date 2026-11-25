'use client'

// Popups que explican cada cosa de /aportantes (fideicomiso, cómo recibes tu parte, fondos, papeles…) con su VIDEO explicativo con voz
// (scripts/videos-aportantes, HyperFrames) y los pasos en texto debajo. Los contenidos viven en src/data/aportantes-explicaciones.ts;
// los videos se leen de NEXT_PUBLIC_APORTANTES_VIDEOS_URL/<id>.mp4. Sin esa carpeta, el popup muestra solo los pasos.
// Uso: <ProveedorExplicador wa=…> envuelve la página; <Saber id="fideicomiso">fideicomiso</Saber> abre el popup desde el texto.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, CalendarCheck, ChartPie, CircleHelp, Coins, Building2, FileSignature, FileText, HardHat, House, KeyRound, Landmark, Layers, MapPin, Play, Receipt, Ruler, Scale, Search, ShieldCheck, Stamp, User, Video, X, Hourglass, Handshake, type LucideIcon } from 'lucide-react'
import { EXPLICACION_POR_ID, duracionTexto, portadaDe, videoDe, type Icono } from '@/data/aportantes-explicaciones'
import { bloquearScroll, liberarScroll } from '@/lib/aportantes-scroll'

const ANTON = 'var(--font-anton), Impact, sans-serif'
const MONO = 'var(--font-mono-cine), ui-monospace, monospace'
const ICONOS: Record<Icono, LucideIcon> = {
  terreno: MapPin, tu: User, fiduciaria: Landmark, empresa: Building2, obra: HardHat, firma: FileSignature, monedas: Coins, torta: ChartPie, casa: House, regla: Ruler,
  balanza: Scale, papel: FileText, escudo: ShieldCheck, apreton: Handshake, video: Video, agenda: CalendarCheck, lupa: Search, casco: HardHat, predial: Receipt, llave: KeyRound,
  capas: Layers, sello: Stamp, mapa: MapPin, edificio: Building2, reloj: Hourglass,
}
interface Ctx { abrir: (id: string) => void }
const Contexto = createContext<Ctx>({ abrir: () => undefined })
export const useExplicador = () => useContext(Contexto)

/** Palabra dentro de un texto que abre su video: píldora con ▶ (no rompe la lectura). */
export function Saber({ id, children, claro = false }: { id: string; children: React.ReactNode; claro?: boolean }) {
  const { abrir } = useExplicador()
  const hayVideo = !!videoDe(EXPLICACION_POR_ID[id])
  return (
    <button type="button" onClick={() => abrir(id)} className="mx-0.5 inline rounded-full px-1.5 py-0.5 text-left font-medium underline decoration-1 underline-offset-[3px] transition-colors" style={{ color: 'inherit', font: 'inherit', lineHeight: 'inherit', background: claro ? 'rgba(212,255,58,.14)' : 'rgba(255,90,0,.12)', textDecorationColor: claro ? '#d4ff3a' : '#ff5a00' }} aria-label={`${hayVideo ? 'Ver el video' : 'Ver la explicación'}: ${typeof children === 'string' ? children : id}`}>
      <span className="mr-1 inline-flex h-[1.05em] w-[1.05em] translate-y-[0.12em] items-center justify-center rounded-full" style={{ background: claro ? '#d4ff3a' : '#ff5a00', color: claro ? '#15170f' : '#fff' }} aria-hidden="true">{hayVideo ? <Play size={9} fill="currentColor" strokeWidth={0} className="ml-[1px]" /> : <CircleHelp size={10} />}</span>{children}
    </button>
  )
}

/** Tarjeta de video para los enlaces sueltos: miniatura real, play, duración y título. Se entiende de un vistazo que hay un video. */
export function VideoChip({ id, texto, oscuro = false }: { id: string; texto?: string; oscuro?: boolean }) {
  const { abrir } = useExplicador(); const e = EXPLICACION_POR_ID[id]
  const video = videoDe(e), portada = portadaDe(e), dur = duracionTexto(id)
  return (
    <button type="button" onClick={() => abrir(id)} className="group flex w-full max-w-[460px] items-center gap-3.5 rounded-[18px] border p-2 pr-4 text-left transition-transform hover:-translate-y-0.5" style={{ background: oscuro ? 'rgba(232,243,255,.06)' : '#fff', borderColor: oscuro ? 'rgba(232,243,255,.22)' : 'rgba(21,23,15,.16)', boxShadow: oscuro ? 'none' : '0 8px 24px -14px rgba(21,23,15,.35)' }}>
      <span className="relative block aspect-video w-[118px] shrink-0 overflow-hidden rounded-[12px]" style={{ background: '#07090d' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {video && portada && <img src={portada} alt="" loading="lazy" className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105" />}
        <span className="absolute inset-0 flex items-center justify-center"><span className="pp-lava flex h-9 w-9 items-center justify-center rounded-full shadow-[0_0_18px_rgba(255,90,0,.6)]" style={{ color: '#140600' }}><Play size={15} fill="currentColor" strokeWidth={0} className="ml-0.5" /></span></span>
        {dur && <span className="absolute bottom-1 right-1 rounded px-1 text-[10px]" style={{ fontFamily: MONO, background: 'rgba(7,9,13,.85)', color: '#e8f3ff' }}>{dur}</span>}
      </span>
      <span className="min-w-0">
        <span className="block text-[11px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: '#ff5a00' }}>{video ? 'Video' : 'Explicación'}{dur ? ` · ${dur}` : ''}</span>
        <span className="mt-0.5 block text-[18px] uppercase leading-[1.05]" style={{ fontFamily: ANTON, color: oscuro ? '#e8f3ff' : '#15170f' }}>{texto || e.titulo}</span>
      </span>
    </button>
  )
}

const ESTILO = `
@keyframes ex-fluye{to{stroke-dashoffset:-9}}
@keyframes ex-sube{from{opacity:0;transform:translate(-50%,-30%)}to{opacity:1;transform:translate(-50%,-50%)}}
@keyframes ex-late{0%,100%{filter:brightness(1)}50%{filter:brightness(1.18)}}
@keyframes ex-entra{from{opacity:0;transform:translateY(24px) scale(.97)}to{opacity:1;transform:none}}
@keyframes ex-texto{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){[data-ex] *{animation:none!important;transition:none!important}}
`

function Popup({ id, cerrar }: { id: string; cerrar: () => void }) {
  const e = EXPLICACION_POR_ID[id]
  const raiz = useRef<HTMLDivElement>(null)
  const video = videoDe(e)
  useEffect(() => {
    const tecla = (ev: KeyboardEvent) => { if (ev.key === 'Escape') cerrar() }
    window.addEventListener('keydown', tecla)
    bloquearScroll()
    raiz.current?.focus()
    return () => { window.removeEventListener('keydown', tecla); liberarScroll() }
  }, [cerrar])
  const Ico = ICONOS[e.icono]
  return (
    <div data-ex ref={raiz} tabIndex={-1} role="dialog" aria-modal="true" aria-label={e.titulo} className="fixed inset-0 z-[70] flex items-end justify-center overscroll-contain bg-black/75 outline-none sm:items-center sm:p-6" onClick={cerrar} data-lenis-prevent>
      <style>{ESTILO}</style>
      <div className="relative max-h-[94svh] w-full max-w-[900px] overflow-y-auto rounded-t-[28px] p-5 sm:rounded-[28px] sm:p-8" style={{ background: '#07090d', color: '#e8f3ff', animation: 'ex-entra .45s cubic-bezier(.2,.7,.2,1) both', border: '1px solid rgba(255,90,0,.35)', boxShadow: '0 0 80px rgba(255,90,0,.18)' }} onClick={(ev) => ev.stopPropagation()}>
        <button type="button" onClick={cerrar} aria-label="Cerrar" className="absolute right-3 top-3 rounded-full p-2.5" style={{ background: 'rgba(232,243,255,.1)' }}><X size={20} /></button>
        <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: '#d4ff3a' }}><Ico size={15} /> {video ? 'Video explicativo' : 'Explicación paso a paso'}</p>
        <h3 className="mt-2 pr-10 text-[26px] sm:text-[36px] uppercase leading-[0.98]" style={{ fontFamily: ANTON }}>{e.titulo}</h3>
        {video && <video key={video} src={video} poster={portadaDe(e)} controls autoPlay playsInline preload="metadata" className="mt-5 aspect-video w-full rounded-[18px] bg-black" />}
        <ol className={`${video ? 'mt-6' : 'mt-5'} space-y-4`}>
          {e.pasos.map((p, i) => (
            <li key={p.titulo} className="flex gap-4" style={{ animation: `ex-texto .5s ease-out both ${0.08 * i}s` }}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[15px]" style={{ fontFamily: ANTON, background: 'linear-gradient(135deg,#ff2a00,#ffc400)', color: '#140600' }}>{i + 1}</span>
              <span>
                <span className="block text-[20px] sm:text-[24px] uppercase leading-[1.05]" style={{ fontFamily: ANTON, color: '#ff7a00' }}>{p.titulo}</span>
                <span className="mt-1 block max-w-[62ch] text-[15px] sm:text-[17px] leading-[1.5]" style={{ color: 'rgba(232,243,255,.88)' }}>{p.texto}</span>
              </span>
            </li>
          ))}
        </ol>
        {e.aviso && <p className="mt-6 rounded-[14px] border p-3.5 text-[13px] leading-[1.5]" style={{ borderColor: 'rgba(232,243,255,.18)', color: 'rgba(232,243,255,.75)' }}>{e.aviso}</p>}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <a href="#califica" onClick={cerrar} className="pp-lava inline-flex min-h-[54px] flex-1 items-center justify-center gap-2 rounded-full px-6 text-[18px] uppercase tracking-[0.04em]" style={{ fontFamily: ANTON, color: '#140600' }}>Revisar mi terreno <ArrowRight size={18} /></a>
          <button type="button" onClick={cerrar} className="min-h-[54px] rounded-full border px-6 text-[15px]" style={{ borderColor: 'rgba(232,243,255,.3)' }}>Seguir leyendo</button>
        </div>
      </div>
    </div>
  )
}

export function ProveedorExplicador({ children }: { wa?: string; children: React.ReactNode }) {
  const [id, setId] = useState<string | null>(null)
  const abrir = useCallback((x: string) => { if (EXPLICACION_POR_ID[x]) setId(x) }, [])
  const cerrar = useCallback(() => setId(null), [])
  const valor = useMemo(() => ({ abrir }), [abrir])
  return <Contexto.Provider value={valor}>{children}{id && <Popup key={id} id={id} cerrar={cerrar} />}</Contexto.Provider>
}

/** Tarjeta de la galería «Todo lo que necesitas saber»: miniatura del video con play, duración, título y resumen. */
export function TarjetaSaber({ id }: { id: string; n?: number }) {
  const { abrir } = useExplicador(); const e = EXPLICACION_POR_ID[id]; const Ico = ICONOS[e.icono]
  const video = videoDe(e), portada = portadaDe(e), dur = duracionTexto(id)
  return (
    <button type="button" onClick={() => abrir(id)} className="group flex h-full w-full flex-col overflow-hidden rounded-[28px] border text-left transition-transform hover:-translate-y-1" style={{ background: '#07090d', color: '#e8f3ff', borderColor: 'rgba(255,90,0,.35)' }}>
      <span className="relative block aspect-video w-full overflow-hidden" style={{ background: '#0d1117' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {video && portada ? <img src={portada} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" /> : <span className="flex h-full items-center justify-center"><Ico size={42} style={{ color: '#ff7a00' }} /></span>}
        <span className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(7,9,13,.85), rgba(7,9,13,0) 55%)' }} />
        <span className="absolute inset-0 flex items-center justify-center"><span className="pp-lava flex h-14 w-14 items-center justify-center rounded-full shadow-[0_0_28px_rgba(255,90,0,.6)] transition-transform group-hover:scale-110" style={{ color: '#140600' }}><Play size={22} fill="currentColor" strokeWidth={0} className="ml-1" /></span></span>
        {dur && <span className="absolute bottom-3 right-3 rounded-md px-2 py-0.5 text-[12px]" style={{ fontFamily: MONO, background: 'rgba(7,9,13,.85)', color: '#e8f3ff' }}>▶ {dur}</span>}
      </span>
      <span className="flex flex-1 flex-col p-5 sm:p-6">
        <span className="text-[24px] uppercase leading-[1]" style={{ fontFamily: ANTON }}>{e.titulo}</span>
        <span className="mt-2 text-[15px] leading-[1.45]" style={{ color: 'rgba(232,243,255,.75)' }}>{e.resumen}</span>
      </span>
    </button>
  )
}
