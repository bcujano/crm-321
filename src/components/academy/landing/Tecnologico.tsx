'use client'

// Estilo «Tecnológico»: la página es una consola. Hero como ventana de terminal con el comando de inscripción,
// la foto en un panel de vista previa, logros como lista de pruebas que pasan, programa como árbol de archivos,
// speaker como salida de `whoami`, precio como salida de un comando y preguntas como comentarios de código.
// JetBrains Mono. Misma funcionalidad (`k`).
import { noEsParaTiSi } from '@/lib/academy/diagnostico'
import { Reveal, diaMes, dinero, dos, mayuscula, modalidadDe, rangoDias, rangoHoras, useCuenta, type KitLanding } from './comun'

const FONDO = '#0b0f14', PANEL = '#11161d', LINEA = '#1f2933', VERDE = '#3ddc84', CIAN = '#5ccfe6', AMBAR = '#ffcc66', GRIS = '#8b98a5', ROJO = '#ff6b6b'
const MONO = { fontFamily: 'var(--font-mono-tec), "JetBrains Mono", ui-monospace, monospace' }

function Ventana({ titulo, children, className = '' }: { titulo: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-xl border ${className}`} style={{ background: PANEL, borderColor: LINEA }}>
      <div className="flex items-center gap-2 border-b px-4 py-2.5" style={{ borderColor: LINEA }}>
        <span className="h-3 w-3 rounded-full bg-[#ff5f57]" /><span className="h-3 w-3 rounded-full bg-[#febc2e]" /><span className="h-3 w-3 rounded-full bg-[#28c840]" />
        <span className="ml-3 truncate text-xs" style={{ color: GRIS }}>{titulo}</span>
      </div>
      {children}
    </div>
  )
}

function CuentaTerminal({ hasta }: { hasta: string }) {
  const c = useCuenta(hasta)
  if (!c) return null
  return <span style={{ color: AMBAR }}>{dos(c.d)}d {dos(c.h)}h {dos(c.m)}m {dos(c.s)}s</span>
}

export default function CuerpoTecnologico({ k }: { k: KitLanding }) {
  const { d, pub, ahorro, totalDe } = k
  const abierto = !!d.etapa && !d.cerrado
  const sp = d.speaker
  const aprenderas = d.landing.aprenderas || [], paraQuien = d.landing.para_quien || [], incluye = d.landing.incluye || []
  const noEs = noEsParaTiSi(d.madurez_maxima, d.madurez_minima)
  const Prompt = ({ children }: { children: React.ReactNode }) => <p><span style={{ color: VERDE }}>➜</span> <span style={{ color: CIAN }}>~/academy</span> <span className="text-white">{children}</span></p>
  const Comando = ({ texto = 'reservar --ahora' }: { texto?: string }) => (
    <button onClick={k.pagar} className="group inline-flex min-h-[50px] items-center gap-3 rounded-lg px-6 text-[15px] font-semibold transition hover:brightness-110" style={{ background: VERDE, color: '#04140b' }}>
      <span className="opacity-60">$</span> {texto} <span className="inline-block h-4 w-2 animate-pulse bg-[#04140b]" />
    </button>
  )
  const Seccion = ({ cmd, children, id }: { cmd: string; children: React.ReactNode; id?: string }) => (
    <section id={id} className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14 sm:px-6">
      <Reveal><p className="mb-6 text-sm"><span style={{ color: VERDE }}>$</span> <span style={{ color: GRIS }}>{cmd}</span></p></Reveal>
      {children}
    </section>
  )

  return (
    <div style={{ ...MONO, background: FONDO, color: '#d6deeb' }}>
      <div aria-hidden className="pointer-events-none fixed inset-0 opacity-[.035]" style={{ backgroundImage: 'repeating-linear-gradient(0deg, #fff 0 1px, transparent 1px 3px)' }} />

      <header className="sticky top-0 z-40 border-b backdrop-blur" style={{ background: 'rgba(11,15,20,.88)', borderColor: LINEA }}>
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 text-sm sm:px-6">
          <span className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {d.marca.logo_blanco_url ? <img src={d.marca.logo_blanco_url} alt={d.marca.nombre} className="h-8 w-auto" /> : <span className="text-white">{d.marca.nombre}</span>}
            <span className="hidden sm:inline" style={{ color: GRIS }}>/ {d.slug}</span>
          </span>
          <nav className="flex items-center gap-5" style={{ color: GRIS }}>
            {d.malla.length > 0 && <a href="#programa" className="hidden hover:text-white sm:inline">./programa</a>}
            {abierto && <button onClick={k.pagar} className="rounded-md border px-3 py-1.5 text-white" style={{ borderColor: VERDE }}>reservar</button>}
          </nav>
        </div>
      </header>

      {/* Hero: terminal + vista previa */}
      <section ref={k.heroRef} className="mx-auto grid max-w-6xl items-start gap-6 px-4 pb-10 pt-10 sm:px-6 lg:grid-cols-[1.2fr_.8fr] lg:pt-16">
        <Ventana titulo={`zsh — ${d.slug}`}>
          <div className="space-y-2 p-5 text-[13px] leading-relaxed sm:p-7 sm:text-sm">
            <Prompt>aiuda curso --ver {d.slug}</Prompt>
            <p style={{ color: GRIS }}>cargando curso… <span style={{ color: VERDE }}>listo</span></p>
            <h1 className="pt-3 font-sans text-[2.1rem] font-bold leading-[1.08] tracking-tight text-white sm:text-5xl" style={MONO}>{d.landing.hero_titulo || d.titulo}<span className="ml-1 inline-block h-[.9em] w-3 translate-y-1 animate-pulse" style={{ background: VERDE }} /></h1>
            {d.landing.promesa && <p className="pt-2 text-base" style={{ color: GRIS }}>// {d.landing.promesa}</p>}
            <div className="grid gap-1 pt-4 text-sm">
              {d.fecha_inicio && <p><span style={{ color: CIAN }}>fechas</span>: <span style={{ color: AMBAR }}>&quot;{rangoDias(d.fecha_inicio, d.fecha_fin)}&quot;</span></p>}
              {d.fecha_inicio && <p><span style={{ color: CIAN }}>horario</span>: <span style={{ color: AMBAR }}>&quot;{rangoHoras(d.fecha_inicio, d.fecha_fin)}&quot;</span></p>}
              <p><span style={{ color: CIAN }}>modalidad</span>: <span style={{ color: AMBAR }}>&quot;{modalidadDe(d.modalidad).toLowerCase()}&quot;</span>{d.lugar ? <> · <span style={{ color: CIAN }}>lugar</span>: <span style={{ color: AMBAR }}>&quot;{d.lugar}&quot;</span></> : ''}</p>
              {abierto && d.etapa && <p><span style={{ color: CIAN }}>precio</span>: <span className="text-white">{dinero(d.etapa.precio)}</span>{ahorro > 0 && <span className="text-[.7em] opacity-60"> (con tarjeta {dinero(pub)})</span>} <span style={{ color: GRIS }}>// {d.etapa.nombre.toLowerCase()}{d.etapa.hasta ? `, cierra en ` : ''}</span>{d.etapa.hasta && <CuentaTerminal hasta={d.etapa.hasta} />}</p>}
            </div>
            <div className="flex flex-wrap gap-3 pt-6">
              {abierto ? <Comando /> : <p style={{ color: AMBAR }}>{d.cerrado ? 'inscripciones: cerradas' : d.proxima_etapa?.desde ? `inscripciones: abren el ${diaMes(d.proxima_etapa.desde)}` : 'inscripciones: pronto'}</p>}
              <a {...k.wa()} className="inline-flex min-h-[50px] items-center rounded-lg border px-5 text-[15px] text-white" style={{ borderColor: LINEA }}>whatsapp</a>
            </div>
          </div>
        </Ventana>
        <Ventana titulo="vista_previa.jpg" className="mx-auto w-full max-w-sm lg:max-w-none">
          {d.landing.hero_video
            ? <video src={d.landing.hero_video} autoPlay muted loop playsInline className="aspect-[4/5] w-full object-cover" />
            // eslint-disable-next-line @next/next/no-img-element
            : d.fotos.hero ? <img src={d.fotos.hero} alt={sp?.nombre || d.titulo} fetchPriority="high" className="aspect-[4/5] w-full object-cover" style={{ objectPosition: '50% 18%' }} /> : <div className="aspect-[4/5]" />}
          {sp && <p className="border-t px-4 py-2.5 text-xs" style={{ borderColor: LINEA, color: GRIS }}>speaker: <span className="text-white">{sp.nombre}</span></p>}
        </Ventana>
      </section>

      {/* Logros como pruebas que pasan */}
      {aprenderas.length > 0 && (
        <Seccion cmd="npm test -- lo-que-vas-a-lograr">
          <Ventana titulo="resultados.test">
            <ul className="grid gap-2.5 p-5 text-sm sm:p-7 sm:text-[15px]">
              {aprenderas.map((a, i) => <li key={i} className="flex gap-3"><span style={{ color: VERDE }}>✓</span><span className="text-white">{a}</span></li>)}
              <li className="pt-3" style={{ color: VERDE }}>{aprenderas.length} de {aprenderas.length} pasan</li>
            </ul>
          </Ventana>
        </Seccion>
      )}

      {/* Programa como árbol de archivos */}
      {d.malla.length > 0 && (
        <Seccion cmd="tree ./programa" id="programa">
          <Ventana titulo={`programa · ${d.duracion_horas ?? ''} h`}>
            <div className="overflow-x-auto p-5 text-sm sm:p-7">
              <p className="text-white">programa/</p>
              {d.malla.map((m, i) => {
                const ultimo = i === d.malla.length - 1
                return (
                  <div key={i} className="mt-1">
                    <p><span style={{ color: GRIS }}>{ultimo ? '└── ' : '├── '}</span><span style={{ color: CIAN }}>{dos(i + 1)}-{m.titulo.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 42)}.md</span> <span style={{ color: AMBAR }}>{String(m.horas).replace('.', ',')}h</span></p>
                    <p className="pl-8 sm:pl-10" style={{ color: GRIS }}>{ultimo ? '    ' : '│   '}# {m.titulo}</p>
                    {(m.temas || []).slice(0, 4).map((t, j) => <p key={j} className="pl-8 text-[13px] sm:pl-10" style={{ color: '#9fb0c0' }}>{ultimo ? '    ' : '│   '}- {t}</p>)}
                  </div>
                )
              })}
            </div>
          </Ventana>
        </Seccion>
      )}

      {/* Speaker: whoami */}
      {sp && (
        <Seccion cmd="whoami">
          <div className="grid items-start gap-6 md:grid-cols-[.6fr_1.4fr]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {(d.fotos.speaker || sp.foto) && <img src={d.fotos.speaker || sp.foto!} alt={sp.nombre} loading="lazy" className="aspect-square w-full rounded-xl border object-cover" style={{ borderColor: LINEA, objectPosition: '50% 20%' }} />}
            <Ventana titulo="perfil.json">
              <pre className="overflow-x-auto whitespace-pre-wrap p-5 text-[13px] leading-relaxed sm:p-7 sm:text-sm">
                <span style={{ color: GRIS }}>{'{'}</span>{'\n'}
                {'  '}<span style={{ color: CIAN }}>&quot;nombre&quot;</span>: <span style={{ color: AMBAR }}>&quot;{sp.nombre}&quot;</span>,{'\n'}
                {d.landing.speaker_titulo && <>{'  '}<span style={{ color: CIAN }}>&quot;cargo&quot;</span>: <span style={{ color: AMBAR }}>&quot;{d.landing.speaker_titulo.replace(/\s+,/g, ',')}&quot;</span>,{'\n'}</>}
                {(d.landing.speaker_stats || []).map((s, i) => <span key={i}>{'  '}<span style={{ color: CIAN }}>&quot;{s.etiqueta}&quot;</span>: <span style={{ color: VERDE }}>&quot;{s.valor}&quot;</span>,{'\n'}</span>)}
                {(d.landing.speaker_credenciales || []).length > 0 && <>{'  '}<span style={{ color: CIAN }}>&quot;credenciales&quot;</span>: [{'\n'}{d.landing.speaker_credenciales!.map((c, i) => <span key={i}>{'    '}<span style={{ color: AMBAR }}>&quot;{c}&quot;</span>{i < d.landing.speaker_credenciales!.length - 1 ? ',' : ''}{'\n'}</span>)}{'  '}]{'\n'}</>}
                <span style={{ color: GRIS }}>{'}'}</span>
              </pre>
            </Ventana>
          </div>
        </Seccion>
      )}

      {/* Para quién: validación */}
      {(paraQuien.length > 0 || noEs) && (
        <Seccion cmd="aiuda diagnostico --perfil">
          <div className="grid gap-4 md:grid-cols-2">
            {paraQuien.length > 0 && <Ventana titulo="apto.log"><ul className="grid gap-2 p-5 text-sm">{paraQuien.map((p, i) => <li key={i}><span style={{ color: VERDE }}>[ok]</span> <span className="text-white">{p}</span></li>)}</ul></Ventana>}
            {noEs && <Ventana titulo="no_apto.log"><p className="p-5 text-sm"><span style={{ color: ROJO }}>[error]</span> <span className="text-white">{mayuscula(noEs)}.</span></p><p className="px-5 pb-5 text-xs" style={{ color: GRIS }}>// abriremos un curso para ese nivel</p></Ventana>}
          </div>
          {incluye.length > 0 && <p className="mt-6 text-sm" style={{ color: GRIS }}>incluye: {incluye.map((x, i) => <span key={i} className="text-white">{i ? ', ' : ''}{x.toLowerCase()}</span>)}</p>}
        </Seccion>
      )}

      {/* Precio */}
      {abierto && d.etapa && (
        <Seccion cmd={`aiuda precio --etapa ${d.etapa.nombre.toLowerCase().replace(/\s+/g, '-')}`}>
          <Ventana titulo="checkout">
            <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-[1fr_auto] md:items-end">
              <div className="text-sm">
                {d.etapas.map((e, i) => (
                  <p key={i} className={`grid grid-cols-[1fr_auto] gap-6 py-1 ${e.estado === 'pasada' ? 'line-through opacity-40' : ''}`}>
                    <span style={{ color: e.estado === 'vigente' ? VERDE : GRIS }}>{e.estado === 'vigente' ? '▶ ' : '  '}{e.nombre.toLowerCase()}{e.estado === 'proxima' && e.desde ? ` (desde ${diaMes(e.desde)})` : ''}</span>
                    <span className={e.estado === 'vigente' ? 'text-white' : ''}>{dinero(e.precio)}</span>
                  </p>
                ))}
                <p className="mt-4 text-4xl font-bold text-white sm:text-5xl">{dinero(d.etapa.precio)}</p>
                {ahorro > 0 && <p className="mt-1" style={{ color: GRIS }}>// pagando en efectivo o transferencia ahorras {dinero(ahorro)} · con tarjeta: {dinero(pub)}</p>}
                {d.etapa.hasta && <p className="mt-1" style={{ color: GRIS }}>// este precio expira en <CuentaTerminal hasta={d.etapa.hasta} /></p>}
              </div>
              <Comando texto={d.gratis ? "reservar --gratis" : "pagar --reservar"} />
            </div>
          </Ventana>
        </Seccion>
      )}

      {(d.landing.faq || []).length > 0 && (
        <Seccion cmd="cat preguntas.md">
          <div className="grid gap-5 text-sm">
            {d.landing.faq!.map((f, i) => <div key={i}><p style={{ color: CIAN }}>## {f.q}</p><p className="mt-1.5 text-[#c5d0db]">{f.a}</p></div>)}
          </div>
        </Seccion>
      )}

      {d.auspiciantes.length > 0 && (
        <Seccion cmd="ls ./respaldo">
          <div className="flex flex-wrap items-center gap-4">{d.auspiciantes.map((a, i) => a.logo_url
            // eslint-disable-next-line @next/next/no-img-element
            ? <img key={i} src={a.logo_url} alt={a.nombre} title={a.nombre} loading="lazy" className="h-14 w-14 rounded-lg border object-cover" style={{ borderColor: LINEA }} />
            : <span key={i} className="text-white">{a.nombre}</span>)}</div>
        </Seccion>
      )}

      {abierto && d.etapa && (
        <section className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6">
          <div className="rounded-xl border p-8 text-center sm:p-12" style={{ borderColor: VERDE, background: 'rgba(61,220,132,.06)' }}>
            <p className="text-sm" style={{ color: GRIS }}>$ echo $SIGUIENTE_PASO</p>
            <h2 className="mt-3 text-3xl font-bold text-white sm:text-4xl">{d.landing.cta_texto || 'Asegura tu lugar'}</h2>
            <div className="mt-8 flex flex-wrap justify-center gap-3"><Comando /><a {...k.wa()} className="inline-flex min-h-[50px] items-center rounded-lg border px-5 text-white" style={{ borderColor: LINEA }}>whatsapp</a></div>
          </div>
        </section>
      )}
    </div>
  )
}
