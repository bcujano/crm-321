'use client'

// Diseño «Corporativo»: propuesta ejecutiva / memoria de proyecto para un comité. Navegación con anclas, ficha técnica en tarjeta,
// foto en banda panorámica, proceso en tabla, tarjetas comparables, preguntas a dos columnas y pie institucional. IBM Plex Sans, azul y gris azulado.
import { useState } from 'react'
import { Contador, Foto, Formulario, Reveal, type KitLanding } from './kit'
import { TIPOS_LANDING } from '@/lib/landings/tipos'
import { SeccionesAngulo, type SeccionDiseno, type TemaBloque } from './bloques'

const MARINO = '#0b1b3a', AZUL = '#1d4ed8', GRIS = '#4b5a75', FONDO = '#f4f6fa', LINEA = '#d5dce8'
const SANS = 'var(--font-plex), system-ui, sans-serif'

const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const TEMA: TemaBloque = { tinta: MARINO, fondo: '#fff', suave: FONDO, linea: LINEA, acento: AZUL, gris: GRIS, radius: 6, fuenteTitulo: SANS, fuenteTexto: SANS }

/** Contenedor de sección: encabezado numerado con filete azul y ancla propia. */
const SecAng: SeccionDiseno = ({ etiqueta, children }) => (
  <section id={slug(etiqueta)} className="lnd-corp-sec py-12 sm:py-16" style={{ scrollMarginTop: 72 }}>
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="mb-7 flex items-end gap-4 border-b pb-4" style={{ borderColor: LINEA }}>
        <span className="lnd-corp-num text-sm font-semibold" style={{ color: AZUL }} />
        <h2 className="text-2xl font-semibold leading-tight tracking-[-0.01em] sm:text-3xl" style={{ color: MARINO }}>{etiqueta}</h2>
      </div>
      {children}
    </div>
  </section>
)

const Etiqueta = ({ children }: { children: React.ReactNode }) => <p className="text-[11px] font-semibold uppercase tracking-[.16em]" style={{ color: GRIS }}>{children}</p>
const Cab = ({ id, children }: { id: string; children: React.ReactNode }) => (
  <div id={id} className="mb-7 flex items-end gap-4 border-b pb-4" style={{ borderColor: LINEA }}>
    <span className="lnd-corp-num text-sm font-semibold" style={{ color: AZUL }} />
    <h2 className="text-2xl font-semibold leading-tight tracking-[-0.01em] sm:text-3xl" style={{ color: MARINO }}>{children}</h2>
  </div>
)
const Sec = ({ id, fondo = '#fff', children }: { id?: string; fondo?: string; children: React.ReactNode }) => (
  <section id={id} className="lnd-corp-sec py-12 sm:py-16" style={{ background: fondo, scrollMarginTop: 72 }}><div className="mx-auto max-w-6xl px-4 sm:px-6">{children}</div></section>
)


export default function Corporativo({ k }: { k: KitLanding }) {
  const { d } = k, t = d.landing, f = d.ficha
  const [menu, setMenu] = useState(false)
  const beneficios = t.beneficios || [], paraQuien = t.para_quien || [], noEs = t.no_es_para || [], incluye = t.incluye || [], proceso = t.proceso || []
  const faq = t.faq || [], cifras = t.cifras || [], testimonios = t.testimonios || [], specs = f.specs.slice(0, 6)
  const boton = { background: k.acento, color: '#fff' }
  const titulo = t.hero_titulo || d.titulo
  const sub = t.hero_subtitulo || t.promesa
  const alcance = paraQuien.length > 0 || noEs.length > 0 || incluye.length > 0

  const enlaces: { id: string; texto: string }[] = [
    { id: 'proyecto', texto: 'Proyecto' },
    ...(specs.length > 0 ? [{ id: 'ficha', texto: 'Datos' }] : []),
    ...(proceso.length > 0 ? [{ id: 'proceso', texto: 'Proceso' }] : []),
    ...(faq.length > 0 ? [{ id: 'preguntas', texto: 'Preguntas' }] : []),
    { id: 'contacto', texto: 'Contacto' },
  ]
  return (
    <div className="lnd-corp" style={{ fontFamily: SANS, background: '#fff', color: MARINO }}>
      <style>{`
        .lnd-corp main{counter-reset:corp}
        .lnd-corp .lnd-corp-sec{counter-increment:corp}
        .lnd-corp .lnd-corp-num::before{content:counter(corp,decimal-leading-zero)}
        .lnd-corp h1,.lnd-corp h2,.lnd-corp h3,.lnd-corp h4{font-family:inherit}
        .lnd-corp a:focus-visible,.lnd-corp button:focus-visible,.lnd-corp summary:focus-visible{outline:3px solid ${AZUL};outline-offset:2px}
        .lnd-corp details>summary::-webkit-details-marker{display:none}
        @media (prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}.lnd-corp .lnd-corp-card{transition:box-shadow .2s,transform .2s}.lnd-corp .lnd-corp-card:hover{box-shadow:0 8px 24px -12px rgba(11,27,58,.25);transform:translateY(-2px)}}
        .lnd-corp table{border-collapse:collapse}
      `}</style>

      {/* Barra de navegación */}
      <header className="sticky top-0 z-40 border-b bg-white/95 backdrop-blur" style={{ borderColor: LINEA }}>
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <a href="#proyecto" className="flex min-h-[44px] items-center" aria-label={d.marca.nombre}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {d.marca.logo_url ? <img src={d.marca.logo_url} alt={d.marca.nombre} className="h-8 w-auto" /> : <span className="text-base font-semibold tracking-[-0.01em]">{d.marca.nombre}</span>}
          </a>
          <nav aria-label="Secciones" className="hidden items-center gap-1 md:flex">
            {enlaces.map((e) => <a key={e.id} href={`#${e.id}`} className="inline-flex min-h-[44px] items-center px-3 text-sm font-medium hover:underline" style={{ color: GRIS }}>{e.texto}</a>)}
          </nav>
          <div className="flex items-center gap-2">
            <button onClick={k.abrir} className="hidden min-h-[44px] items-center justify-center px-5 text-sm font-semibold transition hover:opacity-90 sm:inline-flex" style={{ ...boton, borderRadius: 6 }}>{k.ctaSec}</button>
            <button onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Menú de secciones" className="inline-flex h-12 w-12 items-center justify-center border md:hidden" style={{ borderColor: LINEA, borderRadius: 6, color: MARINO }}>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>{menu ? <path d="M4 4l12 12M16 4L4 16" /> : <path d="M3 6h14M3 10h14M3 14h14" />}</svg>
            </button>
          </div>
        </div>
        {menu && (
          <div className="border-t bg-white md:hidden" style={{ borderColor: LINEA }}>
            <div className="mx-auto grid max-w-6xl px-4 py-2">
              {enlaces.map((e) => <a key={e.id} href={`#${e.id}`} onClick={() => setMenu(false)} className="flex min-h-[48px] items-center border-b text-base font-medium last:border-0" style={{ borderColor: LINEA }}>{e.texto}</a>)}
              <button onClick={() => { setMenu(false); k.abrir() }} className="my-3 inline-flex min-h-[48px] items-center justify-center text-base font-semibold" style={{ ...boton, borderRadius: 6 }}>{k.cta}</button>
            </div>
          </div>
        )}
      </header>

      {/* Urgencia real, si existe */}
      {t.urgencia?.hasta && new Date(t.urgencia.hasta).getTime() > Date.now() && (
        <div style={{ background: MARINO, color: '#fff' }}>
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2.5 text-sm sm:px-6">
            <span className="font-medium">{t.urgencia.texto}</span>
            <Contador hasta={t.urgencia.hasta} render={(c) => <span className="font-semibold tabular-nums">{c.d} d · {String(c.h).padStart(2, '0')} h · {String(c.m).padStart(2, '0')} min</span>} />
          </div>
        </div>
      )}

      <main>
        {/* Portada: titular + ficha técnica */}
        <section ref={k.heroRef} id="proyecto" className="pb-10 pt-10 sm:pt-14" style={{ background: FONDO, scrollMarginTop: 72 }}>
          <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-[1.25fr_1fr] lg:gap-12">
            <div className="flex flex-col justify-center">
              <p className="inline-flex w-fit items-center gap-2 border px-3 py-1 text-[11px] font-semibold uppercase tracking-[.16em]" style={{ borderColor: LINEA, color: AZUL, background: '#fff', borderRadius: 4 }}>
                {TIPOS_LANDING[d.tipo].nombre}{f.categoria ? ` · ${f.categoria}` : ''}
              </p>
              <h1 className="mt-5 text-[2rem] font-semibold leading-[1.1] tracking-[-0.02em] sm:text-5xl">{titulo}</h1>
              {sub && <p className="mt-5 max-w-2xl text-lg leading-relaxed sm:text-xl" style={{ color: GRIS }}>{sub}</p>}
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <button onClick={k.abrir} className="inline-flex min-h-[52px] items-center justify-center px-8 text-base font-semibold transition hover:opacity-90" style={{ ...boton, borderRadius: 6 }}>{k.cta}</button>
                <a {...k.wa()} className="inline-flex min-h-[52px] items-center justify-center border bg-white px-8 text-base font-semibold" style={{ borderColor: MARINO, color: MARINO, borderRadius: 6 }}>Escribir por WhatsApp</a>
              </div>
              {f.ubicacion && <p className="mt-5 text-sm" style={{ color: GRIS }}>Ubicación: <b style={{ color: MARINO }}>{f.ubicacion}</b></p>}
            </div>

            {(f.precio || specs.length > 0) && (
              <aside id="ficha" aria-label="Ficha técnica" className="border bg-white" style={{ borderColor: LINEA, borderRadius: 8, boxShadow: '0 12px 32px -20px rgba(11,27,58,.35)', scrollMarginTop: 72 }}>
                <div className="flex items-center justify-between border-b px-5 py-3" style={{ borderColor: LINEA, background: MARINO, color: '#fff', borderRadius: '8px 8px 0 0' }}>
                  <span className="text-[11px] font-semibold uppercase tracking-[.16em]">Ficha técnica</span>
                  <span className="max-w-[60%] truncate text-xs opacity-90">{f.titulo || d.titulo}</span>
                </div>
                {f.precio && (
                  <div className="border-b px-5 py-5" style={{ borderColor: LINEA }}>
                    <Etiqueta>Precio</Etiqueta>
                    <p className="mt-1 text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">{f.precio.etiqueta}</p>
                  </div>
                )}
                {specs.length > 0 && (
                  <dl className="grid grid-cols-2" style={{ background: LINEA, gap: 1 }}>
                    {specs.map((s) => <div key={s.etiqueta} className="bg-white px-5 py-4"><dt className="text-[11px] font-semibold uppercase tracking-[.14em]" style={{ color: GRIS }}>{s.etiqueta}</dt><dd className="mt-1 text-lg font-semibold leading-tight">{s.valor}</dd></div>)}
                    {specs.length % 2 === 1 && <div className="bg-white" />}
                  </dl>
                )}
                <div className="p-5">
                  <button onClick={k.abrir} className="inline-flex min-h-[48px] w-full items-center justify-center text-base font-semibold transition hover:opacity-90" style={{ ...boton, borderRadius: 6 }}>{k.cta}</button>
                </div>
              </aside>
            )}
          </div>

          {d.fotos.hero && (
            <div className="mx-auto mt-10 max-w-6xl px-4 sm:px-6">
              <Foto src={d.fotos.hero} alta className="aspect-[4/3] w-full object-cover sm:aspect-[21/9]" style={{ borderRadius: 8, border: `1px solid ${LINEA}` }} />
            </div>
          )}
        </section>

        {/* Cifras */}
        {cifras.length > 0 && (
          <section className="border-b" style={{ borderColor: LINEA }}>
            <div className="mx-auto flex max-w-6xl flex-wrap bg-white">
              {cifras.slice(0, 4).map((c, i) => <div key={i} className="min-w-[160px] flex-1 border-r px-4 py-6 last:border-r-0 sm:px-6" style={{ borderColor: LINEA }}><p className="text-3xl font-semibold tracking-[-0.02em] sm:text-4xl" style={{ color: AZUL }}>{c.valor}</p><p className="mt-1 text-sm" style={{ color: GRIS }}>{c.etiqueta}</p></div>)}
            </div>
          </section>
        )}

        {/* Resumen ejecutivo + fundamentos */}
        {(f.descripcion || (t.promesa && t.hero_subtitulo) || beneficios.length > 0) && (
          <Sec id="resumen">
            <Cab id="resumen-t">Resumen ejecutivo</Cab>
            {(f.descripcion || (t.promesa && t.hero_subtitulo)) && (
              <Reveal>
                <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr] lg:gap-12">
                  {t.promesa && t.hero_subtitulo ? <p className="text-xl font-semibold leading-snug">{t.promesa}</p> : <span />}
                  {f.descripcion && <p className="whitespace-pre-line text-base leading-[1.75] sm:text-lg" style={{ color: GRIS }}>{f.descripcion}</p>}
                </div>
              </Reveal>
            )}
            {beneficios.length > 0 && (
              <div className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 ${f.descripcion || t.promesa ? 'mt-10' : ''}`}>
                {beneficios.map((b, i) => (
                  <Reveal key={i} delay={i * 40}>
                    <article className="lnd-corp-card h-full border p-6" style={{ borderColor: LINEA, borderRadius: 8, borderTop: `3px solid ${AZUL}`, background: '#fff' }}>
                      <p className="text-xs font-semibold" style={{ color: AZUL }}>{String(i + 1).padStart(2, '0')}</p>
                      <h3 className="mt-2 text-lg font-semibold leading-snug">{b.titulo}</h3>
                      <p className="mt-2 text-[15px] leading-relaxed" style={{ color: GRIS }}>{b.texto}</p>
                    </article>
                  </Reveal>
                ))}
              </div>
            )}
          </Sec>
        )}

        {/* Secciones de datos del ángulo (unidades, plan de pagos, avance, planos, etc.) */}
        <div style={{ background: FONDO }}>
          <SeccionesAngulo k={k} tema={TEMA} Seccion={SecAng} />
        </div>

        {/* Alcance: para quién / no es para / incluye */}
        {alcance && (
          <Sec id="alcance">
            <Cab id="alcance-t">Alcance</Cab>
            <div className="grid gap-4 md:grid-cols-3">
              {paraQuien.length > 0 && <div className="lnd-corp-card border p-6" style={{ borderColor: LINEA, borderRadius: 8 }}><Etiqueta>Dirigido a</Etiqueta><ul className="mt-4 grid gap-3">{paraQuien.map((x, i) => <li key={i} className="flex gap-3 text-[15px] leading-snug"><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0" style={{ background: AZUL }} />{x}</li>)}</ul></div>}
              {incluye.length > 0 && <div className="lnd-corp-card border p-6" style={{ borderColor: AZUL, borderRadius: 8, boxShadow: `inset 0 3px 0 ${AZUL}` }}><Etiqueta>Incluye</Etiqueta><ul className="mt-4 grid gap-3">{incluye.map((x, i) => <li key={i} className="flex gap-3 text-[15px] leading-snug"><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0" style={{ background: AZUL }} />{x}</li>)}</ul></div>}
              {noEs.length > 0 && <div className="lnd-corp-card border p-6" style={{ borderColor: LINEA, borderRadius: 8, background: FONDO }}><Etiqueta>No es para</Etiqueta><ul className="mt-4 grid gap-3">{noEs.map((x, i) => <li key={i} className="flex gap-3 text-[15px] leading-snug" style={{ color: GRIS }}><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0" style={{ background: GRIS }} />{x}</li>)}</ul></div>}
            </div>
          </Sec>
        )}

        {/* Proceso en tabla */}
        {proceso.length > 0 && (
          <Sec id="proceso" fondo={FONDO}>
            <Cab id="proceso-t">Proceso y calendario de trabajo</Cab>
            <div className="overflow-hidden border bg-white" style={{ borderColor: LINEA, borderRadius: 8 }}>
              <div className="hidden grid-cols-[88px_minmax(180px,1fr)_2fr] gap-4 px-5 py-3 text-[11px] font-semibold uppercase tracking-[.14em] sm:grid" style={{ background: MARINO, color: '#fff' }}>
                <span>Fase</span><span>Actividad</span><span>Detalle</span>
              </div>
              <ol>
                {proceso.map((p, i) => (
                  <li key={i} className="grid grid-cols-[44px_1fr] gap-x-4 gap-y-1 px-5 py-5 sm:grid-cols-[88px_minmax(180px,1fr)_2fr] sm:items-baseline" style={{ borderTop: i === 0 ? 'none' : `1px solid ${LINEA}` }}>
                    <span className="text-sm font-semibold" style={{ color: AZUL }}>{String(i + 1).padStart(2, '0')}</span>
                    <h3 className="text-base font-semibold leading-snug">{p.titulo}</h3>
                    <p className="col-start-2 text-[15px] leading-relaxed sm:col-start-3" style={{ color: GRIS }}>{p.texto}</p>
                  </li>
                ))}
              </ol>
            </div>
          </Sec>
        )}

        {/* Galería */}
        {d.fotos.galeria.length > 0 && (
          <Sec id="galeria">
            <Cab id="galeria-t">Registro gráfico</Cab>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {d.fotos.galeria.slice(0, 6).map((u) => <Foto key={u} src={u} className="aspect-[4/3] w-full object-cover" style={{ borderRadius: 6, border: `1px solid ${LINEA}` }} />)}
            </div>
          </Sec>
        )}

        {/* Testimonios y garantía */}
        {(testimonios.length > 0 || t.garantia) && (
          <Sec id="respaldo" fondo={FONDO}>
            <Cab id="respaldo-t">Respaldo</Cab>
            {testimonios.length > 0 && (
              <div className="grid gap-4 md:grid-cols-2">
                {testimonios.map((x, i) => <blockquote key={i} className="lnd-corp-card border bg-white p-6" style={{ borderColor: LINEA, borderRadius: 8, borderLeft: `4px solid ${AZUL}` }}><p className="text-base leading-relaxed">«{x.texto}»</p><footer className="mt-4 text-sm font-semibold">{x.nombre}{x.cargo ? <span className="font-normal" style={{ color: GRIS }}>, {x.cargo}</span> : null}</footer></blockquote>)}
              </div>
            )}
            {t.garantia && <div className={`border bg-white p-6 ${testimonios.length > 0 ? 'mt-4' : ''}`} style={{ borderColor: LINEA, borderRadius: 8 }}><Etiqueta>Garantía</Etiqueta><p className="mt-2 text-base leading-relaxed">{t.garantia}</p></div>}
          </Sec>
        )}

        {/* Preguntas a dos columnas */}
        {faq.length > 0 && (
          <Sec id="preguntas">
            <Cab id="preguntas-t">Preguntas frecuentes</Cab>
            <div className="grid gap-x-10 gap-y-0 md:grid-cols-2 md:items-start">
              {faq.map((q, i) => (
                <details key={i} className="group border-b" style={{ borderColor: LINEA }}>
                  <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 py-4 text-base font-semibold leading-snug">{q.q}<span aria-hidden className="shrink-0 text-2xl font-normal transition group-open:rotate-45" style={{ color: AZUL }}>+</span></summary>
                  <p className="pb-5 text-[15px] leading-relaxed" style={{ color: GRIS }}>{q.a}</p>
                </details>
              ))}
            </div>
          </Sec>
        )}

        {/* Contacto */}
        <Sec id="contacto" fondo={FONDO}>
          <Cab id="contacto-t">Contacto</Cab>
          <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:gap-12">
            <div>
              <h3 className="text-2xl font-semibold leading-tight tracking-[-0.01em] sm:text-3xl">{t.cta_texto || k.cta}</h3>
              {sub && <p className="mt-4 text-base leading-relaxed" style={{ color: GRIS }}>{sub}</p>}
              <a {...k.wa()} className="mt-6 inline-flex min-h-[48px] items-center justify-center border bg-white px-6 text-base font-semibold" style={{ borderColor: MARINO, color: MARINO, borderRadius: 6 }}>Escribir por WhatsApp</a>
              {d.fotos.cierre && <Foto src={d.fotos.cierre} className="mt-8 hidden aspect-[16/10] w-full object-cover lg:block" style={{ borderRadius: 8, border: `1px solid ${LINEA}` }} />}
            </div>
            <div className="border bg-white p-5 sm:p-8" style={{ borderColor: LINEA, borderRadius: 8, boxShadow: '0 12px 32px -22px rgba(11,27,58,.35)' }}>
              <Formulario k={k} tinta={MARINO} fondoCampo="#fff" borde="#8693ab" boton={boton} radio={6} etiquetas />
            </div>
          </div>
        </Sec>
      </main>

      {/* Pie institucional */}
      <footer style={{ background: MARINO, color: '#fff' }}>
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr]">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {d.marca.logo_blanco_url ? <img src={d.marca.logo_blanco_url} alt={d.marca.nombre} className="h-8 w-auto" /> : <p className="text-lg font-semibold">{d.marca.nombre}</p>}
            {f.ubicacion && <p className="mt-3 text-sm" style={{ color: '#c3cde0' }}>{f.ubicacion}</p>}
            {d.marca.correo && <p className="mt-1 text-sm"><a href={`mailto:${d.marca.correo}`} className="inline-flex min-h-[32px] items-center underline">{d.marca.correo}</a></p>}
          </div>
          <div className="flex flex-wrap items-start gap-x-6 gap-y-1 text-sm md:justify-end">
            {enlaces.map((e) => <a key={e.id} href={`#${e.id}`} className="inline-flex min-h-[44px] items-center hover:underline">{e.texto}</a>)}
            {d.marca.privacidad_url && <a href={d.marca.privacidad_url} target="_blank" rel="noopener" className="inline-flex min-h-[44px] items-center hover:underline">Privacidad</a>}
            {d.marca.terminos_url && <a href={d.marca.terminos_url} target="_blank" rel="noopener" className="inline-flex min-h-[44px] items-center hover:underline">Términos</a>}
          </div>
        </div>
        <div className="border-t" style={{ borderColor: 'rgba(255,255,255,.18)' }}>
          <p className="mx-auto max-w-6xl px-4 py-5 text-xs sm:px-6" style={{ color: '#c3cde0' }}>© {new Date().getFullYear()} {d.marca.nombre}. Todos los derechos reservados.</p>
        </div>
      </footer>
    </div>
  )
}
