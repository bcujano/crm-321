'use client'

// Diseño «Lujo»: casa de subastas / revista de arquitectura. Fondo negro cálido, dorado y marfil, Cormorant Garamond,
// hero partido (foto a sangre + panel negro con ficha y precio), numerales romanos, unidades y precios como una «carta».
import { Contador, Foto, Formulario, Reveal, type KitLanding } from './kit'
import { TIPOS_LANDING } from '@/lib/landings/tipos'
import { SeccionesAngulo, type SeccionDiseno, type TemaBloque } from './bloques'

const NEGRO = '#0a0a0b', MARFIL = '#f4ede0', ORO = '#c9a961', ORO_OSC = '#7a6234', TINTA = '#1a1712', PANEL = '#141210'
const FILETE = 'rgba(201,169,97,.28)', FILETE_CLARO = 'rgba(26,23,18,.18)'
const SERIF = 'var(--font-cormorant), "Cormorant Garamond", Georgia, serif'
const SANS = 'var(--font-inter), Inter, Helvetica, Arial, sans-serif'
const VERSALITA = 'text-[11px] font-medium uppercase tracking-[.3em]'

const CSS = `
.lnd-lujo{counter-reset:lnd-lujo-s;font-family:${SANS}}
.lnd-lujo h1,.lnd-lujo h2,.lnd-lujo h3,.lnd-lujo h4{font-family:${SERIF};font-weight:500}
.lnd-lujo-sec{counter-increment:lnd-lujo-s}
.lnd-lujo-n::before{content:counter(lnd-lujo-s,upper-roman)}
.lnd-lujo-btn{transition:filter .25s,letter-spacing .25s}
.lnd-lujo-btn:hover{filter:brightness(1.1);letter-spacing:.32em}
.lnd-lujo-lnk{transition:opacity .2s}.lnd-lujo-lnk:hover{opacity:.7}
.lnd-lujo-foto{transition:transform 1.2s cubic-bezier(.2,.7,.2,1)}.lnd-lujo-fr:hover .lnd-lujo-foto{transform:scale(1.04)}
.lnd-lujo a:focus-visible,.lnd-lujo button:focus-visible,.lnd-lujo summary:focus-visible{outline:2px solid ${ORO};outline-offset:3px}
@media (prefers-reduced-motion:reduce){.lnd-lujo .aca-rev{opacity:1!important;transform:none!important;transition:none!important}.lnd-lujo-btn,.lnd-lujo-foto{transition:none!important}.lnd-lujo-fr:hover .lnd-lujo-foto{transform:none}}
`

/** Encabezado de sección: numeral romano (contador CSS) + etiqueta + filete. */
function Cabeza({ etiqueta, claro }: { etiqueta: string; claro: boolean }) {
  return (
    <div className="mb-10 sm:mb-14">
      <div className="flex items-center gap-5">
        <span className="lnd-lujo-n text-3xl italic sm:text-4xl" style={{ fontFamily: SERIF, color: claro ? ORO_OSC : ORO }} />
        <span className="h-px w-12" style={{ background: claro ? ORO_OSC : ORO }} />
      </div>
      <h2 className="mt-4 text-4xl leading-[1.05] sm:text-6xl" style={{ fontFamily: SERIF }}>{etiqueta}</h2>
    </div>
  )
}

const SecOscura: SeccionDiseno = ({ etiqueta, children }) => (
  <section className="lnd-lujo-sec" style={{ background: NEGRO, color: MARFIL }}>
    <div className="mx-auto max-w-7xl px-5 py-20 sm:px-12 sm:py-28"><Cabeza etiqueta={etiqueta} claro={false} />{children}</div>
  </section>
)
const SecClara: SeccionDiseno = ({ etiqueta, children }) => (
  <section className="lnd-lujo-sec border-t" style={{ background: MARFIL, color: TINTA, borderColor: FILETE_CLARO }}>
    <div className="mx-auto max-w-7xl px-5 py-20 sm:px-12 sm:py-28"><Cabeza etiqueta={etiqueta} claro />{children}</div>
  </section>
)

export default function Lujo({ k }: { k: KitLanding }) {
  const { d } = k, t = d.landing, f = d.ficha
  const beneficios = t.beneficios || [], paraQuien = t.para_quien || [], noEs = t.no_es_para || [], incluye = t.incluye || [], proceso = t.proceso || []
  const cifras = t.cifras || [], testimonios = t.testimonios || [], faq = t.faq || [], galeria = d.fotos.galeria || []
  const logo = d.marca.logo_blanco_url || d.marca.logo_url
  const boton = { background: ORO, color: NEGRO }
  // Las secciones del ángulo viven sobre marfil (la «carta»): el dorado oscuro mantiene contraste en texto y en botones.
  const TEMA: TemaBloque = { tinta: TINTA, fondo: MARFIL, suave: '#ece3d1', linea: 'rgba(26,23,18,.22)', acento: ORO_OSC, gris: '#5a5244', radius: 0, fuenteTitulo: SERIF, fuenteTexto: SANS }
  const Boton = ({ ancho = false, texto }: { ancho?: boolean; texto?: string }) => (
    <button onClick={k.abrir} className={`lnd-lujo-btn inline-flex min-h-[54px] items-center justify-center px-9 text-xs font-semibold uppercase tracking-[.28em] ${ancho ? 'w-full' : ''}`} style={boton}>{texto || k.cta}</button>
  )

  return (
    <div className="lnd-lujo" style={{ background: NEGRO, color: MARFIL }}>
      <style>{CSS}</style>

      <header className="sticky top-0 z-40 border-b backdrop-blur" style={{ background: 'rgba(10,10,11,.92)', borderColor: FILETE }}>
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-12">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {logo ? <img src={logo} alt={d.marca.nombre} className="h-8 w-auto" /> : <span className="text-2xl tracking-wide" style={{ fontFamily: SERIF }}>{d.marca.nombre}</span>}
          <button onClick={k.abrir} className={`${VERSALITA} lnd-lujo-lnk inline-flex min-h-[44px] items-center border-b`} style={{ color: ORO, borderColor: ORO }}>{k.ctaSec}</button>
        </div>
      </header>

      {/* Hero partido: foto a sangre (sin letras encima) + panel de ficha */}
      <section ref={k.heroRef} className="grid lg:min-h-[calc(100vh-4rem)] lg:grid-cols-2">
        <div className="relative">
          {d.fotos.hero
            ? <div className="lg:absolute lg:inset-0"><Foto src={d.fotos.hero} alta className="aspect-[4/5] w-full object-cover lg:aspect-auto lg:h-full" /></div>
            : <div className="hidden lg:block lg:min-h-full" style={{ background: PANEL }} />}
        </div>
        <div className="flex flex-col justify-center px-5 py-14 sm:px-12 lg:px-16 xl:px-24">
          <p className={VERSALITA} style={{ color: ORO }}>{TIPOS_LANDING[d.tipo].nombre}{f.categoria ? ` · ${f.categoria}` : ''}{f.ubicacion ? ` · ${f.ubicacion}` : ''}</p>
          <h1 className="mt-6 text-[2.8rem] leading-[1.02] sm:text-6xl xl:text-7xl">{t.hero_titulo || d.titulo}</h1>
          {(t.hero_subtitulo || t.promesa) && <p className="mt-6 text-xl italic leading-snug opacity-85 sm:text-2xl" style={{ fontFamily: SERIF }}>{t.hero_subtitulo || t.promesa}</p>}
          <div className="my-9 h-px w-24" style={{ background: ORO }} />
          {f.precio && (
            <div>
              <p className={VERSALITA} style={{ color: ORO }}>Precio</p>
              <p className="mt-2 text-5xl leading-none sm:text-6xl" style={{ fontFamily: SERIF }}>{f.precio.etiqueta}</p>
            </div>
          )}
          {t.urgencia && (
            <div className="mt-8 border-y py-5" style={{ borderColor: FILETE }}>
              <p className="text-sm opacity-80">{t.urgencia.texto}</p>
              <div className="mt-3">
                <Contador hasta={t.urgencia.hasta} render={(c) => (
                  <div className="flex items-end gap-3">
                    {([['días', c.d], ['horas', c.h], ['min', c.m], ['seg', c.s]] as [string, number][]).map(([e, v], i) => (
                      <div key={e} className="flex items-end gap-3">
                        {i > 0 && <span className="pb-4 text-2xl opacity-40" style={{ fontFamily: SERIF }}>:</span>}
                        <div className="text-center"><div className="text-4xl leading-none tabular-nums" style={{ fontFamily: SERIF }}>{String(v).padStart(2, '0')}</div><div className="mt-1 text-[9px] uppercase tracking-[.3em] opacity-70">{e}</div></div>
                      </div>
                    ))}
                  </div>
                )} />
              </div>
            </div>
          )}
          <div className="mt-9 max-w-sm"><Boton ancho /></div>
          <a {...k.wa()} className={`${VERSALITA} lnd-lujo-lnk mt-5 inline-flex min-h-[44px] w-fit items-center border-b`} style={{ borderColor: 'rgba(244,237,224,.4)' }}>Escribir por WhatsApp</a>
        </div>
      </section>

      {/* Datos clave */}
      {f.specs.length > 0 && (
        <section className="border-y" style={{ borderColor: FILETE }}>
          <dl className="mx-auto grid max-w-7xl grid-cols-2 sm:grid-cols-4">
            {f.specs.slice(0, 4).map((s, i) => (
              <div key={s.etiqueta} className={`px-5 py-8 text-center ${i % 2 === 1 ? 'border-l' : ''} ${i > 1 ? 'border-t sm:border-t-0' : ''} ${i > 0 ? 'sm:border-l' : ''}`} style={{ borderColor: FILETE }}>
                <dt className={VERSALITA} style={{ color: ORO }}>{s.etiqueta}</dt>
                <dd className="mt-2 text-2xl sm:text-3xl" style={{ fontFamily: SERIF }}>{s.valor}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* La historia */}
      {f.descripcion && (
        <section className="lnd-lujo-sec">
          <div className="mx-auto max-w-3xl px-5 py-20 text-center sm:px-12 sm:py-28">
            <Reveal>
              <p className="lnd-lujo-n text-4xl italic" style={{ fontFamily: SERIF, color: ORO }} />
              <div className="mx-auto my-6 h-px w-16" style={{ background: ORO }} />
              <p className="whitespace-pre-line text-2xl leading-[1.6] sm:text-3xl" style={{ fontFamily: SERIF }}>{f.descripcion}</p>
            </Reveal>
          </div>
        </section>
      )}

      {/* Beneficios sobre marfil, con numerales */}
      {beneficios.length > 0 && (
        <section className="lnd-lujo-sec" style={{ background: MARFIL, color: TINTA }}>
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-12 sm:py-28">
            <Cabeza etiqueta="Lo que obtienes" claro />
            <div className="grid gap-x-12 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {beneficios.map((b, i) => (
                <Reveal key={i} delay={Math.min(i, 5) * 70}>
                  <div className="border-t pt-6" style={{ borderColor: FILETE_CLARO }}>
                    <span className="text-2xl italic" style={{ fontFamily: SERIF, color: ORO_OSC }}>{['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][i] || i + 1}.</span>
                    <h3 className="mt-3 text-2xl leading-snug sm:text-3xl">{b.titulo}</h3>
                    <p className="mt-3 text-[15px] leading-relaxed" style={{ color: '#4a4338' }}>{b.texto}</p>
                  </div>
                </Reveal>
              ))}
            </div>
            <div className="mt-14 flex justify-center"><button onClick={k.abrir} className="lnd-lujo-btn inline-flex min-h-[54px] items-center justify-center px-9 text-xs font-semibold uppercase tracking-[.28em]" style={{ background: TINTA, color: MARFIL }}>{k.cta}</button></div>
          </div>
        </section>
      )}

      {/* Cifras */}
      {cifras.length > 0 && (
        <section className="border-y" style={{ borderColor: FILETE }}>
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-y-10 px-5 py-16 text-center sm:px-12 lg:grid-cols-4">
            {cifras.map((c, i) => <Reveal key={i} delay={i * 60}><p className="text-6xl leading-none sm:text-7xl" style={{ fontFamily: SERIF, color: ORO }}>{c.valor}</p><p className={`${VERSALITA} mt-3 opacity-80`}>{c.etiqueta}</p></Reveal>)}
          </div>
        </section>
      )}

      {/* Secciones de datos del ángulo: la «carta» sobre marfil */}
      <SeccionesAngulo k={k} tema={TEMA} Seccion={SecClara} />

      {/* Galería */}
      {galeria.length > 0 && (
        <section className="lnd-lujo-sec" style={{ background: NEGRO }}>
          <div className="mx-auto max-w-7xl px-5 pt-20 sm:px-12 sm:pt-28"><Cabeza etiqueta="Galería" claro={false} /></div>
          <div className="grid grid-cols-2 gap-1 md:grid-cols-4">
            {galeria.slice(0, 8).map((u, i) => (
              <div key={u + i} className={`lnd-lujo-fr overflow-hidden ${i === 0 ? 'col-span-2 md:row-span-2' : ''}`}>
                <Foto src={u} className={`lnd-lujo-foto h-full w-full object-cover ${i === 0 ? 'aspect-[4/3] md:aspect-auto' : i % 3 === 1 ? 'aspect-[3/4]' : 'aspect-square'}`} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Para quién / no es / incluye */}
      {(paraQuien.length > 0 || noEs.length > 0 || incluye.length > 0) && (
        <section className="lnd-lujo-sec">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-12 sm:py-28">
            <Cabeza etiqueta="A quién está dirigido" claro={false} />
            <div className="grid gap-14 md:grid-cols-3">
              {([['Pensado para', paraQuien, 1], ['No es para ti si', noEs, 0.8], ['Incluye', incluye, 1]] as [string, string[], number][]).filter(([, l]) => l.length > 0).map(([titulo, lista, op]) => (
                <Reveal key={titulo}>
                  <p className={VERSALITA} style={{ color: ORO }}>{titulo}</p>
                  <ul className="mt-6 grid gap-0">{lista.map((x, i) => <li key={i} className="border-b py-4 text-xl leading-snug sm:text-2xl" style={{ fontFamily: SERIF, borderColor: 'rgba(244,237,224,.14)', opacity: op }}>{x}</li>)}</ul>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Proceso */}
      {proceso.length > 0 && (
        <section className="lnd-lujo-sec" style={{ background: MARFIL, color: TINTA }}>
          <div className="mx-auto max-w-3xl px-5 py-20 sm:px-12 sm:py-28">
            <Cabeza etiqueta="El proceso" claro />
            <ol className="grid gap-9">
              {proceso.map((p, i) => (
                <Reveal key={i} delay={Math.min(i, 5) * 60}>
                  <li>
                    <div className="flex items-baseline gap-3">
                      <span className="text-lg italic" style={{ fontFamily: SERIF, color: ORO_OSC }}>{['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][i] || i + 1}</span>
                      <h3 className="text-2xl sm:text-3xl">{p.titulo}</h3>
                      <span className="mb-1.5 hidden flex-1 border-b border-dotted sm:block" style={{ borderColor: 'rgba(122,98,52,.6)' }} />
                    </div>
                    <p className="mt-2 text-[15px] leading-relaxed sm:pl-8" style={{ color: '#4a4338' }}>{p.texto}</p>
                  </li>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* Testimonios */}
      {testimonios.length > 0 && (
        <section className="lnd-lujo-sec">
          <div className="mx-auto max-w-5xl px-5 py-20 text-center sm:px-12 sm:py-28">
            <div className="grid gap-16">
              {testimonios.slice(0, 3).map((x, i) => (
                <Reveal key={i}>
                  <blockquote>
                    <p className="text-3xl italic leading-tight sm:text-5xl" style={{ fontFamily: SERIF }}>«{x.texto}»</p>
                    <div className="mx-auto my-6 h-px w-12" style={{ background: ORO }} />
                    <footer className={VERSALITA} style={{ color: ORO }}>{x.nombre}{x.cargo ? ` · ${x.cargo}` : ''}</footer>
                  </blockquote>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Garantía */}
      {t.garantia && (
        <section className="border-y" style={{ borderColor: FILETE }}>
          <Reveal>
            <div className="mx-auto max-w-3xl px-5 py-14 text-center sm:px-12">
              <p className={VERSALITA} style={{ color: ORO }}>Nuestro compromiso</p>
              <p className="mt-5 text-2xl leading-snug sm:text-3xl" style={{ fontFamily: SERIF }}>{t.garantia}</p>
            </div>
          </Reveal>
        </section>
      )}

      {/* Preguntas */}
      {faq.length > 0 && (
        <section className="lnd-lujo-sec">
          <div className="mx-auto max-w-3xl px-5 py-20 sm:px-12 sm:py-28">
            <Cabeza etiqueta="Preguntas frecuentes" claro={false} />
            {faq.map((q, i) => (
              <details key={i} className="group border-b py-5" style={{ borderColor: 'rgba(244,237,224,.16)' }}>
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-6 text-xl sm:text-2xl" style={{ fontFamily: SERIF }}>{q.q}<span className="text-2xl transition group-open:rotate-45" style={{ color: ORO }}>+</span></summary>
                <p className="mt-3 max-w-2xl text-[15px] leading-relaxed opacity-80">{q.a}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {/* Cierre con formulario */}
      <section className="lnd-lujo-sec border-t" style={{ borderColor: FILETE, background: PANEL }}>
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-12 sm:py-28 lg:grid-cols-2 lg:gap-20">
          <div>
            <p className="lnd-lujo-n text-3xl italic" style={{ fontFamily: SERIF, color: ORO }} />
            <h2 className="mt-4 text-5xl leading-[1.05] sm:text-6xl">{t.cta_texto || f.titulo || d.titulo}</h2>
            <div className="my-8 h-px w-20" style={{ background: ORO }} />
            {f.precio && <p className="text-3xl" style={{ fontFamily: SERIF }}>{f.precio.etiqueta}</p>}
            <a {...k.wa()} className={`${VERSALITA} lnd-lujo-lnk mt-6 inline-flex min-h-[44px] items-center border-b`} style={{ borderColor: 'rgba(244,237,224,.4)' }}>Escribir por WhatsApp</a>
            {d.fotos.cierre && <div className="lnd-lujo-fr mt-10 hidden overflow-hidden lg:block"><Foto src={d.fotos.cierre} className="lnd-lujo-foto aspect-[4/3] w-full object-cover" /></div>}
          </div>
          <div className="border p-6 sm:p-10" style={{ borderColor: FILETE, background: NEGRO }}>
            <Formulario k={k} tinta={MARFIL} fondoCampo="#17140f" borde="rgba(201,169,97,.55)" boton={boton} radio={0} etiquetas />
          </div>
        </div>
        {d.fotos.cierre && <div className="lnd-lujo-fr overflow-hidden lg:hidden"><Foto src={d.fotos.cierre} className="lnd-lujo-foto aspect-[4/3] w-full object-cover" /></div>}
      </section>

      <footer className="border-t px-5 py-8 text-center" style={{ borderColor: FILETE }}>
        <p className="text-lg tracking-wide opacity-80" style={{ fontFamily: SERIF }}>{d.marca.nombre}</p>
      </footer>
    </div>
  )
}
