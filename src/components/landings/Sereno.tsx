'use client'

// Diseño «Sereno»: lectura tranquila, como una carta bien editada. Una sola columna de ~680 px, Fraunces, aire, verde salvia,
// la foto como lámina con su pie debajo, índice con anclas, cuenta atrás escrita en palabras y una hoja fina como separador.
import { Contador, Foto, Formulario, Reveal, type KitLanding } from './kit'
import { SeccionesAngulo, type SeccionDiseno, type TemaBloque } from './bloques'
import { TIPOS_LANDING } from '@/lib/landings/tipos'

const FONDO = '#f6f8f4', VERDE = '#2f5d46', TINTA = '#1f3a2d', SUAVE = '#566a5d', LINEA = '#dbe5dc', CHIP = '#e4ece4'
const SERIF = 'var(--font-fraunces), Fraunces, Georgia, serif'
const SANS = 'var(--font-inter), Inter, system-ui, sans-serif'
const FR = { fontFamily: SERIF }

const TEMA: TemaBloque = { tinta: TINTA, fondo: FONDO, suave: CHIP, linea: LINEA, acento: VERDE, gris: SUAVE, radius: 18, fuenteTitulo: SERIF, fuenteTexto: SANS }

const slug = (s: string) => 'sec-' + s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** Hoja con un trazo fino, sin texto: separa secciones. */
const Hoja = () => (
  <svg aria-hidden viewBox="0 0 120 24" className="mx-auto my-14 h-6 w-28" fill="none" stroke={VERDE} strokeWidth="1.2" strokeLinecap="round">
    <path d="M2 12h40M78 12h40" opacity=".35" /><path d="M60 3c-8 4-10 13-1 18 9-5 7-14 1-18Z" /><path d="M60 6v14" opacity=".6" />
  </svg>
)
const Marca = () => (
  <svg aria-hidden viewBox="0 0 16 16" className="mt-[7px] h-4 w-4 shrink-0" fill="none" stroke={VERDE} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d="M13 2C5 2 2.5 6 3 10c.3 2 1.5 3.5 3 4 4 .5 7-3 7-12Z" /><path d="M3.5 13.5C6 10 8.5 7.5 11 5.5" opacity=".7" /></svg>
)

const plural = (n: number, s: string, p: string) => `${n} ${n === 1 ? s : p}`
function enPalabras(c: { d: number; h: number; m: number }) {
  if (c.d === 0 && c.h === 0 && c.m === 0) return ''
  const partes = c.d > 0 ? [plural(c.d, 'día', 'días'), plural(c.h, 'hora', 'horas')] : [plural(c.h, 'hora', 'horas'), plural(c.m, 'minuto', 'minutos')]
  return partes.join(' y ')
}

export default function Sereno({ k }: { k: KitLanding }) {
  const { d } = k, t = d.landing, f = d.ficha
  const beneficios = t.beneficios || [], paraQuien = t.para_quien || [], noEs = t.no_es_para || [], incluye = t.incluye || [], proceso = t.proceso || []
  const faq = t.faq || [], testimonios = t.testimonios || [], cifras = t.cifras || [], galeria = d.fotos.galeria.slice(0, 6)
  const boton: React.CSSProperties = { background: VERDE, color: '#fff' }
  const pie = [TIPOS_LANDING[d.tipo].nombre, f.categoria, f.ubicacion].filter(Boolean).join(' · ')

  const Seccion: SeccionDiseno = ({ etiqueta, children }) => (
    <>
      <Hoja />
      <section id={slug(etiqueta)} className="scroll-mt-20">
        <h2 className="text-3xl font-light leading-tight sm:text-[2.2rem]" style={FR}>{etiqueta}</h2>
        {/* Los bloques de datos (tablas, planes) se ensanchan hasta ~960 px en escritorio */}
        <div className="lnd-ser-ancho mt-7">{children}</div>
      </section>
    </>
  )
  const H2 = ({ id, children }: { id: string; children: React.ReactNode }) => <h2 id={id} className="scroll-mt-20 text-3xl font-light leading-tight sm:text-[2.2rem]" style={FR}>{children}</h2>
  const Boton = ({ className = '' }: { className?: string }) => (
    <button onClick={k.abrir} className={`inline-flex min-h-[52px] items-center justify-center rounded-full px-8 text-[15px] font-medium transition hover:brightness-110 ${className}`} style={{ ...boton, fontFamily: SANS }}>{k.cta}</button>
  )

  const indice = [
    f.descripcion || beneficios.length > 0 ? { id: 'sec-lo-esencial', n: 'Lo esencial' } : null,
    paraQuien.length + noEs.length > 0 ? { id: 'sec-es-para-ti', n: '¿Es para ti?' } : null,
    incluye.length > 0 ? { id: 'sec-incluye', n: 'Qué incluye' } : null,
    proceso.length > 0 ? { id: 'sec-proceso', n: 'Cómo es el camino' } : null,
    galeria.length > 0 ? { id: 'sec-galeria', n: 'Imágenes' } : null,
    testimonios.length > 0 ? { id: 'sec-voces', n: 'Lo que cuentan' } : null,
    faq.length > 0 ? { id: 'sec-preguntas', n: 'Preguntas' } : null,
    { id: 'sec-contacto', n: 'Conversemos' },
  ].filter(Boolean) as { id: string; n: string }[]

  return (
    <div className="lnd-ser" style={{ background: FONDO, color: TINTA, fontFamily: SANS }}>
      <style>{`
        .lnd-ser h1,.lnd-ser h2,.lnd-ser h3,.lnd-ser blockquote p{font-family:${SERIF}}
        .lnd-ser summary::-webkit-details-marker{display:none}
        .lnd-ser a.lnd-ser-ind:hover{text-decoration:underline;text-underline-offset:4px}
        .lnd-ser-ancho{max-width:100%;overflow-x:auto}
        @media (min-width:1024px){.lnd-ser-ancho{margin-left:-140px;margin-right:-140px;max-width:none;overflow-x:visible}}
        @media (prefers-reduced-motion:reduce){.lnd-ser .aca-rev{transition:none!important;opacity:1!important;transform:none!important}}
      `}</style>

      <header className="sticky top-0 z-40 backdrop-blur" style={{ background: 'rgba(246,248,244,.92)', borderBottom: `1px solid ${LINEA}` }}>
        <div className="mx-auto flex h-16 max-w-[720px] items-center justify-between px-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {d.marca.logo_url ? <img src={d.marca.logo_url} alt={d.marca.nombre} className="h-8 w-auto opacity-90" /> : <span className="text-lg" style={FR}>{d.marca.nombre}</span>}
          <button onClick={k.abrir} className="inline-flex min-h-[48px] items-center text-sm font-medium underline decoration-1 underline-offset-4" style={{ color: VERDE }}>{k.ctaSec}</button>
        </div>
      </header>

      <article className="mx-auto max-w-[720px] px-5 pb-20">
        {/* Apertura */}
        <section ref={k.heroRef} className="pb-4 pt-14 sm:pt-20">
          {pie && <p className="text-sm tracking-wide" style={{ color: VERDE }}>{pie}</p>}
          <h1 className="mt-6 text-[2.5rem] font-light leading-[1.08] tracking-tight sm:text-[3.3rem]">{t.hero_titulo || d.titulo}</h1>
          {(t.hero_subtitulo || t.promesa) && <p className="mt-6 text-xl italic leading-relaxed" style={{ ...FR, color: SUAVE }}>{t.hero_subtitulo || t.promesa}</p>}
        </section>

        {d.fotos.hero && (
          <figure className="my-8">
            <Foto src={d.fotos.hero} alta className="aspect-[4/5] w-full object-cover sm:aspect-[4/3]" style={{ borderRadius: '2.5rem' }} />
            <figcaption className="mt-3 text-center text-sm" style={{ color: SUAVE }}>{f.titulo}{f.ubicacion ? `, ${f.ubicacion}` : ''}</figcaption>
          </figure>
        )}

        {/* El precio, dicho con calma */}
        {(f.precio || t.urgencia) && (
          <div className="py-8" style={{ borderTop: `1px solid ${LINEA}`, borderBottom: `1px solid ${LINEA}` }}>
            {f.precio && <p className="text-2xl leading-snug sm:text-[1.7rem]" style={FR}>{f.precio.etiqueta}</p>}
            {t.urgencia?.hasta && (
              <Contador hasta={t.urgencia.hasta} render={(c) => {
                const txt = enPalabras(c)
                return txt ? <p className="mt-2 text-[15px] leading-relaxed" style={{ color: SUAVE }}>{t.urgencia?.texto ? `${t.urgencia.texto}: ` : ''}faltan {txt}.</p> : null
              }} />
            )}
            <div className="mt-6"><Boton /></div>
          </div>
        )}

        {/* Índice */}
        <nav aria-label="En esta página" className="mt-10">
          <p className="text-sm tracking-wide" style={{ color: SUAVE }}>En esta página</p>
          <ol className="mt-3 grid gap-1">
            {indice.map((x, i) => (
              <li key={x.id}><a href={`#${x.id}`} className="lnd-ser-ind flex min-h-[44px] items-center gap-4 text-lg" style={{ ...FR, color: TINTA }}><span className="w-6 text-sm" style={{ fontFamily: SANS, color: VERDE }}>{String(i + 1).padStart(2, '0')}</span>{x.n}</a></li>
            ))}
          </ol>
        </nav>

        {/* Lo esencial */}
        {(f.descripcion || beneficios.length > 0 || f.specs.length > 0) && (
          <>
            <Hoja />
            <section>
              <H2 id="sec-lo-esencial">Lo esencial</H2>
              {f.descripcion && <Reveal><p className="mt-6 whitespace-pre-line text-[19px] leading-[1.8]">{f.descripcion}</p></Reveal>}
              {f.specs.length > 0 && (
                <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5">
                  {f.specs.slice(0, 6).map((s) => <div key={s.etiqueta}><dt className="text-sm" style={{ color: SUAVE }}>{s.etiqueta}</dt><dd className="mt-0.5 text-2xl font-light" style={FR}>{s.valor}</dd></div>)}
                </dl>
              )}
              {beneficios.length > 0 && (
                <div className="mt-10 grid gap-8">
                  {beneficios.map((b, i) => (
                    <Reveal key={i} delay={i * 40}>
                      <div className="flex gap-4"><Marca /><div><h3 className="text-xl font-normal leading-snug">{b.titulo}</h3><p className="mt-2 text-[17px] leading-[1.8]" style={{ color: SUAVE }}>{b.texto}</p></div></div>
                    </Reveal>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {cifras.length > 0 && (
          <div className="mt-12 grid grid-cols-2 gap-6 rounded-[2rem] p-7" style={{ background: CHIP }}>
            {cifras.map((c, i) => <div key={i}><p className="text-3xl font-light" style={FR}>{c.valor}</p><p className="mt-1 text-sm" style={{ color: SUAVE }}>{c.etiqueta}</p></div>)}
          </div>
        )}

        <SeccionesAngulo k={k} tema={TEMA} Seccion={Seccion} />

        {/* ¿Es para ti? en prosa */}
        {(paraQuien.length > 0 || noEs.length > 0) && (
          <>
            <Hoja />
            <section>
              <H2 id="sec-es-para-ti">¿Es para ti?</H2>
              <Reveal>
                <div className="mt-6 grid gap-5 text-[19px] leading-[1.8]">
                  {paraQuien.length > 0 && <p>Probablemente sí, si {paraQuien.map((x) => x.replace(/[.;]+$/, '').replace(/^./, (c) => c.toLowerCase())).join('; ')}.</p>}
                  {noEs.length > 0 && <p style={{ color: SUAVE }}>Probablemente no, si {noEs.map((x) => x.replace(/[.;]+$/, '').replace(/^./, (c) => c.toLowerCase())).join('; ')}.</p>}
                </div>
              </Reveal>
            </section>
          </>
        )}

        {incluye.length > 0 && (
          <>
            <Hoja />
            <section>
              <H2 id="sec-incluye">Qué incluye</H2>
              <ul className="mt-6 grid gap-3">{incluye.map((x, i) => <li key={i} className="flex gap-4 text-[17px] leading-[1.7]"><Marca />{x}</li>)}</ul>
            </section>
          </>
        )}

        {proceso.length > 0 && (
          <>
            <Hoja />
            <section>
              <H2 id="sec-proceso">Cómo es el camino</H2>
              <ol className="mt-7 grid gap-7">
                {proceso.map((p, i) => (
                  <li key={i} className="grid grid-cols-[2.5rem_1fr] gap-3">
                    <span className="text-3xl font-light leading-none" style={{ ...FR, color: VERDE }}>{i + 1}</span>
                    <div><h3 className="text-xl font-normal leading-snug">{p.titulo}</h3><p className="mt-1.5 text-[17px] leading-[1.8]" style={{ color: SUAVE }}>{p.texto}</p></div>
                  </li>
                ))}
              </ol>
            </section>
          </>
        )}

        {galeria.length > 0 && (
          <>
            <Hoja />
            <section>
              <H2 id="sec-galeria">Imágenes</H2>
              <div className="mt-7 grid gap-6">
                {galeria.map((u, i) => <figure key={u + i}><Foto src={u} className="aspect-[4/3] w-full object-cover" style={{ borderRadius: '2rem' }} /></figure>)}
              </div>
            </section>
          </>
        )}

        {testimonios.length > 0 && (
          <>
            <Hoja />
            <section>
              <H2 id="sec-voces">Lo que cuentan</H2>
              <div className="mt-7 grid gap-8">
                {testimonios.map((x, i) => (
                  <blockquote key={i} className="pl-5" style={{ borderLeft: `2px solid ${VERDE}` }}>
                    <p className="text-xl italic leading-relaxed">«{x.texto}»</p>
                    <footer className="mt-3 text-sm" style={{ color: SUAVE }}>{x.nombre}{x.cargo ? `, ${x.cargo}` : ''}</footer>
                  </blockquote>
                ))}
              </div>
            </section>
          </>
        )}

        {faq.length > 0 && (
          <>
            <Hoja />
            <section>
              <H2 id="sec-preguntas">Preguntas</H2>
              <div className="mt-6">
                {faq.map((q, i) => (
                  <details key={i} className="group py-1" style={{ borderBottom: `1px solid ${LINEA}` }}>
                    <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 text-lg" style={FR}>{q.q}<span aria-hidden className="text-2xl font-light transition group-open:rotate-45" style={{ color: VERDE }}>+</span></summary>
                    <p className="pb-5 pt-1 text-[17px] leading-[1.8]" style={{ color: SUAVE }}>{q.a}</p>
                  </details>
                ))}
              </div>
            </section>
          </>
        )}

        {/* Cierre */}
        <Hoja />
        <section id="sec-contacto" className="scroll-mt-20">
          <h2 className="text-3xl font-light leading-tight sm:text-[2.4rem]" style={FR}>{t.cta_texto || 'Conversemos con calma'}</h2>
          {t.garantia && <p className="mt-4 text-[17px] leading-[1.8]" style={{ color: SUAVE }}>{t.garantia}</p>}
          {d.fotos.cierre && (
            <figure className="mt-8"><Foto src={d.fotos.cierre} className="aspect-[4/3] w-full object-cover" style={{ borderRadius: '2.5rem' }} /></figure>
          )}
          <div className="mt-8 rounded-[2rem] p-6 sm:p-8" style={{ background: '#fff', border: `1px solid ${LINEA}` }}>
            <Formulario k={k} tinta={TINTA} fondoCampo={FONDO} borde={LINEA} boton={boton} radio={14} etiquetas />
          </div>
          <p className="mt-6 text-center text-[15px]" style={{ color: SUAVE }}>
            ¿Prefieres escribirnos? <a {...k.wa()} className="inline-flex min-h-[48px] items-center font-medium underline underline-offset-4" style={{ color: VERDE }}>Habla con nosotros por WhatsApp</a>
          </p>
        </section>
      </article>
    </div>
  )
}
