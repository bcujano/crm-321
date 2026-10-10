'use client'

// Estilo «Vibrante»: pop de redes sociales. Bordes negros gruesos con sombra dura, colores planos (coral, violeta, amarillo),
// collage de fotos tipo polaroid, cinta que corre, «¿Te pasa esto?» como chat de WhatsApp (dolores reales del diagnóstico),
// programa en tarjetas-sticker y el precio como una entrada de evento. Bricolage Grotesque. Misma funcionalidad (`k`).
import { ArrowRight, Check, MessageCircle, X } from 'lucide-react'
import { noEsParaTiSi } from '@/lib/academy/diagnostico'
import { MediaCuadro, Reveal, diaMes, dinero, dos, doloresDe, mayuscula, modalidadDe, rangoDias, rangoHoras, useCuenta, type KitLanding } from './comun'

const CREMA = '#fff4e6', CORAL = '#ff5a36', VIOLETA = '#5b2bff', AMARILLO = '#ffd23f', MENTA = '#3ddc97', TINTA = '#1d1135'
const BRIC = { fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", system-ui, sans-serif' }
const DURO = (c = TINTA, n = 5): React.CSSProperties => ({ border: `2.5px solid ${TINTA}`, boxShadow: `${n}px ${n}px 0 ${c}` })
const COLORES = [AMARILLO, '#ffb4a2', '#c9b8ff', '#a8f0d1', '#ffe08a', '#bde0fe']

function CuentaPop({ hasta }: { hasta: string }) {
  const c = useCuenta(hasta)
  if (!c) return null
  return <div className="flex flex-wrap gap-2">{[[c.d, 'días'], [c.h, 'hrs'], [c.m, 'min'], [c.s, 'seg']].map(([v, e], i) => <div key={i} className="rounded-xl bg-white px-3 py-2 text-center" style={DURO(TINTA, 3)}><div className="text-2xl font-extrabold tabular-nums">{dos(Number(v))}</div><div className="text-[10px] font-bold uppercase">{e}</div></div>)}</div>
}

export default function CuerpoVibrante({ k }: { k: KitLanding }) {
  const { d, pub, ahorro, totalDe } = k
  const abierto = !!d.etapa && !d.cerrado
  const sp = d.speaker
  const aprenderas = d.landing.aprenderas || [], paraQuien = d.landing.para_quien || [], incluye = d.landing.incluye || []
  const noEs = noEsParaTiSi(d.madurez_maxima, d.madurez_minima)
  const dolores = doloresDe(k)
  const lista = d.precio_lista && d.etapa && d.precio_lista > d.etapa.precio ? d.precio_lista : null // el tachado es el precio normal en efectivo, como el grande
  const cinta = [modalidadDe(d.modalidad), d.fecha_inicio ? rangoDias(d.fecha_inicio, d.fecha_fin) : '', d.duracion_horas ? `${d.duracion_horas} horas` : '', ...incluye, d.lugar || ''].filter(Boolean)
  const fotosCollage = [d.fotos.hero, d.fotos.speaker, d.fotos.cierre].filter(Boolean)
  const Boton = ({ texto = '¡Quiero mi lugar!', color = CORAL }: { texto?: string; color?: string }) => (
    <button onClick={k.pagar} className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl px-8 text-lg font-extrabold text-white transition hover:-translate-y-0.5 active:translate-y-0.5" style={{ background: color, ...DURO() }}>{texto} <ArrowRight size={20} strokeWidth={3} /></button>
  )
  const H2 = ({ children, centro = false }: { children: React.ReactNode; centro?: boolean }) => <h2 className={`text-4xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl ${centro ? 'text-center' : ''}`}>{children}</h2>

  return (
    <div style={{ ...BRIC, background: CREMA, color: TINTA }}>
      <style>{`@keyframes aca-cinta{from{transform:translateX(0)}to{transform:translateX(-50%)}} .aca-cinta{animation:aca-cinta 28s linear infinite} @media (prefers-reduced-motion:reduce){.aca-cinta{animation:none}}`}</style>

      {/* Encabezado */}
      <header className="sticky top-0 z-40 border-b-[2.5px] backdrop-blur" style={{ background: 'rgba(255,244,230,.92)', borderColor: TINTA }}>
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {d.marca.logo_url ? <img src={d.marca.logo_url} alt={d.marca.nombre} className="h-10 w-auto" /> : <span className="text-xl font-extrabold">{d.marca.nombre}</span>}
          {abierto && <button onClick={k.pagar} className="-rotate-2 rounded-full px-5 py-2 text-sm font-extrabold" style={{ background: AMARILLO, ...DURO(TINTA, 3) }}>Reserva aquí</button>}
        </div>
      </header>

      {/* Hero: título con marcador + collage */}
      <section ref={k.heroRef} className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.1fr_.9fr] lg:pt-16">
        <div>
          <div className="flex flex-wrap gap-2">
            <span className="rotate-[-2deg] rounded-full px-4 py-1.5 text-sm font-extrabold text-white" style={{ background: VIOLETA, ...DURO(TINTA, 3) }}>{modalidadDe(d.modalidad)}</span>
            {d.fecha_inicio && <span className="rotate-[1.5deg] rounded-full bg-white px-4 py-1.5 text-sm font-extrabold" style={DURO(TINTA, 3)}>{rangoDias(d.fecha_inicio, d.fecha_fin)}</span>}
          </div>
          <h1 className="mt-7 text-[2.8rem] font-extrabold leading-[.98] tracking-tight sm:text-6xl lg:text-[4.6rem]">
            <span className="[box-decoration-break:clone] px-1" style={{ background: `linear-gradient(transparent 58%, ${AMARILLO} 58%, ${AMARILLO} 92%, transparent 92%)` }}>{d.landing.hero_titulo || d.titulo}</span>
          </h1>
          {d.landing.promesa && <p className="mt-6 max-w-xl text-xl font-medium">{d.landing.promesa}</p>}
          {abierto && d.etapa ? (
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Boton />
              <div className="leading-tight"><p className="text-3xl font-extrabold">{dinero(d.etapa.precio)} {lista && <span className="text-lg font-bold line-through opacity-50">{dinero(lista)}</span>}</p><p className="text-sm font-semibold opacity-70">{d.etapa.nombre}{d.etapa.hasta ? ` · hasta el ${diaMes(d.etapa.hasta)}` : ''}{ahorro > 0 ? ` · tarjeta ${dinero(pub)}` : ''}</p></div>
            </div>
          ) : <p className="mt-8 text-xl font-bold">{d.cerrado ? 'Inscripciones cerradas' : d.proxima_etapa?.desde ? `Abre el ${diaMes(d.proxima_etapa.desde)}` : 'Próximamente'}</p>}
        </div>

        <div className="relative mx-auto h-[440px] w-full max-w-[460px] sm:h-[520px]">
          {fotosCollage[0] && (
            <div className="absolute left-[6%] top-0 w-[68%] rotate-[-3deg] rounded-[28px] bg-white p-2.5" style={DURO(VIOLETA, 8)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={fotosCollage[0]} alt={sp?.nombre || d.titulo} fetchPriority="high" className="aspect-[4/5] w-full rounded-[20px] object-cover" style={{ objectPosition: '50% 18%' }} />
            </div>
          )}
          {fotosCollage[1] && (
            <div className="absolute bottom-6 right-0 w-[44%] rotate-[5deg] bg-white p-2 pb-8" style={DURO(CORAL, 6)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={fotosCollage[1]} alt="" loading="lazy" className="aspect-square w-full object-cover" style={{ objectPosition: '50% 20%' }} />
            </div>
          )}
          {d.duracion_horas && <span className="absolute bottom-0 left-0 rotate-[-6deg] rounded-2xl px-4 py-3 text-lg font-extrabold" style={{ background: MENTA, ...DURO(TINTA, 4) }}>{d.duracion_horas} horas{d.sesiones ? ` · ${d.sesiones} sesiones` : ''}</span>}
        </div>
      </section>

      {/* Cinta que corre */}
      {cinta.length > 0 && (
        <div className="overflow-hidden border-y-[2.5px] py-3 text-white" style={{ background: VIOLETA, borderColor: TINTA }}>
          <div className="aca-cinta flex w-max gap-8 whitespace-nowrap text-xl font-extrabold uppercase">
            {[...cinta, ...cinta, ...cinta, ...cinta].map((x, i) => <span key={i} className="flex items-center gap-8">{x}<span style={{ color: AMARILLO }}>✦</span></span>)}
          </div>
        </div>
      )}

      {/* ¿Te pasa esto? como chat */}
      {dolores.length > 0 && (
        <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
          <Reveal><H2 centro>¿Te pasa esto?</H2></Reveal>
          <div className="mt-10 grid gap-3 rounded-[28px] p-5 sm:p-7" style={{ background: '#e8ded1', ...DURO() }}>
            {dolores.map((x, i) => (
              <Reveal key={i} delay={i * 120}><div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white px-4 py-3 text-[17px] font-medium shadow-sm">{x}</div></Reveal>
            ))}
            {aprenderas[0] && (
              <Reveal delay={dolores.length * 120}><div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm px-4 py-3 text-[17px] font-semibold shadow-sm" style={{ background: '#d9fdd3' }}>En el taller vas a {aprenderas[0].charAt(0).toLowerCase() + aprenderas[0].slice(1)}.</div></Reveal>
            )}
          </div>
        </section>
      )}

      {/* Logros en tarjetas de colores */}
      {aprenderas.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <Reveal><H2>Lo que vas a lograr</H2></Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {aprenderas.map((a, i) => (
              <Reveal key={i} delay={Math.min(i, 5) * 70}>
                <div className="flex h-full gap-4 rounded-3xl p-6" style={{ background: COLORES[i % COLORES.length], ...DURO(), transform: `rotate(${i % 3 === 0 ? -1 : i % 3 === 1 ? 1 : 0}deg)` }}>
                  <span className="text-4xl font-extrabold leading-none">{dos(i + 1)}</span>
                  <p className="text-lg font-bold leading-snug">{a}</p>
                </div>
              </Reveal>
            ))}
          </div>
          {abierto && <div className="mt-12"><Boton texto="¡Me apunto!" color={VIOLETA} /></div>}
        </section>
      )}

      {/* Programa: stickers con desplazamiento en móvil */}
      {d.malla.length > 0 && (
        <section className="py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6"><Reveal><H2>El plan, módulo por módulo</H2>{d.fecha_inicio && <p className="mt-3 text-lg font-semibold opacity-70">{rangoDias(d.fecha_inicio, d.fecha_fin)} · {rangoHoras(d.fecha_inicio, d.fecha_fin)}</p>}</Reveal></div>
          <div className="mt-10 flex snap-x gap-5 overflow-x-auto px-4 pb-6 sm:px-6 lg:mx-auto lg:grid lg:max-w-6xl lg:grid-cols-3 lg:overflow-visible">
            {d.malla.map((m, i) => (
              <div key={i} className="w-[78%] shrink-0 snap-start rounded-3xl bg-white p-6 sm:w-[46%] lg:w-auto" style={DURO(COLORES[i % COLORES.length] === AMARILLO ? CORAL : VIOLETA)}>
                <div className="flex items-center justify-between"><span className="rounded-full px-3 py-1 text-sm font-extrabold" style={{ background: COLORES[i % COLORES.length], border: `2px solid ${TINTA}` }}>Módulo {i + 1}</span><span className="text-sm font-bold opacity-70">{String(m.horas).replace('.', ',')} h</span></div>
                <p className="mt-4 text-xl font-extrabold leading-tight">{m.titulo}</p>
                {m.temas?.length > 0 && <ul className="mt-3 grid gap-1.5 text-sm font-medium opacity-80">{m.temas.slice(0, 4).map((t, j) => <li key={j}>• {t}</li>)}</ul>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Speaker en polaroid */}
      {sp && (
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 md:grid-cols-2">
          {sp.foto && (
            <Reveal>
              <div className="relative mx-auto max-w-sm rotate-[-3deg] bg-white p-3 pb-14" style={DURO(VIOLETA, 8)}>
                <span className="absolute -top-4 left-1/2 h-8 w-28 -translate-x-1/2 rotate-2" style={{ background: 'rgba(255,210,63,.85)' }} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={d.fotos.speaker || sp.foto} alt={sp.nombre} loading="lazy" className="aspect-square w-full object-cover" style={{ objectPosition: '50% 20%' }} />
              </div>
              <p className="mt-4 text-center text-2xl font-extrabold">{sp.nombre}</p>
            </Reveal>
          )}
          <Reveal delay={100}>
            <span className="inline-block rotate-[-2deg] rounded-full px-4 py-1.5 text-sm font-extrabold" style={{ background: AMARILLO, ...DURO(TINTA, 3) }}>Tu profe</span>
            <h2 className="mt-5 text-5xl font-extrabold leading-none tracking-tight sm:text-6xl">{sp.nombre}</h2>
            {d.landing.speaker_titulo && <p className="mt-3 text-lg font-semibold opacity-75">{d.landing.speaker_titulo.replace(/\s+,/g, ',')}</p>}
            {(d.landing.speaker_stats || []).length > 0 && <div className="mt-7 flex flex-wrap gap-4">{d.landing.speaker_stats!.map((s, i) => <div key={i} className="rounded-2xl px-5 py-4" style={{ background: i % 2 ? '#c9b8ff' : '#a8f0d1', ...DURO(TINTA, 4) }}><p className="text-4xl font-extrabold">{s.valor}</p><p className="text-sm font-bold">{s.etiqueta}</p></div>)}</div>}
            {(d.landing.speaker_credenciales || []).length > 0 && <div className="mt-6 flex flex-wrap gap-2">{d.landing.speaker_credenciales!.map((c, i) => <span key={i} className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold" style={{ border: `2px solid ${TINTA}` }}>{c}</span>)}</div>}
          </Reveal>
        </section>
      )}

      {/* Para quién / no */}
      {(paraQuien.length > 0 || noEs) && (
        <section className="mx-auto grid max-w-6xl gap-6 px-4 py-12 sm:px-6 md:grid-cols-2">
          {paraQuien.length > 0 && <div className="rounded-3xl p-7" style={{ background: '#a8f0d1', ...DURO() }}><p className="text-2xl font-extrabold">Sí es para ti</p><ul className="mt-5 grid gap-3">{paraQuien.map((p, i) => <li key={i} className="flex gap-3 text-lg font-semibold"><Check size={22} strokeWidth={3} className="shrink-0" />{p}</li>)}</ul></div>}
          {noEs && <div className="rounded-3xl p-7" style={{ background: '#ffb4a2', ...DURO() }}><p className="text-2xl font-extrabold">Todavía no es para ti</p><ul className="mt-5 grid gap-3"><li className="flex gap-3 text-lg font-semibold"><X size={22} strokeWidth={3} className="shrink-0" />{mayuscula(noEs)}.</li></ul><p className="mt-4 font-medium opacity-80">Pronto abrimos uno para tu nivel.</p></div>}
        </section>
      )}

      {/* La entrada (precio) */}
      {abierto && d.etapa && (
        <section className="mx-auto max-w-4xl px-4 py-20 sm:px-6">
          <Reveal><H2 centro>Tu entrada</H2></Reveal>
          <div className="mt-10 grid overflow-hidden rounded-[28px] md:grid-cols-[1.4fr_1fr]" style={DURO(CORAL, 8)}>
            <div className="relative bg-white p-7 sm:p-9">
              <p className="text-sm font-extrabold uppercase tracking-widest" style={{ color: VIOLETA }}>{d.titulo}</p>
              <div className="mt-5 grid grid-cols-2 gap-4 text-sm font-semibold">
                {d.fecha_inicio && <div><p className="opacity-50">Fechas</p><p className="text-base font-bold">{rangoDias(d.fecha_inicio, d.fecha_fin)}</p></div>}
                {d.fecha_inicio && <div><p className="opacity-50">Hora</p><p className="text-base font-bold">{rangoHoras(d.fecha_inicio, d.fecha_fin)}</p></div>}
                {d.lugar && <div className="col-span-2"><p className="opacity-50">Lugar</p><p className="text-base font-bold">{d.lugar}</p></div>}
              </div>
              {d.etapa.hasta && <div className="mt-6"><p className="mb-2 text-sm font-bold">Este precio se acaba en</p><CuentaPop hasta={d.etapa.hasta} /></div>}
            </div>
            <div className="relative flex flex-col justify-center gap-3 border-t-[2.5px] border-dashed p-7 text-white md:border-l-[2.5px] md:border-t-0" style={{ background: VIOLETA, borderColor: TINTA }}>
              <p className="text-sm font-bold uppercase opacity-80">{d.etapa.nombre} · admite 1</p>
              <p className="text-6xl font-extrabold leading-none">{dinero(d.etapa.precio)}</p>
              {ahorro > 0 && <p className="text-sm font-semibold opacity-90">Ahorras {dinero(ahorro)} pagando en efectivo o transferencia · con tarjeta {dinero(pub)}</p>}
              <button onClick={k.pagar} className="mt-3 rounded-2xl py-4 text-lg font-extrabold" style={{ background: AMARILLO, color: TINTA, border: `2.5px solid ${TINTA}` }}>¡La quiero!</button>
            </div>
          </div>
          {d.etapas.filter((e) => e.estado === 'proxima').length > 0 && <p className="mt-6 text-center font-semibold opacity-70">Después sube: {d.etapas.filter((e) => e.estado === 'proxima').map((e) => `${dinero(e.precio)}${e.desde ? ` desde el ${diaMes(e.desde)}` : ''}`).join(' · ')}</p>}
        </section>
      )}

      {(d.landing.faq || []).length > 0 && (
        <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
          <Reveal><H2>Preguntas</H2></Reveal>
          <div className="mt-8 grid gap-3">{d.landing.faq!.map((f, i) => (
            <details key={i} className="group rounded-2xl bg-white px-5 py-4" style={DURO(TINTA, 3)}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold">{f.q}<span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xl font-extrabold transition group-open:rotate-45" style={{ background: AMARILLO, border: `2px solid ${TINTA}` }}>+</span></summary>
              <p className="mt-3 font-medium opacity-80">{f.a}</p>
            </details>
          ))}</div>
        </section>
      )}

      {d.auspiciantes.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-10 text-center sm:px-6">
          <p className="font-extrabold">Nos respaldan</p>
          <div className="mt-5 flex flex-wrap justify-center gap-4">{d.auspiciantes.map((a, i) => a.logo_url
            // eslint-disable-next-line @next/next/no-img-element
            ? <img key={i} src={a.logo_url} alt={a.nombre} title={a.nombre} loading="lazy" className="h-20 w-20 rounded-2xl bg-white object-cover" style={DURO(TINTA, 3)} />
            : <span key={i} className="rounded-2xl bg-white px-4 py-3 font-bold" style={DURO(TINTA, 3)}>{a.nombre}</span>)}</div>
        </section>
      )}

      {/* Cierre */}
      {abierto && d.etapa && (
        <section className="px-4 pb-16 pt-6 sm:px-6">
          <div className="mx-auto grid max-w-6xl overflow-hidden rounded-[32px] text-white md:grid-cols-2" style={{ background: CORAL, ...DURO(TINTA, 8) }}>
            <div className="p-8 sm:p-12">
              <h2 className="text-5xl font-extrabold leading-none tracking-tight sm:text-6xl">{d.landing.cta_texto || '¡Te esperamos!'}</h2>
              <p className="mt-4 text-xl font-bold">{dinero(d.etapa.precio)}{ahorro > 0 && <span className="text-[.7em] opacity-60"> (con tarjeta {dinero(pub)})</span>} · {d.etapa.nombre.toLowerCase()}</p>
              <div className="mt-8 flex flex-wrap gap-3"><button onClick={k.pagar} className="rounded-2xl px-7 py-4 text-lg font-extrabold" style={{ background: AMARILLO, color: TINTA, border: `2.5px solid ${TINTA}` }}>Reservar</button><a {...k.wa()} className="inline-flex items-center gap-2 rounded-2xl bg-[#25D366] px-6 py-4 text-lg font-extrabold" style={{ border: `2.5px solid ${TINTA}` }}><MessageCircle size={20} /> WhatsApp</a></div>
            </div>
            {d.fotos.cierre && <div className="relative min-h-[260px] border-t-[2.5px] md:border-l-[2.5px] md:border-t-0" style={{ borderColor: TINTA }}><MediaCuadro src={d.fotos.cierre} className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: '50% 20%' }} /></div>}
          </div>
        </section>
      )}
    </div>
  )
}
