'use client'

// Tema «Superhuman» de la página personal (referencia: Refero Styles 418b374a…; doc 34 §2).
// Lienzo crema, texto tinta, UN solo color de botón (vino), violeta solo para enlaces, tarjetas blancas sin sombra,
// titulares en peso ligero con interletrado cerrado. Regla de Byron: ningún texto sobre la cara; las tarjetas del
// sistema flotan en los bordes de la foto, nunca en el centro.
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronDown, MessageCircle } from 'lucide-react'
import type { KitPagina } from './PaginaPublica'
import type { ColoresRegistro } from './Registro'
import type { ItemCatalogo } from '@/lib/pagina/tipos'
import { formatoUSD } from '@/lib/pagina/precios'

const C = {
  lienzo: '#f2f0eb', tarjeta: '#ffffff', tinta: '#292827', piedra: '#666666', filete: '#e3e3e2',
  vino: '#421d24', violeta: '#714cb6', lila: '#d4c7ff', laguna: '#0c4243',
}
export const COLORES_SUPERHUMAN: ColoresRegistro = { fondo: C.lienzo, texto: C.tinta, suave: C.piedra, borde: C.filete, boton: C.vino, botonTexto: '#fff', enlace: C.violeta }

const L = {
  es: { menu: [['sistema', 'Sistemas'], ['academy', 'Academy'], ['consultoria', 'Consultoría']], instalacion: 'Instalación', mes: '/mes', usuarios: 'usuarios incluidos',
    pronto: 'Muy pronto', loQuiero: 'Lo quiero', verModulos: 'Ver los módulos', ocultarModulos: 'Ocultar módulos', modulos: 'Módulos que se suman',
    registrado: 'si te registras', gratis: 'Gratis', avisame: 'Avísame', abrir: 'Abrir', curso: 'Ver curso', visita: 'Visita presencial', fuente: 'Fuente' },
  en: { menu: [['sistema', 'Systems'], ['academy', 'Academy'], ['consultoria', 'Consulting']], instalacion: 'Setup', mes: '/mo', usuarios: 'users included',
    pronto: 'Coming soon', loQuiero: 'I want it', verModulos: 'See the modules', ocultarModulos: 'Hide modules', modulos: 'Add-on modules',
    registrado: 'when you sign up', gratis: 'Free', avisame: 'Notify me', abrir: 'Open', curso: 'See course', visita: 'On-site visit', fuente: 'Source' },
}

const titular = { fontWeight: 460, letterSpacing: '-0.028em', lineHeight: 0.98 } as const
const h2 = { fontWeight: 460, letterSpacing: '-0.025em', lineHeight: 1.05 } as const

export default function Superhuman({ k }: { k: KitPagina }) {
  const { d, idioma } = k
  const t = d.textos[idioma]
  const l = L[idioma]
  const [scroll, setScroll] = useState(false)
  const [fijo, setFijo] = useState(false)
  const [verModulos, setVerModulos] = useState(false)
  const heroRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const f = () => setScroll(window.scrollY > 8)
    f(); window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [])
  useEffect(() => {
    const el = heroRef.current
    if (!el || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([e]) => setFijo(!e.isIntersecting), { threshold: 0 })
    io.observe(el); return () => io.disconnect()
  }, [])

  const nombre = (x: ItemCatalogo) => (idioma === 'es' ? x.nombre_es : x.nombre_en)
  const desc = (x: ItemCatalogo) => (idioma === 'es' ? x.descripcion_es : x.descripcion_en)
  const paquetes = d.sistemas.filter((x) => x.tipo === 'paquete')
  const modulos = d.sistemas.filter((x) => x.tipo !== 'paquete')
  const visita = d.sueltos.find((x) => x.codigo === 'VISITA_PRESENCIAL')
  const ver = (s: string) => d.secciones.includes(s as never)
  const orden = (s: string) => ({ order: d.secciones.indexOf(s as never) + 1 })

  const botonVino = 'inline-flex min-h-[48px] items-center justify-center gap-2 px-6 text-base transition-opacity hover:opacity-90'
  const sec = 'mx-auto w-full max-w-[1200px] px-4 sm:px-6'

  const Precio = ({ x }: { x: ItemCatalogo }) => (
    <p className="mt-4 text-sm" style={{ color: C.tinta }}>
      {x.precio_setup > 0 && <><span style={{ color: C.piedra }}>{l.instalacion} </span><b style={{ fontWeight: 540 }}>{formatoUSD(x.precio_setup, idioma)}</b></>}
      {x.precio_setup > 0 && x.precio_mensual > 0 && <span style={{ color: C.piedra }}> · </span>}
      {x.precio_mensual > 0 && <><b style={{ fontWeight: 540 }}>{formatoUSD(x.precio_mensual, idioma)}</b><span style={{ color: C.piedra }}>{l.mes}</span></>}
      {x.usuarios_incluidos > 0 && <span className="block text-xs" style={{ color: C.piedra }}>{x.usuarios_incluidos} {l.usuarios}</span>}
    </p>
  )

  return (
    <div className="min-h-screen antialiased" style={{ background: C.lienzo, color: C.tinta, fontFamily: 'var(--font-inter), Inter, system-ui, sans-serif' }}>
      {/* Cabecera: se desenfoca y muestra su filete al hacer scroll. */}
      <header className="sticky top-0 z-40 transition-colors" style={{ background: scroll ? 'rgba(242,240,235,.78)' : 'transparent', backdropFilter: scroll ? 'blur(12px)' : undefined, WebkitBackdropFilter: scroll ? 'blur(12px)' : undefined, borderBottom: `1px solid ${scroll ? C.filete : 'transparent'}` }}>
        <div className={`${sec} flex h-16 items-center justify-between gap-4`}>
          <a href="#inicio" className="text-base" style={{ fontWeight: 540 }}>{t.nombre}</a>
          <nav className="hidden items-center gap-7 text-sm md:flex" style={{ color: C.piedra }}>
            {l.menu.map(([id, txt]) => <a key={id} href={`#${id}`} className="hover:opacity-70">{txt}</a>)}
          </nav>
          <div className="flex items-center gap-2">
            <div className="flex rounded-full border p-0.5 text-xs" style={{ borderColor: C.filete }} role="group" aria-label="Idioma / Language">
              {(['es', 'en'] as const).map((i) => (
                <button key={i} onClick={() => k.cambiarIdioma(i)} className="min-h-[32px] rounded-full px-2.5 uppercase" aria-pressed={idioma === i}
                  style={{ background: idioma === i ? C.tinta : 'transparent', color: idioma === i ? '#fff' : C.piedra }}>{i}</button>
              ))}
            </div>
            <button onClick={() => k.abrirRegistro('cabecera')} className="hidden min-h-[40px] items-center rounded-2xl px-4 text-sm sm:inline-flex" style={{ background: C.vino, color: '#fff' }}>{t.boton}</button>
          </div>
        </div>
      </header>

      {/* Portada: el texto va arriba, sobre el lienzo; la foto va limpia debajo (ninguna letra sobre la cara). */}
      <section id="inicio" ref={heroRef} className={`${sec} pb-12 pt-10 sm:pt-16`}>
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm" style={{ color: C.piedra }}>{t.cargo}</p>
          <h1 className="mt-4 text-[40px] sm:text-[56px] lg:text-[64px]" style={titular}>{t.titular}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed sm:text-xl" style={{ color: C.piedra }}>{t.subtitulo}</p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button onClick={() => k.abrirRegistro('portada')} className={`${botonVino} w-full rounded-2xl sm:w-auto`} style={{ background: C.vino, color: '#fff' }}>
              {t.boton} <ArrowRight size={18} />
            </button>
            {d.whatsapp && <a {...k.wa('portada')} className={`${botonVino} w-full rounded-2xl sm:w-auto`} style={{ background: C.lila, color: C.tinta }}>{t.boton_secundario}</a>}
          </div>
        </div>

        <div className="relative mx-auto mt-12 max-w-[1100px]">
          <div className="relative overflow-hidden rounded-[24px] sm:rounded-[28px]" style={{ background: `linear-gradient(160deg, ${C.laguna}, ${C.vino})` }}>
            {d.fotos.retrato ? (
              <picture>
                {d.fotos.retrato_movil && <source media="(max-width: 640px)" srcSet={d.fotos.retrato_movil} />}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={d.fotos.retrato} alt={t.nombre} fetchPriority="high" className="block aspect-[4/5] w-full object-cover sm:aspect-[16/9]" style={{ objectPosition: d.fotos.posicion || 'center 30%' }} />
              </picture>
            ) : (
              <div className="flex aspect-[4/5] w-full items-center justify-center sm:aspect-[16/9]">
                {d.vistaPrevia && <p className="px-6 text-center text-sm text-white/80">Aquí va tu retrato cinematográfico (Marketing → Mi página → Fotos).</p>}
              </div>
            )}
          </div>
          {/* Tarjetas del sistema: en escritorio flotan en los bordes; en el celular van debajo, en fila. Sin cifras inventadas. */}
          <div className="mt-4 flex snap-x gap-3 overflow-x-auto pb-2 md:absolute md:inset-0 md:mt-0 md:block md:overflow-visible md:pb-0">
            <TarjetaAgente idioma={idioma} className="md:absolute md:-left-6 md:bottom-10 md:w-[300px]" />
            <TarjetaPipeline idioma={idioma} className="md:absolute md:-right-6 md:top-10 md:w-[280px]" />
            <TarjetaPredio idioma={idioma} className="md:absolute md:-right-4 md:bottom-8 md:w-[270px]" />
          </div>
        </div>
      </section>

      <div className="flex flex-col">
        {ver('pilares') && (
          <section className={`${sec} py-12 sm:py-16`} style={orden('pilares')}>
            <div className="grid gap-4 md:grid-cols-3">
              {t.pilares.map((p) => (
                <div key={p.titulo} className="rounded-2xl border p-6" style={{ background: C.tarjeta, borderColor: C.filete }}>
                  <h3 className="text-xl" style={h2}>{p.titulo}</h3>
                  <p className="mt-3 leading-relaxed" style={{ color: C.piedra }}>{p.texto}</p>
                  {p.enlace && <a href={p.enlace} target="_blank" rel="noopener" className="mt-4 inline-flex items-center gap-1 text-sm" style={{ color: C.violeta }}>{l.abrir} <ArrowRight size={14} /></a>}
                </div>
              ))}
            </div>
          </section>
        )}

        {ver('cifras') && d.cifras.length > 0 && (
          <section className={`${sec} py-8`} style={orden('cifras')}>
            <div className="grid grid-cols-2 gap-6 border-y py-8 md:grid-cols-4" style={{ borderColor: C.filete }}>
              {d.cifras.map((x) => (
                <div key={x.etiqueta} title={`${l.fuente}: ${x.fuente}`}>
                  <p className="text-4xl sm:text-5xl" style={titular}>{x.valor}</p>
                  <p className="mt-2 text-sm" style={{ color: C.piedra }}>{x.etiqueta}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {ver('sistema') && d.sistemas.length > 0 && (
          <section id="sistema" className={`${sec} scroll-mt-20 py-12 sm:py-20`} style={orden('sistema')}>
            <div className="max-w-2xl">
              <h2 className="text-[32px] sm:text-[48px]" style={h2}>{t.sistema_titulo}</h2>
              <p className="mt-4 text-lg leading-relaxed" style={{ color: C.piedra }}>{t.sistema_texto}</p>
            </div>
            <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {paquetes.map((x) => <TarjetaItem key={x.id} x={x} nombre={nombre(x)} desc={desc(x)} l={l} k={k} Precio={Precio} />)}
            </div>
            {modulos.length > 0 && (
              <div className="mt-8">
                <button onClick={() => setVerModulos((v) => !v)} className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border px-5 text-base" style={{ borderColor: C.filete, background: C.tarjeta }} aria-expanded={verModulos}>
                  {verModulos ? l.ocultarModulos : `${l.verModulos} (${modulos.length})`} <ChevronDown size={16} className={verModulos ? 'rotate-180' : ''} />
                </button>
                {verModulos && (
                  <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {modulos.map((x) => <TarjetaItem key={x.id} x={x} nombre={nombre(x)} desc={desc(x)} l={l} k={k} Precio={Precio} />)}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {ver('sueltos') && d.sueltos.length > 0 && (
          <section className={`${sec} py-12`} style={orden('sueltos')}>
            <h2 className="text-[28px] sm:text-[40px]" style={h2}>{t.sueltos_titulo}</h2>
            <p className="mt-3 text-lg" style={{ color: C.piedra }}>{t.sueltos_texto}</p>
            <div className="mt-8 divide-y rounded-2xl border" style={{ background: C.tarjeta, borderColor: C.filete }}>
              {d.sueltos.filter((x) => x.codigo !== 'VISITA_PRESENCIAL').map((x) => {
                const normal = x.precio_unitario ?? 0, reg = x.precio_registrado ?? normal
                return (
                  <div key={x.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between" style={{ borderColor: C.filete }}>
                    <div className="min-w-0">
                      <p className="text-base" style={{ fontWeight: 540 }}>{nombre(x)} {x.estado === 'proximamente' && <span className="ml-1 rounded-full px-2 py-0.5 align-middle text-xs" style={{ background: C.lila }}>{l.pronto}</span>}</p>
                      <p className="mt-1 text-sm" style={{ color: C.piedra }}>{desc(x)}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-4">
                      <p className="text-right text-sm">
                        {normal === 0 ? <b style={{ fontWeight: 540 }}>{l.gratis}</b>
                          : reg < normal ? <><span className="line-through" style={{ color: C.piedra }}>{formatoUSD(normal, idioma)}</span> <b style={{ fontWeight: 540 }}>{formatoUSD(reg, idioma)}</b><span className="block text-xs" style={{ color: C.piedra }}>{l.registrado}</span></>
                          : <b style={{ fontWeight: 540 }}>{formatoUSD(normal, idioma)}</b>}
                      </p>
                      {normal === 0 && d.whatsapp
                        ? <a {...k.wa(x.codigo.toLowerCase())} className="inline-flex min-h-[44px] items-center rounded-2xl px-4 text-sm" style={{ background: C.vino, color: '#fff' }}>{t.consultoria_boton}</a>
                        : <button onClick={() => k.abrirRegistro(x.codigo.toLowerCase())} className="min-h-[44px] rounded-2xl border px-4 text-sm" style={{ borderColor: C.filete }}>{x.estado === 'proximamente' ? l.avisame : l.loQuiero}</button>}
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {ver('regalos') && d.regalos.length > 0 && (
          <section className={`${sec} py-12`} style={orden('regalos')}>
            <h2 className="text-[28px] sm:text-[40px]" style={h2}>{t.regalos_titulo}</h2>
            <p className="mt-3 text-lg" style={{ color: C.piedra }}>{t.regalos_texto}</p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {d.regalos.map((r) => (
                <a key={r.url} href={r.url} target="_blank" rel="noopener" onClick={() => k.clic('clic_regalo')} className="group overflow-hidden rounded-2xl border" style={{ background: C.tarjeta, borderColor: C.filete }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {r.portada && <img src={r.portada} alt="" loading="lazy" className="aspect-[3/2] w-full object-cover" />}
                  <div className="p-5"><p style={{ fontWeight: 540 }}>{r.titulo}</p>{r.texto && <p className="mt-1 text-sm" style={{ color: C.piedra }}>{r.texto}</p>}
                    <span className="mt-3 inline-flex items-center gap-1 text-sm" style={{ color: C.violeta }}>{l.abrir} <ArrowRight size={14} /></span></div>
                </a>
              ))}
            </div>
          </section>
        )}

        {ver('academy') && d.cursos.length > 0 && (
          <section id="academy" className={`${sec} scroll-mt-20 py-12`} style={orden('academy')}>
            <h2 className="text-[28px] sm:text-[40px]" style={h2}>{t.academy_titulo}</h2>
            <p className="mt-3 text-lg" style={{ color: C.piedra }}>{t.academy_texto}</p>
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {d.cursos.map((c) => (
                <a key={c.slug} href={c.url} target="_blank" rel="noopener" onClick={() => k.clic('clic_academy')} className="rounded-2xl border p-6 transition-colors hover:bg-white" style={{ borderColor: C.filete }}>
                  <p className="text-xl" style={h2}>{c.titulo}</p>
                  {c.subtitulo && <p className="mt-2 text-sm leading-relaxed" style={{ color: C.piedra }}>{c.subtitulo}</p>}
                  {c.detalle && <p className="mt-3 text-xs" style={{ color: C.piedra }}>{c.detalle}</p>}
                  <span className="mt-4 inline-flex items-center gap-1 text-sm" style={{ color: C.violeta }}>{l.curso} <ArrowRight size={14} /></span>
                </a>
              ))}
            </div>
          </section>
        )}

        {ver('prueba') && d.testimonios.length > 0 && (
          <section className={`${sec} py-12`} style={orden('prueba')}>
            <h2 className="text-[28px] sm:text-[40px]" style={h2}>{t.prueba_titulo}</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {d.testimonios.map((x) => (
                <figure key={x.nombre} className="rounded-2xl border p-6" style={{ background: C.tarjeta, borderColor: C.filete }}>
                  <blockquote className="leading-relaxed">«{x.texto}»</blockquote>
                  <figcaption className="mt-4 flex items-center gap-3 text-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {x.foto && <img src={x.foto} alt="" loading="lazy" className="h-10 w-10 rounded-full object-cover" />}
                    <span><b style={{ fontWeight: 540 }}>{x.nombre}</b>{x.cargo && <span className="block" style={{ color: C.piedra }}>{x.cargo}</span>}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        {ver('consultoria') && (
          <section id="consultoria" className="scroll-mt-20 py-16 sm:py-24" style={{ ...orden('consultoria'), background: C.laguna, color: '#fff' }}>
            <div className={`${sec} max-w-3xl text-center`}>
              <h2 className="text-[32px] sm:text-[48px]" style={h2}>{t.consultoria_titulo}</h2>
              <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-white/80">{t.consultoria_texto}</p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                {d.whatsapp && <a {...k.wa('consultoria')} className={`${botonVino} w-full rounded-2xl sm:w-auto`} style={{ background: '#fff', color: C.vino }}><MessageCircle size={18} /> {t.consultoria_boton}</a>}
                <button onClick={() => k.abrirRegistro('consultoria')} className={`${botonVino} w-full rounded-2xl border sm:w-auto`} style={{ borderColor: 'rgba(255,255,255,.35)', color: '#fff' }}>{t.boton}</button>
              </div>
              {visita && (visita.precio_unitario ?? 0) > 0 && <p className="mt-5 text-sm text-white/70">{l.visita}: {formatoUSD(visita.precio_unitario ?? 0, idioma)}</p>}
            </div>
          </section>
        )}

        {ver('preguntas') && t.preguntas.length > 0 && (
          <section className={`${sec} max-w-3xl py-16`} style={orden('preguntas')}>
            <div className="divide-y border-y" style={{ borderColor: C.filete }}>
              {t.preguntas.map((q) => (
                <details key={q.p} className="group py-5" style={{ borderColor: C.filete }}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg" style={{ fontWeight: 460 }}>{q.p}<ChevronDown size={18} className="shrink-0 transition-transform group-open:rotate-180" /></summary>
                  <p className="mt-3 leading-relaxed" style={{ color: C.piedra }}>{q.r}</p>
                </details>
              ))}
            </div>
          </section>
        )}
      </div>

      <footer className="pb-28 pt-12 sm:pb-12" style={{ background: C.vino, color: '#fff' }}>
        <div className={`${sec} flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between`}>
          <p><span style={{ fontWeight: 540 }}>{t.nombre}</span> <span className="text-white/70">· {t.pie}</span></p>
          <p className="space-x-4 text-white/70"><a href="/privacidad" className="underline">{idioma === 'es' ? 'Privacidad' : 'Privacy'}</a><a href="/terminos" className="underline">{idioma === 'es' ? 'Términos' : 'Terms'}</a></p>
        </div>
      </footer>

      {/* Barra fija en el celular: aparece cuando la portada sale de pantalla. */}
      <div className={`fixed inset-x-0 bottom-0 z-40 border-t px-4 py-3 transition-transform duration-300 sm:hidden ${fijo ? 'translate-y-0' : 'translate-y-full'}`} style={{ background: 'rgba(242,240,235,.96)', borderColor: C.filete, backdropFilter: 'blur(12px)' }}>
        <button onClick={() => k.abrirRegistro('barra')} className={`${botonVino} w-full rounded-2xl`} style={{ background: C.vino, color: '#fff' }}>{t.boton}</button>
      </div>
    </div>
  )
}

function TarjetaItem({ x, nombre, desc, l, k, Precio }: { x: ItemCatalogo; nombre: string; desc: string; l: (typeof L)['es']; k: KitPagina; Precio: (p: { x: ItemCatalogo }) => React.ReactNode }) {
  return (
    <div className="flex flex-col rounded-2xl border p-6" style={{ background: C.tarjeta, borderColor: C.filete }}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-xl" style={h2}>{nombre}</h3>
        {x.estado !== 'listo' && <span className="shrink-0 rounded-full px-2 py-0.5 text-xs" style={{ background: C.lila }}>{x.estado === 'beta' ? 'Beta' : l.pronto}</span>}
      </div>
      <p className="mt-3 flex-1 text-sm leading-relaxed" style={{ color: C.piedra }}>{desc}</p>
      <Precio x={x} />
      {k.d.whatsapp && <a {...k.wa(x.codigo.toLowerCase(), `${k.d.mensajeWhatsapp} Me interesa: ${nombre}.`)} className="mt-5 inline-flex items-center gap-1 text-sm" style={{ color: C.violeta }}>{l.loQuiero} <ArrowRight size={14} /></a>}
    </div>
  )
}

/* ── Tarjetas ilustrativas del sistema (sin números: nada que parezca un dato real) ── */
const vidrio = { background: 'rgba(255,255,255,.86)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', borderColor: 'rgba(227,227,226,.9)' }

function TarjetaAgente({ idioma, className }: { idioma: 'es' | 'en'; className: string }) {
  const es = idioma === 'es'
  return (
    <div className={`w-[260px] shrink-0 snap-start rounded-2xl border p-4 text-[13px] ${className}`} style={vidrio}>
      <p className="text-xs" style={{ color: C.piedra }}>iAgente AiUDA · WhatsApp</p>
      <p className="mt-3 rounded-xl px-3 py-2" style={{ background: C.lienzo }}>{es ? 'Hola, busco una casa para mi familia en el valle.' : 'Hi, I am looking for a family home in the valley.'}</p>
      <p className="ml-6 mt-2 rounded-xl px-3 py-2 text-white" style={{ background: C.vino }}>{es ? '¡Claro! ¿Para cuándo te gustaría visitarla? Te propongo dos horarios.' : 'Sure! When would you like to visit? Here are two time slots.'}</p>
    </div>
  )
}

function TarjetaPipeline({ idioma, className }: { idioma: 'es' | 'en'; className: string }) {
  const etapas = idioma === 'es' ? ['Nuevo', 'Contactado', 'Cita', 'Cierre'] : ['New', 'Contacted', 'Meeting', 'Closed']
  return (
    <div className={`w-[240px] shrink-0 snap-start rounded-2xl border p-4 text-[13px] ${className}`} style={vidrio}>
      <p className="text-xs" style={{ color: C.piedra }}>{idioma === 'es' ? 'Pipeline con IA' : 'AI pipeline'}</p>
      <div className="mt-3 grid grid-cols-4 gap-1.5">
        {etapas.map((e, i) => (
          <div key={e}><p className="truncate text-[10px]" style={{ color: C.piedra }}>{e}</p>
            {Array.from({ length: 3 - Math.min(i, 2) }).map((_, j) => <div key={j} className="mt-1.5 h-4 rounded" style={{ background: i === 3 ? C.lila : C.filete }} />)}
          </div>
        ))}
      </div>
    </div>
  )
}

function TarjetaPredio({ idioma, className }: { idioma: 'es' | 'en'; className: string }) {
  const filas = idioma === 'es' ? ['Zonificación', 'Pisos permitidos', 'Propietario'] : ['Zoning', 'Allowed floors', 'Owner']
  return (
    <div className={`w-[240px] shrink-0 snap-start rounded-2xl border p-4 text-[13px] ${className}`} style={vidrio}>
      <p className="text-xs" style={{ color: C.piedra }}>{idioma === 'es' ? 'Predio · Municipio de Quito' : 'Lot · Quito cadastre'}</p>
      <div className="mt-3 space-y-2">
        {filas.map((f) => (
          <div key={f} className="flex items-center justify-between gap-3"><span style={{ color: C.piedra }}>{f}</span>
            <span aria-hidden className="h-3 w-16 rounded" style={{ background: C.tinta, filter: 'blur(4px)', opacity: 0.5 }} /></div>
        ))}
      </div>
    </div>
  )
}
