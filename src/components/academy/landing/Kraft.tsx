'use client'

// Estilo «Kraft»: cuaderno de taller. Papel kraft con textura, titulares gruesos con cinta adhesiva, máquina de escribir
// (Courier Prime) para los datos, notas adhesivas (las «notas» del curso), flecha dibujada a mano hacia el botón,
// programa en una hoja rayada de cuaderno, speaker como credencial con cordón, precio como etiqueta colgante
// y preguntas en fichas. Anton + Caveat + Courier Prime. Misma funcionalidad (`k`).
import { noEsParaTiSi } from '@/lib/academy/diagnostico'
import { DISPLAY, MANO, MediaCuadro, Reveal, diaMes, dinero, dos, mayuscula, modalidadDe, rangoDias, rangoHoras, useCuenta, type KitLanding } from './comun'

const KRAFT = '#d8bb92', TINTA = '#1b1410', ROJO = '#e8501c', CREMA = '#fffaf0', AMARILLO = '#fde68a'
const MAQUINA = { fontFamily: 'var(--font-maquina), "Courier Prime", "Courier New", monospace' }
const RUIDO = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .32 0 0 0 0 .2 0 0 0 0 .08 0 0 0 .22 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`
const SOMBRA = (n = 6) => ({ border: `2px solid ${TINTA}`, boxShadow: `${n}px ${n}px 0 ${TINTA}` })
const Cinta = ({ className = '' }: { className?: string }) => <span aria-hidden className={`absolute h-7 w-24 ${className}`} style={{ background: 'rgba(250,224,120,.78)' }} />

/** Flecha dibujada a mano (SVG, sin texto). */
const Flecha = ({ className = '' }: { className?: string }) => (
  <svg aria-hidden viewBox="0 0 120 80" className={className} fill="none" stroke={ROJO} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 10c22 4 52 14 70 34 8 9 12 17 14 24" /><path d="M78 58l13 12 6-18" />
  </svg>
)

function CuentaMaquina({ hasta }: { hasta: string }) {
  const c = useCuenta(hasta)
  if (!c) return null
  return <span>{dos(c.d)}d · {dos(c.h)}h · {dos(c.m)}m · {dos(c.s)}s</span>
}

export default function CuerpoKraft({ k }: { k: KitLanding }) {
  const { d, pub, ahorro, totalDe } = k
  const abierto = !!d.etapa && !d.cerrado
  const sp = d.speaker
  const aprenderas = d.landing.aprenderas || [], paraQuien = d.landing.para_quien || [], incluye = d.landing.incluye || []
  const notas = d.landing.notas || []
  const noEs = noEsParaTiSi(d.madurez_maxima, d.madurez_minima)
  const lista = d.precio_lista && d.etapa && d.precio_lista > d.etapa.precio ? d.precio_lista : null // el tachado es el precio normal en efectivo, como el grande
  const Boton = ({ texto = 'Reservar mi lugar' }: { texto?: string }) => (
    <button onClick={k.pagar} className="inline-flex min-h-[56px] items-center justify-center px-8 text-lg uppercase tracking-wide text-white transition active:translate-x-1 active:translate-y-1" style={{ ...DISPLAY, background: ROJO, ...SOMBRA(5) }}>{texto}</button>
  )
  const Titulo = ({ children }: { children: React.ReactNode }) => (
    <h2 className="relative inline-block text-4xl sm:text-5xl" style={DISPLAY}>{children}<span className="absolute -bottom-2 left-0 h-[5px] w-2/3 -rotate-1 rounded" style={{ background: ROJO }} /></h2>
  )

  return (
    <div style={{ backgroundColor: KRAFT, backgroundImage: `${RUIDO}, radial-gradient(ellipse at 15% 0%, rgba(255,255,255,.32), transparent 55%)`, color: TINTA }}>
      <header className="sticky top-0 z-40 border-b-2 backdrop-blur" style={{ background: 'rgba(216,187,146,.92)', borderColor: TINTA }}>
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {d.marca.logo_url ? <img src={d.marca.logo_url} alt={d.marca.nombre} className="h-10 w-auto" /> : <span style={DISPLAY}>{d.marca.nombre}</span>}
          {abierto && <button onClick={k.pagar} className="rotate-[-2deg] px-4 py-1.5 text-sm uppercase text-white" style={{ ...DISPLAY, background: ROJO, ...SOMBRA(3) }}>Reservar</button>}
        </div>
      </header>

      {/* Portada: hoja de cuaderno + foto pegada con cinta */}
      <section ref={k.heroRef} className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.15fr_.85fr] lg:pt-16">
        <div>
          <p className="inline-block rotate-[-1.5deg] px-3 py-1 text-sm uppercase tracking-widest text-white" style={{ ...MAQUINA, background: TINTA }}>{modalidadDe(d.modalidad)}{d.fecha_inicio ? ` · ${rangoDias(d.fecha_inicio, d.fecha_fin)}` : ''}</p>
          <h1 className="mt-6 text-[3rem] sm:text-6xl lg:text-7xl" style={DISPLAY}>{d.landing.hero_titulo || d.titulo}</h1>
          {d.landing.promesa && <p className="mt-5 max-w-xl text-[1.9rem] leading-tight" style={{ ...MANO, color: ROJO }}>{d.landing.promesa}</p>}
          <div className="mt-6 grid max-w-xl gap-1 text-[15px]" style={MAQUINA}>
            {d.fecha_inicio && <p>FECHAS ..... {rangoDias(d.fecha_inicio, d.fecha_fin)}</p>}
            {d.fecha_inicio && <p>HORARIO .... {rangoHoras(d.fecha_inicio, d.fecha_fin)}</p>}
            {d.lugar && <p>LUGAR ...... {d.lugar}</p>}
            {d.duracion_horas && <p>DURACIÓN ... {d.duracion_horas} horas{d.sesiones ? ` / ${d.sesiones} sesiones` : ''}</p>}
          </div>
          {abierto ? (
            <div className="relative mt-9 flex flex-wrap items-center gap-5">
              <Boton />
              <a {...k.wa()} className="text-lg underline decoration-2 underline-offset-4" style={MAQUINA}>o por WhatsApp</a>
              <Flecha className="absolute -left-16 -top-14 hidden h-16 w-24 rotate-[8deg] lg:block" />
            </div>
          ) : <p className="mt-9 text-xl" style={MAQUINA}>{d.cerrado ? 'Inscripciones cerradas.' : d.proxima_etapa?.desde ? `Abre el ${diaMes(d.proxima_etapa.desde)}.` : 'Próximamente.'}</p>}
        </div>
        <div className="relative mx-auto w-full max-w-sm">
          <div className="relative rotate-2 p-3 pb-12" style={{ background: CREMA, boxShadow: '0 25px 50px -15px rgba(40,20,5,.6)' }}>
            <Cinta className="-top-3 left-1/2 -translate-x-1/2 -rotate-3" />
            {d.landing.hero_video
              ? <video src={d.landing.hero_video} autoPlay muted loop playsInline className="aspect-[4/5] w-full object-cover" />
              // eslint-disable-next-line @next/next/no-img-element
              : d.fotos.hero ? <img src={d.fotos.hero} alt={sp?.nombre || d.titulo} fetchPriority="high" className="aspect-[4/5] w-full object-cover" style={{ objectPosition: '50% 18%' }} /> : <div className="aspect-[4/5]" style={{ background: '#c9a777' }} />}
            {sp && <p className="mt-3 text-center text-2xl" style={MANO}>{sp.nombre}</p>}
          </div>
          {notas[0] && <div className="absolute -bottom-16 -right-2 w-44 rotate-[5deg] p-3 text-xl leading-tight shadow-lg" style={{ ...MANO, background: AMARILLO }}>{notas[0]}</div>}
        </div>
      </section>

      {/* Lo que vas a lograr: recortes de papel */}
      {aprenderas.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <Reveal><Titulo>Lo que vas a lograr</Titulo></Reveal>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {aprenderas.map((a, i) => (
              <Reveal key={i} delay={Math.min(i, 5) * 60}>
                <div className="relative h-full p-6 pt-8" style={{ background: CREMA, ...SOMBRA(5), transform: `rotate(${[-1.2, .8, -.4, 1.1, -.9, .5][i % 6]}deg)` }}>
                  <span className="absolute -top-4 left-5 px-2 text-2xl text-white" style={{ ...DISPLAY, background: ROJO }}>{dos(i + 1)}</span>
                  <p className="text-lg font-semibold leading-snug">{a}</p>
                </div>
              </Reveal>
            ))}
          </div>
          {notas.length > 1 && <div className="mt-12 flex flex-wrap justify-center gap-5">{notas.slice(1, 4).map((n, i) => <div key={i} className="max-w-xs px-5 py-3 text-2xl shadow-md" style={{ ...MANO, background: i % 2 ? CREMA : AMARILLO, transform: `rotate(${i % 2 ? 2 : -2}deg)` }}>{n}</div>)}</div>}
        </section>
      )}

      {/* Programa: hoja rayada */}
      {d.malla.length > 0 && (
        <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
          <Reveal><Titulo>El programa</Titulo></Reveal>
          <div className="relative mt-10 py-8 pl-14 pr-6 sm:pl-20" style={{ background: `repeating-linear-gradient(${CREMA} 0 35px, #a9c4e8 35px 36px)`, ...SOMBRA(6) }}>
            <span aria-hidden className="absolute bottom-0 left-10 top-0 w-[2px] sm:left-14" style={{ background: '#e57373' }} />
            {d.malla.map((m, i) => (
              <div key={i} className="leading-[36px]">
                <p className="text-lg font-bold" style={MAQUINA}>☐ {dos(i + 1)}. {m.titulo} <span className="font-normal" style={{ color: ROJO }}>({String(m.horas).replace('.', ',')} h)</span></p>
                {(m.temas || []).slice(0, 3).map((t, j) => <p key={j} className="pl-8 text-xl" style={MANO}>– {t}</p>)}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Speaker: credencial con cordón */}
      {sp && (
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 md:grid-cols-[.8fr_1.2fr]">
          <Reveal>
            <div className="relative mx-auto max-w-[300px] pt-16">
              <span aria-hidden className="absolute left-1/2 top-0 h-16 w-3 -translate-x-1/2" style={{ background: ROJO }} />
              <div className="overflow-hidden rounded-xl" style={{ background: CREMA, ...SOMBRA(6) }}>
                <div className="py-2 text-center text-sm uppercase tracking-widest text-white" style={{ ...DISPLAY, background: TINTA }}>Speaker</div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {(d.fotos.speaker || sp.foto) && <img src={d.fotos.speaker || sp.foto!} alt={sp.nombre} loading="lazy" className="mx-auto mt-5 aspect-square w-40 rounded-full object-cover" style={{ border: `2px solid ${TINTA}`, objectPosition: '50% 20%' }} />}
                <p className="mt-4 px-4 text-center text-2xl" style={DISPLAY}>{sp.nombre}</p>
                <p className="px-4 pb-6 text-center text-sm" style={MAQUINA}>{d.marca.nombre}</p>
              </div>
            </div>
          </Reveal>
          <Reveal delay={100}>
            <Titulo>Quién te enseña</Titulo>
            {d.landing.speaker_titulo && <p className="mt-6 text-lg" style={MAQUINA}>{d.landing.speaker_titulo.replace(/\s+,/g, ',')}</p>}
            {(d.landing.speaker_stats || []).length > 0 && <div className="mt-6 flex flex-wrap gap-4">{d.landing.speaker_stats!.map((s, i) => <div key={i} className="px-5 py-3" style={{ background: i % 2 ? CREMA : AMARILLO, ...SOMBRA(4) }}><p className="text-4xl" style={{ ...DISPLAY, color: ROJO }}>{s.valor}</p><p className="text-sm" style={MAQUINA}>{s.etiqueta}</p></div>)}</div>}
            {(d.landing.speaker_credenciales || []).length > 0 && <ul className="mt-6 grid gap-1.5" style={MAQUINA}>{d.landing.speaker_credenciales!.map((c, i) => <li key={i}>✔ {c}</li>)}</ul>}
          </Reveal>
        </section>
      )}

      {/* Para quién: dos papeles */}
      {(paraQuien.length > 0 || noEs) && (
        <section className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 md:grid-cols-2">
          {paraQuien.length > 0 && <div className="relative rotate-[-1deg] p-7" style={{ background: CREMA, ...SOMBRA(5) }}><Cinta className="-top-3 left-6 rotate-[-4deg]" /><p className="text-3xl" style={DISPLAY}>Es para ti si…</p><ul className="mt-4 grid gap-2 text-2xl" style={MANO}>{paraQuien.map((p, i) => <li key={i}>✓ {p}</li>)}</ul></div>}
          {noEs && <div className="relative rotate-[1deg] p-7" style={{ background: AMARILLO, ...SOMBRA(5) }}><Cinta className="-top-3 right-6 rotate-[4deg]" /><p className="text-3xl" style={DISPLAY}>No es para ti si…</p><p className="mt-4 text-2xl" style={MANO}>✗ {mayuscula(noEs)}.</p><p className="mt-3 text-sm" style={MAQUINA}>Pronto abriremos uno para tu nivel.</p></div>}
        </section>
      )}

      {/* Precio: etiqueta colgante */}
      {abierto && d.etapa && (
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid items-center gap-12 md:grid-cols-2">
            <div className="relative mx-auto w-full max-w-sm rotate-[-4deg]">
              <div className="relative px-8 pb-10 pt-14 text-center" style={{ background: CREMA, ...SOMBRA(7), clipPath: 'polygon(14% 0, 86% 0, 100% 12%, 100% 100%, 0 100%, 0 12%)' }}>
                <span aria-hidden className="absolute left-1/2 top-5 h-5 w-5 -translate-x-1/2 rounded-full" style={{ background: KRAFT, border: `2px solid ${TINTA}` }} />
                <p className="text-sm uppercase tracking-widest" style={MAQUINA}>{d.etapa.nombre}</p>
                <p className="mt-2 text-7xl" style={{ ...DISPLAY, color: ROJO }}>{dinero(d.etapa.precio)}</p>
                {lista && <p className="text-2xl line-through opacity-50" style={DISPLAY}>{dinero(lista)}</p>}
                {ahorro > 0 && <p className="mt-2 text-sm" style={MAQUINA}>Ahorras {dinero(ahorro)} pagando en efectivo o transferencia · con tarjeta {dinero(pub)}</p>}
              </div>
            </div>
            <div>
              <Titulo>Tu lugar</Titulo>
              {d.etapa.hasta && <p className="mt-6 text-lg" style={MAQUINA}>Este precio se acaba en:<br /><b className="text-2xl"><CuentaMaquina hasta={d.etapa.hasta} /></b></p>}
              {d.etapas.filter((e) => e.estado === 'proxima').map((e, i) => <p key={i} className="mt-2 text-2xl" style={MANO}>después: {dinero(e.precio)}{e.desde ? ` (desde el ${diaMes(e.desde)})` : ''}</p>)}
              {incluye.length > 0 && <p className="mt-4" style={MAQUINA}>Incluye: {incluye.join(' · ')}</p>}
              <div className="mt-8"><Boton /></div>
            </div>
          </div>
        </section>
      )}

      {/* Preguntas: fichas */}
      {(d.landing.faq || []).length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <Reveal><Titulo>Preguntas</Titulo></Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {d.landing.faq!.map((f, i) => (
              <div key={i} className="p-5" style={{ background: CREMA, ...SOMBRA(4), backgroundImage: `linear-gradient(transparent 38px, #e57373 38px, #e57373 40px, transparent 40px)` }}>
                <p className="font-bold" style={MAQUINA}>{f.q}</p>
                <p className="mt-4 text-xl leading-snug" style={MANO}>{f.a}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {d.auspiciantes.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-10 text-center sm:px-6">
          <p className="text-sm uppercase tracking-widest" style={MAQUINA}>Con el respaldo de</p>
          <div className="mt-5 flex flex-wrap justify-center gap-5">{d.auspiciantes.map((a, i) => a.logo_url
            // eslint-disable-next-line @next/next/no-img-element
            ? <img key={i} src={a.logo_url} alt={a.nombre} title={a.nombre} loading="lazy" className="h-20 w-20 object-cover" style={SOMBRA(3)} />
            : <span key={i} className="px-4 py-2" style={{ background: CREMA, ...SOMBRA(3) }}>{a.nombre}</span>)}</div>
        </section>
      )}

      {abierto && d.etapa && (
        <section className="px-4 pb-16 pt-6 sm:px-6">
          <div className="mx-auto grid max-w-6xl overflow-hidden text-white md:grid-cols-2" style={{ background: TINTA, ...SOMBRA(8) }}>
            <div className="p-8 sm:p-12">
              <h2 className="text-5xl sm:text-6xl" style={DISPLAY}>{d.landing.cta_texto || 'Asegura tu lugar'}</h2>
              <p className="mt-4 text-3xl" style={{ ...MANO, color: AMARILLO }}>{dinero(d.etapa.precio)}{ahorro > 0 && <span className="text-[.7em] opacity-60"> (con tarjeta {dinero(pub)})</span>} · {d.etapa.nombre.toLowerCase()}</p>
              <div className="mt-8 flex flex-wrap items-center gap-5"><Boton /><a {...k.wa()} className="underline underline-offset-4" style={MAQUINA}>WhatsApp</a></div>
            </div>
            {d.fotos.cierre && <div className="relative min-h-[260px]"><MediaCuadro src={d.fotos.cierre} className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: '50% 20%' }} /></div>}
          </div>
        </section>
      )}
    </div>
  )
}
