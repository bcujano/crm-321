'use client'

// Estilo «Lujo»: masterclass de autor. Foto a sangre junto a un panel negro de compra (patrón MasterClass, docs/14 §2b),
// serif Cormorant, filetes dorados, numerales romanos, programa presentado como una carta y una tabla de inversión sobria.
// Misma funcionalidad que todos los estilos (viene en `k`).
import { ArrowUpRight } from 'lucide-react'
import { noEsParaTiSi } from '@/lib/academy/diagnostico'
import { MediaCuadro, Reveal, diaMes, dinero, dos, etapasFuturas, mayuscula, modalidadDe, rangoDias, rangoHoras, useCuenta, type KitLanding } from './comun'

const NEGRO = '#0a0a0b', MARFIL = '#f4ede0', ORO = '#c9a961', TINTA = '#1a1712'
const SERIF = { fontFamily: 'var(--font-cormorant), "Cormorant Garamond", Georgia, serif' }
const VERSALITA = 'text-[11px] uppercase tracking-[.32em]'
const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']

function Contador({ hasta }: { hasta: string }) {
  const c = useCuenta(hasta)
  if (!c) return null
  const u = (v: number, e: string) => <div className="text-center"><div className="text-4xl leading-none tabular-nums" style={SERIF}>{dos(v)}</div><div className="mt-1 text-[9px] uppercase tracking-[.3em] opacity-60">{e}</div></div>
  const sep = <span className="pb-4 text-2xl opacity-40" style={SERIF}>:</span>
  return <div className="flex items-end gap-3">{u(c.d, 'días')}{sep}{u(c.h, 'horas')}{sep}{u(c.m, 'min')}{sep}{u(c.s, 'seg')}</div>
}

export default function CuerpoLujo({ k }: { k: KitLanding }) {
  const { d, pub, ahorro, totalDe } = k
  const abierto = !!d.etapa && !d.cerrado
  const sp = d.speaker
  const aprenderas = d.landing.aprenderas || [], paraQuien = d.landing.para_quien || []
  const noEs = noEsParaTiSi(d.madurez_maxima, d.madurez_minima)
  const edicion = d.fecha_inicio ? new Date(d.fecha_inicio).toLocaleDateString('es-EC', { month: 'long', year: 'numeric', timeZone: 'America/Guayaquil' }) : ''
  const lista = d.precio_lista && d.etapa && d.precio_lista > d.etapa.precio ? d.precio_lista : null // el tachado es el precio normal en efectivo, como el grande
  const BotonOro = ({ texto = 'Reservar mi lugar', ancho = false }: { texto?: string; ancho?: boolean }) => (
    <button onClick={k.pagar} className={`inline-flex min-h-[54px] items-center justify-center gap-3 px-10 text-xs font-semibold uppercase tracking-[.28em] transition hover:brightness-110 ${ancho ? 'w-full' : ''}`} style={{ background: ORO, color: NEGRO }}>{texto}</button>
  )

  return (
    <div style={{ background: NEGRO, color: MARFIL }}>
      {/* Encabezado: edición a la izquierda, logo al centro, reservar a la derecha */}
      <header className="sticky top-0 z-40 border-b backdrop-blur" style={{ background: 'rgba(10,10,11,.9)', borderColor: 'rgba(201,169,97,.18)' }}>
        <div className="mx-auto grid h-16 max-w-7xl grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-8">
          <span className={`${VERSALITA} hidden sm:block`} style={{ color: ORO }}>{edicion ? `Edición ${edicion}` : ''}</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {d.marca.logo_blanco_url ? <img src={d.marca.logo_blanco_url} alt={d.marca.nombre} className="col-start-1 h-9 w-auto sm:col-start-2" /> : <span className="col-start-1 text-xl sm:col-start-2" style={SERIF}>{d.marca.nombre}</span>}
          {abierto && <button onClick={k.pagar} className={`${VERSALITA} col-start-3 justify-self-end border-b pb-0.5`} style={{ borderColor: ORO, color: ORO }}>Reservar</button>}
        </div>
      </header>

      {/* Hero: foto a sangre (sin letras) + panel de compra */}
      <section ref={k.heroRef} className="grid lg:min-h-[calc(100vh-4rem)] lg:grid-cols-2">
        <div className="relative lg:order-1">
          <div className="lg:absolute lg:inset-0">
            {d.fotos.hero || d.landing.hero_video
              ? (d.landing.hero_video
                ? <video src={d.landing.hero_video} autoPlay muted loop playsInline className="aspect-[4/5] w-full object-cover lg:aspect-auto lg:h-full" aria-label={sp?.nombre || d.titulo} />
                // eslint-disable-next-line @next/next/no-img-element
                : <img src={d.fotos.hero} alt={sp?.nombre || d.titulo} fetchPriority="high" className="aspect-[4/5] w-full object-cover lg:aspect-auto lg:h-full" style={{ objectPosition: '50% 18%' }} />)
              : <div className="aspect-[4/5] h-full" style={{ background: TINTA }} />}
          </div>
        </div>
        <div className="flex flex-col justify-center px-6 py-14 sm:px-12 lg:order-2 lg:px-16 xl:px-24">
          <p className={VERSALITA} style={{ color: ORO }}>{modalidadDe(d.modalidad)}{d.lugar ? ` · ${d.lugar}` : ''}</p>
          <h1 className="mt-6 text-[2.9rem] font-medium leading-[1.02] sm:text-6xl xl:text-7xl" style={SERIF}>{d.landing.hero_titulo || d.titulo}</h1>
          {sp && <p className="mt-6 text-lg opacity-80" style={SERIF}><em>con</em> {sp.nombre}{d.landing.speaker_titulo ? <span className="opacity-70"> — {d.landing.speaker_titulo.replace(/\s+,/g, ',')}</span> : ''}</p>}
          <div className="my-9 h-px w-24" style={{ background: ORO }} />
          {abierto && d.etapa ? (
            <div className="max-w-md">
              <div className="flex items-baseline gap-4">
                <span className="text-6xl" style={SERIF}>{dinero(d.etapa.precio)}</span>
                {lista && <span className="text-2xl line-through opacity-40" style={SERIF}>{dinero(lista)}</span>}
              </div>
              <p className="mt-2 text-sm opacity-70">{d.etapa.nombre}{d.etapa.hasta ? ` · hasta el ${diaMes(d.etapa.hasta)}` : ''}</p>
              {ahorro > 0 && <p className="mt-1 text-sm opacity-70">Ahorras {dinero(ahorro)} pagando en efectivo o transferencia · con tarjeta {dinero(pub)}</p>}
              {d.etapa.hasta && <div className="mt-8"><Contador hasta={d.etapa.hasta} /></div>}
              <div className="mt-9"><BotonOro ancho /></div>
              <p className="mt-4 text-xs opacity-50">{d.gratis ? 'Antes de reservar, un diagnóstico breve confirma que el programa es para ti.' : 'Antes de pagar, un diagnóstico breve confirma que el programa es para ti.'}</p>
            </div>
          ) : (
            <p className="text-xl" style={SERIF}>{d.cerrado ? 'Inscripciones cerradas.' : d.proxima_etapa?.desde ? `Inscripciones desde el ${diaMes(d.proxima_etapa.desde)}.` : 'Próximamente.'}</p>
          )}
        </div>
      </section>

      {/* Ficha en una línea */}
      {d.fecha_inicio && (
        <section className="border-y" style={{ borderColor: 'rgba(201,169,97,.18)' }}>
          <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x px-0 text-center sm:grid-cols-4" style={{ borderColor: 'rgba(201,169,97,.18)' }}>
            {[['Fechas', rangoDias(d.fecha_inicio, d.fecha_fin)], ['Horario', rangoHoras(d.fecha_inicio, d.fecha_fin)], ['Duración', d.duracion_horas ? `${d.duracion_horas} horas` : '—'], ['Sesiones', d.sesiones ? String(d.sesiones) : '—']].map(([e, v]) => (
              <div key={e} className="px-4 py-7" style={{ borderColor: 'rgba(201,169,97,.18)' }}><p className={VERSALITA} style={{ color: ORO }}>{e}</p><p className="mt-2 text-xl" style={SERIF}>{v}</p></div>
            ))}
          </div>
        </section>
      )}

      {/* La experiencia: numerales romanos sobre marfil */}
      {aprenderas.length > 0 && (
        <section style={{ background: MARFIL, color: TINTA }}>
          <div className="mx-auto max-w-7xl px-6 py-24 sm:px-12">
            <Reveal><p className={VERSALITA} style={{ color: '#8a7442' }}>La experiencia</p><h2 className="mt-4 max-w-3xl text-5xl leading-[1.05] sm:text-6xl" style={SERIF}>Lo que te llevas al terminar</h2></Reveal>
            <div className="mt-16 grid gap-x-12 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {aprenderas.map((a, i) => (
                <Reveal key={i} delay={Math.min(i, 5) * 70}>
                  <div className="border-t pt-6" style={{ borderColor: 'rgba(26,23,18,.2)' }}>
                    <span className="text-3xl italic" style={{ ...SERIF, color: '#8a7442' }}>{ROMANOS[i] || i + 1}.</span>
                    <p className="mt-3 text-2xl leading-snug" style={SERIF}>{a}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Programa como carta */}
      {d.malla.length > 0 && (
        <section className="mx-auto max-w-3xl px-6 py-24 text-center sm:px-12">
          <Reveal><p className={VERSALITA} style={{ color: ORO }}>El programa</p><h2 className="mt-4 text-5xl" style={SERIF}>Módulo a módulo</h2>{d.fecha_inicio && <p className="mt-4 opacity-60">{rangoDias(d.fecha_inicio, d.fecha_fin)} · {rangoHoras(d.fecha_inicio, d.fecha_fin)}</p>}</Reveal>
          <ol className="mt-14 grid gap-7 text-left">
            {d.malla.map((m, i) => (
              <Reveal key={i} delay={Math.min(i, 5) * 60}>
                <li>
                  <div className="flex items-baseline gap-3">
                    <span className="text-sm italic opacity-60" style={SERIF}>{ROMANOS[i] || i + 1}</span>
                    <span className="text-2xl" style={SERIF}>{m.titulo}</span>
                    <span className="mb-1.5 flex-1 border-b border-dotted" style={{ borderColor: 'rgba(201,169,97,.45)' }} />
                    <span className="text-lg tabular-nums" style={{ ...SERIF, color: ORO }}>{String(m.horas).replace('.', ',')} h</span>
                  </div>
                  {m.temas?.length > 0 && <p className="mt-1 pl-7 text-sm opacity-55">{m.temas.join(' · ')}</p>}
                </li>
              </Reveal>
            ))}
          </ol>
        </section>
      )}

      {/* Speaker: retrato grande + cita */}
      {sp && (
        <section style={{ background: MARFIL, color: TINTA }}>
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-24 sm:px-12 lg:grid-cols-[.9fr_1.1fr] lg:gap-20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {(d.fotos.speaker || sp.foto) && <Reveal><img src={d.fotos.speaker || sp.foto!} alt={sp.nombre} loading="lazy" className="aspect-[4/5] w-full object-cover" style={{ objectPosition: '50% 20%' }} /></Reveal>}
            <Reveal delay={100}>
              <p className={VERSALITA} style={{ color: '#8a7442' }}>Quién lo dicta</p>
              {d.landing.promesa && <blockquote className="mt-6 text-4xl italic leading-tight sm:text-5xl" style={SERIF}>«{d.landing.promesa}»</blockquote>}
              <p className="mt-8 text-3xl" style={SERIF}>{sp.nombre}</p>
              {d.landing.speaker_titulo && <p className="mt-1 opacity-70">{d.landing.speaker_titulo.replace(/\s+,/g, ',')}</p>}
              {(d.landing.speaker_stats || []).length > 0 && (
                <div className="mt-10 flex gap-12">{d.landing.speaker_stats!.map((s, i) => <div key={i}><p className="text-5xl" style={{ ...SERIF, color: '#8a7442' }}>{s.valor}</p><p className="mt-1 max-w-[12rem] text-sm opacity-70">{s.etiqueta}</p></div>)}</div>
              )}
              {(d.landing.speaker_credenciales || []).length > 0 && <p className="mt-10 text-sm leading-relaxed opacity-70">{d.landing.speaker_credenciales!.join('  ·  ')}</p>}
            </Reveal>
          </div>
        </section>
      )}

      {/* Para quién */}
      {(paraQuien.length > 0 || noEs) && (
        <section className="mx-auto grid max-w-7xl gap-16 px-6 py-24 sm:px-12 md:grid-cols-2">
          {paraQuien.length > 0 && <Reveal><p className={VERSALITA} style={{ color: ORO }}>Pensado para</p><ul className="mt-8 grid gap-4">{paraQuien.map((p, i) => <li key={i} className="border-b pb-4 text-2xl" style={{ ...SERIF, borderColor: 'rgba(244,237,224,.12)' }}>{p}</li>)}</ul></Reveal>}
          {noEs && <Reveal delay={100}><p className={VERSALITA} style={{ color: ORO }}>No es para ti si</p><p className="mt-8 text-2xl leading-snug opacity-80" style={SERIF}>{mayuscula(noEs)}.</p><p className="mt-4 text-sm opacity-50">Pronto abriremos un programa para tu nivel.</p></Reveal>}
        </section>
      )}

      {/* Galería en mosaico */}
      {(d.landing.galeria || []).length > 0 && (
        <section className="grid grid-cols-2 gap-1 md:grid-cols-4">{d.landing.galeria!.slice(0, 8).map((u, i) => <MediaCuadro key={i} src={u} className={`w-full object-cover ${i % 3 === 0 ? 'aspect-[3/4]' : 'aspect-square'}`} />)}</section>
      )}

      {/* Inversión: tabla sobria */}
      {abierto && d.etapas.length > 0 && (
        <section style={{ background: MARFIL, color: TINTA }}>
          <div className="mx-auto max-w-4xl px-6 py-24 sm:px-12">
            <Reveal><p className={VERSALITA} style={{ color: '#8a7442' }}>Inversión</p><h2 className="mt-4 text-5xl" style={SERIF}>Entre antes, mejor precio</h2></Reveal>
            <div className="mt-12 divide-y" style={{ borderColor: 'rgba(26,23,18,.15)' }}>
              {d.etapas.map((e, i) => {
                const vig = e.estado === 'vigente'
                return (
                  <div key={i} className={`grid grid-cols-[1fr_auto] items-baseline gap-4 py-6 sm:grid-cols-[1fr_1fr_auto] ${e.estado === 'pasada' ? 'opacity-35' : ''}`} style={{ borderColor: 'rgba(26,23,18,.15)' }}>
                    <span className="text-2xl" style={SERIF}>{e.nombre}{vig && <span className={`${VERSALITA} ml-3 align-middle`} style={{ color: '#8a7442' }}>Vigente</span>}</span>
                    <span className="hidden text-sm opacity-60 sm:block">{e.estado === 'pasada' ? 'Terminó' : vig ? (e.hasta ? `Hasta el ${diaMes(e.hasta)}` : 'Vigente') : e.desde ? `Desde el ${diaMes(e.desde)}` : ''}</span>
                    <span className={`text-3xl tabular-nums ${e.estado === 'pasada' ? 'line-through' : ''}`} style={SERIF}>{dinero(e.precio)}</span>
                  </div>
                )
              })}
            </div>
            <p className="mt-6 text-sm opacity-60">Precio con tarjeta. En efectivo o por transferencia pagas el precio de entrada de cada etapa.</p>
            {etapasFuturas(k).length > 0 && <div className="mt-10"><button onClick={k.pagar} className="inline-flex min-h-[54px] items-center gap-3 px-10 text-xs font-semibold uppercase tracking-[.28em] text-white" style={{ background: TINTA }}>Reservar a {dinero(d.etapa!.precio)} <ArrowUpRight size={14} /></button></div>}
          </div>
        </section>
      )}

      {/* Preguntas */}
      {(d.landing.faq || []).length > 0 && (
        <section className="mx-auto max-w-3xl px-6 py-24 sm:px-12">
          <Reveal><p className={VERSALITA} style={{ color: ORO }}>Preguntas</p></Reveal>
          <div className="mt-8">{d.landing.faq!.map((f, i) => (
            <details key={i} className="group border-b py-6" style={{ borderColor: 'rgba(244,237,224,.12)' }}>
              <summary className="flex cursor-pointer list-none items-baseline justify-between gap-6 text-2xl" style={SERIF}>{f.q}<span className="text-xl transition group-open:rotate-45" style={{ color: ORO }}>+</span></summary>
              <p className="mt-4 max-w-2xl opacity-70">{f.a}</p>
            </details>
          ))}</div>
        </section>
      )}

      {d.auspiciantes.length > 0 && (
        <section className="border-t px-6 py-14 text-center" style={{ borderColor: 'rgba(201,169,97,.18)' }}>
          <p className={VERSALITA} style={{ color: ORO }}>Con el respaldo de</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-8">{d.auspiciantes.map((a, i) => a.logo_url
            // eslint-disable-next-line @next/next/no-img-element
            ? <img key={i} src={a.logo_url} alt={a.nombre} title={a.nombre} loading="lazy" className="h-16 w-16 object-cover opacity-70 grayscale transition hover:opacity-100 hover:grayscale-0" />
            : <span key={i} className="text-lg opacity-70" style={SERIF}>{a.nombre}</span>)}</div>
        </section>
      )}

      {/* Cierre */}
      {abierto && d.etapa && (
        <section className="relative overflow-hidden">
          {d.fotos.cierre && <div className="absolute inset-y-0 right-0 hidden w-1/2 lg:block"><MediaCuadro src={d.fotos.cierre} className="h-full w-full object-cover opacity-90" style={{ objectPosition: '50% 20%' }} /></div>}
          <div className="relative mx-auto max-w-7xl px-6 py-28 sm:px-12">
            <div className="max-w-xl">
              <p className={VERSALITA} style={{ color: ORO }}>{d.etapa.nombre}{d.etapa.hasta ? ` · hasta el ${diaMes(d.etapa.hasta)}` : ''}</p>
              <h2 className="mt-6 text-5xl leading-[1.05] sm:text-6xl" style={SERIF}>{d.landing.cta_texto || 'Reserva tu lugar'}</h2>
              <p className="mt-6 text-3xl" style={SERIF}>{dinero(d.etapa.precio)}{ahorro > 0 && <span className="ml-3 text-sm opacity-60">con tarjeta {dinero(pub)}</span>}</p>
              <div className="mt-10 flex flex-wrap items-center gap-8"><BotonOro /><a {...k.wa()} className={`${VERSALITA} border-b pb-0.5`} style={{ borderColor: 'rgba(244,237,224,.4)' }}>Escribir por WhatsApp</a></div>
            </div>
          </div>
          {d.fotos.cierre && <div className="lg:hidden"><MediaCuadro src={d.fotos.cierre} className="aspect-[4/3] w-full object-cover" style={{ objectPosition: '50% 20%' }} /></div>}
        </section>
      )}
    </div>
  )
}
