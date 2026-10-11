'use client'

// Diseño «Alta conversión»: embudo directo. Cinta de urgencia (solo si es real), hero partido con el formulario ya a la vista y foto limpia,
// cinta que corre con los beneficios, tarjetas de beneficios, «así funciona» en 3 pasos, sí/no, ficha con precio, galería, preguntas y WhatsApp flotante. Anton + Inter.
import { Contador, Foto, Formulario, Reveal, type KitLanding } from './kit'
import { TIPOS_LANDING } from '@/lib/landings/tipos'
import { SeccionesAngulo, type SeccionDiseno, type TemaBloque } from './bloques'

const FONDO = '#0b1220', SUP = '#121b2e', LINEA = 'rgba(255,255,255,.12)', TXT = '#e8edf6', GRIS = '#9aa7bd'
const DISPLAY = { fontFamily: 'var(--font-anton), Anton, Impact, sans-serif', letterSpacing: '.01em' }

export default function Conversion({ k }: { k: KitLanding }) {
  const { d } = k, t = d.landing, f = d.ficha, A = k.acento
  const beneficios = t.beneficios || [], paraQuien = t.para_quien || [], noEs = t.no_es_para || [], incluye = t.incluye || [], proceso = t.proceso || []
  const boton = { background: A, color: '#fff' }
  const TEMA: TemaBloque = { tinta: TXT, fondo: FONDO, suave: SUP, linea: LINEA, acento: A, gris: GRIS, radius: 16, fuenteTitulo: DISPLAY.fontFamily, fuenteTexto: 'var(--font-inter), Inter, system-ui, sans-serif' }
  const SecAng: SeccionDiseno = ({ etiqueta, children }) => <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6"><h2 className="mb-6 text-4xl uppercase sm:text-5xl" style={DISPLAY}>{etiqueta}</h2>{children}</section>
  const Boton = ({ texto = k.cta, ancho = false }: { texto?: string; ancho?: boolean }) => <button onClick={k.abrir} className={`inline-flex min-h-[56px] items-center justify-center px-8 text-base font-bold uppercase tracking-wide transition hover:brightness-110 ${ancho ? 'w-full' : ''}`} style={{ ...boton, borderRadius: 10 }}>{texto}</button>

  return (
    <div className="lnd-conv" style={{ background: FONDO, color: TXT, fontFamily: 'var(--font-inter), Inter, system-ui, sans-serif' }}>
      <style>{`.lnd-conv h3,.lnd-conv h4{font-family:inherit}`}</style>
      {t.urgencia && (
        <div className="px-4 py-2 text-center text-sm font-bold uppercase tracking-wider" style={{ background: A, color: '#fff' }}>
          {t.urgencia.texto} · <Contador hasta={t.urgencia.hasta} render={(c) => <>{c.d} d {String(c.h).padStart(2, '0')}:{String(c.m).padStart(2, '0')}:{String(c.s).padStart(2, '0')}</>} />
        </div>
      )}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {d.marca.logo_blanco_url || d.marca.logo_url ? <img src={d.marca.logo_blanco_url || d.marca.logo_url} alt={d.marca.nombre} className="h-8 w-auto" /> : <span className="text-lg font-bold">{d.marca.nombre}</span>}
        <a {...k.wa()} className="text-sm font-semibold underline" style={{ color: GRIS }}>WhatsApp</a>
      </header>

      <section ref={k.heroRef} className="mx-auto grid max-w-6xl gap-8 px-4 pb-14 pt-4 sm:px-6 lg:grid-cols-[1.1fr_.9fr] lg:gap-12 lg:pt-10">
        <div className="self-center">
          <p className="inline-block rounded-full px-3 py-1 text-xs font-bold uppercase tracking-[.18em]" style={{ background: 'rgba(255,255,255,.1)' }}>{TIPOS_LANDING[d.tipo].nombre}{f.categoria ? ` · ${f.categoria}` : ''}</p>
          <h1 className="mt-4 text-[2.6rem] uppercase leading-[1.02] sm:text-6xl lg:text-[4.2rem]" style={DISPLAY}>{t.hero_titulo || d.titulo}</h1>
          {(t.hero_subtitulo || t.promesa) && <p className="mt-4 max-w-xl text-lg leading-snug" style={{ color: GRIS }}>{t.hero_subtitulo || t.promesa}</p>}
          <div className="mt-6 max-w-md rounded-2xl p-5" style={{ background: SUP, border: `1px solid ${LINEA}` }}>
            <Formulario k={k} tinta={TXT} fondoCampo="#0b1220" borde={LINEA} boton={boton} radio={10} compacto />
          </div>
        </div>
        <div className="relative">
          {d.fotos.hero ? <Foto src={d.fotos.hero} alta className="aspect-[4/5] w-full rounded-2xl object-cover" /> : <div className="aspect-[4/5] w-full rounded-2xl" style={{ background: SUP }} />}
          {f.precio && <div className="absolute -bottom-4 left-4 rounded-xl px-4 py-2.5 shadow-xl" style={{ background: A, color: '#fff' }}><p className="text-[10px] font-bold uppercase tracking-[.16em] opacity-90">Precio</p><p className="text-xl font-extrabold leading-none">{f.precio.etiqueta}</p></div>}
        </div>
      </section>

      {beneficios.length > 0 && (
        <div className="overflow-hidden border-y py-3" style={{ borderColor: LINEA, background: SUP }}>
          <div className="flex w-max gap-10 whitespace-nowrap text-sm font-bold uppercase tracking-[.2em]" style={{ animation: 'lnd-marquee 28s linear infinite', color: GRIS }}>
            {[...beneficios, ...beneficios].map((b, i) => <span key={i}>✦ {b.titulo}</span>)}
          </div>
          <style>{`@keyframes lnd-marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}@media (prefers-reduced-motion:reduce){[style*="lnd-marquee"]{animation:none!important}}`}</style>
        </div>
      )}

      {beneficios.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-4xl uppercase sm:text-5xl" style={DISPLAY}>Lo que obtienes</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{beneficios.map((b, i) => <Reveal key={i} delay={i * 50}><div className="h-full rounded-2xl p-6" style={{ background: SUP, border: `1px solid ${LINEA}` }}><p className="text-3xl" style={{ ...DISPLAY, color: A }}>{String(i + 1).padStart(2, '0')}</p><h3 className="mt-3 text-lg font-bold">{b.titulo}</h3><p className="mt-2 text-sm leading-relaxed" style={{ color: GRIS }}>{b.texto}</p></div></Reveal>)}</div>
          <div className="mt-8"><Boton /></div>
        </section>
      )}

      <SeccionesAngulo k={k} tema={TEMA} Seccion={SecAng} />

      {proceso.length > 0 && (
        <section className="border-y py-16" style={{ borderColor: LINEA, background: SUP }}>
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-4xl uppercase sm:text-5xl" style={DISPLAY}>Así funciona</h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-3">{proceso.map((p, i) => <div key={i}><p className="text-6xl" style={{ ...DISPLAY, color: A }}>{i + 1}</p><h3 className="mt-2 text-xl font-bold">{p.titulo}</h3><p className="mt-1 text-sm" style={{ color: GRIS }}>{p.texto}</p></div>)}</div>
          </div>
        </section>
      )}

      {(paraQuien.length > 0 || noEs.length > 0) && (
        <section className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:px-6 md:grid-cols-2">
          {paraQuien.length > 0 && <div className="rounded-2xl p-6" style={{ background: SUP, border: `1px solid ${LINEA}` }}><h3 className="text-2xl uppercase" style={DISPLAY}>Es para ti si…</h3><ul className="mt-4 grid gap-3">{paraQuien.map((x, i) => <li key={i} className="flex gap-3 text-base"><span style={{ color: '#34d399' }}>✓</span>{x}</li>)}</ul></div>}
          {noEs.length > 0 && <div className="rounded-2xl p-6" style={{ background: SUP, border: `1px solid ${LINEA}` }}><h3 className="text-2xl uppercase" style={DISPLAY}>No es para ti si…</h3><ul className="mt-4 grid gap-3">{noEs.map((x, i) => <li key={i} className="flex gap-3 text-base" style={{ color: GRIS }}><span style={{ color: '#f87171' }}>✕</span>{x}</li>)}</ul></div>}
        </section>
      )}

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="grid gap-8 rounded-3xl p-6 sm:p-10 lg:grid-cols-[1.2fr_1fr]" style={{ background: SUP, border: `2px solid ${A}` }}>
          <div>
            <h2 className="text-4xl uppercase sm:text-5xl" style={DISPLAY}>{f.titulo}</h2>
            {f.descripcion && <p className="mt-4 text-base leading-relaxed" style={{ color: GRIS }}>{f.descripcion}</p>}
            {incluye.length > 0 && <ul className="mt-5 grid gap-2 sm:grid-cols-2">{incluye.map((x, i) => <li key={i} className="flex gap-2 text-sm"><span style={{ color: '#34d399' }}>✓</span>{x}</li>)}</ul>}
          </div>
          <div className="self-center">
            {f.precio && <p className="text-5xl" style={{ ...DISPLAY, color: A }}>{f.precio.etiqueta}</p>}
            <dl className="mt-4 grid text-sm">{f.specs.slice(0, 8).map((s) => <div key={s.etiqueta} className="flex justify-between gap-4 border-t py-2" style={{ borderColor: LINEA }}><dt style={{ color: GRIS }}>{s.etiqueta}</dt><dd className="text-right font-semibold">{s.valor}</dd></div>)}</dl>
            <div className="mt-5"><Boton ancho /></div>
            {t.garantia && <p className="mt-3 text-center text-xs" style={{ color: GRIS }}>{t.garantia}</p>}
          </div>
        </div>
      </section>

      {d.fotos.galeria.length > 0 && <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6"><div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{d.fotos.galeria.slice(0, 8).map((u) => <Foto key={u} src={u} className="aspect-square w-full rounded-xl object-cover" />)}</div></section>}

      {(t.testimonios || []).length > 0 && <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6"><h2 className="text-4xl uppercase" style={DISPLAY}>Lo que dicen</h2><div className="mt-6 grid gap-4 sm:grid-cols-2">{(t.testimonios || []).map((x, i) => <blockquote key={i} className="rounded-2xl p-6" style={{ background: SUP, border: `1px solid ${LINEA}` }}><p className="text-lg leading-snug">«{x.texto}»</p><footer className="mt-3 text-sm" style={{ color: GRIS }}>{x.nombre}{x.cargo ? ` · ${x.cargo}` : ''}</footer></blockquote>)}</div></section>}

      {(t.faq || []).length > 0 && (
        <section className="mx-auto max-w-3xl px-4 pb-16 sm:px-6">
          <h2 className="text-4xl uppercase" style={DISPLAY}>Preguntas frecuentes</h2>
          <div className="mt-6 grid gap-3">{(t.faq || []).map((q, i) => <details key={i} className="group rounded-xl p-5" style={{ background: SUP, border: `1px solid ${LINEA}` }}><summary className="flex min-h-[28px] cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold">{q.q}<span className="text-xl transition group-open:rotate-45" style={{ color: A }}>+</span></summary><p className="mt-3 text-sm leading-relaxed" style={{ color: GRIS }}>{q.a}</p></details>)}</div>
        </section>
      )}

      <section className="px-4 pb-28 pt-4 text-center sm:px-6">
        <h2 className="mx-auto max-w-3xl text-4xl uppercase sm:text-6xl" style={DISPLAY}>{t.cta_texto ? `${t.cta_texto}` : 'Da el siguiente paso hoy'}</h2>
        <div className="mt-8"><Boton /></div>
      </section>

      <a {...k.wa()} className="fixed bottom-24 right-4 z-30 hidden h-14 w-14 items-center justify-center rounded-full text-2xl shadow-xl sm:flex" style={{ background: '#25d366', color: '#fff' }} aria-label="Escribir por WhatsApp">✆</a>
    </div>
  )
}
