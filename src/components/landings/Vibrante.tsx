'use client'

// Diseño «Vibrante»: pop de redes sociales (neo-brutalismo alegre). Bordes negros gruesos con sombra dura, collage de polaroids,
// cinta amarilla que corre, stickers para los datos clave, preguntas como chat de WhatsApp, pasos numerados y el precio como entrada
// con borde punteado. Bricolage Grotesque. Ninguna letra va sobre una foto: los pies de las polaroids van debajo.
import { ArrowRight } from 'lucide-react'
import { Contador, Foto, Formulario, Reveal, type KitLanding } from './kit'
import { TIPOS_LANDING } from '@/lib/landings/tipos'
import { SeccionesAngulo, type SeccionDiseno, type TemaBloque } from './bloques'

const CREMA = '#fff4e6', CORAL = '#ff5a36', AMARILLO = '#ffd23f', TINTA = '#1d1135', GRIS = '#4f4467', VERDE_CHAT = '#d9fdd3', LILA = '#c9b8ff', MENTA = '#a8f0d1', DURAZNO = '#ffcdb8'
const BRIC = 'var(--font-bricolage), "Bricolage Grotesque", system-ui, sans-serif'
const DURO = (n = 5, c = TINTA): React.CSSProperties => ({ border: `3px solid ${TINTA}`, boxShadow: `${n}px ${n}px 0 ${c}` })
const PASTELES = [AMARILLO, DURAZNO, LILA, MENTA, '#ffe08a', '#bde0fe']
const TEMA: TemaBloque = { tinta: TINTA, fondo: '#fff', suave: '#fff8ef', linea: TINTA, acento: '#d63d1a', gris: GRIS, radius: 16, fuenteTitulo: BRIC, fuenteTexto: BRIC }

const SecAng: SeccionDiseno = ({ etiqueta, children }) => (
  <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
    <Reveal>
      <div className="relative bg-white p-5 pt-9 sm:p-8 sm:pt-11" style={{ ...DURO(7), borderRadius: 24 }}>
        <span className="absolute -top-4 left-5 -rotate-2 rounded-full px-4 py-1.5 text-sm font-extrabold sm:left-8" style={{ background: AMARILLO, ...DURO(3) }}>{etiqueta}</span>
        {children}
      </div>
    </Reveal>
  </section>
)

export default function Vibrante({ k }: { k: KitLanding }) {
  const { d } = k, t = d.landing, f = d.ficha
  const beneficios = t.beneficios || [], paraQuien = t.para_quien || [], noEs = t.no_es_para || [], incluye = t.incluye || [], proceso = t.proceso || []
  const faq = t.faq || [], testimonios = t.testimonios || [], cifras = t.cifras || [], galeria = d.fotos.galeria
  const polaroidB = galeria[0] || ''
  const resto = galeria.slice(1, 7)
  const cinta = [...f.specs.slice(0, 4).map((s) => `${s.valor} ${s.etiqueta}`), ...incluye.slice(0, 5)].filter(Boolean)
  const titulo = t.hero_titulo || d.titulo
  const boton: React.CSSProperties = { background: CORAL, color: TINTA }

  const Boton = ({ texto = k.cta, claro = false }: { texto?: string; claro?: boolean }) => (
    <button onClick={k.abrir} className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl px-7 text-lg font-extrabold transition hover:-translate-y-0.5 active:translate-x-[3px] active:translate-y-[3px]" style={{ ...boton, background: claro ? AMARILLO : CORAL, ...DURO(5) }}>
      {texto} <ArrowRight size={22} strokeWidth={3} aria-hidden />
    </button>
  )
  const H2 = ({ children }: { children: React.ReactNode }) => <h2 className="text-3xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">{children}</h2>
  const Bloque = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => <section className={`mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 ${className}`}>{children}</section>
  const Polaroid = ({ src, pie, rot, sombra = TINTA, alta = false, className = '' }: { src: string; pie?: string | null; rot: number; sombra?: string; alta?: boolean; className?: string }) => (
    <figure className={`lnd-vib-pol bg-white p-2.5 ${pie ? 'pb-3' : 'pb-2.5'} ${className}`} style={{ ...DURO(6, sombra), ['--r' as string]: `${rot}deg` }}>
      <Foto src={src} alta={alta} className="aspect-[4/5] w-full object-cover" />
      {pie && <figcaption className="mt-2 text-center text-sm font-extrabold leading-tight">{pie}</figcaption>}
    </figure>
  )

  return (
    <div className="lnd-vib" style={{ fontFamily: BRIC, background: CREMA, color: TINTA, overflowX: 'clip' }}>
      <style>{`
        .lnd-vib-pol{transform:rotate(var(--r,0deg));transition:transform .25s}
        .lnd-vib-pol:hover{transform:rotate(0deg) scale(1.02)}
        @keyframes lnd-vib-cinta{from{transform:translateX(0)}to{transform:translateX(-50%)}}
        .lnd-vib-cinta{animation:lnd-vib-cinta 30s linear infinite;width:max-content}
        @media (prefers-reduced-motion:reduce){.lnd-vib-cinta{animation:none}.lnd-vib-pol,.lnd-vib-pol:hover{transition:none}}
        .lnd-vib summary::-webkit-details-marker{display:none}
      `}</style>

      <header className="sticky top-0 z-40 border-b-[3px] backdrop-blur" style={{ background: 'rgba(255,244,230,.94)', borderColor: TINTA }}>
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {d.marca.logo_url ? <img src={d.marca.logo_url} alt={d.marca.nombre} className="h-9 w-auto" /> : <span className="text-xl font-extrabold">{d.marca.nombre}</span>}
          <button onClick={k.abrir} className="-rotate-2 inline-flex min-h-[44px] items-center rounded-full px-5 text-sm font-extrabold" style={{ background: AMARILLO, ...DURO(3) }}>{k.ctaSec}</button>
        </div>
      </header>

      {/* Hero: título con marcador + collage de polaroids */}
      <section ref={k.heroRef} className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-14 pt-10 sm:px-6 lg:grid-cols-[1.1fr_.9fr] lg:pt-16">
        <div>
          <div className="flex flex-wrap gap-2">
            <span className="-rotate-2 rounded-full px-4 py-1.5 text-sm font-extrabold" style={{ background: LILA, ...DURO(3) }}>{TIPOS_LANDING[d.tipo].nombre}</span>
            {f.categoria && <span className="rotate-1 rounded-full bg-white px-4 py-1.5 text-sm font-extrabold" style={DURO(3)}>{f.categoria}</span>}
            {f.ubicacion && <span className="-rotate-1 rounded-full px-4 py-1.5 text-sm font-extrabold" style={{ background: MENTA, ...DURO(3) }}>{f.ubicacion}</span>}
          </div>
          <h1 className="mt-6 text-[2.6rem] font-extrabold leading-[1] tracking-tight sm:text-6xl lg:text-[4.4rem]">
            <span className="px-1 [box-decoration-break:clone]" style={{ background: `linear-gradient(transparent 58%, ${AMARILLO} 58%, ${AMARILLO} 92%, transparent 92%)` }}>{titulo}</span>
          </h1>
          {(t.hero_subtitulo || t.promesa) && <p className="mt-6 max-w-xl text-xl font-medium leading-snug">{t.hero_subtitulo || t.promesa}</p>}
          <div className="mt-8 flex flex-wrap items-center gap-5">
            <Boton />
            {f.precio && <div className="leading-tight"><p className="text-3xl font-extrabold">{f.precio.etiqueta}</p></div>}
          </div>
        </div>

        {d.fotos.hero && (
          <div className="relative mx-auto h-[430px] w-full max-w-[440px] sm:h-[520px]">
            <Polaroid src={d.fotos.hero} alta pie={f.categoria || null} rot={-3} sombra={CORAL} className="absolute left-[3%] top-0 w-[70%]" />
            {polaroidB && <Polaroid src={polaroidB} pie={f.ubicacion} rot={4} sombra={AMARILLO} className="absolute bottom-0 right-0 w-[46%]" />}
          </div>
        )}
      </section>

      {/* Cinta que corre */}
      {cinta.length > 0 && (
        <div className="overflow-hidden border-y-[3px] py-3" style={{ background: AMARILLO, borderColor: TINTA }}>
          <div className="lnd-vib-cinta flex whitespace-nowrap text-lg font-extrabold uppercase tracking-wide">
            {[0, 1].map((n) => (
              <div key={n} className="flex shrink-0 items-center" aria-hidden={n === 1 ? true : undefined}>
                {cinta.map((c, i) => <span key={i} className="flex items-center">{c}<span className="mx-5 inline-block h-3 w-3 rotate-45" style={{ background: TINTA }} /></span>)}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Datos clave como stickers */}
      {f.specs.length > 0 && (
        <Bloque className="!pb-4">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {f.specs.slice(0, 4).map((s, i) => (
              <Reveal key={s.etiqueta} delay={i * 50}>
                <div className="p-4 text-center" style={{ background: PASTELES[i % PASTELES.length], borderRadius: 20, transform: `rotate(${[-2, 1.5, -1, 2][i % 4]}deg)`, ...DURO(5) }}>
                  <p className="text-2xl font-extrabold leading-tight sm:text-3xl">{s.valor}</p>
                  <p className="mt-1 text-xs font-bold uppercase tracking-wide">{s.etiqueta}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Bloque>
      )}

      {f.descripcion && <Bloque><Reveal><p className="max-w-3xl text-xl font-medium leading-relaxed sm:text-2xl">{f.descripcion}</p></Reveal></Bloque>}

      {/* Beneficios en tarjetas-sticker */}
      {beneficios.length > 0 && (
        <Bloque>
          <Reveal><H2>Lo que te llevas</H2></Reveal>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {beneficios.map((b, i) => (
              <Reveal key={i} delay={i * 50}>
                <div className="h-full p-5" style={{ background: i % 2 ? '#fff' : PASTELES[i % PASTELES.length], borderRadius: 22, ...DURO(6) }}>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full text-lg font-extrabold text-white" style={{ background: TINTA }}>{i + 1}</span>
                  <h3 className="mt-3 text-xl font-extrabold leading-tight">{b.titulo}</h3>
                  <p className="mt-2 text-base font-medium leading-relaxed">{b.texto}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Bloque>
      )}

      <SeccionesAngulo k={k} tema={TEMA} Seccion={SecAng} />

      {/* Cifras */}
      {cifras.length > 0 && (
        <Bloque>
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
            {cifras.map((c, i) => (
              <Reveal key={i} delay={i * 50}>
                <div className="h-full p-5" style={{ background: i % 2 ? AMARILLO : '#fff', borderRadius: 22, transform: `rotate(${i % 2 ? 1.5 : -1.5}deg)`, ...DURO(5) }}>
                  <p className="text-4xl font-extrabold tracking-tight sm:text-5xl">{c.valor}</p>
                  <p className="mt-1 text-sm font-bold uppercase tracking-wide">{c.etiqueta}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Bloque>
      )}

      {/* Más fotos: polaroids */}
      {resto.length > 0 && (
        <Bloque>
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
            {resto.map((u, i) => <Polaroid key={u + i} src={u} rot={[-2.5, 2, -1.5, 3, -2, 1.5][i % 6]} sombra={i % 2 ? AMARILLO : CORAL} />)}
          </div>
        </Bloque>
      )}

      {/* Para quién / no es / incluye */}
      {(paraQuien.length > 0 || noEs.length > 0 || incluye.length > 0) && (
        <Bloque>
          <Reveal><H2>¿Es para ti?</H2></Reveal>
          <div className="mt-8 grid gap-5 lg:grid-cols-3">
            {paraQuien.length > 0 && <div className="p-6" style={{ background: MENTA, borderRadius: 22, ...DURO(6) }}><h3 className="text-xl font-extrabold">Es para ti si…</h3><ul className="mt-3 grid gap-2.5">{paraQuien.map((x, i) => <li key={i} className="flex gap-3 text-base font-medium leading-snug"><b aria-hidden>+</b>{x}</li>)}</ul></div>}
            {noEs.length > 0 && <div className="bg-white p-6" style={{ borderRadius: 22, ...DURO(6) }}><h3 className="text-xl font-extrabold">No es para ti si…</h3><ul className="mt-3 grid gap-2.5">{noEs.map((x, i) => <li key={i} className="flex gap-3 text-base font-medium leading-snug"><b aria-hidden>−</b>{x}</li>)}</ul></div>}
            {incluye.length > 0 && <div className="p-6" style={{ background: AMARILLO, borderRadius: 22, ...DURO(6) }}><h3 className="text-xl font-extrabold">Incluye</h3><ul className="mt-3 grid gap-2.5">{incluye.map((x, i) => <li key={i} className="flex gap-3 text-base font-medium leading-snug"><b aria-hidden>→</b>{x}</li>)}</ul></div>}
          </div>
        </Bloque>
      )}

      {/* Proceso: stickers numerados */}
      {proceso.length > 0 && (
        <Bloque>
          <Reveal><H2>Así de fácil</H2></Reveal>
          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {proceso.map((p, i) => (
              <Reveal key={i} delay={i * 50}>
                <div className="relative h-full bg-white p-5 pt-9" style={{ borderRadius: 22, ...DURO(6) }}>
                  <span className="absolute -top-6 left-4 inline-flex h-14 w-14 items-center justify-center rounded-full text-2xl font-extrabold" style={{ background: i % 2 ? AMARILLO : CORAL, color: TINTA, transform: `rotate(${i % 2 ? 6 : -6}deg)`, ...DURO(3) }}>{i + 1}</span>
                  <h3 className="text-xl font-extrabold leading-tight">{p.titulo}</h3>
                  <p className="mt-2 text-base font-medium leading-relaxed">{p.texto}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Bloque>
      )}

      {/* Testimonios */}
      {testimonios.length > 0 && (
        <Bloque>
          <Reveal><H2>Lo que dicen</H2></Reveal>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {testimonios.map((x, i) => (
              <Reveal key={i} delay={i * 50}>
                <figure className="h-full p-5" style={{ background: PASTELES[(i + 2) % PASTELES.length], borderRadius: 22, ...DURO(6) }}>
                  <blockquote className="text-lg font-semibold leading-snug">«{x.texto}»</blockquote>
                  <figcaption className="mt-3 text-sm font-extrabold">{x.nombre}{x.cargo ? `, ${x.cargo}` : ''}</figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </Bloque>
      )}

      {/* Preguntas como chat de WhatsApp */}
      {faq.length > 0 && (
        <Bloque>
          <Reveal><H2>Lo que más nos preguntan</H2></Reveal>
          <div className="mx-auto mt-8 max-w-3xl p-4 sm:p-6" style={{ background: '#efe7dc', borderRadius: 24, ...DURO(7) }}>
            <div className="grid gap-5">
              {faq.map((q, i) => (
                <Reveal key={i} delay={i * 40}>
                  <div className="grid gap-2">
                    <p className="max-w-[88%] justify-self-start rounded-2xl rounded-bl-sm bg-white px-4 py-3 text-base font-bold leading-snug" style={{ border: `2px solid ${TINTA}` }}>{q.q}</p>
                    <p className="max-w-[92%] justify-self-end rounded-2xl rounded-br-sm px-4 py-3 text-base font-medium leading-relaxed" style={{ background: VERDE_CHAT, border: `2px solid ${TINTA}` }}>{q.a}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </Bloque>
      )}

      {/* Entrada: precio y cierre */}
      <Bloque>
        <div className="grid items-start gap-8 lg:grid-cols-2">
          <Reveal>
            <div className="flex flex-col gap-6">
              <div className="relative p-3" style={{ background: AMARILLO, borderRadius: 24, ...DURO(8) }}>
                <div className="p-6 sm:p-8" style={{ border: `3px dashed ${TINTA}`, borderRadius: 16 }}>
                  <p className="text-sm font-extrabold uppercase tracking-widest">Tu entrada</p>
                  <h2 className="mt-2 text-3xl font-extrabold leading-tight sm:text-4xl">{t.cta_texto || titulo}</h2>
                  {f.precio && <p className="mt-4 text-5xl font-extrabold tracking-tight sm:text-6xl">{f.precio.etiqueta}</p>}
                  {t.urgencia?.hasta && (
                    <div className="mt-5">
                      {t.urgencia.texto && <p className="text-base font-bold">{t.urgencia.texto}</p>}
                      <Contador hasta={t.urgencia.hasta} render={(c) => (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {([[c.d, 'días'], [c.h, 'horas'], [c.m, 'min'], [c.s, 'seg']] as [number, string][]).map(([v, e]) => <div key={e} className="min-w-[64px] rounded-xl bg-white px-3 py-2 text-center" style={DURO(3)}><div className="text-2xl font-extrabold tabular-nums">{String(v).padStart(2, '0')}</div><div className="text-[11px] font-bold uppercase">{e}</div></div>)}
                        </div>
                      )} />
                    </div>
                  )}
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Boton claro={false} />
                    <a {...k.wa()} className="inline-flex min-h-[56px] items-center justify-center rounded-2xl bg-white px-6 text-lg font-extrabold" style={DURO(5)}>WhatsApp</a>
                  </div>
                </div>
              </div>
              {t.garantia && <p className="rotate-[-1deg] bg-white p-4 text-base font-bold leading-snug" style={{ borderRadius: 18, ...DURO(4) }}>{t.garantia}</p>}
              {d.fotos.cierre && <Polaroid src={d.fotos.cierre} rot={-2} sombra={CORAL} className="hidden w-[62%] lg:block" />}
            </div>
          </Reveal>

          <Reveal delay={80}>
            <div className="bg-white p-5 sm:p-8" style={{ borderRadius: 24, ...DURO(8, CORAL) }}>
              <h2 className="mb-5 text-2xl font-extrabold leading-tight sm:text-3xl">{t.cta_texto || k.cta}</h2>
              <Formulario k={k} tinta={TINTA} fondoCampo={CREMA} borde={TINTA} boton={{ background: CORAL, color: TINTA, fontWeight: 800, fontSize: 18, border: `3px solid ${TINTA}`, boxShadow: `4px 4px 0 ${TINTA}` }} radio={14} etiquetas />
            </div>
          </Reveal>
        </div>
      </Bloque>

      <footer className="border-t-[3px] px-4 py-8 text-center text-sm font-bold" style={{ borderColor: TINTA, background: AMARILLO }}>{d.marca.nombre}</footer>
    </div>
  )
}
