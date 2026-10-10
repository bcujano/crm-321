'use client'

// Estilo «Editorial»: una revista impresa. Cabecera de publicación con número de edición, titular a todo el ancho,
// bajada en cursiva, firma, foto con pie (nunca texto encima), letra capital, texto a columnas, cita destacada,
// recuadro de ficha, «En este número» como índice y preguntas en formato entrevista. Newsreader + Inter.
import { noEsParaTiSi } from '@/lib/academy/diagnostico'
import { MediaCuadro, Reveal, diaMes, dinero, mayuscula, modalidadDe, rangoDias, rangoHoras, useCuenta, type KitLanding } from './comun'

const PAPEL = '#fbf8f3', TINTA = '#161412', GRIS = '#6b645c', LINEA = '#1614121f', ROJO = '#b3261e'
const SERIF = { fontFamily: 'var(--font-newsreader), Newsreader, Georgia, serif' }
const SANS = { fontFamily: 'var(--font-inter), Inter, system-ui, sans-serif' }

function CuentaPrensa({ hasta }: { hasta: string }) {
  const c = useCuenta(hasta)
  if (!c) return null
  return <>{c.d} días, {c.h} horas</>
}

export default function CuerpoEditorial({ k }: { k: KitLanding }) {
  const { d, pub, ahorro, totalDe } = k
  const abierto = !!d.etapa && !d.cerrado
  const sp = d.speaker
  const aprenderas = d.landing.aprenderas || [], paraQuien = d.landing.para_quien || [], incluye = d.landing.incluye || []
  const noEs = noEsParaTiSi(d.madurez_maxima, d.madurez_minima)
  const fechaEdicion = d.fecha_inicio ? new Date(d.fecha_inicio).toLocaleDateString('es-EC', { month: 'long', year: 'numeric', timeZone: 'America/Guayaquil' }) : ''
  const promesa = d.landing.promesa || ''
  const Seccion = ({ etiqueta }: { etiqueta: string }) => (
    <div className="mb-8 flex items-center gap-4"><span className="text-[11px] font-bold uppercase tracking-[.25em]" style={{ ...SANS, color: ROJO }}>{etiqueta}</span><span className="h-px flex-1" style={{ background: LINEA }} /></div>
  )
  const Boton = ({ texto = 'Reservar mi lugar' }: { texto?: string }) => (
    <button onClick={k.pagar} className="inline-flex min-h-[50px] items-center justify-center px-7 text-sm font-semibold uppercase tracking-[.12em] text-white transition hover:opacity-90" style={{ ...SANS, background: TINTA }}>{texto}</button>
  )

  return (
    <div style={{ ...SERIF, background: PAPEL, color: TINTA }}>
      {/* Cabecera de la publicación */}
      <header className="sticky top-0 z-40 border-b backdrop-blur" style={{ background: 'rgba(251,248,243,.94)', borderColor: TINTA }}>
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 text-xs sm:px-6" style={SANS}>
          <span className="uppercase tracking-[.2em]" style={{ color: GRIS }}>{fechaEdicion}</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {d.marca.logo_url ? <img src={d.marca.logo_url} alt={d.marca.nombre} className="h-8 w-auto" /> : <span className="font-semibold">{d.marca.nombre}</span>}
          {abierto ? <button onClick={k.pagar} className="font-semibold uppercase tracking-[.2em]" style={{ color: ROJO }}>Reservar</button> : <span />}
        </div>
      </header>

      <article className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Portada */}
        <section ref={k.heroRef} className="border-b pb-10 pt-10 sm:pt-14" style={{ borderColor: TINTA }}>
          <p className="text-[11px] font-bold uppercase tracking-[.25em]" style={{ ...SANS, color: ROJO }}>{modalidadDe(d.modalidad)}{d.fecha_inicio ? ` · ${rangoDias(d.fecha_inicio, d.fecha_fin)}` : ''}</p>
          <h1 className="mt-5 text-[2.8rem] font-medium leading-[1] tracking-tight sm:text-7xl lg:text-[5.6rem]">{d.landing.hero_titulo || d.titulo}</h1>
          {d.landing.hero_subtitulo && <p className="mt-6 max-w-3xl text-xl italic leading-snug sm:text-2xl" style={{ color: GRIS }}>{d.landing.hero_subtitulo}</p>}
          {sp && <p className="mt-6 text-sm uppercase tracking-[.15em]" style={SANS}>Por <b>{sp.nombre}</b>{d.landing.speaker_titulo ? <span style={{ color: GRIS }}> · {d.landing.speaker_titulo.replace(/\s+,/g, ',')}</span> : ''}</p>}
        </section>

        {/* Foto con pie y recuadro */}
        <section className="grid gap-10 border-b py-10 lg:grid-cols-[1.5fr_1fr]" style={{ borderColor: LINEA }}>
          <figure>
            {d.landing.hero_video
              ? <video src={d.landing.hero_video} autoPlay muted loop playsInline className="aspect-[4/3] w-full object-cover" />
              // eslint-disable-next-line @next/next/no-img-element
              : d.fotos.hero ? <img src={d.fotos.hero} alt={sp?.nombre || d.titulo} fetchPriority="high" className="aspect-[4/3] w-full object-cover" style={{ objectPosition: '50% 22%' }} /> : null}
            <figcaption className="mt-2 border-b pb-2 text-xs" style={{ ...SANS, color: GRIS, borderColor: LINEA }}>{sp ? `${sp.nombre}, ` : ''}{d.lugar ? `${d.lugar}.` : ''}</figcaption>
          </figure>
          <aside className="self-start border-t-4 pt-5" style={{ borderColor: TINTA }}>
            <p className="text-[11px] font-bold uppercase tracking-[.25em]" style={SANS}>Ficha</p>
            <dl className="mt-4 divide-y text-[15px]" style={{ ...SANS, borderColor: LINEA }}>
              {[d.fecha_inicio ? ['Fechas', rangoDias(d.fecha_inicio, d.fecha_fin)] : null, d.fecha_inicio ? ['Horario', rangoHoras(d.fecha_inicio, d.fecha_fin)] : null, d.duracion_horas ? ['Duración', `${d.duracion_horas} horas`] : null, d.lugar ? ['Lugar', d.lugar] : null, ...incluye.map((x) => ['Incluye', x])].filter(Boolean).map((x, i) => (
                <div key={i} className="flex justify-between gap-4 py-2.5" style={{ borderColor: LINEA }}><dt style={{ color: GRIS }}>{x![0]}</dt><dd className="text-right font-medium">{x![1]}</dd></div>
              ))}
            </dl>
            {abierto && d.etapa && (
              <div className="mt-6 border-t pt-5" style={{ borderColor: LINEA }}>
                <p className="text-5xl">{dinero(d.etapa.precio)}</p>
                <p className="mt-1 text-sm" style={{ ...SANS, color: GRIS }}>{d.etapa.nombre}{d.etapa.hasta ? ` · quedan ` : ''}{d.etapa.hasta && <CuentaPrensa hasta={d.etapa.hasta} />}</p>
                {ahorro > 0 && <p className="text-sm" style={{ ...SANS, color: GRIS }}>Ahorras {dinero(ahorro)} pagando en efectivo o transferencia · con tarjeta {dinero(pub)}</p>}
                <div className="mt-5"><Boton /></div>
              </div>
            )}
          </aside>
        </section>

        {/* Cuerpo del artículo: letra capital + columnas */}
        {(promesa || aprenderas.length > 0) && (
          <section className="border-b py-14" style={{ borderColor: LINEA }}>
            <Seccion etiqueta="El curso" />
            <div className="gap-10 text-lg leading-relaxed md:columns-2">
              {promesa && <p className="mb-5 first-letter:float-left first-letter:mr-3 first-letter:text-[4.6rem] first-letter:font-semibold first-letter:leading-[.8]" style={{ color: TINTA }}>{promesa}</p>}
              {aprenderas.length > 0 && <p className="mb-5">Al terminar vas a {aprenderas.map((a, i) => `${i === aprenderas.length - 1 && i > 0 ? 'y ' : ''}${a.charAt(0).toLowerCase()}${a.slice(1)}`).join(', ')}.</p>}
              {paraQuien.length > 0 && <p className="mb-5">Está pensado para {paraQuien.map((p) => p.charAt(0).toLowerCase() + p.slice(1)).join(', ')}.{noEs ? ` No es para ti si ${noEs}.` : ''}</p>}
            </div>
          </section>
        )}

        {/* Cita destacada */}
        {sp && (d.landing.speaker_stats || []).length > 0 && (
          <section className="border-b py-14 text-center" style={{ borderColor: LINEA }}>
            <div className="mx-auto flex max-w-4xl flex-wrap justify-center gap-x-16 gap-y-8">{d.landing.speaker_stats!.map((s, i) => <div key={i}><p className="text-7xl leading-none" style={{ color: ROJO }}>{s.valor}</p><p className="mt-2 text-lg italic" style={{ color: GRIS }}>{s.etiqueta}</p></div>)}</div>
            <p className="mt-6 text-sm uppercase tracking-[.2em]" style={{ ...SANS, color: GRIS }}>{sp.nombre} en cifras</p>
          </section>
        )}

        {/* En este número: índice */}
        {d.malla.length > 0 && (
          <section className="border-b py-14" style={{ borderColor: LINEA }}>
            <Seccion etiqueta="En este programa" />
            <ol className="grid gap-x-12 md:grid-cols-2">
              {d.malla.map((m, i) => (
                <Reveal key={i} delay={Math.min(i, 5) * 50}>
                  <li className="grid grid-cols-[3rem_1fr_auto] items-baseline gap-3 border-b py-5" style={{ borderColor: LINEA }}>
                    <span className="text-4xl" style={{ color: ROJO }}>{i + 1}</span>
                    <div><p className="text-xl leading-snug">{m.titulo}</p>{m.temas?.length > 0 && <p className="mt-1 text-sm" style={{ ...SANS, color: GRIS }}>{m.temas.slice(0, 3).join(' · ')}</p>}</div>
                    <span className="text-sm" style={{ ...SANS, color: GRIS }}>{String(m.horas).replace('.', ',')} h</span>
                  </li>
                </Reveal>
              ))}
            </ol>
          </section>
        )}

        {/* Perfil del autor */}
        {sp && (
          <section className="grid items-center gap-10 border-b py-14 md:grid-cols-[1fr_2fr]" style={{ borderColor: LINEA }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {(d.fotos.speaker || sp.foto) && <img src={d.fotos.speaker || sp.foto!} alt={sp.nombre} loading="lazy" className="aspect-[3/4] w-full object-cover grayscale-[15%]" style={{ objectPosition: '50% 20%' }} />}
            <div>
              <Seccion etiqueta="El autor" />
              <h2 className="text-5xl leading-none">{sp.nombre}</h2>
              {d.landing.speaker_titulo && <p className="mt-3 text-xl italic" style={{ color: GRIS }}>{d.landing.speaker_titulo.replace(/\s+,/g, ',')}</p>}
              {(d.landing.speaker_credenciales || []).length > 0 && <p className="mt-6 text-lg leading-relaxed">{d.landing.speaker_credenciales!.join('. ')}.</p>}
            </div>
          </section>
        )}

        {/* Inversión */}
        {abierto && d.etapas.length > 0 && (
          <section className="border-b py-14" style={{ borderColor: LINEA }}>
            <Seccion etiqueta="Inversión" />
            <div className="grid gap-8 sm:grid-cols-3">
              {d.etapas.map((e, i) => (
                <div key={i} className={`border-t-4 pt-4 ${e.estado === 'pasada' ? 'opacity-40' : ''}`} style={{ borderColor: e.estado === 'vigente' ? ROJO : TINTA }}>
                  <p className="text-[11px] font-bold uppercase tracking-[.2em]" style={SANS}>{e.nombre}{e.estado === 'vigente' ? ' · ahora' : ''}</p>
                  <p className={`mt-2 text-5xl ${e.estado === 'pasada' ? 'line-through' : ''}`}>{dinero(e.precio)}</p>
                  <p className="mt-1 text-sm" style={{ ...SANS, color: GRIS }}>{e.estado === 'proxima' && e.desde ? `Desde el ${diaMes(e.desde)}` : e.hasta ? `Hasta el ${diaMes(e.hasta)}` : ''} · transferencia {dinero(e.precio)}</p>
                </div>
              ))}
            </div>
            <div className="mt-10"><Boton /></div>
          </section>
        )}

        {/* Entrevista */}
        {(d.landing.faq || []).length > 0 && (
          <section className="border-b py-14" style={{ borderColor: LINEA }}>
            <Seccion etiqueta="Preguntas y respuestas" />
            <div className="max-w-3xl space-y-6 text-lg leading-relaxed">
              {d.landing.faq!.map((f, i) => <div key={i}><p className="font-semibold">—{f.q}</p><p className="mt-1" style={{ color: '#3b3632' }}>—{mayuscula(f.a)}</p></div>)}
            </div>
          </section>
        )}

        {d.auspiciantes.length > 0 && (
          <section className="flex flex-wrap items-center justify-center gap-6 border-b py-10" style={{ borderColor: LINEA }}>
            <span className="text-[11px] font-bold uppercase tracking-[.25em]" style={{ ...SANS, color: GRIS }}>Con el respaldo de</span>
            {d.auspiciantes.map((a, i) => a.logo_url
              // eslint-disable-next-line @next/next/no-img-element
              ? <img key={i} src={a.logo_url} alt={a.nombre} title={a.nombre} loading="lazy" className="h-14 w-14 object-cover grayscale" />
              : <span key={i}>{a.nombre}</span>)}
          </section>
        )}

        {/* Cierre */}
        {abierto && d.etapa && (
          <section className="grid items-center gap-10 py-16 md:grid-cols-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[.25em]" style={{ ...SANS, color: ROJO }}>Última llamada</p>
              <h2 className="mt-4 text-5xl leading-[1.02] sm:text-6xl">{d.landing.cta_texto || 'Asegura tu lugar'}</h2>
              <p className="mt-4 text-xl italic" style={{ color: GRIS }}>{dinero(d.etapa.precio)}{ahorro > 0 && <span className="text-[.7em] opacity-60"> (con tarjeta {dinero(pub)})</span>}, {d.gratis ? '' : 'precio '}{d.etapa.nombre.toLowerCase()}{d.etapa.hasta ? ` hasta el ${diaMes(d.etapa.hasta)}` : ''}.</p>
              <div className="mt-8 flex flex-wrap items-center gap-6"><Boton /><a {...k.wa()} className="text-sm font-semibold underline underline-offset-4" style={SANS}>Escribir por WhatsApp</a></div>
            </div>
            {d.fotos.cierre && <MediaCuadro src={d.fotos.cierre} className="aspect-[4/3] w-full object-cover" style={{ objectPosition: '50% 25%' }} />}
          </section>
        )}
      </article>
    </div>
  )
}
