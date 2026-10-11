'use client'

// Diseño «Kraft»: cuaderno de taller del arquitecto. Papel kraft con textura, cinta adhesiva en las fotos (la foto va limpia),
// datos «a máquina de escribir» en una hoja, flecha dibujada a mano hacia el botón, notas adhesivas con los beneficios,
// el proceso en una hoja rayada de libreta, el precio como etiqueta colgante y las preguntas como fichas de archivo.
// Anton (titulares) + Caveat (anotaciones) + Courier Prime (datos).
import { Contador, Foto, Formulario, Reveal, type KitLanding } from './kit'
import { TIPOS_LANDING } from '@/lib/landings/tipos'
import { SeccionesAngulo, type SeccionDiseno, type TemaBloque } from './bloques'

const KRAFT = '#d8bb92', TINTA = '#1b1410', NARANJA = '#e8501c', CREMA = '#fffaf0', AMARILLO = '#fde68a', PAPEL2 = '#f3e6c8'
const TEXTO_ROJO = '#a3340c' // naranja oscurecido para texto pequeño sobre papel (contraste >= 4.5:1)
const GRIS = '#4f3d2e'
const ANTON = { fontFamily: 'var(--font-anton), Anton, Impact, "Arial Black", sans-serif', textTransform: 'uppercase' as const, letterSpacing: '.01em', lineHeight: 1.05, fontWeight: 400 }
const MANO = { fontFamily: 'var(--font-caveat), Caveat, "Segoe Script", cursive' }
const MAQUINA = { fontFamily: 'var(--font-maquina), "Courier Prime", "Courier New", monospace' }
const RUIDO = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .32 0 0 0 0 .2 0 0 0 0 .08 0 0 0 .22 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`
const SOMBRA = (n = 5): React.CSSProperties => ({ border: `2px solid ${TINTA}`, boxShadow: `${n}px ${n}px 0 ${TINTA}` })
const ROT = [-1.2, 0.8, -0.5, 1, -0.8, 0.6]

const Cinta = ({ className = '' }: { className?: string }) => (
  <span aria-hidden className={`absolute h-7 w-20 ${className}`} style={{ background: 'rgba(250,224,120,.82)', boxShadow: '0 1px 2px rgba(40,20,5,.25)' }} />
)

/** Flecha dibujada a mano hacia el botón principal. */
const Flecha = ({ className = '' }: { className?: string }) => (
  <svg aria-hidden viewBox="0 0 120 80" className={className} fill="none" stroke={NARANJA} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 10c22 4 52 14 70 34 8 9 12 17 14 24" /><path d="M78 58l13 12 6-18" />
  </svg>
)

const Titulo = ({ children, claro = false }: { children: React.ReactNode; claro?: boolean }) => (
  <h2 className="relative inline-block pb-3 text-[2rem] sm:text-5xl" style={{ ...ANTON, color: claro ? CREMA : TINTA }}>
    {children}
    <span aria-hidden className="absolute bottom-0 left-0 h-[5px] w-2/3 -rotate-1 rounded" style={{ background: NARANJA }} />
  </h2>
)

/** Contenedor de las secciones de datos del ángulo: una hoja de papel claro con cinta. */
const SecAng: SeccionDiseno = ({ etiqueta, children }) => (
  <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
    <Reveal>
      <div className="relative p-5 pt-9 sm:p-9 sm:pt-11" style={{ background: CREMA, ...SOMBRA(6) }}>
        <Cinta className="-top-3.5 left-8 -rotate-3" /><Cinta className="-top-3.5 right-8 rotate-3" />
        <Titulo>{etiqueta}</Titulo>
        <div className="mt-7">{children}</div>
      </div>
    </Reveal>
  </section>
)

const TEMA: TemaBloque = { tinta: TINTA, fondo: CREMA, suave: PAPEL2, linea: '#1b141066', acento: '#b8420f', gris: GRIS, radius: 0, fuenteTitulo: ANTON.fontFamily, fuenteTexto: MAQUINA.fontFamily }

export default function Kraft({ k }: { k: KitLanding }) {
  const { d } = k, t = d.landing, f = d.ficha
  const beneficios = t.beneficios || [], paraQuien = t.para_quien || [], noEs = t.no_es_para || [], incluye = t.incluye || [], proceso = t.proceso || []
  const cifras = t.cifras || [], testimonios = t.testimonios || [], faq = t.faq || []
  const boton: React.CSSProperties = { background: NARANJA, color: '#fff', fontFamily: ANTON.fontFamily, textTransform: 'uppercase', fontSize: 19, fontWeight: 400, letterSpacing: '.06em', border: `2px solid ${TINTA}`, boxShadow: `4px 4px 0 ${TINTA}` }
  const Boton = ({ className = '' }: { className?: string }) => (
    <button onClick={k.abrir} className={`lnd-kra-btn inline-flex min-h-[56px] items-center justify-center px-8 text-[19px] font-normal text-white ${className}`} style={{ ...ANTON, background: NARANJA, ...SOMBRA(5), fontWeight: 400, letterSpacing: '.06em' }}>{k.cta}</button>
  )
  const specs = f.specs.slice(0, 8)
  const galeria = d.fotos.galeria.slice(0, 6)
  const hayHoja = specs.length > 0 || !!f.precio

  return (
    <div className="lnd-kra overflow-x-clip" style={{ backgroundColor: KRAFT, backgroundImage: `${RUIDO}, radial-gradient(ellipse at 15% 0%, rgba(255,255,255,.32), transparent 55%)`, color: TINTA, ...MAQUINA }}>
      <style>{`.lnd-kra summary::-webkit-details-marker{display:none}.lnd-kra .lnd-kra-btn:active{transform:translate(3px,3px);box-shadow:2px 2px 0 ${TINTA}}@media (prefers-reduced-motion:no-preference){.lnd-kra .lnd-kra-btn{transition:transform .12s}}@media (prefers-reduced-motion:reduce){.lnd-kra *{transition:none!important;animation:none!important}}`}</style>

      <header className="sticky top-0 z-40 border-b-2 backdrop-blur" style={{ background: 'rgba(216,187,146,.94)', borderColor: TINTA }}>
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {d.marca.logo_url ? <img src={d.marca.logo_url} alt={d.marca.nombre} className="h-9 w-auto" /> : <span className="text-2xl" style={ANTON}>{d.marca.nombre}</span>}
          <button onClick={k.abrir} className="lnd-kra-btn inline-flex min-h-[48px] items-center px-5 text-base uppercase text-white" style={{ ...ANTON, background: NARANJA, ...SOMBRA(3), fontWeight: 400, fontSize: 18, letterSpacing: '.06em' }}>{k.ctaSec}</button>
        </div>
      </header>

      {/* Portada: titular + datos a la izquierda, foto pegada con cinta a la derecha */}
      <section ref={k.heroRef} className={`mx-auto grid max-w-6xl items-center gap-12 px-4 pb-14 pt-10 sm:px-6 lg:pt-16 ${d.fotos.hero ? 'lg:grid-cols-[1.1fr_.9fr]' : ''}`}>
        <div>
          <p className="inline-block -rotate-1 px-3 py-1 text-sm font-bold uppercase tracking-widest" style={{ ...MAQUINA, background: TINTA, color: CREMA }}>{TIPOS_LANDING[d.tipo].nombre}{f.categoria ? ` / ${f.categoria}` : ''}</p>
          <h1 className="mt-6 text-[2.7rem] sm:text-6xl lg:text-7xl" style={ANTON}>{t.hero_titulo || d.titulo}</h1>
          {(t.hero_subtitulo || t.promesa) && <p className="mt-5 max-w-xl text-[1.7rem] leading-tight sm:text-[2rem]" style={{ ...MANO, color: TEXTO_ROJO, fontWeight: 600 }}>{t.hero_subtitulo || t.promesa}</p>}
          {f.ubicacion && <p className="mt-5 text-base font-bold" style={MAQUINA}>UBICACIÓN ... {f.ubicacion}</p>}
          <div className="relative mt-14 flex flex-wrap items-center gap-5">
            <Flecha className="pointer-events-none absolute -top-12 left-6 h-12 w-16 rotate-[6deg] sm:-top-14 sm:left-10 sm:h-14 sm:w-20" />
            <Boton />
            <a {...k.wa()} className="inline-flex min-h-[48px] items-center text-lg font-bold underline decoration-2 underline-offset-4" style={MAQUINA}>o por WhatsApp</a>
          </div>
        </div>
        {d.fotos.hero && (
          <div className="relative mx-auto w-full max-w-md">
            <div className="relative rotate-2 p-3.5 pb-4" style={{ background: CREMA, boxShadow: '0 25px 50px -15px rgba(40,20,5,.6)' }}>
              <Cinta className="-left-5 -top-3 -rotate-[38deg]" /><Cinta className="-right-5 -top-3 rotate-[38deg]" />
              <Foto src={d.fotos.hero} alta className="aspect-[4/5] w-full object-cover" />
            </div>
          </div>
        )}
      </section>

      {/* Urgencia real: tira de cinta */}
      {t.urgencia?.hasta && (
        <section className="mx-auto max-w-4xl px-4 pb-6 sm:px-6">
          <div className="-rotate-1 px-5 py-4 text-center text-base font-bold sm:text-lg" style={{ background: TINTA, color: CREMA, ...MAQUINA }}>
            {t.urgencia.texto}{' '}
            <Contador hasta={t.urgencia.hasta} render={(c) => <span style={{ color: AMARILLO }}>{c.d}d · {String(c.h).padStart(2, '0')}h · {String(c.m).padStart(2, '0')}m · {String(c.s).padStart(2, '0')}s</span>} />
          </div>
        </section>
      )}

      {/* Hoja de datos a máquina + etiqueta de precio colgante */}
      {hayHoja && (
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-10 sm:px-6 md:grid-cols-[1.2fr_.8fr]">
          {specs.length > 0 && (
            <Reveal>
              <div className="relative rotate-[-0.8deg] p-6 sm:p-8" style={{ background: CREMA, ...SOMBRA(6) }}>
                <Cinta className="-top-3.5 left-1/2 -translate-x-1/2 rotate-2" />
                <p className="text-sm font-bold uppercase tracking-[.2em]" style={{ color: GRIS }}>Hoja de datos</p>
                <dl className="mt-4 grid gap-2.5 text-base sm:text-lg">
                  {specs.map((s) => (
                    <div key={s.etiqueta} className="flex items-end gap-2">
                      <dt className="shrink-0 font-bold uppercase">{s.etiqueta}</dt>
                      <span aria-hidden className="mb-1.5 min-w-4 flex-1 border-b-2 border-dotted" style={{ borderColor: '#1b141088' }} />
                      <dd className="text-right">{s.valor}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </Reveal>
          )}
          {f.precio && (
            <Reveal delay={100}>
              <div className="relative mx-auto w-full max-w-xs rotate-[4deg]">
                <span aria-hidden className="absolute left-1/2 top-0 h-10 w-[3px] -translate-x-1/2 -translate-y-9 rounded" style={{ background: TINTA }} />
                <div className="relative px-6 pb-9 pt-12 text-center" style={{ background: CREMA, ...SOMBRA(6), clipPath: 'polygon(14% 0, 86% 0, 100% 12%, 100% 100%, 0 100%, 0 12%)' }}>
                  <span aria-hidden className="absolute left-1/2 top-4 h-5 w-5 -translate-x-1/2 rounded-full" style={{ background: KRAFT, border: `2px solid ${TINTA}` }} />
                  <p className="text-sm font-bold uppercase tracking-[.2em]" style={{ color: GRIS }}>Precio</p>
                  <p className="mt-2 text-[2.6rem] leading-none sm:text-5xl" style={{ ...ANTON, color: TEXTO_ROJO }}>{f.precio.etiqueta}</p>
                </div>
              </div>
            </Reveal>
          )}
        </section>
      )}

      {/* Resumen como memo a máquina */}
      {f.descripcion && (
        <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
          <Reveal><p className="whitespace-pre-line text-lg leading-[1.75] sm:text-xl" style={MAQUINA}>{f.descripcion}</p></Reveal>
        </section>
      )}

      {/* Beneficios: notas adhesivas */}
      {beneficios.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <Reveal><Titulo>Lo que ganas</Titulo></Reveal>
          <div className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {beneficios.map((b, i) => (
              <Reveal key={i} delay={Math.min(i, 5) * 60}>
                <div className="relative h-full p-6 pt-8 shadow-lg" style={{ background: i % 3 === 1 ? CREMA : AMARILLO, transform: `rotate(${ROT[i % 6]}deg)`, borderBottom: '3px solid rgba(27,20,16,.25)' }}>
                  <span aria-hidden className="absolute -top-3 left-1/2 h-6 w-16 -translate-x-1/2" style={{ background: 'rgba(255,255,255,.45)' }} />
                  <h3 className="text-xl" style={ANTON}>{b.titulo}</h3>
                  <p className="mt-2 text-[1.45rem] leading-[1.15]" style={{ ...MANO, fontWeight: 600 }}>{b.texto}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      <SeccionesAngulo k={k} tema={TEMA} Seccion={SecAng} />

      {/* Cifras: sellos */}
      {cifras.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
            {cifras.map((c, i) => (
              <Reveal key={i} delay={i * 50}>
                <div className="px-4 py-5 text-center" style={{ background: i % 2 ? CREMA : AMARILLO, ...SOMBRA(4), transform: `rotate(${ROT[(i + 2) % 6]}deg)` }}>
                  <p className="text-4xl sm:text-5xl" style={{ ...ANTON, color: TEXTO_ROJO }}>{c.valor}</p>
                  <p className="mt-1 text-sm font-bold uppercase tracking-wider">{c.etiqueta}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Galería: fotos pegadas con cinta */}
      {galeria.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <Reveal><Titulo>Así se ve</Titulo></Reveal>
          <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {galeria.map((u, i) => (
              <Reveal key={u + i} delay={Math.min(i, 5) * 50}>
                <div className="relative p-2.5" style={{ background: CREMA, boxShadow: '0 14px 30px -12px rgba(40,20,5,.55)', transform: `rotate(${ROT[(i + 1) % 6] * 1.4}deg)` }}>
                  <Cinta className="-top-3 left-1/2 h-6 w-16 -translate-x-1/2 -rotate-2" />
                  <Foto src={u} className="aspect-[4/3] w-full object-cover" />
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Para quién: dos papeles + lo que incluye */}
      {(paraQuien.length > 0 || noEs.length > 0 || incluye.length > 0) && (
        <section className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-3">
          {paraQuien.length > 0 && (
            <Reveal><div className="relative h-full rotate-[-1deg] p-7" style={{ background: CREMA, ...SOMBRA(5) }}><Cinta className="-top-3.5 left-6 -rotate-3" /><p className="text-2xl" style={ANTON}>Es para ti si…</p><ul className="mt-4 grid gap-2 text-[1.5rem] leading-tight" style={{ ...MANO, fontWeight: 600 }}>{paraQuien.map((x, i) => <li key={i}>✓ {x}</li>)}</ul></div></Reveal>
          )}
          {noEs.length > 0 && (
            <Reveal delay={80}><div className="relative h-full rotate-[1deg] p-7" style={{ background: AMARILLO, ...SOMBRA(5) }}><Cinta className="-top-3.5 right-6 rotate-3" /><p className="text-2xl" style={ANTON}>No es para ti si…</p><ul className="mt-4 grid gap-2 text-[1.5rem] leading-tight" style={{ ...MANO, fontWeight: 600 }}>{noEs.map((x, i) => <li key={i}>✗ {x}</li>)}</ul></div></Reveal>
          )}
          {incluye.length > 0 && (
            <Reveal delay={160}><div className="relative h-full rotate-[-0.6deg] p-7" style={{ background: PAPEL2, ...SOMBRA(5) }}><Cinta className="-top-3.5 left-1/2 -translate-x-1/2 rotate-2" /><p className="text-2xl" style={ANTON}>Incluye</p><ul className="mt-4 grid gap-2 text-base font-bold" style={MAQUINA}>{incluye.map((x, i) => <li key={i}>[x] {x}</li>)}</ul></div></Reveal>
          )}
        </section>
      )}

      {/* Proceso: hoja rayada de libreta */}
      {proceso.length > 0 && (
        <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
          <Reveal><Titulo>Cómo trabajamos</Titulo></Reveal>
          <div className="relative mt-10 py-6 pl-12 pr-4 sm:pl-20 sm:pr-8" style={{ background: `repeating-linear-gradient(${CREMA} 0 35px, #a9c4e8 35px 36px)`, ...SOMBRA(6) }}>
            <span aria-hidden className="absolute bottom-0 left-9 top-0 w-[2px] sm:left-14" style={{ background: '#d85b5b' }} />
            {proceso.map((p, i) => (
              <div key={i} className="leading-[36px]">
                <p className="text-lg font-bold" style={MAQUINA}>{String(i + 1).padStart(2, '0')}. {p.titulo}</p>
                <p className="text-[1.45rem] leading-[36px]" style={{ ...MANO, fontWeight: 600 }}>{p.texto}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Testimonios */}
      {testimonios.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <Reveal><Titulo>Lo que dicen</Titulo></Reveal>
          <div className="mt-10 grid gap-7 md:grid-cols-2">
            {testimonios.map((x, i) => (
              <Reveal key={i} delay={i * 60}>
                <figure className="relative h-full p-6 pt-8" style={{ background: CREMA, ...SOMBRA(5), transform: `rotate(${ROT[(i + 3) % 6]}deg)` }}>
                  <Cinta className="-top-3.5 left-8 -rotate-3" />
                  <blockquote className="text-[1.6rem] leading-tight" style={{ ...MANO, fontWeight: 600 }}>«{x.texto}»</blockquote>
                  <figcaption className="mt-3 text-sm font-bold uppercase tracking-wider">{x.nombre}{x.cargo ? ` — ${x.cargo}` : ''}</figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Preguntas: fichas de archivo */}
      {faq.length > 0 && (
        <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
          <Reveal><Titulo>Preguntas</Titulo></Reveal>
          <div className="mt-10 grid gap-5">
            {faq.map((q, i) => (
              <details key={i} className="group" style={{ background: CREMA, ...SOMBRA(4), backgroundImage: 'linear-gradient(transparent 0, transparent 100%)' }}>
                <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 text-base font-bold sm:text-lg" style={MAQUINA}>
                  <span>{q.q}</span><span aria-hidden className="shrink-0 text-3xl leading-none transition group-open:rotate-45" style={{ color: TEXTO_ROJO }}>+</span>
                </summary>
                <p className="border-t-2 px-5 pb-5 pt-4 text-[1.5rem] leading-tight" style={{ ...MANO, fontWeight: 600, borderColor: '#d85b5b' }}>{q.a}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {/* Cierre: titular, garantía y formulario en una hoja */}
      <section className="px-4 pb-16 pt-10 sm:px-6">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_1fr] lg:items-start">
          <div>
            <h2 className="text-[2.4rem] sm:text-6xl" style={ANTON}>{t.cta_texto || 'Hablemos de tu proyecto'}</h2>
            {t.garantia && <p className="mt-5 max-w-lg text-[1.7rem] leading-tight" style={{ ...MANO, color: TEXTO_ROJO, fontWeight: 600 }}>{t.garantia}</p>}
            {d.fotos.cierre && (
              <div className="relative mt-9 hidden max-w-sm -rotate-2 p-3 lg:block" style={{ background: CREMA, boxShadow: '0 20px 40px -15px rgba(40,20,5,.55)' }}>
                <Cinta className="-left-4 -top-3 -rotate-[38deg]" /><Cinta className="-right-4 -top-3 rotate-[38deg]" />
                <Foto src={d.fotos.cierre} className="aspect-[4/3] w-full object-cover" />
              </div>
            )}
            <a {...k.wa()} className="mt-8 inline-flex min-h-[48px] items-center text-lg font-bold underline decoration-2 underline-offset-4" style={MAQUINA}>Prefiero escribir por WhatsApp</a>
          </div>
          <div className="relative p-6 pt-9 sm:p-8 sm:pt-10" style={{ background: CREMA, ...SOMBRA(8) }}>
            <Cinta className="-top-3.5 left-1/2 -translate-x-1/2 rotate-1" />
            <Formulario k={k} tinta={TINTA} fondoCampo="#fff" borde={TINTA} boton={boton} radio={0} etiquetas />
          </div>
        </div>
        <p className="mx-auto mt-12 max-w-6xl text-center text-sm font-bold" style={{ color: GRIS }}>{d.marca.nombre}</p>
      </section>
    </div>
  )
}
