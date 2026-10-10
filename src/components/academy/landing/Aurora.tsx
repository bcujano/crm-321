'use client'

// Estilo «Aurora»: lanzamiento de producto tecnológico. Navegación flotante en píldora, hero centrado con titular en degradado,
// la foto dentro de un marco de «ventana» con cifras del speaker a los lados (nunca encima), bento de logros,
// «ruta de aprendizaje» con nodos encendidos, precio en tarjeta luminosa. Space Grotesk. Misma funcionalidad (`k`).
import { ArrowRight, Brain, Lightbulb, MessageCircle, Rocket, ShieldCheck, Sparkles, Target, Wand2, Workflow, Check, X } from 'lucide-react'
import { noEsParaTiSi } from '@/lib/academy/diagnostico'
import { Reveal, diaMes, dinero, dos, mayuscula, modalidadDe, rangoDias, rangoHoras, useCuenta, type KitLanding } from './comun'

const FONDO = '#07051a', VIOLETA = '#8b5cf6', CIAN = '#22d3ee', ROSA = '#f472b6'
const GROT = { fontFamily: 'var(--font-grotesk), "Space Grotesk", system-ui, sans-serif' }
const VIDRIO: React.CSSProperties = { background: 'rgba(255,255,255,.045)', border: '1px solid rgba(255,255,255,.1)', backdropFilter: 'blur(14px)' }
const DEGRADADO = { backgroundImage: `linear-gradient(100deg, #fff 10%, #c4b5fd 45%, ${CIAN} 90%)`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' } as React.CSSProperties
const ICONOS = [Sparkles, Target, Wand2, Workflow, ShieldCheck, Lightbulb, Brain, Rocket]

function CuentaMono({ hasta }: { hasta: string }) {
  const c = useCuenta(hasta)
  if (!c) return null
  return (
    <div className="grid grid-cols-4 gap-2 font-mono">
      {[[c.d, 'días'], [c.h, 'h'], [c.m, 'min'], [c.s, 'seg']].map(([v, e]) => <div key={String(e)} className="rounded-xl py-3 text-center" style={VIDRIO}><div className="text-2xl font-semibold tabular-nums">{dos(Number(v))}</div><div className="text-[10px] uppercase tracking-widest text-white/50">{e}</div></div>)}
    </div>
  )
}

export default function CuerpoAurora({ k }: { k: KitLanding }) {
  const { d, pub, ahorro, totalDe } = k
  const abierto = !!d.etapa && !d.cerrado
  const sp = d.speaker
  const aprenderas = d.landing.aprenderas || [], paraQuien = d.landing.para_quien || []
  const noEs = noEsParaTiSi(d.madurez_maxima, d.madurez_minima)
  const stats = d.landing.speaker_stats || []
  const lista = d.precio_lista && d.etapa && d.precio_lista > d.etapa.precio ? d.precio_lista : null // el tachado es el precio normal en efectivo, como el grande
  const Brillo = ({ texto = 'Reservar mi lugar' }: { texto?: string }) => (
    <button onClick={k.pagar} className="group relative inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full px-8 text-[15px] font-semibold text-white" style={{ background: `linear-gradient(90deg, ${VIOLETA}, ${ROSA})`, boxShadow: `0 0 40px -6px ${VIOLETA}` }}>
      {texto} <ArrowRight size={17} className="transition group-hover:translate-x-0.5" />
    </button>
  )
  const Eyebrow = ({ children }: { children: React.ReactNode }) => <p className="text-center text-xs font-semibold uppercase tracking-[.3em]" style={{ color: CIAN }}>{children}</p>
  const H2 = ({ children }: { children: React.ReactNode }) => <h2 className="mx-auto mt-4 max-w-3xl text-center text-4xl font-semibold tracking-tight sm:text-5xl" style={DEGRADADO}>{children}</h2>

  return (
    <div className="relative overflow-hidden text-white" style={{ ...GROT, background: FONDO }}>
      {/* Resplandores de fondo */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[900px]" style={{ background: `radial-gradient(600px 380px at 20% 10%, ${VIOLETA}55, transparent 70%), radial-gradient(520px 360px at 85% 25%, ${CIAN}33, transparent 70%), radial-gradient(700px 400px at 50% 85%, ${ROSA}22, transparent 70%)` }} />
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[.06]" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '22px 22px' }} />

      {/* Navegación flotante */}
      <div className="sticky top-3 z-40 px-3">
        <nav className="mx-auto flex h-14 max-w-3xl items-center justify-between rounded-full px-3 pl-5" style={{ ...VIDRIO, background: 'rgba(12,9,36,.72)' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {d.marca.logo_blanco_url ? <img src={d.marca.logo_blanco_url} alt={d.marca.nombre} className="h-8 w-auto" /> : <span className="font-semibold">{d.marca.nombre}</span>}
          <div className="hidden items-center gap-6 text-sm text-white/70 md:flex">{d.malla.length > 0 && <a href="#ruta">Ruta</a>}{sp && <a href="#speaker">Speaker</a>}{abierto && <a href="#precio">Precio</a>}</div>
          {abierto ? <button onClick={k.pagar} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-black">Reservar</button> : <a {...k.wa()} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-black">WhatsApp</a>}
        </nav>
      </div>

      {/* Hero centrado */}
      <section ref={k.heroRef} className="relative mx-auto max-w-6xl px-4 pb-10 pt-16 text-center sm:px-6 sm:pt-24">
        <span className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium text-white/85" style={VIDRIO}><span className="h-1.5 w-1.5 rounded-full" style={{ background: CIAN, boxShadow: `0 0 10px ${CIAN}` }} />{modalidadDe(d.modalidad)}{d.fecha_inicio ? ` · ${rangoDias(d.fecha_inicio, d.fecha_fin)}` : ''}</span>
        <h1 className="mx-auto mt-7 max-w-4xl text-[2.7rem] font-semibold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl" style={DEGRADADO}>{d.landing.hero_titulo || d.titulo}</h1>
        {d.landing.promesa && <p className="mx-auto mt-6 max-w-2xl text-lg text-white/65">{d.landing.promesa}</p>}
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {abierto ? <Brillo /> : <span className="text-white/70">{d.cerrado ? 'Inscripciones cerradas' : d.proxima_etapa?.desde ? `Abre el ${diaMes(d.proxima_etapa.desde)}` : 'Próximamente'}</span>}
          {d.malla.length > 0 && <a href="#ruta" className="inline-flex min-h-[52px] items-center rounded-full px-7 text-[15px] font-medium text-white/85" style={VIDRIO}>Ver la ruta</a>}
        </div>
        {abierto && d.etapa && <p className="mt-4 text-sm text-white/50">{dinero(d.etapa.precio)}{ahorro > 0 && <span className="text-[.7em] opacity-60"> (con tarjeta {dinero(pub)})</span>} · {d.etapa.nombre.toLowerCase()}{d.etapa.hasta ? ` hasta el ${diaMes(d.etapa.hasta)}` : ''}</p>}

        {/* Ventana con la foto + cifras a los lados */}
        <div className="relative mx-auto mt-14 grid max-w-5xl items-center gap-5 lg:grid-cols-[1fr_minmax(0,420px)_1fr]">
          <div className="hidden flex-col gap-4 lg:flex">{stats.slice(0, 1).map((s, i) => <div key={i} className="rounded-2xl p-5 text-left" style={VIDRIO}><p className="text-4xl font-semibold" style={DEGRADADO}>{s.valor}</p><p className="mt-1 text-sm text-white/60">{s.etiqueta}</p></div>)}{d.fecha_inicio && <div className="rounded-2xl p-5 text-left" style={VIDRIO}><p className="text-xs uppercase tracking-widest text-white/50">Horario</p><p className="mt-1 text-lg font-semibold">{rangoHoras(d.fecha_inicio, d.fecha_fin)}</p></div>}</div>
          <div className="rounded-[22px] p-2" style={{ ...VIDRIO, boxShadow: `0 40px 120px -30px ${VIOLETA}` }}>
            <div className="flex items-center gap-1.5 px-3 py-2"><span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" /><span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" /><span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" /></div>
            {d.landing.hero_video
              ? <video src={d.landing.hero_video} autoPlay muted loop playsInline className="aspect-[4/5] w-full rounded-2xl object-cover" />
              // eslint-disable-next-line @next/next/no-img-element
              : d.fotos.hero ? <img src={d.fotos.hero} alt={sp?.nombre || d.titulo} fetchPriority="high" className="aspect-[4/5] w-full rounded-2xl object-cover" style={{ objectPosition: '50% 18%' }} /> : <div className="aspect-[4/5] rounded-2xl" style={{ background: `linear-gradient(135deg, ${VIOLETA}, ${CIAN})` }} />}
          </div>
          <div className="flex flex-col gap-4">{stats.slice(1, 2).map((s, i) => <div key={i} className="rounded-2xl p-5 text-left" style={VIDRIO}><p className="text-4xl font-semibold" style={DEGRADADO}>{s.valor}</p><p className="mt-1 text-sm text-white/60">{s.etiqueta}</p></div>)}{d.lugar && <div className="rounded-2xl p-5 text-left" style={VIDRIO}><p className="text-xs uppercase tracking-widest text-white/50">Lugar</p><p className="mt-1 text-lg font-semibold">{d.lugar}</p></div>}</div>
        </div>
      </section>

      {/* Respaldo */}
      {d.auspiciantes.length > 0 && (
        <section className="relative mx-auto max-w-5xl px-4 py-12 text-center">
          <p className="text-xs uppercase tracking-[.3em] text-white/40">Con el respaldo de</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-6">{d.auspiciantes.map((a, i) => a.logo_url
            // eslint-disable-next-line @next/next/no-img-element
            ? <img key={i} src={a.logo_url} alt={a.nombre} title={a.nombre} loading="lazy" className="h-12 w-12 rounded-xl object-cover opacity-80" />
            : <span key={i} className="text-white/60">{a.nombre}</span>)}</div>
        </section>
      )}

      {/* Bento de logros */}
      {aprenderas.length > 0 && (
        <section className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <Reveal><Eyebrow>Resultados</Eyebrow><H2>Lo que vas a lograr</H2></Reveal>
          <div className="mt-12 grid auto-rows-[minmax(150px,auto)] gap-4 md:grid-cols-6">
            {aprenderas.map((a, i) => {
              const Icono = ICONOS[i % ICONOS.length]
              const span = i === 0 ? 'md:col-span-4 md:row-span-2' : i === 1 ? 'md:col-span-2 md:row-span-2' : i % 5 === 2 ? 'md:col-span-3' : i % 5 === 3 ? 'md:col-span-3' : 'md:col-span-2'
              return (
                <Reveal key={i} delay={Math.min(i, 5) * 60} className={span}>
                  <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-3xl p-6" style={VIDRIO}>
                    {i === 0 && <div aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full blur-3xl" style={{ background: `${VIOLETA}66` }} />}
                    <span className="relative flex h-11 w-11 items-center justify-center rounded-xl" style={{ background: `linear-gradient(135deg, ${VIOLETA}, ${CIAN})` }}><Icono size={20} /></span>
                    <p className={`relative mt-8 font-medium leading-snug ${i === 0 ? 'text-2xl sm:text-3xl' : 'text-lg'}`}>{a}</p>
                  </div>
                </Reveal>
              )
            })}
          </div>
        </section>
      )}

      {/* Ruta de aprendizaje */}
      {d.malla.length > 0 && (
        <section id="ruta" className="relative mx-auto max-w-4xl scroll-mt-24 px-4 py-20 sm:px-6">
          <Reveal><Eyebrow>Ruta de aprendizaje</Eyebrow><H2>Módulo a módulo</H2>{d.fecha_inicio && <p className="mt-4 text-center text-white/55">{rangoDias(d.fecha_inicio, d.fecha_fin)} · {rangoHoras(d.fecha_inicio, d.fecha_fin)}</p>}</Reveal>
          <div className="relative mt-14">
            <span aria-hidden className="absolute bottom-4 left-[19px] top-4 w-[2px] md:left-1/2 md:-translate-x-1/2" style={{ background: `linear-gradient(${VIOLETA}, ${CIAN}, ${ROSA})` }} />
            <ol className="grid gap-8">
              {d.malla.map((m, i) => (
                <Reveal key={i} delay={Math.min(i, 5) * 70}>
                  <li className={`relative grid items-center gap-4 pl-14 md:grid-cols-2 md:pl-0 ${i % 2 ? 'md:[&>div]:col-start-2' : ''}`}>
                    <span className="absolute left-0 top-3 flex h-10 w-10 items-center justify-center rounded-full font-mono text-sm font-semibold md:left-1/2 md:-translate-x-1/2" style={{ background: FONDO, border: `2px solid ${CIAN}`, boxShadow: `0 0 18px ${CIAN}88` }}>{dos(i + 1)}</span>
                    <div className={`rounded-2xl p-5 ${i % 2 ? 'md:ml-10' : 'md:mr-10'}`} style={VIDRIO}>
                      <div className="flex items-baseline justify-between gap-3"><p className="text-lg font-semibold">{m.titulo}</p><span className="shrink-0 font-mono text-xs" style={{ color: CIAN }}>{String(m.horas).replace('.', ',')} h</span></div>
                      {m.temas?.length > 0 && <p className="mt-2 text-sm text-white/55">{m.temas.join(' · ')}</p>}
                    </div>
                  </li>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* Speaker */}
      {sp && (
        <section id="speaker" className="relative mx-auto max-w-6xl scroll-mt-24 px-4 py-20 sm:px-6">
          <div className="grid items-center gap-8 overflow-hidden rounded-[2rem] p-6 sm:p-10 md:grid-cols-[.8fr_1.2fr]" style={VIDRIO}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {(d.fotos.speaker || sp.foto) && <img src={d.fotos.speaker || sp.foto!} alt={sp.nombre} loading="lazy" className="aspect-[4/5] w-full rounded-3xl object-cover" style={{ objectPosition: '50% 20%' }} />}
            <div>
              <p className="text-xs font-semibold uppercase tracking-[.3em]" style={{ color: CIAN }}>Tu speaker</p>
              <h2 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl" style={DEGRADADO}>{sp.nombre}</h2>
              {d.landing.speaker_titulo && <p className="mt-2 text-white/65">{d.landing.speaker_titulo.replace(/\s+,/g, ',')}</p>}
              {(d.landing.speaker_credenciales || []).length > 0 && <div className="mt-6 flex flex-wrap gap-2">{d.landing.speaker_credenciales!.map((c, i) => <span key={i} className="rounded-full px-3 py-1.5 text-xs text-white/80" style={VIDRIO}>{c}</span>)}</div>}
            </div>
          </div>
        </section>
      )}

      {/* Para quién */}
      {(paraQuien.length > 0 || noEs) && (
        <section className="relative mx-auto grid max-w-5xl gap-4 px-4 py-12 sm:px-6 md:grid-cols-2">
          {paraQuien.length > 0 && <div className="rounded-3xl p-7" style={VIDRIO}><p className="font-semibold">Es para ti si eres</p><ul className="mt-5 grid gap-3">{paraQuien.map((p, i) => <li key={i} className="flex gap-3 text-white/80"><Check size={18} className="mt-0.5 shrink-0" style={{ color: CIAN }} />{p}</li>)}</ul></div>}
          {noEs && <div className="rounded-3xl p-7" style={VIDRIO}><p className="font-semibold">Todavía no es para ti si</p><ul className="mt-5 grid gap-3"><li className="flex gap-3 text-white/80"><X size={18} className="mt-0.5 shrink-0" style={{ color: ROSA }} />{mayuscula(noEs)}.</li></ul><p className="mt-4 text-sm text-white/45">Pronto abriremos uno para tu nivel.</p></div>}
        </section>
      )}

      {/* Precio luminoso */}
      {abierto && d.etapa && (
        <section id="precio" className="relative mx-auto max-w-xl scroll-mt-24 px-4 py-20">
          <div className="relative rounded-[2rem] p-[1.5px]" style={{ background: `linear-gradient(135deg, ${VIOLETA}, ${CIAN}, ${ROSA})`, boxShadow: `0 0 90px -20px ${VIOLETA}` }}>
            <div className="rounded-[calc(2rem-1.5px)] p-8 text-center" style={{ background: '#0d0a26' }}>
              <p className="text-xs font-semibold uppercase tracking-[.3em]" style={{ color: CIAN }}>{d.etapa.nombre}</p>
              <div className="mt-4 flex items-end justify-center gap-3"><span className="text-6xl font-semibold tracking-tight">{dinero(d.etapa.precio)}</span>{lista && <span className="mb-2 text-xl text-white/40 line-through">{dinero(lista)}</span>}</div>
              {ahorro > 0 && <p className="mt-2 text-sm text-white/60">Ahorras {dinero(ahorro)} pagando en efectivo o transferencia · con tarjeta {dinero(pub)}</p>}
              {d.etapa.hasta && <div className="mt-7"><p className="mb-3 text-xs uppercase tracking-widest text-white/50">Este precio termina en</p><CuentaMono hasta={d.etapa.hasta} /></div>}
              <div className="mt-8 grid"><Brillo /></div>
              {d.etapas.filter((e) => e.estado === 'proxima').map((e, i) => <p key={i} className="mt-3 text-sm text-white/45">{e.nombre}{e.desde ? ` desde el ${diaMes(e.desde)}` : ''}: {dinero(e.precio)}</p>)}
            </div>
          </div>
        </section>
      )}

      {(d.landing.faq || []).length > 0 && (
        <section className="relative mx-auto max-w-3xl px-4 py-16 sm:px-6">
          <Reveal><Eyebrow>Preguntas</Eyebrow></Reveal>
          <div className="mt-8 grid gap-3">{d.landing.faq!.map((f, i) => (
            <details key={i} className="group rounded-2xl px-6 py-5" style={VIDRIO}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">{f.q}<span className="text-xl text-white/50 transition group-open:rotate-45">+</span></summary>
              <p className="mt-3 text-white/60">{f.a}</p>
            </details>
          ))}</div>
        </section>
      )}

      {/* Cierre */}
      {abierto && d.etapa && (
        <section className="relative px-4 pb-24 pt-10 text-center">
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-80" style={{ background: `radial-gradient(500px 220px at 50% 100%, ${VIOLETA}55, transparent 70%)` }} />
          <h2 className="relative mx-auto max-w-2xl text-4xl font-semibold tracking-tight sm:text-6xl" style={DEGRADADO}>{d.landing.cta_texto || 'Asegura tu lugar'}</h2>
          <div className="relative mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"><Brillo /><a {...k.wa()} className="inline-flex min-h-[52px] items-center gap-2 rounded-full px-7 font-medium" style={VIDRIO}><MessageCircle size={17} /> WhatsApp</a></div>
        </section>
      )}
    </div>
  )
}
