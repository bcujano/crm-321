'use client'

// Estilo «Minimalista»: diseño suizo. Retícula estricta de 12 columnas, blanco y negro con un único acento,
// etiquetas a la izquierda y contenido a la derecha, secciones numeradas, cifras enormes, filetes finos y nada decorativo.
// Inter. Misma funcionalidad (`k`).
import { ArrowRight } from 'lucide-react'
import { noEsParaTiSi } from '@/lib/academy/diagnostico'
import { MediaCuadro, diaMes, dinero, dos, mayuscula, modalidadDe, rangoDias, rangoHoras, useCuenta, type KitLanding } from './comun'

const NEGRO = '#0a0a0a', GRIS = '#737373', LINEA = '#e5e5e5', ACENTO = '#ff3b00'
const SANS = { fontFamily: 'var(--font-inter), "Helvetica Neue", Helvetica, Arial, sans-serif' }

function CuentaSuiza({ hasta }: { hasta: string }) {
  const c = useCuenta(hasta)
  if (!c) return null
  return <span className="tabular-nums">{dos(c.d)}:{dos(c.h)}:{dos(c.m)}:{dos(c.s)}</span>
}

export default function CuerpoMinimalista({ k }: { k: KitLanding }) {
  const { d, pub, ahorro, totalDe } = k
  const abierto = !!d.etapa && !d.cerrado
  const sp = d.speaker
  const aprenderas = d.landing.aprenderas || [], paraQuien = d.landing.para_quien || [], incluye = d.landing.incluye || []
  const noEs = noEsParaTiSi(d.madurez_maxima, d.madurez_minima)
  let n = 0
  const sig = () => dos(++n)
  const Fila = ({ num, titulo, children }: { num: string; titulo: string; children: React.ReactNode }) => {
    return (
      <section className="grid grid-cols-12 gap-x-6 border-t py-14 sm:py-20" style={{ borderColor: NEGRO }}>
        <div className="col-span-12 mb-8 md:col-span-3 md:mb-0"><p className="text-sm tabular-nums" style={{ color: ACENTO }}>{num}</p><p className="mt-1 text-sm font-medium">{titulo}</p></div>
        <div className="col-span-12 md:col-span-9">{children}</div>
      </section>
    )
  }
  const Boton = ({ texto = 'Reservar' }: { texto?: string }) => (
    <button onClick={k.pagar} className="group inline-flex min-h-[52px] items-center gap-6 px-6 text-[15px] font-medium text-white transition" style={{ background: NEGRO }}>{texto} <ArrowRight size={18} className="transition group-hover:translate-x-1" /></button>
  )

  return (
    <div style={{ ...SANS, background: '#fff', color: NEGRO }}>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 text-sm sm:px-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {d.marca.logo_url ? <img src={d.marca.logo_url} alt={d.marca.nombre} className="h-7 w-auto grayscale" /> : <span className="font-medium">{d.marca.nombre}</span>}
          {abierto && <button onClick={k.pagar} className="font-medium underline-offset-4 hover:underline">Reservar →</button>}
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        {/* Portada */}
        <section ref={k.heroRef} className="grid grid-cols-12 gap-x-6 gap-y-10 pb-16 pt-12 sm:pt-20">
          <h1 className="col-span-12 text-[2.9rem] font-semibold leading-[.95] tracking-[-.04em] sm:text-7xl lg:col-span-10 lg:text-[6.2rem]">{d.landing.hero_titulo || d.titulo}</h1>
          <div className="col-span-12 grid grid-cols-2 gap-6 border-t pt-6 text-sm sm:grid-cols-4 lg:col-span-12" style={{ borderColor: NEGRO }}>
            {[['Modalidad', modalidadDe(d.modalidad)], d.fecha_inicio ? ['Fechas', rangoDias(d.fecha_inicio, d.fecha_fin)] : null, d.fecha_inicio ? ['Horario', rangoHoras(d.fecha_inicio, d.fecha_fin)] : null, d.lugar ? ['Lugar', d.lugar] : null].filter(Boolean).map((x, i) => <div key={i}><p style={{ color: GRIS }}>{x![0]}</p><p className="mt-1 font-medium">{x![1]}</p></div>)}
          </div>
          <div className="col-span-12 md:col-span-7">
            {d.landing.hero_video
              ? <video src={d.landing.hero_video} autoPlay muted loop playsInline className="aspect-[4/3] w-full object-cover" />
              // eslint-disable-next-line @next/next/no-img-element
              : d.fotos.hero ? <img src={d.fotos.hero} alt={sp?.nombre || d.titulo} fetchPriority="high" className="aspect-[4/3] w-full object-cover" style={{ objectPosition: '50% 22%' }} /> : null}
          </div>
          <div className="col-span-12 flex flex-col justify-end md:col-span-5">
            {d.landing.promesa && <p className="text-2xl font-medium leading-snug tracking-tight">{d.landing.promesa}</p>}
            {abierto && d.etapa ? (
              <div className="mt-10 border-t pt-6" style={{ borderColor: NEGRO }}>
                <div className="flex items-end justify-between gap-4">
                  <p className="text-7xl font-semibold leading-none tracking-[-.05em]">{dinero(d.etapa.precio)}</p>
                  {d.etapa.hasta && <p className="text-right text-sm" style={{ color: GRIS }}>{d.etapa.nombre}<br /><span style={{ color: ACENTO }}><CuentaSuiza hasta={d.etapa.hasta} /></span></p>}
                </div>
                {ahorro > 0 && <p className="mt-2 text-sm" style={{ color: GRIS }}>Ahorras {dinero(ahorro)} pagando en efectivo o transferencia · con tarjeta {dinero(pub)}</p>}
                <div className="mt-6"><Boton /></div>
              </div>
            ) : <p className="mt-10 text-lg">{d.cerrado ? 'Inscripciones cerradas.' : d.proxima_etapa?.desde ? `Inscripciones desde el ${diaMes(d.proxima_etapa.desde)}.` : 'Próximamente.'}</p>}
          </div>
        </section>

        {aprenderas.length > 0 && (
          <Fila num={sig()} titulo="Resultados">
            <ol className="grid gap-x-10 sm:grid-cols-2">{aprenderas.map((a, i) => <li key={i} className="grid grid-cols-[2.5rem_1fr] border-t py-4 text-lg" style={{ borderColor: LINEA }}><span className="tabular-nums" style={{ color: GRIS }}>{dos(i + 1)}</span>{a}</li>)}</ol>
          </Fila>
        )}

        {d.malla.length > 0 && (
          <Fila num={sig()} titulo="Programa">
            <table className="w-full text-left">
              <tbody>{d.malla.map((m, i) => (
                <tr key={i} className="border-t align-top" style={{ borderColor: LINEA }}>
                  <td className="w-12 py-5 text-sm tabular-nums" style={{ color: GRIS }}>{dos(i + 1)}</td>
                  <td className="py-5 pr-6"><p className="text-lg font-medium">{m.titulo}</p>{m.temas?.length > 0 && <p className="mt-1 text-sm" style={{ color: GRIS }}>{m.temas.join(', ')}</p>}</td>
                  <td className="w-16 py-5 text-right text-sm tabular-nums">{String(m.horas).replace('.', ',')} h</td>
                </tr>
              ))}</tbody>
              <tfoot><tr className="border-t" style={{ borderColor: NEGRO }}><td /><td className="py-4 text-sm font-medium">Total</td><td className="py-4 text-right text-sm font-medium tabular-nums">{d.duracion_horas ?? ''} h</td></tr></tfoot>
            </table>
          </Fila>
        )}

        {sp && (
          <Fila num={sig()} titulo="Speaker">
            <div className="grid gap-8 sm:grid-cols-[1fr_1.4fr]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {(d.fotos.speaker || sp.foto) && <img src={d.fotos.speaker || sp.foto!} alt={sp.nombre} loading="lazy" className="aspect-square w-full object-cover" style={{ objectPosition: '50% 20%' }} />}
              <div>
                <p className="text-4xl font-semibold tracking-tight">{sp.nombre}</p>
                {d.landing.speaker_titulo && <p className="mt-2" style={{ color: GRIS }}>{d.landing.speaker_titulo.replace(/\s+,/g, ',')}</p>}
                {(d.landing.speaker_stats || []).length > 0 && <div className="mt-8 flex gap-10">{d.landing.speaker_stats!.map((s, i) => <div key={i}><p className="text-5xl font-semibold tracking-[-.04em]">{s.valor}</p><p className="mt-1 max-w-[10rem] text-sm" style={{ color: GRIS }}>{s.etiqueta}</p></div>)}</div>}
                {(d.landing.speaker_credenciales || []).length > 0 && <ul className="mt-8 grid gap-1.5 text-sm">{d.landing.speaker_credenciales!.map((c, i) => <li key={i}>— {c}</li>)}</ul>}
              </div>
            </div>
          </Fila>
        )}

        {(paraQuien.length > 0 || noEs || incluye.length > 0) && (
          <Fila num={sig()} titulo="Perfil">
            <div className="grid gap-10 sm:grid-cols-2">
              {paraQuien.length > 0 && <div><p className="text-sm" style={{ color: GRIS }}>Para</p><ul className="mt-3 grid gap-2 text-lg">{paraQuien.map((p, i) => <li key={i}>{p}</li>)}</ul></div>}
              <div className="grid gap-8">
                {noEs && <div><p className="text-sm" style={{ color: GRIS }}>No es para</p><p className="mt-3 text-lg">{mayuscula(noEs)}.</p></div>}
                {incluye.length > 0 && <div><p className="text-sm" style={{ color: GRIS }}>Incluye</p><ul className="mt-3 grid gap-2 text-lg">{incluye.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
              </div>
            </div>
          </Fila>
        )}

        {abierto && d.etapas.length > 0 && (
          <Fila num={sig()} titulo="Precio">
            <div className="grid border-l sm:grid-cols-3" style={{ borderColor: LINEA }}>
              {d.etapas.map((e, i) => (
                <div key={i} className={`border-b border-r p-6 ${e.estado === 'pasada' ? 'opacity-35' : ''}`} style={{ borderColor: LINEA, borderTop: `2px solid ${e.estado === 'vigente' ? ACENTO : 'transparent'}` }}>
                  <p className="text-sm" style={{ color: e.estado === 'vigente' ? ACENTO : GRIS }}>{e.nombre}</p>
                  <p className={`mt-3 text-4xl font-semibold tracking-[-.04em] ${e.estado === 'pasada' ? 'line-through' : ''}`}>{dinero(e.precio)}</p>
                  <p className="mt-2 text-sm" style={{ color: GRIS }}>{e.estado === 'proxima' && e.desde ? `Desde ${diaMes(e.desde)}` : e.hasta ? `Hasta ${diaMes(e.hasta)}` : ''}</p>
                </div>
              ))}
            </div>
            <div className="mt-8"><Boton texto={`Reservar · ${dinero(d.etapa!.precio)}`} /></div>
          </Fila>
        )}

        {(d.landing.faq || []).length > 0 && (
          <Fila num={sig()} titulo="Preguntas">
            <dl>{d.landing.faq!.map((f, i) => <div key={i} className="grid gap-2 border-t py-5 sm:grid-cols-2 sm:gap-10" style={{ borderColor: LINEA }}><dt className="font-medium">{f.q}</dt><dd style={{ color: GRIS }}>{f.a}</dd></div>)}</dl>
          </Fila>
        )}

        {d.auspiciantes.length > 0 && (
          <Fila num={sig()} titulo="Respaldo">
            <div className="flex flex-wrap items-center gap-8">{d.auspiciantes.map((a, i) => a.logo_url
              // eslint-disable-next-line @next/next/no-img-element
              ? <img key={i} src={a.logo_url} alt={a.nombre} title={a.nombre} loading="lazy" className="h-14 w-14 object-cover grayscale" />
              : <span key={i}>{a.nombre}</span>)}</div>
          </Fila>
        )}

        {abierto && d.etapa && (
          <section className="grid grid-cols-12 gap-6 border-t py-20" style={{ borderColor: NEGRO }}>
            <h2 className="col-span-12 text-5xl font-semibold leading-[.95] tracking-[-.04em] sm:text-7xl md:col-span-8">{d.landing.cta_texto || 'Asegura tu lugar'}</h2>
            <div className="col-span-12 flex flex-col items-start justify-end gap-4 md:col-span-4">
              <Boton texto={`Reservar · ${dinero(d.etapa!.precio)}`} />
              <a {...k.wa()} className="text-sm underline underline-offset-4">WhatsApp</a>
            </div>
            {d.fotos.cierre && <div className="col-span-12 mt-6"><MediaCuadro src={d.fotos.cierre} className="aspect-[21/9] w-full object-cover" style={{ objectPosition: '50% 30%' }} /></div>}
          </section>
        )}
      </div>
    </div>
  )
}
