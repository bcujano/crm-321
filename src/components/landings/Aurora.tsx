'use client'

// Diseño «Aurora»: lanzamiento de producto digital (estilo Linear / Vercel). Fondo casi negro azulado con halos suaves violeta y azul,
// navegación flotante en píldora de cristal, hero centrado con titular en degradado, la foto dentro de una «ventana» con dos cifras a los lados
// (nunca encima), beneficios en cuadrícula bento, proceso como ruta con nodos encendidos y precio en tarjeta luminosa. Space Grotesk.
import { Contador, Foto, Formulario, Reveal, type KitLanding } from './kit'
import { TIPOS_LANDING } from '@/lib/landings/tipos'
import { SeccionesAngulo, type SeccionDiseno, type TemaBloque } from './bloques'

const FONDO = '#07051a', VIOLETA = '#8b5cf6', AZUL = '#38bdf8'
const BOTON = '#7c3aed' // blanco sobre este violeta: 5,7:1
const GROT = 'var(--font-grotesk), "Space Grotesk", system-ui, sans-serif'
const TEXTO = 'rgba(255,255,255,.74)' // sobre #07051a: más de 9:1
const VIDRIO: React.CSSProperties = { background: 'rgba(255,255,255,.045)', border: '1px solid rgba(255,255,255,.12)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)' }
const DEGRADADO: React.CSSProperties = { backgroundImage: `linear-gradient(100deg, #fff 12%, #ddd6fe 50%, #bae6fd 92%)`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }
const SPAN = ['md:col-span-4', 'md:col-span-2', 'md:col-span-2', 'md:col-span-2', 'md:col-span-2', 'md:col-span-3', 'md:col-span-3']

const TEMA: TemaBloque = { tinta: '#fff', fondo: FONDO, suave: 'rgba(255,255,255,.055)', linea: 'rgba(255,255,255,.14)', acento: '#8458f3', gris: TEXTO, radius: 20, fuenteTitulo: GROT, fuenteTexto: GROT }

const Eyebrow = ({ children }: { children: React.ReactNode }) => <p className="text-center text-xs font-semibold uppercase tracking-[.28em]" style={{ color: AZUL }}>{children}</p>
const H2 = ({ children }: { children: React.ReactNode }) => <h2 className="mx-auto mt-4 max-w-3xl text-center text-[2rem] font-semibold leading-[1.08] tracking-tight sm:text-5xl" style={DEGRADADO}>{children}</h2>

// Contenedor de sección del diseño: el de las secciones de datos del ángulo usa el mismo.
const SecAng: SeccionDiseno = ({ etiqueta, children }) => (
  <section className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
    <Reveal><Eyebrow>Detalle</Eyebrow><H2>{etiqueta}</H2></Reveal>
    <div className="mt-10"><Reveal>{children}</Reveal></div>
  </section>
)

export default function Aurora({ k }: { k: KitLanding }) {
  const { d } = k, t = d.landing, f = d.ficha
  const beneficios = t.beneficios || [], paraQuien = t.para_quien || [], noEs = t.no_es_para || [], incluye = t.incluye || [], proceso = t.proceso || []
  const cifras = t.cifras || [], testimonios = t.testimonios || [], faq = t.faq || [], galeria = d.fotos.galeria || []
  // Máximo dos cifras flotando junto a la foto: las del texto, o si no hay, las primeras de la ficha.
  const pildoras = (cifras.length > 0 ? cifras : f.specs).slice(0, 2)
  const cifrasResto = cifras.slice(2)
  const logo = d.marca.logo_blanco_url || d.marca.logo_url
  const hayPrecio = !!f.precio || f.specs.length > 0
  const sub = t.hero_subtitulo || t.promesa
  const boton: React.CSSProperties = { background: BOTON, color: '#fff' }
  const Cta = ({ grande = true }: { grande?: boolean }) => (
    <button onClick={k.abrir} className={`inline-flex items-center justify-center rounded-full font-semibold transition hover:brightness-110 ${grande ? 'min-h-[52px] px-8 text-base' : 'min-h-[48px] px-6 text-sm'}`} style={{ ...boton, boxShadow: `0 0 44px -8px ${VIOLETA}` }}>{k.cta}</button>
  )
  const ctaWa = 'inline-flex min-h-[52px] items-center justify-center rounded-full px-7 text-base font-medium text-white'

  return (
    <div className="lnd-aur relative overflow-hidden text-white" style={{ fontFamily: GROT, background: FONDO }}>
      <style>{`
        .lnd-aur h1,.lnd-aur h2,.lnd-aur h3,.lnd-aur h4{font-family:inherit}
        @keyframes lnd-aur-flota{0%,100%{transform:translate3d(0,0,0)}50%{transform:translate3d(24px,18px,0)}}
        .lnd-aur-halo{animation:lnd-aur-flota 14s ease-in-out infinite}
        .lnd-aur summary::-webkit-details-marker{display:none}
        @media (prefers-reduced-motion:reduce){.lnd-aur-halo{animation:none}.lnd-aur *{scroll-behavior:auto}}
      `}</style>

      {/* Halos de fondo: luz difusa, sin formas */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[1000px] overflow-hidden">
        <div className="lnd-aur-halo absolute -left-24 top-0 h-[420px] w-[520px] rounded-full opacity-40 blur-[110px]" style={{ background: VIOLETA }} />
        <div className="lnd-aur-halo absolute -right-32 top-40 h-[380px] w-[460px] rounded-full opacity-25 blur-[120px]" style={{ background: AZUL, animationDelay: '-6s' }} />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[.05]" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '24px 24px' }} />

      {/* Navegación flotante */}
      <div className="sticky top-3 z-40 px-3">
        <nav className="mx-auto flex h-14 max-w-3xl items-center justify-between rounded-full pl-5 pr-2" style={{ ...VIDRIO, background: 'rgba(12,9,36,.75)' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {logo ? <img src={logo} alt={d.marca.nombre} className="h-7 w-auto" /> : <span className="text-sm font-semibold tracking-tight">{d.marca.nombre}</span>}
          <div className="hidden items-center gap-6 text-sm md:flex" style={{ color: TEXTO }}>
            {beneficios.length > 0 && <a href="#lnd-aur-beneficios" className="hover:text-white">Beneficios</a>}
            {proceso.length > 0 && <a href="#lnd-aur-ruta" className="hover:text-white">Proceso</a>}
            {hayPrecio && <a href="#lnd-aur-ficha" className="hover:text-white">Ficha</a>}
          </div>
          <button onClick={k.abrir} className="inline-flex min-h-[44px] items-center rounded-full px-5 text-sm font-semibold" style={boton}>{k.ctaSec}</button>
        </nav>
      </div>

      {/* Hero centrado */}
      <section ref={k.heroRef} className="relative mx-auto max-w-6xl px-4 pb-12 pt-14 text-center sm:px-6 sm:pt-20">
        <span className="inline-flex max-w-full items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium" style={{ ...VIDRIO, color: 'rgba(255,255,255,.88)' }}>
          <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: AZUL, boxShadow: `0 0 10px ${AZUL}` }} />
          <span className="truncate">{TIPOS_LANDING[d.tipo].nombre}{f.categoria ? ` · ${f.categoria}` : ''}{f.ubicacion ? ` · ${f.ubicacion}` : ''}</span>
        </span>
        <h1 className="mx-auto mt-7 max-w-4xl text-[2.5rem] font-semibold leading-[1.03] tracking-tight sm:text-6xl lg:text-7xl" style={DEGRADADO}>{t.hero_titulo || d.titulo}</h1>
        {sub && <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed sm:text-xl" style={{ color: TEXTO }}>{sub}</p>}
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Cta />
          <a {...k.wa()} className={ctaWa} style={VIDRIO}>Escribir por WhatsApp</a>
        </div>
        {t.urgencia?.texto && t.urgencia.hasta && (
          <div className="mx-auto mt-6 flex max-w-md flex-col items-center gap-2">
            <p className="text-sm" style={{ color: TEXTO }}>{t.urgencia.texto}</p>
            <Contador hasta={t.urgencia.hasta} render={(c) => (c.d + c.h + c.m + c.s <= 0 ? null : (
              <div className="grid grid-cols-4 gap-2 font-mono">{([[c.d, 'días'], [c.h, 'h'], [c.m, 'min'], [c.s, 'seg']] as [number, string][]).map(([v, e]) => <div key={e} className="min-w-[60px] rounded-xl px-2 py-2 text-center" style={VIDRIO}><div className="text-xl font-semibold tabular-nums">{String(v).padStart(2, '0')}</div><div className="text-[10px] uppercase tracking-widest" style={{ color: TEXTO }}>{e}</div></div>)}</div>
            ))} />
          </div>
        )}

        {/* Ventana con la foto; las cifras quedan a los lados, nunca encima */}
        {d.fotos.hero && (
          <div className="relative mx-auto mt-14 grid max-w-5xl grid-cols-2 items-center gap-4 lg:grid-cols-[1fr_minmax(0,460px)_1fr] lg:gap-6">
            <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 -z-0 h-[70%] w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-30 blur-[100px]" style={{ background: VIOLETA }} />
            <div className="relative order-first col-span-2 rounded-[24px] p-2 lg:order-none lg:col-span-1 lg:col-start-2" style={{ ...VIDRIO, boxShadow: `0 40px 120px -40px ${VIOLETA}` }}>
              <div className="flex items-center gap-1.5 px-3 py-2" aria-hidden><span className="h-2.5 w-2.5 rounded-full bg-white/25" /><span className="h-2.5 w-2.5 rounded-full bg-white/25" /><span className="h-2.5 w-2.5 rounded-full bg-white/25" /></div>
              <Foto src={d.fotos.hero} alta className="aspect-[4/3] w-full rounded-2xl object-cover sm:aspect-[16/10] lg:aspect-[4/5]" />
            </div>
            {pildoras[0] && <div className="relative rounded-2xl p-5 text-left lg:col-start-1 lg:row-start-1 lg:justify-self-end lg:self-end" style={VIDRIO}><p className="text-3xl font-semibold sm:text-4xl" style={DEGRADADO}>{pildoras[0].valor}</p><p className="mt-1 text-sm" style={{ color: TEXTO }}>{pildoras[0].etiqueta}</p></div>}
            {pildoras[1] && <div className="relative rounded-2xl p-5 text-left lg:col-start-3 lg:row-start-1 lg:self-start" style={VIDRIO}><p className="text-3xl font-semibold sm:text-4xl" style={DEGRADADO}>{pildoras[1].valor}</p><p className="mt-1 text-sm" style={{ color: TEXTO }}>{pildoras[1].etiqueta}</p></div>}
          </div>
        )}
      </section>

      {/* Resumen */}
      {(t.promesa && t.hero_subtitulo ? t.promesa : f.descripcion) && (
        <section className="relative mx-auto max-w-3xl px-4 py-10 text-center sm:px-6">
          <Reveal><p className="text-xl leading-relaxed sm:text-2xl" style={{ color: 'rgba(255,255,255,.88)' }}>{t.promesa && t.hero_subtitulo ? t.promesa : f.descripcion}</p></Reveal>
        </section>
      )}

      {/* Bento de beneficios */}
      {beneficios.length > 0 && (
        <section id="lnd-aur-beneficios" className="relative mx-auto max-w-6xl scroll-mt-24 px-4 py-14 sm:px-6 sm:py-20">
          <Reveal><Eyebrow>Beneficios</Eyebrow><H2>Lo que vas a ganar</H2></Reveal>
          <div className="mt-12 grid auto-rows-[minmax(150px,auto)] gap-4 md:grid-cols-6">
            {beneficios.map((b, i) => (
              <Reveal key={i} delay={Math.min(i, 5) * 60} className={beneficios.length === 1 ? 'md:col-span-6' : SPAN[i % SPAN.length]}>
                <div className="relative flex h-full flex-col justify-between gap-8 overflow-hidden rounded-3xl p-6 sm:p-7" style={VIDRIO}>
                  {i === 0 && <div aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full opacity-40 blur-3xl" style={{ background: VIOLETA }} />}
                  <span className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl font-mono text-sm font-semibold" style={{ background: `linear-gradient(135deg, ${BOTON}, #0284c7)` }}>{String(i + 1).padStart(2, '0')}</span>
                  <div className="relative">
                    <h3 className={`font-semibold leading-snug ${i === 0 ? 'text-2xl sm:text-3xl' : 'text-lg'}`}>{b.titulo}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed" style={{ color: TEXTO }}>{b.texto}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {cifrasResto.length > 0 && (
        <section className="relative mx-auto max-w-5xl px-4 py-6 sm:px-6">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl sm:grid-cols-3" style={{ ...VIDRIO, background: 'rgba(255,255,255,.12)' }}>
            {cifrasResto.map((c, i) => <div key={i} className="p-6 text-center" style={{ background: 'rgba(7,5,26,.85)' }}><p className="text-4xl font-semibold" style={DEGRADADO}>{c.valor}</p><p className="mt-1 text-sm" style={{ color: TEXTO }}>{c.etiqueta}</p></div>)}
          </div>
        </section>
      )}

      {/* Para quién / no es / incluye */}
      {(paraQuien.length > 0 || noEs.length > 0 || incluye.length > 0) && (
        <section className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <Reveal><Eyebrow>Antes de decidir</Eyebrow><H2>Para quién es</H2></Reveal>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[['Es para ti si', paraQuien, AZUL], ['No es para ti si', noEs, '#fda4af'], ['Incluye', incluye, '#c4b5fd']].map(([titulo, lista, color]) => (lista as string[]).length > 0 && (
              <Reveal key={titulo as string}>
                <div className="h-full rounded-3xl p-6" style={VIDRIO}>
                  <h3 className="text-sm font-semibold uppercase tracking-[.18em]" style={{ color: color as string }}>{titulo as string}</h3>
                  <ul className="mt-5 grid gap-3">{(lista as string[]).map((x, i) => <li key={i} className="flex gap-3 text-[15px] leading-snug"><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: color as string, boxShadow: `0 0 8px ${color as string}` }} />{x}</li>)}</ul>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Precio / ficha en tarjeta luminosa */}
      {hayPrecio && (
        <section id="lnd-aur-ficha" className="relative mx-auto max-w-4xl scroll-mt-24 px-4 py-14 sm:px-6 sm:py-20">
          <Reveal>
            <div className="relative overflow-hidden rounded-[28px] p-px" style={{ background: `linear-gradient(135deg, ${VIOLETA}, rgba(255,255,255,.08) 40%, ${AZUL})`, boxShadow: `0 0 90px -30px ${VIOLETA}` }}>
              <div className="relative rounded-[27px] p-6 sm:p-10" style={{ background: 'linear-gradient(180deg, #0f0b2b, #0a0720)' }}>
                <div aria-hidden className="absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full opacity-40 blur-3xl" style={{ background: VIOLETA }} />
                <div className="relative grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[.24em]" style={{ color: AZUL }}>{f.titulo}</p>
                    {f.precio && <p className="mt-3 text-5xl font-semibold tracking-tight sm:text-6xl" style={DEGRADADO}>{f.precio.etiqueta}</p>}
                    {f.descripcion && <p className="mt-4 max-w-xl text-[15px] leading-relaxed" style={{ color: TEXTO }}>{f.descripcion}</p>}
                  </div>
                  <div className="flex flex-col gap-3 md:items-end"><Cta /><a {...k.wa()} className="inline-flex min-h-[48px] items-center text-sm font-medium underline underline-offset-4" style={{ color: 'rgba(255,255,255,.88)' }}>Escribir por WhatsApp</a></div>
                </div>
                {f.specs.length > 0 && (
                  <dl className="relative mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl sm:grid-cols-3" style={{ background: 'rgba(255,255,255,.1)' }}>
                    {f.specs.slice(0, 6).map((s) => <div key={s.etiqueta} className="p-4" style={{ background: '#0b0825' }}><dt className="text-[11px] font-semibold uppercase tracking-[.16em]" style={{ color: TEXTO }}>{s.etiqueta}</dt><dd className="mt-1 text-lg font-semibold">{s.valor}</dd></div>)}
                  </dl>
                )}
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {/* Secciones de datos del ángulo */}
      <SeccionesAngulo k={k} tema={TEMA} Seccion={SecAng} />

      {/* Ruta del proceso */}
      {proceso.length > 0 && (
        <section id="lnd-aur-ruta" className="relative mx-auto max-w-4xl scroll-mt-24 px-4 py-14 sm:px-6 sm:py-20">
          <Reveal><Eyebrow>Proceso</Eyebrow><H2>El camino, paso a paso</H2></Reveal>
          <ol className="relative mt-14 grid gap-8">
            <span aria-hidden className="absolute bottom-3 left-[19px] top-3 w-px md:left-1/2" style={{ background: `linear-gradient(${VIOLETA}, ${AZUL})`, opacity: 0.55 }} />
            {proceso.map((p, i) => (
              <Reveal key={i} delay={Math.min(i, 4) * 60}>
                <li className="relative grid grid-cols-[40px_1fr] gap-4 md:grid-cols-2 md:gap-14">
                  <span aria-hidden className="absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full font-mono text-sm font-semibold md:left-1/2 md:-translate-x-1/2" style={{ background: FONDO, border: `2px solid ${VIOLETA}`, boxShadow: `0 0 22px ${VIOLETA}` }}>{i + 1}</span>
                  <div className={`col-start-2 rounded-2xl p-5 ${i % 2 === 0 ? 'md:col-start-1 md:text-right' : 'md:col-start-2'}`} style={VIDRIO}>
                    <h3 className="text-lg font-semibold">{p.titulo}</h3>
                    <p className="mt-1.5 text-[15px] leading-relaxed" style={{ color: TEXTO }}>{p.texto}</p>
                  </div>
                </li>
              </Reveal>
            ))}
          </ol>
        </section>
      )}

      {/* Galería en ventanas */}
      {galeria.length > 0 && (
        <section className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <Reveal><Eyebrow>Galería</Eyebrow></Reveal>
          <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3">
            {galeria.slice(0, 6).map((u, i) => (
              <Reveal key={u + i} delay={i * 40} className={i === 0 ? 'col-span-2 md:row-span-2' : ''}>
                <div className="h-full rounded-2xl p-1.5" style={VIDRIO}><Foto src={u} className={`w-full rounded-xl object-cover ${i === 0 ? 'aspect-[16/10] md:h-full md:aspect-auto' : 'aspect-[4/3]'}`} /></div>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Opiniones */}
      {testimonios.length > 0 && (
        <section className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <Reveal><Eyebrow>Opiniones</Eyebrow><H2>Lo que dicen quienes ya lo viven</H2></Reveal>
          <div className="mt-12 grid gap-4 md:grid-cols-2">
            {testimonios.map((x, i) => (
              <Reveal key={i} delay={Math.min(i, 3) * 60}>
                <blockquote className="h-full rounded-3xl p-6 sm:p-7" style={VIDRIO}>
                  <p className="text-lg leading-snug">«{x.texto}»</p>
                  <footer className="mt-4 text-sm" style={{ color: TEXTO }}><b className="text-white">{x.nombre}</b>{x.cargo ? ` · ${x.cargo}` : ''}</footer>
                </blockquote>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Preguntas */}
      {faq.length > 0 && (
        <section className="relative mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
          <Reveal><Eyebrow>Preguntas</Eyebrow><H2>Lo que suelen preguntar</H2></Reveal>
          <div className="mt-10 grid gap-3">
            {faq.map((q, i) => (
              <details key={i} className="group rounded-2xl px-5" style={VIDRIO}>
                <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 py-3 text-base font-semibold">{q.q}<span aria-hidden className="text-2xl leading-none transition group-open:rotate-45" style={{ color: AZUL }}>+</span></summary>
                <p className="pb-5 text-[15px] leading-relaxed" style={{ color: TEXTO }}>{q.a}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {/* Cierre con formulario */}
      <section id="lnd-aur-contacto" className="relative mx-auto max-w-5xl scroll-mt-24 px-4 pb-20 pt-14 sm:px-6 sm:pb-28">
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/3 h-72 w-[70%] -translate-x-1/2 rounded-full opacity-30 blur-[110px]" style={{ background: VIOLETA }} />
        <Reveal>
          <div className="relative grid gap-8 rounded-[28px] p-6 sm:p-10 lg:grid-cols-2 lg:gap-12" style={{ ...VIDRIO, background: 'rgba(14,10,40,.78)' }}>
            <div>
              <h2 className="text-[2rem] font-semibold leading-[1.08] tracking-tight sm:text-5xl" style={DEGRADADO}>{t.cta_texto || k.cta}</h2>
              {t.garantia && <p className="mt-4 text-base leading-relaxed" style={{ color: TEXTO }}>{t.garantia}</p>}
              {d.fotos.cierre && <div className="mt-8 hidden rounded-2xl p-1.5 lg:block" style={VIDRIO}><Foto src={d.fotos.cierre} className="aspect-[4/3] w-full rounded-xl object-cover" /></div>}
            </div>
            <div>
              <Formulario k={k} tinta="#fff" fondoCampo="rgba(255,255,255,.07)" borde="rgba(255,255,255,.22)" boton={boton} radio={14} etiquetas />
            </div>
          </div>
        </Reveal>
        <footer className="relative mt-10 text-center text-xs" style={{ color: 'rgba(255,255,255,.62)' }}>{d.marca.nombre}</footer>
      </section>
    </div>
  )
}
