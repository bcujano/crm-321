'use client'

// Estilo «Alta conversión»: embudo directo (patrón medido en docs/14-diseno-landings.md §2c).
// Formulario corto ya en el hero → diagnóstico; cinta de urgencia real; precio con contador grande; «Así funciona» en 3 pasos;
// para quién es / no es; «esperar te cuesta» con la escalera de precios REAL; el mismo botón repetido a lo largo de la página.
// La lógica (inscripción, diagnóstico, pago, Pixel, barra fija) es la misma de todos los estilos: viene en `k`.
import { useEffect, useState } from 'react'
import { ArrowRight, Check, CheckCircle2, ChevronDown, Loader2, MessageCircle, X } from 'lucide-react'
import { noEsParaTiSi } from '@/lib/academy/diagnostico'
import { leerLector } from '@/lib/regalo-lector'
import type { DatosLanding } from '../LandingCurso'
export type { KitLanding } from './comun'
import { Cuenta, DISPLAY, MediaCuadro, MedioHero, Reveal, diaMes, dinero, doloresDe, modalidadDe, rangoDias, rangoHoras, type KitLanding } from './comun'

const TINTA = '#0b1220'

export default function CuerpoConversion({ k }: { k: KitLanding }) {
  const { d, acento, pub, ahorro, totalDe } = k
  const abierto = !!d.etapa && !d.cerrado
  const aprenderas = d.landing.aprenderas || [], paraQuien = d.landing.para_quien || [], incluye = d.landing.incluye || []
  const noEs = noEsParaTiSi(d.madurez_maxima, d.madurez_minima)
  const sp = d.speaker
  const lista = d.precio_lista && d.etapa && d.precio_lista > d.etapa.precio ? d.precio_lista : null // el tachado es el precio normal en efectivo, como el grande
  const futuras = d.etapas.filter((e) => e.estado === 'proxima')
  const dolores = doloresDe(k)
  const stats = d.landing.speaker_stats || []
  const cinta = [modalidadDe(d.modalidad), d.duracion_horas ? `${d.duracion_horas} horas` : '', ...incluye, d.lugar || ''].filter(Boolean)
  const H2 = ({ children, claro = false }: { children: React.ReactNode; claro?: boolean }) => (
    <h2 className="text-[2rem] leading-[1.02] sm:text-5xl" style={{ ...DISPLAY, color: claro ? '#fff' : TINTA }}>{children}</h2>
  )
  const Boton = ({ texto = 'Quiero mi lugar', claro = false }: { texto?: string; claro?: boolean }) => (
    <button onClick={k.pagar} className="inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl px-8 text-base font-bold uppercase tracking-wide transition active:translate-y-0.5 sm:w-auto" style={claro ? { background: '#fff', color: TINTA } : { background: acento, color: '#fff', boxShadow: `0 14px 30px -12px ${acento}` }}>
      {texto} <ArrowRight size={18} />
    </button>
  )

  return (
    <>
      {/* Cinta de urgencia: solo datos reales (etapa vigente y su fecha de cierre) */}
      {abierto && d.etapa && (
        <div className="px-4 py-2.5 text-center text-xs font-bold uppercase tracking-[.14em] text-white sm:text-sm" style={{ background: acento }}>
          {d.gratis ? 'Gratis' : `Precio ${d.etapa.nombre.toLowerCase()}`}{d.etapa.hasta ? ` · solo hasta el ${diaMes(d.etapa.hasta)}` : ''}{d.lugar && <span className="hidden sm:inline"> · cupos limitados {/^en\s/i.test(d.lugar) ? d.lugar.toLowerCase() : `en ${d.lugar}`}</span>}
        </div>
      )}

      {/* Encabezado */}
      <header className="sticky top-0 z-40 border-b border-white/10 backdrop-blur" style={{ background: 'rgba(11,18,32,.92)' }}>
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {d.marca.logo_blanco_url || d.marca.logo_url ? <img src={d.marca.logo_blanco_url || d.marca.logo_url} alt={d.marca.nombre} className="h-10 w-auto" /> : <span className="font-semibold text-white">{d.marca.nombre}</span>}
          <a {...k.wa()} className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-4 py-2 text-sm font-semibold text-white"><MessageCircle size={15} /> <span className="hidden sm:inline">Escríbenos</span><span className="sm:hidden">WhatsApp</span></a>
        </div>
      </header>

      {/* Hero partido: promesa + formulario a la izquierda, foto limpia a la derecha */}
      <section ref={k.heroRef} className="relative overflow-hidden text-white" style={{ background: TINTA }}>
        <div className="absolute inset-0 opacity-[.07]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)', backgroundSize: '48px 48px' }} />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-10 sm:px-5 lg:grid-cols-[1.05fr_.95fr] lg:gap-14 lg:pb-20 lg:pt-14">
          <div>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-md px-2.5 py-1 text-[11px] font-bold uppercase tracking-widest" style={{ background: acento }}>{d.modalidad === 'presencial' ? 'Presencial' : d.modalidad}</span>
              {d.fecha_inicio && <span className="rounded-md border border-white/25 px-2.5 py-1 text-[11px] font-bold uppercase tracking-widest">{rangoDias(d.fecha_inicio, d.fecha_fin)}</span>}
            </div>
            <h1 className="mt-5 text-[2.6rem] sm:text-6xl lg:text-[4.1rem]" style={DISPLAY}>{d.landing.hero_titulo || d.titulo}</h1>
            {d.landing.hero_subtitulo && <p className="mt-4 max-w-xl text-lg text-white/80">{d.landing.hero_subtitulo}</p>}
            {aprenderas.length > 0 && (
              <ul className="mt-6 grid gap-2.5">
                {aprenderas.slice(0, 3).map((a, i) => <li key={i} className="flex gap-3 text-[15px] text-white/90"><span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full" style={{ background: acento }}><Check size={13} strokeWidth={3} /></span>{a}</li>)}
              </ul>
            )}
            {abierto ? <FormularioHero k={k} /> : (
              <div className="mt-8 rounded-2xl bg-white p-6 text-slate-900">
                <p className="text-lg font-bold">{d.cerrado ? 'Inscripciones cerradas' : d.proxima_etapa?.desde ? `Las inscripciones abren el ${diaMes(d.proxima_etapa.desde)}` : 'Próximamente'}</p>
                <a {...k.wa()} className="mt-4 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] font-bold text-white"><MessageCircle size={18} /> Avísame por WhatsApp</a>
              </div>
            )}
          </div>

          {/* Foto: limpia, sin texto encima. Las 2 píldoras van en el borde inferior, sin tapar la cara. */}
          <div className="relative mx-auto w-full max-w-[440px] lg:max-w-none">
            <div className="absolute -right-3 -top-3 h-full w-full rounded-[1.75rem] sm:-right-5 sm:-top-5" style={{ background: acento }} aria-hidden />
            <div className="relative overflow-hidden rounded-[1.75rem] ring-1 ring-white/15">
              {d.fotos.hero || d.landing.hero_video ? <MedioHero video={d.landing.hero_video || ''} src={d.fotos.hero} alt={sp?.nombre || d.titulo} /> : <div className="aspect-[4/5]" style={{ background: k.primario }} />}
            </div>
            {d.fecha_inicio && (
              <div className="relative z-10 -mt-8 flex flex-wrap items-end gap-2 px-4">
                <div className="rounded-2xl px-5 py-3 shadow-2xl" style={{ background: '#fff', color: TINTA }}>
                  <p className="text-[10px] font-bold uppercase tracking-[.18em]" style={{ color: acento }}>Fechas</p>
                  <p className="text-xl leading-tight sm:text-2xl" style={DISPLAY}>{rangoDias(d.fecha_inicio, d.fecha_fin)}</p>
                </div>
                {(d.duracion_horas || d.sesiones) && <div className="rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-sm font-semibold backdrop-blur">{[d.sesiones ? `${d.sesiones} sesiones` : '', d.duracion_horas ? `${d.duracion_horas} h` : ''].filter(Boolean).join(' · ')}</div>}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Precio + contador: la decisión en una franja */}
      {abierto && d.etapa && (
        <section className="text-white" style={{ background: `linear-gradient(90deg, ${acento}, ${acento}dd)` }}>
          <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 py-8 sm:px-5 lg:grid-cols-[auto_1fr_auto] lg:gap-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.2em] opacity-90">{d.gratis ? 'Entrada libre' : `Precio ${d.etapa.nombre.toLowerCase()}`}</p>
              <div className="flex items-end gap-3"><span className="text-6xl leading-none" style={DISPLAY}>{dinero(d.etapa.precio)}</span>{lista && <span className="mb-1 text-xl line-through opacity-70">{dinero(lista)}</span>}</div>
              {ahorro > 0 && <p className="mt-1.5 text-sm font-semibold">Ahorras {dinero(ahorro)} pagando en efectivo o transferencia · con tarjeta {dinero(pub)}</p>}
            </div>
            {d.etapa.hasta && <div><p className="mb-2 text-center text-xs font-bold uppercase tracking-[.2em] opacity-90 lg:text-left">Este precio termina en</p><div className="lg:[&>div]:justify-start"><Cuenta hasta={d.etapa.hasta} grande /></div></div>}
            <Boton texto={d.gratis ? 'Reservar mi lugar gratis' : 'Reservar a este precio'} claro />
          </div>
        </section>
      )}

      <style>{`@keyframes aca-cinta{from{transform:translateX(0)}to{transform:translateX(-50%)}} .aca-cinta{animation:aca-cinta 30s linear infinite} @media (prefers-reduced-motion:reduce){.aca-cinta{animation:none}}`}</style>
      {cinta.length > 0 && (
        <div className="overflow-hidden border-y border-white/10 py-3.5 text-white" style={{ background: TINTA }}>
          <div className="aca-cinta flex w-max gap-10 whitespace-nowrap text-sm font-bold uppercase tracking-[.2em]">
            {[...cinta, ...cinta, ...cinta, ...cinta].map((x, i) => <span key={i} className="flex items-center gap-10">{x}<span style={{ color: acento }}>●</span></span>)}
          </div>
        </div>
      )}

      {/* ¿Te pasa esto? Dolores reales: las opciones de la pregunta «dolor» del diagnóstico */}
      {dolores.length > 0 && (
        <section className="text-white" style={{ background: TINTA }}>
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-5 lg:py-20">
            <Reveal><H2 claro>¿Te pasa esto?</H2></Reveal>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {dolores.map((x, i) => (
                <Reveal key={i} delay={i * 80}>
                  <div className="flex h-full items-start gap-4 rounded-2xl border border-white/10 bg-white/[.04] p-5"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-500/15 text-red-400"><X size={18} strokeWidth={3} /></span><p className="text-lg font-semibold">{x}</p></div>
                </Reveal>
              ))}
            </div>
            {aprenderas.length > 0 && <p className="mt-8 max-w-2xl text-lg text-white/75">En el taller trabajas exactamente eso: <span className="font-semibold text-white">{aprenderas.slice(0, 2).map((a) => a.charAt(0).toLowerCase() + a.slice(1)).join(' y ')}</span>, con ejemplos de tu propio negocio.</p>}
            {abierto && <div className="mt-8"><Boton texto="Quiero resolverlo" /></div>}
          </div>
        </section>
      )}

      <div className="bg-white text-slate-900">
        {/* Así funciona */}
        {abierto && (
          <section className="mx-auto max-w-6xl px-4 py-16 sm:px-5 lg:py-20">
            <Reveal><H2>Así reservas tu lugar</H2></Reveal>
            <ol className="relative mt-10 grid gap-5 md:grid-cols-3">
              <span className="absolute left-[27px] top-6 hidden h-[2px] w-[calc(66.66%-43px)] md:left-[56px] md:block" style={{ background: `repeating-linear-gradient(90deg, ${acento} 0 10px, transparent 10px 18px)` }} aria-hidden />
              {[['Haz tu diagnóstico', '2 preguntas rápidas. Confirma que el taller es para ti.'], ['Escríbenos por WhatsApp', 'Un toque y se abre la conversación con el mensaje listo.'], d.gratis ? ['Recibe tu acceso', 'Confirmamos tu lugar y te enviamos el acceso por WhatsApp.'] : ['Paga y listo', 'Te enviamos al instante tu link de pago o los datos para transferir.']].map(([tt, tx], i) => (
                <Reveal key={i} delay={i * 90}>
                  <li className="relative">
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl text-2xl text-white" style={{ ...DISPLAY, background: TINTA }}>{i + 1}</span>
                    <p className="mt-4 text-xl font-bold">{tt}</p>
                    <p className="mt-1 text-slate-600">{tx}</p>
                  </li>
                </Reveal>
              ))}
            </ol>
            <div className="mt-10"><Boton /></div>
          </section>
        )}

        {/* Lo que vas a lograr */}
        {aprenderas.length > 0 && (
          <section className="bg-slate-50">
            <div className="mx-auto max-w-6xl px-4 py-16 sm:px-5 lg:py-20">
              <Reveal><H2>Lo que te llevas</H2></Reveal>
              <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                {aprenderas.map((a, i) => (
                  <Reveal key={i} delay={Math.min(i, 5) * 60}>
                    <li className="flex h-full gap-4 rounded-2xl border border-slate-200 bg-white p-5"><CheckCircle2 size={24} className="shrink-0" style={{ color: acento }} /><span className="text-[17px] font-medium">{a}</span></li>
                  </Reveal>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* Para quién es / no es */}
        {(paraQuien.length > 0 || noEs) && (
          <section className="mx-auto max-w-6xl px-4 py-16 sm:px-5 lg:py-20">
            <Reveal><H2>¿Es para ti?</H2></Reveal>
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {paraQuien.length > 0 && (
                <Reveal>
                  <div className="h-full rounded-2xl border-2 border-emerald-500/70 p-6">
                    <p className="text-sm font-bold uppercase tracking-widest text-emerald-700">Es para ti si…</p>
                    <ul className="mt-4 grid gap-3">{paraQuien.map((p, i) => <li key={i} className="flex gap-3"><Check size={20} className="mt-0.5 shrink-0 text-emerald-600" strokeWidth={3} /><span>{p}</span></li>)}</ul>
                  </div>
                </Reveal>
              )}
              {noEs && (
                <Reveal delay={90}>
                  <div className="h-full rounded-2xl border-2 border-red-400/70 p-6">
                    <p className="text-sm font-bold uppercase tracking-widest text-red-600">No es para ti si…</p>
                    <ul className="mt-4 grid gap-3"><li className="flex gap-3"><X size={20} className="mt-0.5 shrink-0 text-red-500" strokeWidth={3} /><span>{noEs.charAt(0).toUpperCase() + noEs.slice(1)}.</span></li></ul>
                    <p className="mt-4 text-sm text-slate-500">Si ese es tu caso, pronto abriremos un curso para tu nivel.</p>
                  </div>
                </Reveal>
              )}
            </div>
            {abierto && <div className="mt-10"><Boton texto="Sí, es para mí" /></div>}
          </section>
        )}

        {/* Esperar te cuesta: la escalera de precios real */}
        {abierto && futuras.length > 0 && (
          <section style={{ background: TINTA }} className="text-white">
            <div className="mx-auto max-w-6xl px-4 py-16 sm:px-5 lg:py-20">
              <Reveal><H2 claro>Esperar te cuesta</H2><p className="mt-3 max-w-2xl text-white/70">El precio sube por etapas. Estas son las fechas y los precios reales en efectivo o transferencia (con tarjeta, cada uno suma un poco más).</p></Reveal>
              <div className="mt-8 grid gap-3 md:grid-cols-[1fr_repeat(var(--n),1fr)]" style={{ ['--n' as string]: futuras.length }}>
                <Reveal><div className="h-full rounded-2xl p-6" style={{ background: acento }}><p className="text-xs font-bold uppercase tracking-widest">Hoy · {d.etapa!.nombre}</p><p className="mt-2 text-5xl" style={DISPLAY}>{dinero(d.etapa!.precio)}</p>{d.etapa!.hasta && <p className="mt-2 text-sm font-semibold">Hasta el {diaMes(d.etapa!.hasta)}</p>}</div></Reveal>
                {futuras.map((e, i) => {
                  const p = e.precio
                  return (
                    <Reveal key={i} delay={(i + 1) * 90}>
                      <div className="h-full rounded-2xl border border-white/15 bg-white/5 p-6">
                        <p className="text-xs font-bold uppercase tracking-widest text-white/60">{e.desde ? `Desde el ${diaMes(e.desde)}` : 'Después'} · {e.nombre}</p>
                        <p className="mt-2 text-5xl text-white/90" style={DISPLAY}>{dinero(p)}</p>
                        {p > d.etapa!.precio && <p className="mt-2 text-sm font-semibold" style={{ color: "#fca5a5" }}>Pagarías {dinero(Math.round((p - d.etapa!.precio) * 100) / 100)} más</p>}
                      </div>
                    </Reveal>
                  )
                })}
              </div>
              <div className="mt-10"><Boton texto={`Asegurar ${dinero(d.etapa!.precio)}`} /></div>
            </div>
          </section>
        )}

        {/* Programa */}
        {d.malla.length > 0 && (
          <section className="mx-auto max-w-4xl px-4 py-16 sm:px-5 lg:py-20">
            <Reveal><H2>El programa</H2>{d.fecha_inicio && <p className="mt-3 text-slate-600">{rangoDias(d.fecha_inicio, d.fecha_fin)} · {rangoHoras(d.fecha_inicio, d.fecha_fin)}{d.lugar ? ` · ${d.lugar}` : ''}</p>}</Reveal>
            <div className="mt-8 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200">
              {d.malla.map((m, i) => <Modulo key={i} n={i + 1} m={m} acento={acento} />)}
            </div>
          </section>
        )}

        {/* Prueba social en cifras (las del speaker, escritas por la empresa) */}
        {stats.length > 0 && (
          <section className="border-y border-slate-200">
            <div className="mx-auto grid max-w-6xl grid-cols-2 divide-x divide-slate-200 px-4 sm:px-5 md:grid-cols-4">
              {[...stats.map((s) => [s.valor, s.etiqueta]), d.duracion_horas ? [`${d.duracion_horas} h`, 'de formación'] : null, d.sesiones ? [String(d.sesiones), d.sesiones === 1 ? 'sesión presencial' : 'sesiones'] : null].filter(Boolean).slice(0, 4).map((x, i) => (
                <div key={i} className="px-4 py-8 text-center"><p className="text-5xl" style={{ ...DISPLAY, color: acento }}>{x![0]}</p><p className="mt-1 text-sm font-medium text-slate-600">{x![1]}</p></div>
              ))}
            </div>
          </section>
        )}

        {/* Speaker */}
        {sp && (
          <section className="bg-slate-50">
            <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-5 md:grid-cols-[.8fr_1.2fr] lg:py-20">
              {sp.foto && (
                <Reveal>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={d.fotos.speaker || sp.foto} alt={sp.nombre} loading="lazy" className="aspect-[4/5] w-full rounded-[1.75rem] object-cover" style={{ objectPosition: '50% 20%' }} />
                </Reveal>
              )}
              <Reveal delay={90}>
                <p className="text-xs font-bold uppercase tracking-[.2em]" style={{ color: acento }}>Quién te enseña</p>
                <h2 className="mt-2 text-4xl sm:text-5xl" style={{ ...DISPLAY, color: TINTA }}>{sp.nombre}</h2>
                {d.landing.speaker_titulo && <p className="mt-2 text-lg font-semibold text-slate-600">{d.landing.speaker_titulo}</p>}
                {(d.landing.speaker_credenciales || []).length > 0
                  ? <ul className="mt-6 grid gap-2">{d.landing.speaker_credenciales!.map((c, i) => <li key={i} className="flex gap-3"><Check size={18} className="mt-1 shrink-0" style={{ color: acento }} strokeWidth={3} />{c}</li>)}</ul>
                  : sp.bio && <p className="mt-4 text-slate-600">{sp.bio}</p>}
              </Reveal>
            </div>
          </section>
        )}

        {/* Galería */}
        {(d.landing.galeria || []).length > 0 && (
          <section className="mx-auto max-w-6xl px-4 py-16 sm:px-5">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{d.landing.galeria!.slice(0, 8).map((u, i) => <MediaCuadro key={i} src={u} className="aspect-square w-full rounded-xl object-cover" />)}</div>
          </section>
        )}

        {(d.landing.testimonios || []).length > 0 && (
          <section className="mx-auto max-w-6xl px-4 py-16 sm:px-5">
            <Reveal><H2>Lo que dicen</H2></Reveal>
            <div className="mt-8 grid gap-4 md:grid-cols-2">{d.landing.testimonios!.map((x, i) => <blockquote key={i} className="rounded-2xl border border-slate-200 p-6"><p className="text-lg">“{x.texto}”</p><footer className="mt-3 text-sm font-semibold text-slate-500">{x.nombre}{x.cargo ? ` · ${x.cargo}` : ''}</footer></blockquote>)}</div>
          </section>
        )}

        {incluye.length > 0 && (
          <section className="mx-auto max-w-6xl px-4 pb-4 pt-12 sm:px-5">
            <div className="flex flex-wrap gap-2">{incluye.map((p, i) => <span key={i} className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-4 py-2 text-sm font-medium"><CheckCircle2 size={16} style={{ color: acento }} />{p}</span>)}</div>
          </section>
        )}

        {(d.landing.faq || []).length > 0 && (
          <section className="mx-auto max-w-3xl px-4 py-16 sm:px-5">
            <Reveal><H2>Preguntas frecuentes</H2></Reveal>
            <div className="mt-8 grid gap-2">{d.landing.faq!.map((f, i) => (
              <details key={i} className="group rounded-xl border border-slate-200 px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">{f.q}<ChevronDown size={18} className="shrink-0 transition group-open:rotate-180" /></summary>
                <p className="mt-3 text-slate-600">{f.a}</p>
              </details>
            ))}</div>
          </section>
        )}

        {d.auspiciantes.length > 0 && (
          <section className="mx-auto max-w-6xl px-4 py-10 text-center sm:px-5">
            <p className="text-xs font-bold uppercase tracking-[.25em] text-slate-400">Con el respaldo de</p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-4">{d.auspiciantes.map((a, i) => a.logo_url
              // eslint-disable-next-line @next/next/no-img-element
              ? <img key={i} src={a.logo_url} alt={a.nombre} title={a.nombre} loading="lazy" className="h-20 w-20 rounded-2xl object-cover ring-1 ring-slate-200" />
              : <span key={i} className="rounded-xl bg-slate-100 px-4 py-2.5 font-semibold">{a.nombre}</span>)}</div>
          </section>
        )}

        {/* Cierre */}
        {abierto && d.etapa && (
          <section className="px-4 pb-16 sm:px-5">
            <div className="mx-auto grid max-w-6xl overflow-hidden rounded-3xl text-white md:grid-cols-2" style={{ background: TINTA }}>
              {d.fotos.cierre && <div className="relative h-64 md:order-2 md:h-auto md:min-h-[440px]"><MediaCuadro src={d.fotos.cierre} className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: '50% 20%' }} /></div>}
              <div className="flex flex-col justify-center p-8 sm:p-12">
                <h2 className="text-4xl sm:text-5xl" style={DISPLAY}>{d.landing.cta_texto || 'Asegura tu lugar'}</h2>
                <p className="mt-3 text-white/80">{dinero(d.etapa.precio)}{ahorro > 0 && <span className="text-[.7em] opacity-60"> (con tarjeta {dinero(pub)})</span>} · {d.gratis ? '' : 'precio '}{d.etapa.nombre.toLowerCase()}{d.etapa.hasta ? ` hasta el ${diaMes(d.etapa.hasta)}` : ''}</p>
                {ahorro > 0 && <p className="mt-1 text-sm text-white/70">Ahorras {dinero(ahorro)} pagando en efectivo o transferencia</p>}
                <div className="mt-8 grid gap-3 sm:flex"><Boton /><a {...k.wa()} className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-[#25D366] px-6 font-bold text-white"><MessageCircle size={18} /> WhatsApp</a></div>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* WhatsApp flotante (patrón SaleADS): dudas sin salir de la página */}
      <a {...k.wa()} aria-label="Escribir por WhatsApp" className="fixed bottom-24 right-4 z-30 hidden items-center gap-2 rounded-full bg-[#25D366] py-3 pl-3 pr-4 text-sm font-bold text-white shadow-[0_12px_30px_-8px_rgba(0,0,0,.45)] sm:flex"><MessageCircle size={20} /> ¿Dudas? Escríbenos</a>
    </>
  )
}

/** Formulario corto en el hero: nombre + WhatsApp. Al enviarlo se abre el diagnóstico (obligatorio para pagar). */
function FormularioHero({ k }: { k: KitLanding }) {
  const [nombre, setNombre] = useState(''), [tel, setTel] = useState(''), [acepto, setAcepto] = useState(false)
  const [enviando, setEnviando] = useState(false), [error, setError] = useState('')
  // Llegó desde un regalo de un ebook: nombre y WhatsApp ya los dejó; se llenan solos.
  useEffect(() => { const g = leerLector(); if (g) { setNombre((x) => x || g.nombre); setTel((x) => x || g.telefono) } }, [])
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (nombre.trim().length < 3) return setError('Escribe tu nombre completo.')
    if (tel.replace(/\D/g, '').length < 9) return setError('Escribe un WhatsApp válido (ej. 0991234567).')
    if (!acepto) return setError('Necesitamos tu autorización para contactarte.')
    setEnviando(true); setError('')
    try { await k.inscribir({ nombre: nombre.trim(), telefono: tel, consentimiento: true }); k.abrirWizard() }
    catch (x) { setError(x instanceof Error ? x.message : 'No se pudo registrar') }
    finally { setEnviando(false) }
  }
  const campo = 'h-[52px] w-full rounded-xl border border-slate-300 bg-white px-4 text-[15px] text-slate-900 outline-none focus:border-slate-900'
  return (
    <form onSubmit={enviar} className="mt-8 max-w-xl rounded-2xl bg-white p-5 text-slate-900 shadow-2xl sm:p-6" id="reservar">
      <p className="text-lg font-bold">Reserva tu lugar</p>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        <input className={campo} placeholder="Tu nombre" autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} />
        <input className={campo} placeholder="Tu WhatsApp" type="tel" inputMode="tel" autoComplete="tel" value={tel} onChange={(e) => setTel(e.target.value)} />
      </div>
      <label className="mt-3 flex items-start gap-2 text-xs text-slate-600"><input type="checkbox" className="mt-0.5" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} /><span>Autorizo a {k.d.marca.nombre} a contactarme sobre este curso{k.d.marca.privacidad_url ? <>, según su <a href={k.d.marca.privacidad_url} target="_blank" rel="noopener" className="underline">política de privacidad</a></> : ''}.</span></label>
      {error && <p className="mt-2 text-sm font-medium text-red-600">{error}</p>}
      <button type="submit" disabled={enviando} className="mt-4 inline-flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl text-base font-bold uppercase tracking-wide text-white disabled:opacity-60" style={{ background: k.acento }}>
        {enviando ? <Loader2 size={18} className="animate-spin" /> : <>Quiero mi lugar <ArrowRight size={18} /></>}
      </button>
      <p className="mt-2.5 text-center text-xs text-slate-500">Siguiente paso: 2 preguntas rápidas para confirmar que el taller es para ti.</p>
    </form>
  )
}

function Modulo({ n, m, acento }: { n: number; m: DatosLanding['malla'][number]; acento: string }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <div className="bg-white">
      <button onClick={() => setAbierto(!abierto)} className="flex w-full items-center gap-4 px-5 py-4 text-left">
        <span className="w-8 shrink-0 text-2xl" style={{ ...DISPLAY, color: acento }}>{String(n).padStart(2, '0')}</span>
        <span className="flex-1 font-semibold">{m.titulo}</span>
        <span className="text-sm text-slate-500">{m.horas} h</span>
        <ChevronDown size={18} className={`shrink-0 transition ${abierto ? 'rotate-180' : ''}`} />
      </button>
      {abierto && (m.objetivos?.length > 0 || m.temas?.length > 0) && (
        <div className="grid gap-2 px-5 pb-5 pl-[4.25rem] text-sm text-slate-600">
          {m.objetivos?.length > 0 && <ul className="list-disc pl-4">{m.objetivos.map((o, i) => <li key={i}>{o}</li>)}</ul>}
          {m.temas?.length > 0 && <p><b className="text-slate-900">Temas:</b> {m.temas.join(' · ')}</p>}
        </div>
      )}
    </div>
  )
}
