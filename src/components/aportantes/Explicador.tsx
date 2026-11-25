'use client'

// Popups que explican cada cosa de /aportantes (fideicomiso, cómo recibes tu parte, fondos, papeles…) con su VIDEO explicativo con voz
// (scripts/videos-aportantes, HyperFrames) y los pasos en texto debajo. Los contenidos viven en src/data/aportantes-explicaciones.ts;
// los videos se leen de NEXT_PUBLIC_APORTANTES_VIDEOS_URL/<id>.mp4. Sin esa carpeta, el popup muestra solo los pasos.
// Uso: <ProveedorExplicador wa=…> envuelve la página; <Saber id="fideicomiso">fideicomiso</Saber> abre el popup desde el texto.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, CalendarCheck, ChartPie, CircleHelp, Coins, Building2, FileSignature, FileText, HardHat, House, KeyRound, Landmark, Layers, MapPin, Play, Receipt, Ruler, Scale, Search, ShieldCheck, Stamp, User, Video, X, Hourglass, Handshake, type LucideIcon } from 'lucide-react'
import { EXPLICACION_POR_ID, portadaDe, videoDe, type Icono } from '@/data/aportantes-explicaciones'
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

/** Texto que abre una explicación animada: «fideicomiso» con su signo de pregunta. */
export function Saber({ id, children, claro = false }: { id: string; children: React.ReactNode; claro?: boolean }) {
  const { abrir } = useExplicador()
  return (
    <button type="button" onClick={() => abrir(id)} className="inline p-0 text-left underline decoration-dotted underline-offset-4 hover:decoration-solid" style={{ color: 'inherit', font: 'inherit', lineHeight: 'inherit' }} aria-label={`Explicación animada: ${typeof children === 'string' ? children : id}`}>
      {children}<CircleHelp size={14} className="ml-1 inline-block align-[-2px]" style={{ color: claro ? '#d4ff3a' : '#ff5a00' }} aria-hidden="true" />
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

/** Tarjeta grande de una explicación (para la sección «Todo lo que necesitas saber»). */
export function TarjetaSaber({ id, n }: { id: string; n: number }) {
  const { abrir } = useExplicador(); const e = EXPLICACION_POR_ID[id]; const Ico = ICONOS[e.icono]
  return (
    <button type="button" onClick={() => abrir(id)} data-origen={`Saber · ${e.titulo}`.slice(0, 60)} className="group flex h-full flex-col items-start rounded-[28px] border p-5 text-left transition-transform hover:-translate-y-1 sm:p-6" style={{ background: '#07090d', color: '#e8f3ff', borderColor: 'rgba(255,90,0,.35)' }}>
      <span className="flex w-full items-center justify-between"><span className="flex h-12 w-12 items-center justify-center rounded-[14px]" style={{ background: 'linear-gradient(135deg,#ff2a00,#ffc400)', color: '#140600' }}><Ico size={24} /></span><span className="text-[12px] tracking-[0.18em]" style={{ fontFamily: MONO, color: '#d4ff3a' }}>{String(n).padStart(2, '0')}</span></span>
      <span className="mt-4 text-[24px] uppercase leading-[1]" style={{ fontFamily: ANTON }}>{e.titulo}</span>
      <span className="mt-2 text-[15px] leading-[1.45]" style={{ color: 'rgba(232,243,255,.75)' }}>{e.resumen}</span>
      <span className="mt-auto flex items-center gap-1.5 pt-4 text-[13px] uppercase tracking-[0.14em]" style={{ fontFamily: MONO, color: '#ff7a00' }}><Play size={14} /> {videoDe(e) ? 'Ver el video' : 'Ver la explicación'}</span>
    </button>
  )
}
