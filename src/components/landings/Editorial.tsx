'use client'

// Diseño «Editorial»: una revista impresa. Cabecera de publicación, titular a todo el ancho, bajada en cursiva, foto con pie (nunca texto encima),
// recuadro «Ficha» con precio y características, letra capital, beneficios numerados, galería, preguntas como entrevista. Newsreader + Inter.
import { Contador, Foto, Formulario, Reveal, type KitLanding } from './kit'
import { TIPOS_LANDING } from '@/lib/landings/tipos'
import { SeccionesAngulo, type SeccionDiseno, type TemaBloque } from './bloques'

const PAPEL = '#fbf8f3', TINTA = '#161412', GRIS = '#6b645c', LINEA = '#1614121f', ROJO = '#b3261e'
const SERIF = { fontFamily: 'var(--font-newsreader), Newsreader, Georgia, serif' }
const SANS = { fontFamily: 'var(--font-inter), Inter, system-ui, sans-serif' }

export default function Editorial({ k }: { k: KitLanding }) {
  const { d } = k, t = d.landing, f = d.ficha
  const beneficios = t.beneficios || [], paraQuien = t.para_quien || [], noEs = t.no_es_para || [], incluye = t.incluye || [], proceso = t.proceso || []
  const edicion = new Date().toLocaleDateString('es-EC', { month: 'long', year: 'numeric', timeZone: 'America/Guayaquil' })
  const acento = d.marca.color_acento || ROJO
  const boton = { background: TINTA, color: '#fff' }
  const Seccion = ({ etiqueta }: { etiqueta: string }) => <div className="mb-8 flex items-center gap-4"><span className="text-[11px] font-bold uppercase tracking-[.25em]" style={{ ...SANS, color: acento }}>{etiqueta}</span><span className="h-px flex-1" style={{ background: LINEA }} /></div>
  const TEMA: TemaBloque = { tinta: TINTA, fondo: PAPEL, suave: '#fff', linea: '#16141233', acento, gris: GRIS, radius: 0, fuenteTitulo: SERIF.fontFamily, fuenteTexto: SANS.fontFamily }
  const SecAng: SeccionDiseno = ({ etiqueta, children }) => <section className="border-b py-12" style={{ borderColor: LINEA }}><Seccion etiqueta={etiqueta} />{children}</section>
  const Boton = ({ texto = k.cta }: { texto?: string }) => <button onClick={k.abrir} className="inline-flex min-h-[50px] items-center justify-center px-7 text-sm font-semibold uppercase tracking-[.12em] text-white transition hover:opacity-90" style={{ ...SANS, ...boton }}>{texto}</button>

  return (
    <div style={{ ...SERIF, background: PAPEL, color: TINTA }}>
      <header className="sticky top-0 z-40 border-b backdrop-blur" style={{ background: 'rgba(251,248,243,.94)', borderColor: TINTA }}>
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 text-xs sm:px-6" style={SANS}>
          <span className="hidden uppercase tracking-[.2em] sm:inline" style={{ color: GRIS }}>{edicion}</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {d.marca.logo_url ? <img src={d.marca.logo_url} alt={d.marca.nombre} className="h-8 w-auto" /> : <span className="font-semibold">{d.marca.nombre}</span>}
          <button onClick={k.abrir} className="font-semibold uppercase tracking-[.2em]" style={{ color: acento }}>{k.ctaSec}</button>
        </div>
      </header>

      <article className="mx-auto max-w-6xl px-4 sm:px-6">
        <section ref={k.heroRef} className="border-b pb-10 pt-10 sm:pt-14" style={{ borderColor: TINTA }}>
          <p className="text-[11px] font-bold uppercase tracking-[.25em]" style={{ ...SANS, color: acento }}>{TIPOS_LANDING[d.tipo].nombre}{f.categoria ? ` · ${f.categoria}` : ''}{f.ubicacion ? ` · ${f.ubicacion}` : ''}</p>
          <h1 className="mt-5 text-[2.6rem] font-medium leading-[1.02] tracking-tight sm:text-7xl lg:text-[5.2rem]">{t.hero_titulo || d.titulo}</h1>
          {(t.hero_subtitulo || t.promesa) && <p className="mt-6 max-w-3xl text-xl italic leading-snug sm:text-2xl" style={{ color: GRIS }}>{t.hero_subtitulo || t.promesa}</p>}
          <p className="mt-6 text-sm uppercase tracking-[.15em]" style={SANS}>Por <b>{d.marca.nombre}</b></p>
        </section>

        <section className="grid gap-10 border-b py-10 lg:grid-cols-[1.5fr_1fr]" style={{ borderColor: LINEA }}>
          <figure>
            {d.fotos.hero ? <Foto src={d.fotos.hero} alta className="aspect-[4/5] w-full object-cover sm:aspect-[4/3]" /> : <div className="aspect-[4/3] w-full" style={{ background: LINEA }} />}
            <figcaption className="mt-2 text-xs italic" style={{ ...SANS, color: GRIS }}>{f.titulo}{f.ubicacion ? `, ${f.ubicacion}` : ''}</figcaption>
          </figure>
          <aside className="self-start border p-6" style={{ borderColor: TINTA, background: '#fff' }}>
            <p className="text-[11px] font-bold uppercase tracking-[.25em]" style={{ ...SANS, color: acento }}>Ficha</p>
            {f.precio && <p className="mt-3 text-4xl font-medium tracking-tight">{f.precio.etiqueta}</p>}
            <dl className="mt-4 grid gap-0 text-sm" style={SANS}>{f.specs.slice(0, 8).map((s) => <div key={s.etiqueta} className="flex justify-between gap-4 border-t py-2.5" style={{ borderColor: LINEA }}><dt style={{ color: GRIS }}>{s.etiqueta}</dt><dd className="text-right font-medium">{s.valor}</dd></div>)}</dl>
            <div className="mt-5"><Boton /></div>
            {t.urgencia && <p className="mt-4 text-center text-xs font-semibold" style={{ ...SANS, color: acento }}>{t.urgencia.texto} · <Contador hasta={t.urgencia.hasta} render={(c) => <>{c.d} d {c.h} h</>} /></p>}
          </aside>
        </section>

        {f.descripcion && (
          <section className="grid gap-10 border-b py-12 lg:grid-cols-[1fr_2fr]" style={{ borderColor: LINEA }}>
            <Seccion etiqueta="La historia" />
            <Reveal><p className="text-lg leading-[1.75] first-letter:float-left first-letter:mr-3 first-letter:text-7xl first-letter:font-medium first-letter:leading-[.8] sm:columns-2 sm:gap-10" style={{ color: '#2d2925' }}>{f.descripcion}</p></Reveal>
          </section>
        )}

        {beneficios.length > 0 && (
          <section className="border-b py-12" style={{ borderColor: LINEA }}>
            <Seccion etiqueta="Lo que obtienes" />
            <div className="grid gap-x-12 gap-y-8 sm:grid-cols-2">{beneficios.map((b, i) => <Reveal key={i} delay={i * 50}><div className="flex gap-5"><span className="text-5xl font-medium leading-none" style={{ color: acento, opacity: 0.55 }}>{String(i + 1).padStart(2, '0')}</span><div><h3 className="text-xl font-medium leading-snug">{b.titulo}</h3><p className="mt-1.5 text-base leading-relaxed" style={{ ...SANS, color: GRIS }}>{b.texto}</p></div></div></Reveal>)}</div>
          </section>
        )}

        <SeccionesAngulo k={k} tema={TEMA} Seccion={SecAng} />

        {(t.cifras || []).length > 0 && (
          <section className="grid gap-6 border-b py-12 sm:grid-cols-4" style={{ borderColor: LINEA }}>{(t.cifras || []).map((c, i) => <div key={i} className="border-l-2 pl-4" style={{ borderColor: acento }}><p className="text-4xl font-medium">{c.valor}</p><p className="mt-1 text-xs uppercase tracking-[.16em]" style={{ ...SANS, color: GRIS }}>{c.etiqueta}</p></div>)}</section>
        )}

        {d.fotos.galeria.length > 0 && (
          <section className="border-b py-12" style={{ borderColor: LINEA }}>
            <Seccion etiqueta="Galería" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{d.fotos.galeria.slice(0, 6).map((u, i) => <Foto key={u} src={u} className={`w-full object-cover ${i === 0 ? 'col-span-2 aspect-[16/9] sm:col-span-3' : 'aspect-[4/3]'}`} />)}</div>
          </section>
        )}

        {(paraQuien.length > 0 || noEs.length > 0 || incluye.length > 0) && (
          <section className="grid gap-10 border-b py-12 lg:grid-cols-3" style={{ borderColor: LINEA }}>
            {paraQuien.length > 0 && <div><Seccion etiqueta="Es para ti si…" /><ul className="grid gap-3 text-base" style={SANS}>{paraQuien.map((x, i) => <li key={i} className="flex gap-3"><span style={{ color: acento }}>—</span>{x}</li>)}</ul></div>}
            {noEs.length > 0 && <div><Seccion etiqueta="No es para ti si…" /><ul className="grid gap-3 text-base" style={{ ...SANS, color: GRIS }}>{noEs.map((x, i) => <li key={i} className="flex gap-3"><span>✕</span>{x}</li>)}</ul></div>}
            {incluye.length > 0 && <div><Seccion etiqueta="Incluye" /><ul className="grid gap-3 text-base" style={SANS}>{incluye.map((x, i) => <li key={i} className="flex gap-3"><span style={{ color: acento }}>✓</span>{x}</li>)}</ul></div>}
          </section>
        )}

        {proceso.length > 0 && (
          <section className="border-b py-12" style={{ borderColor: LINEA }}>
            <Seccion etiqueta="Cómo avanzamos" />
            <div className="grid gap-8 sm:grid-cols-3">{proceso.map((p, i) => <div key={i} className="border-t-2 pt-4" style={{ borderColor: TINTA }}><p className="text-sm font-bold" style={{ ...SANS, color: acento }}>Paso {i + 1}</p><h3 className="mt-1 text-xl font-medium">{p.titulo}</h3><p className="mt-1.5 text-base" style={{ ...SANS, color: GRIS }}>{p.texto}</p></div>)}</div>
          </section>
        )}

        {(t.testimonios || []).length > 0 && (
          <section className="border-b py-12" style={{ borderColor: LINEA }}>
            <Seccion etiqueta="Lo que dicen" />
            <div className="grid gap-8 sm:grid-cols-2">{(t.testimonios || []).map((x, i) => <blockquote key={i} className="border-l-4 pl-5" style={{ borderColor: acento }}><p className="text-xl italic leading-snug">«{x.texto}»</p><footer className="mt-3 text-sm" style={{ ...SANS, color: GRIS }}>{x.nombre}{x.cargo ? `, ${x.cargo}` : ''}</footer></blockquote>)}</div>
          </section>
        )}

        {t.garantia && <section className="border-b py-10 text-center" style={{ borderColor: LINEA }}><p className="mx-auto max-w-2xl text-lg italic" style={{ color: GRIS }}>{t.garantia}</p></section>}

        {(t.faq || []).length > 0 && (
          <section className="grid gap-10 border-b py-12 lg:grid-cols-[1fr_2fr]" style={{ borderColor: LINEA }}>
            <Seccion etiqueta="Preguntas" />
            <div className="grid gap-7">{(t.faq || []).map((q, i) => <div key={i}><h3 className="text-xl font-medium leading-snug">— {q.q}</h3><p className="mt-2 text-base leading-relaxed" style={{ ...SANS, color: GRIS }}>{q.a}</p></div>)}</div>
          </section>
        )}

        <section className="grid gap-10 py-14 lg:grid-cols-2">
          <div>
            <h2 className="text-4xl font-medium leading-tight sm:text-5xl">{t.cta_texto ? `${t.cta_texto}.` : 'Demos el siguiente paso.'}</h2>
            <p className="mt-4 text-lg italic" style={{ color: GRIS }}>Déjanos tus datos y un asesor te contacta. Sin compromiso.</p>
            {d.fotos.cierre && <Foto src={d.fotos.cierre} className="mt-8 hidden aspect-[4/3] w-full object-cover lg:block" />}
          </div>
          <div className="border p-6 sm:p-8" style={{ borderColor: TINTA, background: '#fff' }}>
            <Formulario k={k} tinta={TINTA} fondoCampo="#fbf8f3" borde={TINTA} boton={boton} radio={0} etiquetas />
          </div>
        </section>
      </article>
    </div>
  )
}
