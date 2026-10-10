'use client'

// Estilo «Sereno»: lectura tranquila, como una carta o un artículo bien editado. Una sola columna angosta, Fraunces,
// mucho blanco, verde salvia, la foto como una lámina centrada, el temario como índice y el contador escrito en palabras.
// Sin tarjetas llamativas ni efectos. Misma funcionalidad (`k`).
import { noEsParaTiSi } from '@/lib/academy/diagnostico'
import { MediaCuadro, Reveal, diaMes, dinero, mayuscula, modalidadDe, rangoDias, rangoHoras, useCuenta, type KitLanding } from './comun'

const FONDO = '#f6f8f4', VERDE = '#2f5d46', TINTA = '#1f3a2d', SUAVE = '#5d6f63', LINEA = '#dbe5dc'
const FRAUNCES = { fontFamily: 'var(--font-fraunces), Fraunces, Georgia, serif' }

function CuentaEnPalabras({ hasta }: { hasta: string }) {
  const c = useCuenta(hasta)
  if (!c) return null
  const p = (n: number, s: string, pl: string) => `${n} ${n === 1 ? s : pl}`
  return <>{[c.d ? p(c.d, 'día', 'días') : '', p(c.h, 'hora', 'horas'), p(c.m, 'minuto', 'minutos')].filter(Boolean).join(', ')}</>
}

/** Hoja con un trazo fino, sin texto: separa secciones. */
const Hoja = () => (
  <svg aria-hidden viewBox="0 0 120 24" className="mx-auto my-16 h-6 w-28" fill="none" stroke={VERDE} strokeWidth="1.2" strokeLinecap="round">
    <path d="M2 12h40M78 12h40" opacity=".35" /><path d="M60 3c-8 4-10 13-1 18 9-5 7-14 1-18Z" /><path d="M60 6v14" opacity=".6" />
  </svg>
)

export default function CuerpoSereno({ k }: { k: KitLanding }) {
  const { d, pub, ahorro, totalDe } = k
  const abierto = !!d.etapa && !d.cerrado
  const sp = d.speaker
  const aprenderas = d.landing.aprenderas || [], paraQuien = d.landing.para_quien || [], incluye = d.landing.incluye || []
  const noEs = noEsParaTiSi(d.madurez_maxima, d.madurez_minima)
  const meta = [modalidadDe(d.modalidad), d.fecha_inicio ? rangoDias(d.fecha_inicio, d.fecha_fin) : '', d.fecha_inicio ? rangoHoras(d.fecha_inicio, d.fecha_fin) : '', d.lugar || ''].filter(Boolean)
  const Boton = ({ texto = 'Reservar mi lugar' }: { texto?: string }) => (
    <button onClick={k.pagar} className="inline-flex min-h-[52px] items-center justify-center rounded-full px-8 text-[15px] font-medium text-white transition hover:brightness-110" style={{ background: VERDE }}>{texto}</button>
  )
  const H2 = ({ children }: { children: React.ReactNode }) => <h2 className="text-3xl font-light leading-tight sm:text-4xl" style={FRAUNCES}>{children}</h2>

  return (
    <div style={{ background: FONDO, color: TINTA }}>
      <header className="sticky top-0 z-40 backdrop-blur" style={{ background: 'rgba(246,248,244,.9)' }}>
        <div className="mx-auto flex h-16 max-w-[680px] items-center justify-between px-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {d.marca.logo_url ? <img src={d.marca.logo_url} alt={d.marca.nombre} className="h-8 w-auto opacity-90" /> : <span style={FRAUNCES}>{d.marca.nombre}</span>}
          {abierto && <button onClick={k.pagar} className="text-sm font-medium underline decoration-1 underline-offset-4" style={{ color: VERDE }}>Reservar</button>}
        </div>
      </header>

      <article className="mx-auto max-w-[680px] px-5">
        {/* Apertura */}
        <section ref={k.heroRef} className="pb-6 pt-14 sm:pt-20">
          <p className="text-sm tracking-wide" style={{ color: VERDE }}>{meta.join('  ·  ')}</p>
          <h1 className="mt-6 text-[2.6rem] font-light leading-[1.08] tracking-tight sm:text-[3.4rem]" style={FRAUNCES}>{d.landing.hero_titulo || d.titulo}</h1>
          {d.landing.promesa && <p className="mt-6 text-xl italic leading-relaxed" style={{ ...FRAUNCES, color: SUAVE }}>{d.landing.promesa}</p>}
        </section>

        {/* Lámina: la foto limpia, con su pie fuera de la imagen */}
        {(d.fotos.hero || d.landing.hero_video) && (
          <figure className="my-8">
            {d.landing.hero_video
              ? <video src={d.landing.hero_video} autoPlay muted loop playsInline className="aspect-[4/5] w-full rounded-[2.5rem] object-cover" />
              // eslint-disable-next-line @next/next/no-img-element
              : <img src={d.fotos.hero} alt={sp?.nombre || d.titulo} fetchPriority="high" className="aspect-[4/5] w-full rounded-[2.5rem] object-cover" style={{ objectPosition: '50% 18%' }} />}
            {sp && <figcaption className="mt-3 text-center text-sm" style={{ color: SUAVE }}>{sp.nombre}{d.landing.speaker_titulo ? ` · ${d.landing.speaker_titulo.replace(/\s+,/g, ',')}` : ''}</figcaption>}
          </figure>
        )}

        {abierto && d.etapa && (
          <div className="flex flex-col items-start gap-4 border-y py-8 sm:flex-row sm:items-center sm:justify-between" style={{ borderColor: LINEA }}>
            <div>
              <p className="text-3xl" style={FRAUNCES}>{dinero(d.etapa.precio)} <span className="text-base" style={{ color: SUAVE }}>por persona</span></p>
              <p className="mt-1 text-sm" style={{ color: SUAVE }}>{d.etapa.nombre}{d.etapa.hasta ? ` · termina en ` : ''}{d.etapa.hasta && <CuentaEnPalabras hasta={d.etapa.hasta} />}</p>
              {ahorro > 0 && <p className="mt-1 text-sm" style={{ color: SUAVE }}>Ahorras {dinero(ahorro)} pagando en efectivo o transferencia · con tarjeta {dinero(pub)}</p>}
            </div>
            <Boton />
          </div>
        )}

        {/* Lo que aprenderás como párrafos numerados */}
        {aprenderas.length > 0 && (
          <section className="pt-16">
            <Reveal><H2>Lo que aprenderás</H2></Reveal>
            <ol className="mt-10 grid gap-8">
              {aprenderas.map((a, i) => (
                <Reveal key={i} delay={Math.min(i, 5) * 60}>
                  <li className="grid grid-cols-[2.5rem_1fr] gap-2">
                    <span className="text-2xl font-light" style={{ ...FRAUNCES, color: VERDE }}>{i + 1}.</span>
                    <p className="text-lg leading-relaxed">{a}</p>
                  </li>
                </Reveal>
              ))}
            </ol>
          </section>
        )}

        <Hoja />

        {/* Índice del programa */}
        {d.malla.length > 0 && (
          <section>
            <Reveal><H2>Índice</H2>{d.fecha_inicio && <p className="mt-3" style={{ color: SUAVE }}>{d.sesiones ? `${d.sesiones} encuentros` : ''}{d.duracion_horas ? ` · ${d.duracion_horas} horas en total` : ''}</p>}</Reveal>
            <ol className="mt-8 divide-y" style={{ borderColor: LINEA }}>
              {d.malla.map((m, i) => (
                <li key={i} className="grid grid-cols-[1fr_auto] gap-6 py-5" style={{ borderColor: LINEA }}>
                  <div><p className="text-lg">{m.titulo}</p>{m.temas?.length > 0 && <p className="mt-1 text-sm leading-relaxed" style={{ color: SUAVE }}>{m.temas.join(', ')}</p>}</div>
                  <span className="text-sm tabular-nums" style={{ color: SUAVE }}>{String(m.horas).replace('.', ',')} h</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        <Hoja />

        {/* Quién te acompaña */}
        {sp && (
          <section className="text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {(d.fotos.speaker || sp.foto) && <img src={d.fotos.speaker || sp.foto!} alt={sp.nombre} loading="lazy" className="mx-auto h-40 w-40 rounded-full object-cover" style={{ objectPosition: '50% 20%' }} />}
            <p className="mt-6 text-sm tracking-wide" style={{ color: VERDE }}>Te acompaña</p>
            <h2 className="mt-2 text-4xl font-light" style={FRAUNCES}>{sp.nombre}</h2>
            {d.landing.speaker_titulo && <p className="mt-2" style={{ color: SUAVE }}>{d.landing.speaker_titulo.replace(/\s+,/g, ',')}</p>}
            {(d.landing.speaker_stats || []).length > 0 && <p className="mt-6" style={{ color: SUAVE }}>{d.landing.speaker_stats!.map((s) => `${s.valor} ${s.etiqueta}`).join('  ·  ')}</p>}
            {(d.landing.speaker_credenciales || []).length > 0 && <p className="mx-auto mt-6 max-w-lg text-sm leading-relaxed" style={{ color: SUAVE }}>{d.landing.speaker_credenciales!.join('. ')}.</p>}
          </section>
        )}

        <Hoja />

        {/* Para quién, en prosa */}
        {(paraQuien.length > 0 || noEs) && (
          <section>
            <Reveal><H2>¿Es para ti?</H2></Reveal>
            {paraQuien.length > 0 && <p className="mt-6 text-lg leading-relaxed">Este curso está pensado para {paraQuien.map((p, i) => (i === paraQuien.length - 1 && i > 0 ? `y ${p.charAt(0).toLowerCase()}${p.slice(1)}` : `${p.charAt(0).toLowerCase()}${p.slice(1)}`)).join(', ')}.</p>}
            {noEs && <p className="mt-4 text-lg leading-relaxed" style={{ color: SUAVE }}>{mayuscula('quizá todavía no lo sea si ' + noEs)}. Para ese nivel abriremos otro.</p>}
            {incluye.length > 0 && <p className="mt-4 text-lg leading-relaxed">Incluye {incluye.map((x) => x.charAt(0).toLowerCase() + x.slice(1)).join(' y ')}.</p>}
          </section>
        )}

        {/* Inversión serena */}
        {abierto && d.etapas.length > 0 && (
          <section className="mt-16 rounded-[2rem] p-8 sm:p-10" style={{ background: '#e9f0e7' }}>
            <H2>Inversión</H2>
            <ul className="mt-6 grid gap-3">
              {d.etapas.map((e, i) => (
                <li key={i} className={`flex items-baseline justify-between gap-4 ${e.estado === 'pasada' ? 'opacity-40' : ''}`}>
                  <span>{e.nombre}{e.estado === 'vigente' ? ' (ahora)' : e.desde && e.estado === 'proxima' ? ` · desde el ${diaMes(e.desde)}` : ''}</span>
                  <span className={`text-xl tabular-nums ${e.estado === 'pasada' ? 'line-through' : ''}`} style={FRAUNCES}>{dinero(e.precio)}</span>
                </li>
              ))}
            </ul>
            {ahorro > 0 && d.etapa && <p className="mt-5 text-sm" style={{ color: SUAVE }}>Pagando en efectivo o por transferencia: {dinero(d.etapa.precio)}.</p>}
            <div className="mt-8"><Boton /></div>
          </section>
        )}

        {(d.landing.faq || []).length > 0 && (
          <section className="pt-20">
            <H2>Preguntas</H2>
            <dl className="mt-8 grid gap-8">{d.landing.faq!.map((f, i) => <div key={i}><dt className="text-lg font-medium">{f.q}</dt><dd className="mt-2 leading-relaxed" style={{ color: SUAVE }}>{f.a}</dd></div>)}</dl>
          </section>
        )}

        {d.auspiciantes.length > 0 && (
          <section className="pt-20 text-center">
            <p className="text-sm" style={{ color: SUAVE }}>Con el respaldo de</p>
            <div className="mt-5 flex flex-wrap justify-center gap-5">{d.auspiciantes.map((a, i) => a.logo_url
              // eslint-disable-next-line @next/next/no-img-element
              ? <img key={i} src={a.logo_url} alt={a.nombre} title={a.nombre} loading="lazy" className="h-14 w-14 rounded-full object-cover" />
              : <span key={i} style={{ color: SUAVE }}>{a.nombre}</span>)}</div>
          </section>
        )}

        {/* Despedida */}
        {abierto && d.etapa && (
          <section className="py-24 text-center">
            {d.fotos.cierre && <MediaCuadro src={d.fotos.cierre} className="mx-auto mb-10 aspect-[3/2] w-full rounded-[2rem] object-cover" style={{ objectPosition: '50% 25%' }} />}
            <h2 className="text-4xl font-light" style={FRAUNCES}>{d.landing.cta_texto || 'Te esperamos'}</h2>
            <p className="mt-3" style={{ color: SUAVE }}>{dinero(d.etapa.precio)}{ahorro > 0 && <span className="text-[.7em] opacity-60"> (con tarjeta {dinero(pub)})</span>} · {d.etapa.nombre.toLowerCase()}{d.etapa.hasta ? ` hasta el ${diaMes(d.etapa.hasta)}` : ''}</p>
            <div className="mt-8 flex flex-col items-center gap-4"><Boton /><a {...k.wa()} className="text-sm underline underline-offset-4" style={{ color: VERDE }}>o escríbenos por WhatsApp</a></div>
          </section>
        )}
      </article>
    </div>
  )
}
