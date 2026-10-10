'use client'

// Estilo «Corporativo»: propuesta ejecutiva (patrón Maven / programas para empresas, docs/14 §2b).
// Hero de texto con facilitador en una línea y «ficha técnica» del programa; banda de foto panorámica; respaldo institucional
// arriba; resultados numerados; programa en tabla; inversión como tabla de planes; FAQ a dos columnas. IBM Plex Sans.
import { ArrowRight, Check, Download, FileText, MessageCircle, X } from 'lucide-react'
import { noEsParaTiSi } from '@/lib/academy/diagnostico'
import { MediaCuadro, Reveal, diaMes, dinero, dos, mayuscula, modalidadDe, rangoDias, rangoHoras, useCuenta, type KitLanding } from './comun'

const NAVY = '#0b1b3a', AZUL = '#1d4ed8', GRIS = '#f4f6fa', LINEA = '#d9e0ee', TEXTO2 = '#51607c'
const PLEX = { fontFamily: 'var(--font-plex), "IBM Plex Sans", system-ui, sans-serif' }

function CuentaCorporativa({ hasta }: { hasta: string }) {
  const c = useCuenta(hasta)
  if (!c) return null
  return <span className="tabular-nums">{c.d} d · {dos(c.h)} h · {dos(c.m)} min · {dos(c.s)} s</span>
}

export default function CuerpoCorporativo({ k }: { k: KitLanding }) {
  const { d, pub, ahorro, totalDe } = k
  const abierto = !!d.etapa && !d.cerrado
  const sp = d.speaker
  const aprenderas = d.landing.aprenderas || [], paraQuien = d.landing.para_quien || [], incluye = d.landing.incluye || []
  const noEs = noEsParaTiSi(d.madurez_maxima, d.madurez_minima)
  const faq = d.landing.faq || []
  const mitad = Math.ceil(faq.length / 2)
  const Titulo = ({ eyebrow, children }: { eyebrow: string; children: React.ReactNode }) => (
    <div><p className="text-xs font-semibold uppercase tracking-[.16em]" style={{ color: AZUL }}>{eyebrow}</p><h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl" style={{ color: NAVY }}>{children}</h2></div>
  )
  const Primario = ({ texto = 'Reservar cupo' }: { texto?: string }) => (
    <button onClick={k.pagar} className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md px-6 text-sm font-semibold text-white transition hover:brightness-110" style={{ background: AZUL }}>{texto} <ArrowRight size={16} /></button>
  )
  const ficha: [string, string][] = [
    d.fecha_inicio ? ['Fechas', rangoDias(d.fecha_inicio, d.fecha_fin)] : null,
    d.fecha_inicio ? ['Horario', rangoHoras(d.fecha_inicio, d.fecha_fin)] : null,
    d.duracion_horas ? ['Duración', `${d.duracion_horas} horas${d.sesiones ? ` · ${d.sesiones} sesiones` : ''}`] : null,
    ['Modalidad', modalidadDe(d.modalidad)],
    d.lugar ? ['Lugar', d.lugar] : null,
    incluye.length ? ['Incluye', incluye.join(' · ')] : null,
  ].filter(Boolean) as [string, string][]

  return (
    <div style={{ ...PLEX, background: '#fff', color: NAVY }}>
      {/* Encabezado con navegación por anclas */}
      <header className="sticky top-0 z-40 border-b bg-white/95 backdrop-blur" style={{ borderColor: LINEA }}>
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {d.marca.logo_url ? <img src={d.marca.logo_url} alt={d.marca.nombre} className="h-9 w-auto" /> : <span className="font-semibold">{d.marca.nombre}</span>}
          <nav className="hidden items-center gap-7 text-sm font-medium lg:flex" style={{ color: TEXTO2 }}>
            {d.malla.length > 0 && <a href="#programa" className="hover:text-black">Programa</a>}
            {sp && <a href="#facilitador" className="hover:text-black">Facilitador</a>}
            {abierto && <a href="#inversion" className="hover:text-black">Inversión</a>}
            {faq.length > 0 && <a href="#preguntas" className="hover:text-black">Preguntas</a>}
          </nav>
          {abierto && <button onClick={k.pagar} className="rounded-md px-4 py-2 text-sm font-semibold text-white" style={{ background: AZUL }}>Reservar cupo</button>}
        </div>
      </header>

      {/* Hero: texto + ficha técnica */}
      <section ref={k.heroRef} className="border-b" style={{ background: `linear-gradient(180deg, ${GRIS}, #fff)`, borderColor: LINEA }}>
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-14 sm:px-8 lg:grid-cols-[1.25fr_.75fr] lg:py-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border bg-white px-3 py-1 text-xs font-semibold" style={{ borderColor: LINEA, color: AZUL }}><FileText size={13} /> Programa {modalidadDe(d.modalidad).toLowerCase()}{d.lugar ? ` · ${d.lugar}` : ''}</p>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.4rem]">{d.landing.hero_titulo || d.titulo}</h1>
            {d.landing.promesa && <p className="mt-5 max-w-2xl text-lg" style={{ color: TEXTO2 }}>{d.landing.promesa}</p>}
            {sp && (
              <div className="mt-8 flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {sp.foto && <img src={sp.foto} alt={sp.nombre} className="h-14 w-14 rounded-full object-cover ring-2 ring-white" style={{ objectPosition: '50% 20%' }} />}
                <div><p className="font-semibold">{sp.nombre}</p><p className="text-sm" style={{ color: TEXTO2 }}>{(d.landing.speaker_titulo || '').replace(/\s+,/g, ',')}</p></div>
              </div>
            )}
            <div className="mt-9 flex flex-wrap gap-3">
              {abierto && <Primario />}
              {d.malla.length > 0 && <a href="#programa" className="inline-flex min-h-[48px] items-center gap-2 rounded-md border bg-white px-6 text-sm font-semibold" style={{ borderColor: LINEA }}><Download size={16} /> Ver programa</a>}
            </div>
          </div>

          <aside className="self-start rounded-xl border bg-white shadow-[0_24px_60px_-30px_rgba(11,27,58,.35)]" style={{ borderColor: LINEA }}>
            <div className="border-b px-6 py-4" style={{ borderColor: LINEA }}><p className="text-xs font-semibold uppercase tracking-[.16em]" style={{ color: TEXTO2 }}>Ficha técnica</p></div>
            <dl className="divide-y px-6" style={{ borderColor: LINEA }}>
              {ficha.map(([e, v]) => <div key={e} className="grid grid-cols-[96px_1fr] gap-4 py-3 text-sm" style={{ borderColor: LINEA }}><dt style={{ color: TEXTO2 }}>{e}</dt><dd className="font-medium">{v}</dd></div>)}
            </dl>
            {abierto && d.etapa && (
              <div className="border-t px-6 py-5" style={{ borderColor: LINEA, background: GRIS }}>
                <div className="flex items-baseline justify-between gap-3"><span className="text-sm" style={{ color: TEXTO2 }}>Inversión · {d.etapa.nombre}</span><span className="text-3xl font-semibold tabular-nums">{dinero(d.etapa.precio)}</span></div>
                {ahorro > 0 && <p className="mt-1 text-right text-xs" style={{ color: TEXTO2 }}>Ahorras {dinero(ahorro)} pagando en efectivo o transferencia · con tarjeta {dinero(pub)}</p>}
                {d.etapa.hasta && <p className="mt-3 text-xs" style={{ color: TEXTO2 }}>Este valor rige {diaMes(d.etapa.hasta) ? `hasta el ${diaMes(d.etapa.hasta)}` : ''}: <b style={{ color: NAVY }}><CuentaCorporativa hasta={d.etapa.hasta} /></b></p>}
                <button onClick={k.pagar} className="mt-4 w-full rounded-md py-3 text-sm font-semibold text-white" style={{ background: AZUL }}>Reservar cupo</button>
              </div>
            )}
          </aside>
        </div>
      </section>

      {/* Respaldo institucional */}
      {d.auspiciantes.length > 0 && (
        <section className="border-b py-8" style={{ borderColor: LINEA }}>
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-10 gap-y-4 px-4 sm:px-8">
            <span className="text-xs font-semibold uppercase tracking-[.16em]" style={{ color: TEXTO2 }}>Con el respaldo de</span>
            {d.auspiciantes.map((a, i) => a.logo_url
              // eslint-disable-next-line @next/next/no-img-element
              ? <img key={i} src={a.logo_url} alt={a.nombre} title={a.nombre} loading="lazy" className="h-12 w-12 rounded-lg object-cover" />
              : <span key={i} className="font-semibold" style={{ color: TEXTO2 }}>{a.nombre}</span>)}
          </div>
        </section>
      )}

      {/* Banda panorámica (sin texto encima) */}
      {d.fotos.cierre && <div className="mx-auto max-w-7xl px-4 pt-14 sm:px-8"><MediaCuadro src={d.fotos.cierre} className="aspect-[21/8] w-full rounded-xl object-cover" style={{ objectPosition: '50% 30%' }} /></div>}

      {/* Resultados */}
      {aprenderas.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-8">
          <Reveal><Titulo eyebrow="Resultados">Lo que cada participante sabrá hacer</Titulo></Reveal>
          <div className="mt-10 grid border-l border-t sm:grid-cols-2 lg:grid-cols-3" style={{ borderColor: LINEA }}>
            {aprenderas.map((a, i) => (
              <div key={i} className="border-b border-r p-6" style={{ borderColor: LINEA }}>
                <p className="font-mono text-sm font-semibold" style={{ color: AZUL }}>{dos(i + 1)}</p>
                <p className="mt-3 font-medium leading-snug">{a}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Programa en tabla */}
      {d.malla.length > 0 && (
        <section id="programa" className="scroll-mt-20" style={{ background: GRIS }}>
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-8">
            <Reveal><Titulo eyebrow="Programa">Contenido y carga horaria</Titulo></Reveal>
            <div className="mt-10 overflow-hidden rounded-xl border bg-white" style={{ borderColor: LINEA }}>
              <div className="hidden grid-cols-[64px_1fr_1.4fr_80px] gap-4 border-b px-6 py-3 text-xs font-semibold uppercase tracking-wider md:grid" style={{ borderColor: LINEA, color: TEXTO2, background: GRIS }}><span>Módulo</span><span>Tema</span><span>Contenido</span><span className="text-right">Horas</span></div>
              {d.malla.map((m, i) => (
                <div key={i} className="grid gap-2 border-b px-6 py-5 last:border-b-0 md:grid-cols-[64px_1fr_1.4fr_80px] md:gap-4" style={{ borderColor: LINEA }}>
                  <span className="font-mono text-sm font-semibold" style={{ color: AZUL }}>{dos(i + 1)}</span>
                  <span className="font-semibold">{m.titulo}</span>
                  <span className="text-sm" style={{ color: TEXTO2 }}>{(m.temas || []).join(' · ')}</span>
                  <span className="text-sm font-semibold tabular-nums md:text-right">{String(m.horas).replace('.', ',')} h</span>
                </div>
              ))}
              <div className="flex justify-between border-t px-6 py-4 text-sm font-semibold" style={{ borderColor: LINEA, background: GRIS }}><span>Total</span><span className="tabular-nums">{d.duracion_horas ?? d.malla.reduce((a, m) => a + Number(m.horas || 0), 0)} h</span></div>
            </div>
          </div>
        </section>
      )}

      {/* Facilitador */}
      {sp && (
        <section id="facilitador" className="mx-auto grid max-w-7xl scroll-mt-20 items-center gap-12 px-4 py-20 sm:px-8 lg:grid-cols-[1.2fr_.8fr]">
          <Reveal>
            <Titulo eyebrow="Facilitador">{sp.nombre}</Titulo>
            {d.landing.speaker_titulo && <p className="mt-2 font-medium" style={{ color: TEXTO2 }}>{d.landing.speaker_titulo.replace(/\s+,/g, ',')}</p>}
            {(d.landing.speaker_stats || []).length > 0 && (
              <div className="mt-8 grid max-w-md grid-cols-2 gap-px overflow-hidden rounded-lg border" style={{ borderColor: LINEA, background: LINEA }}>{d.landing.speaker_stats!.map((s, i) => <div key={i} className="bg-white p-5"><p className="text-3xl font-semibold" style={{ color: AZUL }}>{s.valor}</p><p className="mt-1 text-sm" style={{ color: TEXTO2 }}>{s.etiqueta}</p></div>)}</div>
            )}
            {(d.landing.speaker_credenciales || []).length > 0
              ? <ul className="mt-8 grid gap-2 sm:grid-cols-2">{d.landing.speaker_credenciales!.map((c, i) => <li key={i} className="flex gap-2 text-sm"><Check size={16} className="mt-0.5 shrink-0" style={{ color: AZUL }} />{c}</li>)}</ul>
              : sp.bio && <p className="mt-6" style={{ color: TEXTO2 }}>{sp.bio}</p>}
          </Reveal>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {(d.fotos.speaker || sp.foto) && <Reveal delay={100}><img src={d.fotos.speaker || sp.foto!} alt={sp.nombre} loading="lazy" className="aspect-[4/5] w-full rounded-xl object-cover" style={{ objectPosition: '50% 20%' }} /></Reveal>}
        </section>
      )}

      {/* Perfil del participante */}
      {(paraQuien.length > 0 || noEs) && (
        <section style={{ background: GRIS }}>
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-8">
            <Reveal><Titulo eyebrow="Perfil">¿A quién está dirigido?</Titulo></Reveal>
            <div className="mt-10 grid gap-5 md:grid-cols-2">
              {paraQuien.length > 0 && <div className="rounded-xl border bg-white p-6" style={{ borderColor: LINEA }}><p className="text-sm font-semibold">Perfil recomendado</p><ul className="mt-4 grid gap-3">{paraQuien.map((p, i) => <li key={i} className="flex gap-3 text-sm"><Check size={18} className="shrink-0 text-emerald-600" />{p}</li>)}</ul></div>}
              {noEs && <div className="rounded-xl border bg-white p-6" style={{ borderColor: LINEA }}><p className="text-sm font-semibold">No recomendado si</p><ul className="mt-4 grid gap-3"><li className="flex gap-3 text-sm"><X size={18} className="shrink-0 text-red-500" />{mayuscula(noEs)}.</li></ul><p className="mt-4 text-xs" style={{ color: TEXTO2 }}>Para ese nivel abriremos otro programa.</p></div>}
            </div>
          </div>
        </section>
      )}

      {/* Inversión: tabla de planes por etapa */}
      {abierto && d.etapas.length > 0 && (
        <section id="inversion" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-8">
          <Reveal><Titulo eyebrow="Inversión">Valor por participante</Titulo><p className="mt-3 text-sm" style={{ color: TEXTO2 }}>Valores con tarjeta. Por transferencia se paga el valor base de cada etapa.</p></Reveal>
          <div className={`mt-10 grid gap-5 ${d.etapas.length >= 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
            {d.etapas.map((e, i) => {
              const vig = e.estado === 'vigente'
              return (
                <div key={i} className={`relative rounded-xl border p-6 ${e.estado === 'pasada' ? 'opacity-45' : ''}`} style={{ borderColor: vig ? AZUL : LINEA, boxShadow: vig ? `0 0 0 2px ${AZUL}` : undefined }}>
                  {vig && <span className="absolute -top-3 left-6 rounded-full px-3 py-0.5 text-xs font-semibold text-white" style={{ background: AZUL }}>Vigente</span>}
                  <p className="font-semibold">{e.nombre}</p>
                  <p className="mt-1 text-xs" style={{ color: TEXTO2 }}>{e.estado === 'pasada' ? 'Terminó' : vig ? (e.hasta ? `Hasta el ${diaMes(e.hasta)}` : 'Vigente') : e.desde ? `Desde el ${diaMes(e.desde)}` : ''}</p>
                  <p className={`mt-5 text-4xl font-semibold tabular-nums ${e.estado === 'pasada' ? 'line-through' : ''}`}>{dinero(e.precio)}</p>
                  <p className="mt-1 text-xs" style={{ color: TEXTO2 }}>Transferencia: {dinero(e.precio)}</p>
                  <ul className="mt-5 grid gap-2 border-t pt-5 text-sm" style={{ borderColor: LINEA }}>{[...incluye, d.duracion_horas ? `${d.duracion_horas} horas de formación` : ''].filter(Boolean).map((x, j) => <li key={j} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0" style={{ color: AZUL }} />{x}</li>)}</ul>
                  {vig && <button onClick={k.pagar} className="mt-6 w-full rounded-md py-3 text-sm font-semibold text-white" style={{ background: AZUL }}>Reservar a este valor</button>}
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Preguntas a dos columnas */}
      {faq.length > 0 && (
        <section id="preguntas" className="scroll-mt-20 border-t" style={{ borderColor: LINEA }}>
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-8">
            <Reveal><Titulo eyebrow="Preguntas frecuentes">Antes de inscribirte</Titulo></Reveal>
            <div className="mt-10 grid gap-x-12 md:grid-cols-2">
              {[faq.slice(0, mitad), faq.slice(mitad)].map((col, c) => <div key={c}>{col.map((f, i) => <div key={i} className="border-b py-5" style={{ borderColor: LINEA }}><p className="font-semibold">{f.q}</p><p className="mt-2 text-sm leading-relaxed" style={{ color: TEXTO2 }}>{f.a}</p></div>)}</div>)}
            </div>
          </div>
        </section>
      )}

      {/* Cierre */}
      {abierto && d.etapa && (
        <section style={{ background: NAVY }} className="text-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-16 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">{d.landing.cta_texto || 'Reserva tu cupo'}</h2>
              <p className="mt-2 text-white/70">{dinero(d.etapa.precio)}{ahorro > 0 && <span className="text-[.7em] opacity-60"> (con tarjeta {dinero(pub)})</span>} por participante · {d.etapa.nombre.toLowerCase()}{d.etapa.hasta ? ` hasta el ${diaMes(d.etapa.hasta)}` : ''}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button onClick={k.pagar} className="inline-flex min-h-[48px] items-center gap-2 rounded-md bg-white px-6 text-sm font-semibold" style={{ color: NAVY }}>Reservar cupo <ArrowRight size={16} /></button>
              <a {...k.wa()} className="inline-flex min-h-[48px] items-center gap-2 rounded-md border border-white/30 px-6 text-sm font-semibold"><MessageCircle size={16} /> Hablar con un asesor</a>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
