'use client'

// Popups con animación que explican cada cosa de /aportantes (fideicomiso, cómo recibes tu parte, papeles…). Un motor de escenas: los
// actores (íconos) se mueven, aparecen y se conectan paso a paso; avanza solo y se puede pausar, volver o saltar. Los contenidos viven en
// src/data/aportantes-explicaciones.ts. Si una explicación trae `video`, se ve el video; si no, la animación.
// Uso: <ProveedorExplicador wa=…> envuelve la página; <Saber id="fideicomiso">fideicomiso</Saber> abre el popup desde el texto.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Banknote, BadgeCheck, CalendarCheck, ChartPie, ChevronLeft, ChevronRight, CircleHelp, Coins, Building2, FileSignature, FileText, Gavel, HardHat, House, KeyRound, Landmark, Layers, MapPin, Pause, Play, Receipt, Ruler, Scale, Search, ShieldCheck, Stamp, User, Video, X, Hourglass, Handshake, type LucideIcon } from 'lucide-react'
import { EXPLICACION_POR_ID, type Icono, type Tono } from '@/data/aportantes-explicaciones'

const ANTON = 'var(--font-anton), Impact, sans-serif'
const MONO = 'var(--font-mono-cine), ui-monospace, monospace'
const ICONOS: Record<Icono, LucideIcon> = {
  terreno: MapPin, tu: User, fiduciaria: Landmark, empresa: Building2, obra: HardHat, firma: FileSignature, monedas: Coins, torta: ChartPie, casa: House, regla: Ruler,
  balanza: Scale, papel: FileText, escudo: ShieldCheck, apreton: Handshake, video: Video, agenda: CalendarCheck, lupa: Search, casco: HardHat, predial: Receipt, llave: KeyRound,
  capas: Layers, sello: Stamp, mapa: MapPin, edificio: Building2, reloj: Hourglass,
}
void Banknote; void BadgeCheck; void Gavel
const TONOS: Record<Tono, { fondo: string; texto: string; borde: string }> = {
  lava: { fondo: 'linear-gradient(135deg,#ff2a00,#ff7a00 60%,#ffc400)', texto: '#140600', borde: '#ff5a00' },
  lima: { fondo: '#d4ff3a', texto: '#15170f', borde: '#d4ff3a' },
  noche: { fondo: '#141a24', texto: '#e8f3ff', borde: '#3a4a60' },
  caqui: { fondo: '#e9e7df', texto: '#15170f', borde: '#cfccbf' },
}

interface Ctx { abrir: (id: string) => void }
const Contexto = createContext<Ctx>({ abrir: () => undefined })
export const useExplicador = () => useContext(Contexto)

/** Texto que abre una explicación animada: «fideicomiso» con su signo de pregunta. */
export function Saber({ id, children, claro = false }: { id: string; children: React.ReactNode; claro?: boolean }) {
  const { abrir } = useExplicador()
  return (
    <button type="button" onClick={() => abrir(id)} className="inline-flex items-baseline gap-1 underline decoration-dotted underline-offset-4 hover:decoration-solid" style={{ color: 'inherit', font: 'inherit' }} aria-label={`Explicación animada: ${typeof children === 'string' ? children : id}`}>
      {children}<CircleHelp size={14} className="self-center" style={{ color: claro ? '#d4ff3a' : '#ff5a00' }} aria-hidden="true" />
    </button>
  )
}

function Escena({ id, paso }: { id: string; paso: number }) {
  const e = EXPLICACION_POR_ID[id]
  const pos = useMemo(() => {
    const r: Record<string, { x: number; y: number; visible: boolean }> = {}
    for (const k of Object.keys(e.actores)) {
      // Se queda donde estuvo por última vez y solo se ve en los pasos donde aparece.
      let p: [number, number] | undefined
      for (let i = paso; i >= 0 && !p; i--) p = e.pasos[i].pos[k]
      r[k] = { x: p ? p[0] : 50, y: p ? p[1] : 50, visible: !!e.pasos[paso].pos[k] }
    }
    return r
  }, [e, paso])
  const p = e.pasos[paso]
  return (
    <div className="relative aspect-[16/9.5] w-full overflow-hidden rounded-[20px] border sm:aspect-[16/7.2]" style={{ background: '#0d1117', borderColor: 'rgba(232,243,255,.14)', backgroundImage: 'radial-gradient(rgba(232,243,255,.08) 1px, transparent 1px)', backgroundSize: '22px 22px' }}>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {(p.enlaces || []).map(([a, b], i) => {
          const A = pos[a], B = pos[b]
          if (!A || !B || !A.visible || !B.visible) return null
          return <line key={`${paso}-${i}`} x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke="#ff5a00" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="1.2 3.2" vectorEffect="non-scaling-stroke" style={{ animation: 'ex-fluye 1.1s linear infinite' }} />
        })}
      </svg>
      {(p.enlaces || []).map(([a, b, et], i) => {
        const A = pos[a], B = pos[b]
        if (!et || !A || !B || !A.visible || !B.visible) return null
        return <span key={`${paso}-e${i}`} className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-2.5 py-1 text-[10px] sm:text-[12px] uppercase tracking-[0.12em]" style={{ left: `${(A.x + B.x) / 2}%`, top: `${(A.y + B.y) / 2}%`, background: '#07090d', color: '#d4ff3a', border: '1px solid rgba(212,255,58,.4)', fontFamily: MONO, animation: 'ex-sube .6s ease-out both .3s' }}>{et}</span>
      })}
      {Object.entries(e.actores).map(([k, a]) => {
        const q = pos[k], t = TONOS[a.tono || 'noche'], Ico = ICONOS[a.icono], on = (p.resalta || []).includes(k)
        return (
          <div key={k} className="absolute" style={{ left: `${q.x}%`, top: `${q.y}%`, opacity: q.visible ? 1 : 0, transform: `translate(-50%,-50%) scale(${q.visible ? (on ? 1.08 : 1) : 0.6})`, transition: 'left .9s cubic-bezier(.2,.7,.2,1), top .9s cubic-bezier(.2,.7,.2,1), opacity .6s, transform .6s cubic-bezier(.34,1.56,.64,1)', pointerEvents: 'none' }}>
            <span className="flex h-[clamp(44px,8vw,72px)] w-[clamp(44px,8vw,72px)] items-center justify-center rounded-[18px] border-2" style={{ background: t.fondo, color: t.texto, borderColor: t.borde, boxShadow: on ? '0 0 0 4px rgba(255,90,0,.35), 0 0 36px rgba(255,90,0,.45)' : 'none', animation: on ? 'ex-late 1.6s ease-in-out infinite' : 'none' }}><Ico size={30} strokeWidth={2} /></span>
            <span className="absolute left-1/2 top-full mt-1.5 w-[clamp(90px,16vw,150px)] -translate-x-1/2 text-center text-[10px] sm:text-[13px] leading-tight" style={{ color: '#e8f3ff', fontFamily: MONO, fontWeight: 500 }}>{a.etiqueta}</span>
          </div>
        )
      })}
    </div>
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
  const [paso, setPaso] = useState(0)
  const [juega, setJuega] = useState(true)
  const raiz = useRef<HTMLDivElement>(null)
  const n = e.pasos.length
  useEffect(() => {
    if (!juega || paso >= n - 1) return
    const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducir) return
    const t = window.setTimeout(() => setPaso((v) => Math.min(n - 1, v + 1)), 6500)
    return () => window.clearTimeout(t)
  }, [juega, paso, n])
  useEffect(() => {
    const tecla = (ev: KeyboardEvent) => { if (ev.key === 'Escape') cerrar(); if (ev.key === 'ArrowRight') setPaso((v) => Math.min(n - 1, v + 1)); if (ev.key === 'ArrowLeft') setPaso((v) => Math.max(0, v - 1)) }
    window.addEventListener('keydown', tecla)
    const antes = document.body.style.overflow; document.body.style.overflow = 'hidden'
    raiz.current?.focus()
    return () => { window.removeEventListener('keydown', tecla); document.body.style.overflow = antes }
  }, [cerrar, n])
  const p = e.pasos[paso]
  const Ico = ICONOS[e.icono]
  return (
    <div data-ex ref={raiz} tabIndex={-1} role="dialog" aria-modal="true" aria-label={e.titulo} className="fixed inset-0 z-[70] flex items-end justify-center bg-black/75 outline-none sm:items-center sm:p-6" onClick={cerrar} data-lenis-prevent>
      <style>{ESTILO}</style>
      <div className="relative max-h-[96svh] w-full max-w-[820px] overflow-y-auto rounded-t-[28px] p-5 sm:rounded-[28px] sm:p-8" style={{ background: '#07090d', color: '#e8f3ff', animation: 'ex-entra .45s cubic-bezier(.2,.7,.2,1) both', border: '1px solid rgba(255,90,0,.35)', boxShadow: '0 0 80px rgba(255,90,0,.18)' }} onClick={(ev) => ev.stopPropagation()}>
        <button type="button" onClick={cerrar} aria-label="Cerrar" className="absolute right-3 top-3 rounded-full p-2.5" style={{ background: 'rgba(232,243,255,.1)' }}><X size={20} /></button>
        <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: '#d4ff3a' }}><Ico size={15} /> Explicación animada · {paso + 1} de {n}</p>
        <h3 className="mt-2 pr-10 text-[26px] sm:text-[34px] uppercase leading-[0.98]" style={{ fontFamily: ANTON }}>{e.titulo}</h3>
        <div className="mt-4">
          {e.video ? <video src={e.video} controls playsInline className="w-full rounded-[20px]" /> : <Escena id={id} paso={paso} />}
        </div>
        <div className="mt-4 min-h-[104px]" key={paso} style={{ animation: 'ex-texto .5s ease-out both' }}>
          <p className="text-[22px] sm:text-[28px] uppercase leading-[1.02]" style={{ fontFamily: ANTON, color: '#ff7a00' }}>{p.titulo}</p>
          <p className="mt-2 max-w-[62ch] text-[16px] sm:text-[18px] leading-[1.5]" style={{ color: 'rgba(232,243,255,.9)' }}>{p.texto}</p>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <button type="button" onClick={() => setPaso((v) => Math.max(0, v - 1))} disabled={paso === 0} aria-label="Paso anterior" className="rounded-full p-3 disabled:opacity-30" style={{ background: 'rgba(232,243,255,.1)' }}><ChevronLeft size={20} /></button>
          <button type="button" onClick={() => setJuega((v) => !v)} aria-label={juega ? 'Pausar' : 'Reproducir'} className="rounded-full p-3" style={{ background: 'rgba(232,243,255,.1)' }}>{juega && paso < n - 1 ? <Pause size={20} /> : <Play size={20} />}</button>
          <button type="button" onClick={() => { setPaso((v) => Math.min(n - 1, v + 1)) }} disabled={paso === n - 1} aria-label="Paso siguiente" className="rounded-full p-3 disabled:opacity-30" style={{ background: 'rgba(232,243,255,.1)' }}><ChevronRight size={20} /></button>
          <div className="ml-2 flex flex-1 gap-1.5" aria-hidden="true">{e.pasos.map((_, i) => <button key={i} type="button" onClick={() => setPaso(i)} tabIndex={-1} className="h-1.5 flex-1 rounded-full" style={{ background: i <= paso ? '#ff5a00' : 'rgba(232,243,255,.18)' }} />)}</div>
        </div>
        {e.aviso && <p className="mt-5 rounded-[14px] border p-3.5 text-[13px] leading-[1.5]" style={{ borderColor: 'rgba(232,243,255,.18)', color: 'rgba(232,243,255,.75)' }}>{e.aviso}</p>}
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
    <button type="button" onClick={() => abrir(id)} data-origen={`Saber · ${e.titulo}`.slice(0, 60)} className="group flex h-full flex-col items-start rounded-[24px] border p-5 text-left transition-transform hover:-translate-y-1 sm:p-6" style={{ background: '#07090d', color: '#e8f3ff', borderColor: 'rgba(255,90,0,.35)' }}>
      <span className="flex w-full items-center justify-between"><span className="flex h-12 w-12 items-center justify-center rounded-[14px]" style={{ background: 'linear-gradient(135deg,#ff2a00,#ffc400)', color: '#140600' }}><Ico size={24} /></span><span className="text-[12px] tracking-[0.18em]" style={{ fontFamily: MONO, color: '#d4ff3a' }}>{String(n).padStart(2, '0')}</span></span>
      <span className="mt-4 text-[24px] uppercase leading-[1]" style={{ fontFamily: ANTON }}>{e.titulo}</span>
      <span className="mt-2 text-[15px] leading-[1.45]" style={{ color: 'rgba(232,243,255,.75)' }}>{e.resumen}</span>
      <span className="mt-auto flex items-center gap-1.5 pt-4 text-[13px] uppercase tracking-[0.14em]" style={{ fontFamily: MONO, color: '#ff7a00' }}><Play size={14} /> Ver animación</span>
    </button>
  )
}
