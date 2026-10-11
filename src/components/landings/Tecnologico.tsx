'use client'

// Diseño «Tecnológico»: la página es una consola / IDE. Hero como terminal que «ejecuta» el proyecto, foto en panel de vista previa,
// beneficios como pruebas que pasan, proceso como árbol de archivos, ficha y precio como salida de comando, equipo y preguntas como README.
// JetBrains Mono (Inter solo en párrafos largos). Un solo acento: verde terminal.
import { Contador, Foto, Formulario, Reveal, type KitLanding } from './kit'
import { TIPOS_LANDING } from '@/lib/landings/tipos'
import { SeccionesAngulo, type TemaBloque } from './bloques'

const FONDO = '#0b0f14', PANEL = '#11161d', LINEA = '#1f2933', VERDE = '#3ddc84', TEXTO = '#d6deeb', GRIS = '#8b98a5', OSCURO = '#04140b'
const MONO = 'var(--font-mono-tec), "JetBrains Mono", ui-monospace, monospace'
const SANS = 'var(--font-inter), Inter, system-ui, sans-serif'
const boton: React.CSSProperties = { background: VERDE, color: OSCURO }

const TEMA: TemaBloque = { tinta: TEXTO, fondo: FONDO, suave: PANEL, linea: LINEA, acento: VERDE, gris: GRIS, radius: 8, fuenteTitulo: MONO, fuenteTexto: MONO }

const Puntos = () => <><span className="h-3 w-3 rounded-full" style={{ background: '#ff5f57' }} /><span className="h-3 w-3 rounded-full" style={{ background: '#febc2e' }} /><span className="h-3 w-3 rounded-full" style={{ background: '#28c840' }} /></>

function Ventana({ titulo, children, className = '' }: { titulo: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-xl border ${className}`} style={{ background: PANEL, borderColor: LINEA }}>
      <div className="flex items-center gap-2 border-b px-4 py-2.5" style={{ borderColor: LINEA }}>
        <Puntos /><span className="ml-3 min-w-0 break-words text-xs" style={{ color: GRIS }}>{titulo}</span>
      </div>
      {children}
    </div>
  )
}

const Cursor = () => <span aria-hidden className="lnd-tec-cur ml-1 inline-block h-[.95em] w-[.55em] translate-y-[.12em]" style={{ background: VERDE }} />

function SecAng({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Reveal>
        <Ventana titulo={`// ${etiqueta.toLowerCase()}`}><div className="p-4 sm:p-6">{children}</div></Ventana>
      </Reveal>
    </section>
  )
}

function Caja({ cmd, children }: { cmd: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Reveal>
        <p className="mb-4 break-words text-sm"><span style={{ color: VERDE }}>$</span> <span style={{ color: GRIS }}>{cmd}</span></p>
        {children}
      </Reveal>
    </section>
  )
}

const slugCmd = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export default function Tecnologico({ k }: { k: KitLanding }) {
  const { d } = k, t = d.landing, f = d.ficha
  const beneficios = t.beneficios || [], paraQuien = t.para_quien || [], noEs = t.no_es_para || [], incluye = t.incluye || [], proceso = t.proceso || []
  const cifras = t.cifras || [], testimonios = t.testimonios || [], faq = t.faq || []
  const proy = d.slug
  const fichaFilas: [string, string][] = []
  if (f.categoria) fichaFilas.push(['categoria', f.categoria])
  if (f.ubicacion) fichaFilas.push(['ubicacion', f.ubicacion])
  f.specs.slice(0, 8).forEach((s) => fichaFilas.push([slugCmd(s.etiqueta).replace(/-/g, '_') || 'dato', s.valor]))

  return (
    <div className="lnd-tec" style={{ fontFamily: MONO, background: FONDO, color: TEXTO }}>
      <style>{`
        .lnd-tec *{overflow-wrap:anywhere}
        .lnd-tec .lnd-tec-cur{animation:lnd-tec-b 1.1s steps(1) infinite}
        @keyframes lnd-tec-b{50%{opacity:0}}
        .lnd-tec .lnd-tec-p{font-family:${SANS}}
        .lnd-tec button:focus-visible,.lnd-tec a:focus-visible,.lnd-tec summary:focus-visible{outline:2px solid ${VERDE};outline-offset:2px}
        .lnd-tec details>summary{list-style:none}.lnd-tec details>summary::-webkit-details-marker{display:none}
        @media (prefers-reduced-motion: reduce){.lnd-tec .lnd-tec-cur{animation:none}.lnd-tec .aca-rev{transition:none!important}}
      `}</style>
      <div aria-hidden className="pointer-events-none fixed inset-0 opacity-[.03]" style={{ backgroundImage: 'repeating-linear-gradient(0deg,#fff 0 1px,transparent 1px 3px)' }} />

      <header className="sticky top-0 z-40 border-b backdrop-blur" style={{ background: 'rgba(11,15,20,.9)', borderColor: LINEA }}>
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 text-sm sm:px-6">
          <span className="flex min-w-0 items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {(d.marca.logo_blanco_url || d.marca.logo_url) ? <img src={d.marca.logo_blanco_url || d.marca.logo_url} alt={d.marca.nombre} className="h-7 w-auto" /> : <span className="truncate font-semibold text-white">{d.marca.nombre}</span>}
            <span className="hidden truncate sm:inline" style={{ color: GRIS }}>/ {proy}</span>
          </span>
          <button onClick={k.abrir} className="inline-flex min-h-[44px] shrink-0 items-center rounded-md border px-4 font-semibold text-white" style={{ borderColor: VERDE }}>{k.ctaSec}</button>
        </div>
      </header>

      {/* HERO: terminal + vista previa */}
      <section ref={k.heroRef} className="mx-auto grid max-w-6xl items-start gap-6 px-4 pb-8 pt-8 sm:px-6 lg:grid-cols-[1.15fr_.85fr] lg:pt-14">
        <Ventana titulo={`zsh — ${proy}`}>
          <div className="space-y-2 p-5 text-[13px] leading-relaxed sm:p-7 sm:text-sm">
            <p><span style={{ color: VERDE }}>➜</span> <span style={{ color: GRIS }}>~/{TIPOS_LANDING[d.tipo].plural.toLowerCase()}</span> <span className="text-white">abrir {proy}</span></p>
            <p style={{ color: GRIS }}>cargando… <span style={{ color: VERDE }}>listo</span></p>
            <h1 className="pt-3 text-[1.9rem] font-bold leading-[1.1] tracking-tight text-white sm:text-5xl">{t.hero_titulo || d.titulo}<Cursor /></h1>
            {(t.hero_subtitulo || t.promesa) && <p className="lnd-tec-p pt-2 text-base leading-relaxed sm:text-lg" style={{ color: GRIS }}>{'// '}{t.hero_subtitulo || t.promesa}</p>}
            <div className="grid gap-1 pt-4">
              {f.ubicacion && <p><span style={{ color: VERDE }}>ubicacion</span>: <span className="text-white">&quot;{f.ubicacion}&quot;</span></p>}
              {f.precio && <p><span style={{ color: VERDE }}>precio</span>: <span className="text-lg font-bold text-white">{f.precio.etiqueta}</span></p>}
              {t.urgencia?.hasta && <p><span style={{ color: VERDE }}>cierra_en</span>: <Contador hasta={t.urgencia.hasta} render={(c) => <span className="text-white">{c.d}d {String(c.h).padStart(2, '0')}h {String(c.m).padStart(2, '0')}m {String(c.s).padStart(2, '0')}s</span>} />{t.urgencia.texto ? <span style={{ color: GRIS }}> {'// '}{t.urgencia.texto}</span> : null}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-5">
              <button onClick={k.abrir} className="inline-flex min-h-[52px] items-center gap-3 rounded-lg px-6 text-[15px] font-semibold transition hover:brightness-110" style={boton}><span className="opacity-60">$</span> {k.cta}</button>
              <a {...k.wa()} className="inline-flex min-h-[48px] items-center rounded-lg border px-5 text-sm font-semibold text-white" style={{ borderColor: LINEA }}>WhatsApp ↗</a>
            </div>
          </div>
        </Ventana>
        {d.fotos.hero && (
          <Ventana titulo={`vista-previa — ${proy}`}>
            <Foto src={d.fotos.hero} alta className="block aspect-[4/3] w-full object-cover" />
          </Ventana>
        )}
      </section>

      {/* Ficha como salida de comando */}
      {(fichaFilas.length > 0 || f.descripcion) && (
        <Caja cmd={`info ${proy}`}>
          <div className="grid gap-6 lg:grid-cols-2">
            {f.descripcion && <p className="lnd-tec-p text-base leading-[1.75] sm:text-lg" style={{ color: TEXTO }}>{f.descripcion}</p>}
            {fichaFilas.length > 0 && (
              <Ventana titulo="salida">
                <dl className="grid gap-1.5 p-4 text-[13px] sm:p-5 sm:text-sm">
                  {fichaFilas.map(([a, b], i) => <div key={i} className="grid grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] gap-3"><dt style={{ color: VERDE }}>{a}:</dt><dd className="text-white">{b}</dd></div>)}
                  {f.precio && <div className="mt-2 grid grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] gap-3 border-t pt-3" style={{ borderColor: LINEA }}><dt style={{ color: VERDE }}>precio:</dt><dd className="text-base font-bold text-white">{f.precio.etiqueta}</dd></div>}
                </dl>
              </Ventana>
            )}
          </div>
        </Caja>
      )}

      {/* Beneficios como pruebas */}
      {beneficios.length > 0 && (
        <Caja cmd="test --beneficios">
          <div className="grid gap-px overflow-hidden rounded-xl border" style={{ background: LINEA, borderColor: LINEA }}>
            {beneficios.map((b, i) => (
              <div key={i} className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 p-4 sm:p-5" style={{ background: PANEL }}>
                <span className="font-bold" style={{ color: VERDE }}>✓ PASS</span>
                <h3 className="font-semibold text-white">{b.titulo}</h3>
                <span />
                <p className="lnd-tec-p text-[15px] leading-relaxed" style={{ color: GRIS }}>{b.texto}</p>
              </div>
            ))}
            <div className="p-3 text-xs" style={{ background: PANEL, color: GRIS }}>{beneficios.length} de {beneficios.length} pruebas superadas</div>
          </div>
        </Caja>
      )}

      {/* Cifras como JSON */}
      {cifras.length > 0 && (
        <Caja cmd={`stats ${proy} --json`}>
          <Ventana titulo="stats.json">
            <pre className="whitespace-pre-wrap p-4 text-[13px] leading-relaxed sm:p-5 sm:text-sm" style={{ fontFamily: MONO }}>
              {'{\n'}{cifras.map((c, i) => <span key={i}>{'  '}<span style={{ color: VERDE }}>&quot;{c.etiqueta}&quot;</span>: <span className="font-bold text-white">&quot;{c.valor}&quot;</span>{i < cifras.length - 1 ? ',' : ''}{'\n'}</span>)}{'}'}
            </pre>
          </Ventana>
        </Caja>
      )}

      {/* Secciones de datos del ángulo */}
      <SeccionesAngulo k={k} tema={TEMA} Seccion={SecAng} />

      {/* Proceso como árbol */}
      {proceso.length > 0 && (
        <Caja cmd="tree ./proceso">
          <div className="rounded-xl border p-4 text-sm sm:p-6" style={{ background: PANEL, borderColor: LINEA }}>
            <p className="mb-3 text-white">./proceso</p>
            <ol className="grid gap-4">
              {proceso.map((p, i) => {
                const ultimo = i === proceso.length - 1
                return (
                  <li key={i} className="grid grid-cols-[2.2rem_1fr] gap-2">
                    <span aria-hidden style={{ color: GRIS }}>{ultimo ? '└──' : '├──'}</span>
                    <div>
                      <h3 className="font-semibold text-white"><span style={{ color: VERDE }}>{String(i + 1).padStart(2, '0')}_</span>{p.titulo}</h3>
                      <p className="lnd-tec-p mt-1 border-l pl-3 text-[15px] leading-relaxed" style={{ borderColor: LINEA, color: GRIS }}>{p.texto}</p>
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>
        </Caja>
      )}

      {/* Galería */}
      {d.fotos.galeria.length > 0 && (
        <Caja cmd="ls ./galeria">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {d.fotos.galeria.slice(0, 6).map((u, i) => (
              <Ventana key={u + i} titulo={`img_${String(i + 1).padStart(2, '0')}`}><Foto src={u} className="block aspect-[4/3] w-full object-cover" /></Ventana>
            ))}
          </div>
        </Caja>
      )}

      {/* Para quién / no es / incluye como diff */}
      {(paraQuien.length > 0 || noEs.length > 0 || incluye.length > 0) && (
        <Caja cmd="diff --perfil">
          <div className="grid gap-4 lg:grid-cols-3">
            {paraQuien.length > 0 && <Ventana titulo="para_quien"><ul className="grid gap-2 p-4 text-sm">{paraQuien.map((x, i) => <li key={i} className="grid grid-cols-[1.2rem_1fr] gap-1"><span style={{ color: VERDE }}>+</span><span className="lnd-tec-p text-[15px]">{x}</span></li>)}</ul></Ventana>}
            {noEs.length > 0 && <Ventana titulo="no_es_para"><ul className="grid gap-2 p-4 text-sm">{noEs.map((x, i) => <li key={i} className="grid grid-cols-[1.2rem_1fr] gap-1"><span style={{ color: '#ff8a8a' }}>-</span><span className="lnd-tec-p text-[15px]" style={{ color: GRIS }}>{x}</span></li>)}</ul></Ventana>}
            {incluye.length > 0 && <Ventana titulo="incluye"><ul className="grid gap-2 p-4 text-sm">{incluye.map((x, i) => <li key={i} className="grid grid-cols-[1.2rem_1fr] gap-1"><span style={{ color: VERDE }}>✓</span><span className="lnd-tec-p text-[15px]">{x}</span></li>)}</ul></Ventana>}
          </div>
        </Caja>
      )}

      {/* Testimonios como log */}
      {testimonios.length > 0 && (
        <Caja cmd="tail -n 20 opiniones.log">
          <div className="grid gap-4 sm:grid-cols-2">
            {testimonios.map((x, i) => (
              <Ventana key={i} titulo={`opinion_${String(i + 1).padStart(2, '0')}.log`}>
                <blockquote className="p-4 sm:p-5">
                  <p className="lnd-tec-p text-base leading-relaxed text-white">«{x.texto}»</p>
                  <footer className="mt-3 text-xs" style={{ color: GRIS }}>[{x.nombre}{x.cargo ? ` · ${x.cargo}` : ''}]</footer>
                </blockquote>
              </Ventana>
            ))}
          </div>
        </Caja>
      )}

      {/* Preguntas como man */}
      {faq.length > 0 && (
        <Caja cmd={`man ${proy}`}>
          <div className="overflow-hidden rounded-xl border" style={{ borderColor: LINEA, background: PANEL }}>
            {faq.map((q, i) => (
              <details key={i} className="group border-b last:border-b-0" style={{ borderColor: LINEA }}>
                <summary className="flex min-h-[52px] cursor-pointer items-start gap-3 px-4 py-3.5 text-[15px] font-semibold text-white"><span style={{ color: VERDE }} className="group-open:hidden">[+]</span><span style={{ color: VERDE }} className="hidden group-open:inline">[-]</span><span className="min-w-0">{q.q}</span></summary>
                <p className="lnd-tec-p px-4 pb-4 pl-12 text-[15px] leading-relaxed" style={{ color: GRIS }}>{q.a}</p>
              </details>
            ))}
          </div>
        </Caja>
      )}

      {/* Cierre */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <p className="mb-4 text-sm"><span style={{ color: VERDE }}>$</span> <span style={{ color: GRIS }}>contactar --{d.objetivo}</span></p>
            <h2 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">{t.cta_texto || t.promesa || d.titulo}<Cursor /></h2>
            {t.garantia && <p className="lnd-tec-p mt-4 text-base leading-relaxed" style={{ color: GRIS }}>{t.garantia}</p>}
            {d.fotos.cierre && <div className="mt-6 hidden lg:block"><Ventana titulo="cierre"><Foto src={d.fotos.cierre} className="block aspect-[4/3] w-full object-cover" /></Ventana></div>}
          </div>
          <Ventana titulo="formulario — contacto">
            <div className="p-5 sm:p-7"><Formulario k={k} tinta={TEXTO} fondoCampo={FONDO} borde={LINEA} boton={boton} radio={8} etiquetas /></div>
          </Ventana>
        </div>
        <p className="mt-10 text-xs" style={{ color: GRIS }}>© {new Date().getFullYear()} {d.marca.nombre}{d.marca.privacidad_url ? <> · <a href={d.marca.privacidad_url} target="_blank" rel="noopener" className="underline">Privacidad</a></> : null}{d.marca.terminos_url ? <> · <a href={d.marca.terminos_url} target="_blank" rel="noopener" className="underline">Términos</a></> : null}</p>
      </section>
    </div>
  )
}
