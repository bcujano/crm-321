'use client'

// Diseño «Minimalista»: estilo suizo. Retícula de 12 columnas, secciones numeradas con la etiqueta a la izquierda, cifras enormes, filetes finos y un solo acento (el del botón). Inter.
import { Foto, Formulario, Reveal, type KitLanding } from './kit'
import { TIPOS_LANDING } from '@/lib/landings/tipos'
import { SeccionesAngulo, type TemaBloque } from './bloques'

const NEGRO = '#0a0a0a', GRIS = '#6b6b6b', LINEA = '#0a0a0a'
const SANS = { fontFamily: 'var(--font-inter), Inter, Helvetica, Arial, sans-serif' }

export default function Minimalista({ k }: { k: KitLanding }) {
  const { d } = k, t = d.landing, f = d.ficha, A = k.acento
  const beneficios = t.beneficios || [], paraQuien = t.para_quien || [], noEs = t.no_es_para || [], incluye = t.incluye || [], proceso = t.proceso || []
  const boton = { background: A, color: '#fff' }
  const TEMA: TemaBloque = { tinta: NEGRO, fondo: '#fff', suave: '#f5f5f5', linea: '#0a0a0a', acento: A, gris: GRIS, radius: 0, fuenteTitulo: SANS.fontFamily, fuenteTexto: SANS.fontFamily }
  // La numeración la hace el CSS (contadores): así no depende del orden en que React dibuja y no genera diferencias entre servidor y navegador.
  const Seccion = ({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) => (
    <section className="lnd-sec grid gap-6 border-t py-12 lg:grid-cols-12 lg:gap-8" style={{ borderColor: LINEA }}><div className="lg:col-span-3"><p className="text-xs font-semibold uppercase tracking-[.2em]"><span className="lnd-num" /> — {etiqueta}</p></div><div className="lg:col-span-9">{children}</div></section>
  )
  return (
    <div className="lnd-min" style={{ ...SANS, background: '#fff', color: NEGRO }}>
      <style>{`.lnd-min main{counter-reset:sec}.lnd-sec{counter-increment:sec}.lnd-num::before{content:counter(sec,decimal-leading-zero)}.lnd-min h1,.lnd-min h2,.lnd-min h3,.lnd-min h4{font-family:inherit}`}</style>
      <header className="sticky top-0 z-40 border-b bg-white/95 backdrop-blur" style={{ borderColor: LINEA }}>
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {d.marca.logo_url ? <img src={d.marca.logo_url} alt={d.marca.nombre} className="h-7 w-auto" /> : <span className="text-sm font-bold uppercase tracking-[.16em]">{d.marca.nombre}</span>}
          <button onClick={k.abrir} className="inline-flex min-h-[40px] items-center px-4 text-xs font-semibold uppercase tracking-[.14em] text-white" style={boton}>{k.ctaSec}</button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        <section ref={k.heroRef} className="grid gap-8 pb-14 pt-12 lg:grid-cols-12 lg:gap-8 lg:pt-20">
          <div className="lg:col-span-8">
            <p className="text-xs font-semibold uppercase tracking-[.2em]" style={{ color: GRIS }}>{TIPOS_LANDING[d.tipo].nombre}{f.categoria ? ` / ${f.categoria}` : ''}{f.ubicacion ? ` / ${f.ubicacion}` : ''}</p>
            <h1 className="mt-5 text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.03em] sm:text-7xl lg:text-[5.4rem]">{t.hero_titulo || d.titulo}</h1>
            {(t.hero_subtitulo || t.promesa) && <p className="mt-6 max-w-2xl text-xl leading-snug sm:text-2xl" style={{ color: GRIS }}>{t.hero_subtitulo || t.promesa}</p>}
            <button onClick={k.abrir} className="mt-8 inline-flex min-h-[52px] items-center justify-center px-8 text-sm font-semibold uppercase tracking-[.14em] text-white transition hover:opacity-90" style={boton}>{k.cta}</button>
          </div>
          {f.precio && <div className="lg:col-span-4 lg:self-end"><p className="text-xs font-semibold uppercase tracking-[.2em]" style={{ color: GRIS }}>Precio</p><p className="mt-2 text-5xl font-semibold tracking-[-0.03em] sm:text-6xl">{f.precio.etiqueta}</p></div>}
        </section>

        {d.fotos.hero && <Foto src={d.fotos.hero} alta className="aspect-[4/5] w-full object-cover sm:aspect-[21/9]" />}

        {f.specs.length > 0 && (
          <section className="grid grid-cols-2 gap-px border-y bg-black sm:grid-cols-4" style={{ borderColor: LINEA, marginTop: 48 }}>
            {f.specs.slice(0, 4).map((s) => <div key={s.etiqueta} className="bg-white p-5"><p className="text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">{s.valor}</p><p className="mt-1 text-xs uppercase tracking-[.16em]" style={{ color: GRIS }}>{s.etiqueta}</p></div>)}
          </section>
        )}

        {f.descripcion && <Seccion etiqueta="Resumen"><Reveal><p className="max-w-3xl text-xl leading-[1.6]">{f.descripcion}</p></Reveal></Seccion>}

        {beneficios.length > 0 && (
          <Seccion etiqueta="Beneficios">
            <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">{beneficios.map((b, i) => <Reveal key={i} delay={i * 40}><h3 className="text-lg font-semibold">{b.titulo}</h3><p className="mt-1.5 text-base leading-relaxed" style={{ color: GRIS }}>{b.texto}</p></Reveal>)}</div>
          </Seccion>
        )}

        <SeccionesAngulo k={k} tema={TEMA} Seccion={Seccion} />

        {(t.cifras || []).length > 0 && <Seccion etiqueta="En cifras"><div className="grid grid-cols-2 gap-8 sm:grid-cols-4">{(t.cifras || []).map((c, i) => <div key={i}><p className="text-5xl font-semibold tracking-[-0.03em]">{c.valor}</p><p className="mt-1 text-xs uppercase tracking-[.16em]" style={{ color: GRIS }}>{c.etiqueta}</p></div>)}</div></Seccion>}

        {d.fotos.galeria.length > 0 && <Seccion etiqueta="Galería"><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{d.fotos.galeria.slice(0, 6).map((u) => <Foto key={u} src={u} className="aspect-[4/3] w-full object-cover" />)}</div></Seccion>}

        {(paraQuien.length > 0 || noEs.length > 0 || incluye.length > 0) && (
          <Seccion etiqueta="Para quién">
            <div className="grid gap-8 sm:grid-cols-3">
              {paraQuien.length > 0 && <div><h3 className="text-xs font-semibold uppercase tracking-[.16em]">Sí</h3><ul className="mt-3 grid gap-2 text-base">{paraQuien.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
              {noEs.length > 0 && <div><h3 className="text-xs font-semibold uppercase tracking-[.16em]">No</h3><ul className="mt-3 grid gap-2 text-base" style={{ color: GRIS }}>{noEs.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
              {incluye.length > 0 && <div><h3 className="text-xs font-semibold uppercase tracking-[.16em]">Incluye</h3><ul className="mt-3 grid gap-2 text-base">{incluye.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
            </div>
          </Seccion>
        )}

        {proceso.length > 0 && <Seccion etiqueta="Proceso"><ol className="grid gap-6 sm:grid-cols-3">{proceso.map((p, i) => <li key={i} className="border-t pt-4" style={{ borderColor: LINEA }}><p className="text-xs font-semibold" style={{ color: GRIS }}>Paso {i + 1}</p><h3 className="mt-1 text-lg font-semibold">{p.titulo}</h3><p className="mt-1.5 text-base" style={{ color: GRIS }}>{p.texto}</p></li>)}</ol></Seccion>}

        {(t.testimonios || []).length > 0 && <Seccion etiqueta="Opiniones"><div className="grid gap-8 sm:grid-cols-2">{(t.testimonios || []).map((x, i) => <blockquote key={i}><p className="text-xl leading-snug">«{x.texto}»</p><footer className="mt-3 text-sm" style={{ color: GRIS }}>{x.nombre}{x.cargo ? `, ${x.cargo}` : ''}</footer></blockquote>)}</div></Seccion>}

        {(t.faq || []).length > 0 && <Seccion etiqueta="Preguntas"><div className="grid">{(t.faq || []).map((q, i) => <details key={i} className="group border-b py-4" style={{ borderColor: '#0a0a0a22' }}><summary className="flex min-h-[28px] cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold">{q.q}<span className="text-2xl transition group-open:rotate-45">+</span></summary><p className="mt-3 max-w-2xl text-base leading-relaxed" style={{ color: GRIS }}>{q.a}</p></details>)}</div></Seccion>}

        <Seccion etiqueta="Contacto">
          <div className="grid gap-10 lg:grid-cols-2">
            <div><h2 className="text-4xl font-semibold leading-[1.05] tracking-[-0.03em] sm:text-5xl">{t.cta_texto ? `${t.cta_texto}.` : 'Hablemos de tu proyecto.'}</h2>{t.garantia && <p className="mt-4 text-base" style={{ color: GRIS }}>{t.garantia}</p>}{d.fotos.cierre && <Foto src={d.fotos.cierre} className="mt-8 hidden aspect-[4/3] w-full object-cover lg:block" />}</div>
            <div className="border p-6 sm:p-8" style={{ borderColor: LINEA }}><Formulario k={k} tinta={NEGRO} fondoCampo="#fff" borde={LINEA} boton={boton} radio={0} etiquetas /></div>
          </div>
        </Seccion>
      </main>
    </div>
  )
}
