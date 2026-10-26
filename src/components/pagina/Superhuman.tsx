'use client'

// Tema «Superhuman» de la página personal (referencia que eligió Byron: Refero Styles 418b374a…, portada de superhuman.com).
// Estructura fiel al original:
//   · Portada = foto cinematográfica a sangre con cielo. Banda de aviso, menú, titular, subtítulo y botón van SOBRE EL CIELO, en blanco;
//     la persona queda abajo y nunca lleva texto encima (regla de Byron). Tarjetas de vidrio del sistema flotando a los lados (solo escritorio).
//   · Retícula de logos con filetes · encabezado de «suite» con botón de contorno lila · bloques por producto entre franjas rayadas,
//     con etiqueta e icono, titular ligero, enlace violeta subrayado y lista con círculos huecos · banda verde laguna · cierre con
//     degradado de cielo · pie vino.
// Tokens: lienzo #f2f0eb, tinta #292827, piedra #666, filete #e3e3e2, vino #421d24, violeta #714cb6 (solo enlaces), lila #d4c7ff, laguna #0c4243.
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Bot, Building2, CalendarDays, ChevronDown, FileText, GraduationCap, LayoutGrid, Megaphone, MessageCircle, Phone, Search, Sparkles, Wand2 } from 'lucide-react'
import type { KitPagina } from './PaginaPublica'
import type { ColoresRegistro } from './Registro'
import type { ItemCatalogo } from '@/lib/pagina/tipos'
import { formatoUSD } from '@/lib/pagina/precios'

const C = {
  lienzo: '#f2f0eb', tarjeta: '#ffffff', tinta: '#292827', piedra: '#666666', filete: '#e3e3e2',
  vino: '#421d24', violeta: '#714cb6', lila: '#d4c7ff', laguna: '#0c4243', noche: '#1d1726',
}
export const COLORES_SUPERHUMAN: ColoresRegistro = { fondo: C.lienzo, texto: C.tinta, suave: C.piedra, borde: C.filete, boton: C.vino, botonTexto: '#fff', enlace: C.violeta }

// Cielo al anochecer: el fondo cuando todavía no hay retrato (y la base de color detrás de la foto).
const CIELO = 'linear-gradient(180deg, #5b74cf 0%, #7d86d8 32%, #a99ad8 58%, #d8aeb8 80%, #e9c3a6 100%)'
const RAYADO = { backgroundImage: `repeating-linear-gradient(135deg, ${C.filete} 0 1px, transparent 1px 9px)` }

const L = {
  es: { menu: [['sistema', 'Sistemas'], ['herramientas', 'Herramientas'], ['academy', 'Academy'], ['consultoria', 'Consultoría']], instalacion: 'Instalación', mes: '/mes', usuarios: 'usuarios incluidos',
    pronto: 'Muy pronto', loQuiero: 'Lo quiero', masModulos: 'Ver todos los módulos', menosModulos: 'Ocultar módulos', registrado: 'si te registras',
    gratis: 'Gratis', avisame: 'Avísame', abrir: 'Abrir', curso: 'Ver curso', visita: 'Visita presencial', fuente: 'Respaldo', registrarme: 'Regístrate', agendar: 'Agendar', suite: 'Entra al sistema' },
  en: { menu: [['sistema', 'Systems'], ['herramientas', 'Tools'], ['academy', 'Academy'], ['consultoria', 'Consulting']], instalacion: 'Setup', mes: '/mo', usuarios: 'users included',
    pronto: 'Coming soon', loQuiero: 'I want it', masModulos: 'See all modules', menosModulos: 'Hide modules', registrado: 'when you sign up',
    gratis: 'Free', avisame: 'Notify me', abrir: 'Open', curso: 'See course', visita: 'On-site visit', fuente: 'Source', registrarme: 'Sign up', agendar: 'Book a call', suite: 'Enter the system' },
}

const ligero = (px: string, lh = 1) => ({ fontWeight: 460, letterSpacing: '-0.027em', lineHeight: lh, fontSize: px }) as const
const ICONO: Record<string, typeof Bot> = { atencion: MessageCircle, crm: LayoutGrid, vertical: Building2, voz: Phone, ventas: Search, marketing: Megaphone, operacion: FileText, direccion: Sparkles, inmobiliario: Building2 }

export default function Superhuman({ k }: { k: KitPagina }) {
  const { d, idioma } = k
  const t = d.textos[idioma]
  const l = L[idioma]
  const [scroll, setScroll] = useState(false)
  const [fijo, setFijo] = useState(false)
  const [modulos, setModulos] = useState(false)
  const heroRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const f = () => setScroll(window.scrollY > 520)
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
  const carac = (x: ItemCatalogo) => (idioma === 'es' ? x.caracteristicas_es : x.caracteristicas_en) || []
  const paquetes = d.sistemas.filter((x) => x.tipo === 'paquete')
  const resto = d.sistemas.filter((x) => x.tipo !== 'paquete')
  const visita = d.sueltos.find((x) => x.codigo === 'VISITA_PRESENCIAL')
  const ver = (s: string) => d.secciones.includes(s as never)
  const orden = (s: string) => ({ order: d.secciones.indexOf(s as never) + 1 })
  const sec = 'mx-auto w-full max-w-[1200px] px-4 sm:px-8'

  return (
    <div className="min-h-screen antialiased" style={{ background: C.lienzo, color: C.tinta, fontFamily: 'var(--font-inter), Inter, system-ui, sans-serif' }}>
      {/* Menú fijo: aparece al bajar (crema, desenfoque y filete). En la portada va el menú propio, debajo de la banda. */}
      <header className={`fixed inset-x-0 top-0 z-40 transition-transform duration-300 ${scroll ? 'translate-y-0' : '-translate-y-full'}`} style={{ background: 'rgba(242,240,235,.86)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', borderBottom: `1px solid ${C.filete}` }}>
        <Menu k={k} l={l} claro={false} />
      </header>

      {/* ── Portada: foto a sangre con cielo; el texto vive en el cielo ── */}
      <section id="inicio" ref={heroRef} className="relative overflow-hidden lg:m-3 lg:rounded-[22px]" style={{ background: CIELO, color: '#fff' }}>
        {d.fotos.retrato && (
          <picture>
            {d.fotos.retrato_movil && <source media="(max-width: 640px)" srcSet={d.fotos.retrato_movil} />}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={d.fotos.retrato} alt={t.nombre} fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: d.fotos.posicion || 'center 30%' }} />
          </picture>
        )}
        {/* Velo arriba para que el titular se lea sobre cualquier cielo (contraste), sin tocar la cara. */}
        <div aria-hidden className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(29,23,38,.42) 0%, rgba(29,23,38,.18) 30%, rgba(29,23,38,0) 52%)' }} />

        {t.aviso && (
          <div className="relative z-10 px-4 pt-3 lg:px-6">
            <a href={d.cursos[0]?.url || '#academy'} onClick={() => k.clic('clic_academy')} className="mx-auto flex max-w-[1180px] items-center justify-center gap-3 rounded-2xl px-4 py-2.5 text-sm"
              style={{ background: 'rgba(53,24,32,.82)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,.12)' }}>
              <span className="truncate">{t.aviso}</span>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs" style={{ borderColor: 'rgba(255,255,255,.7)' }}>{t.aviso_enlace} <ArrowRight size={13} /></span>
            </a>
          </div>
        )}

        <div className="relative z-10 flex min-h-[640px] flex-col sm:min-h-[760px] lg:min-h-[820px]">
          <Menu k={k} l={l} claro />
          <div className={`${sec} pt-8 text-center sm:pt-12`}>
            <h1 className="mx-auto max-w-[900px] text-[38px] sm:text-[56px] lg:text-[64px]" style={{ ...ligero('', 0.98), fontSize: undefined, textShadow: '0 1px 24px rgba(29,23,38,.25)' }}>{t.titular}</h1>
            <p className="mx-auto mt-5 max-w-[620px] text-[17px] leading-snug sm:text-xl" style={{ color: 'rgba(255,255,255,.88)' }}>{t.subtitulo}</p>
            <div className="mt-8 flex justify-center">
              <BotonNoche onClick={() => k.abrirRegistro('portada')}>{t.boton}</BotonNoche>
            </div>
          </div>
          {/* Tarjetas de vidrio: a los lados, abajo, lejos del centro donde va la cara. Solo escritorio (como el original en celular). */}
          <div className="pointer-events-none relative mt-auto hidden h-[420px] lg:block">
            <div className="absolute bottom-[170px] left-10 flex items-end gap-2"><TarjetaChat idioma={idioma} /><Herramientas /></div>
            <div className="absolute bottom-6 left-24"><TarjetaBandeja idioma={idioma} /></div>
            <div className="absolute bottom-[250px] right-16"><Pildora icono={Wand2}>{idioma === 'es' ? 'Hazlo más formal para un inversionista' : 'Make it more formal for an investor'}</Pildora></div>
            <div className="absolute bottom-16 right-10"><TarjetaDocumento idioma={idioma} /></div>
            <div className="absolute bottom-3 right-[340px]"><Pildora icono={Sparkles}>{idioma === 'es' ? 'Revisado con IA' : 'Checked with AI'}</Pildora></div>
          </div>
        </div>
      </section>

      <div className="flex flex-col">
        {/* Logos: retícula con filetes, como «Trusted by». Solo los que Byron cargue. */}
        {ver('logos') && d.logos.length > 0 && (
          <section className={`${sec} py-14`} style={orden('logos')}>
            <p className="text-center text-sm" style={{ color: C.tinta }}>{t.logos_titulo}</p>
            <div className="mt-8 grid grid-cols-3 border-l border-t sm:grid-cols-6" style={{ borderColor: C.filete }}>
              {d.logos.map((x) => (
                <div key={x.nombre} className="grid h-24 place-items-center border-b border-r px-4" style={{ borderColor: C.filete }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={x.imagen} alt={x.nombre} loading="lazy" className="max-h-8 max-w-full object-contain opacity-80 grayscale" />
                </div>
              ))}
            </div>
          </section>
        )}

        {ver('lote') && d.sueltos.some((x) => x.codigo === 'INFORME_LOTE') && (
          <section id="lote" className={`${sec} scroll-mt-20 py-12`} style={orden('lote')}>
            <Etiqueta icono={Building2}>Municipio de Quito</Etiqueta>
            <h2 className="mt-5 text-[30px] sm:text-[40px]" style={ligero('', 1.05)}>{t.lote_titulo}</h2>
            <p className="mt-3 max-w-2xl text-lg leading-relaxed" style={{ color: C.piedra }}>{t.lote_texto}</p>
            <div className="mt-8">{k.lote}</div>
          </section>
        )}

        {ver('cifras') && d.cifras.length > 0 && (
          <section className={`${sec} py-10`} style={orden('cifras')}>
            <div className="grid grid-cols-2 border-l border-t md:grid-cols-4" style={{ borderColor: C.filete }}>
              {d.cifras.map((x) => (
                <div key={x.etiqueta} className="border-b border-r p-6" style={{ borderColor: C.filete }} title={`${l.fuente}: ${x.fuente}`}>
                  <p className="text-[40px]" style={ligero('', 1)}>{x.valor}</p>
                  <p className="mt-2 text-sm" style={{ color: C.piedra }}>{x.etiqueta}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {ver('pilares') && (
          <section className={`${sec} py-12`} style={orden('pilares')}>
            <Marco>
              <div className="grid md:grid-cols-3">
                {t.pilares.map((p, i) => (
                  <div key={p.titulo} className={`p-6 sm:p-8 ${i ? 'border-t md:border-l md:border-t-0' : ''}`} style={{ borderColor: C.filete }}>
                    <Etiqueta icono={[Building2, Bot, GraduationCap][i] || Sparkles}>{p.titulo}</Etiqueta>
                    <p className="mt-4 leading-relaxed" style={{ color: C.piedra }}>{p.texto}</p>
                    {p.enlace && <Enlace href={p.enlace}>{l.abrir}</Enlace>}
                  </div>
                ))}
              </div>
            </Marco>
          </section>
        )}

        {/* Sistemas: encabezado de «suite» + un bloque por paquete, como Mail / Docs / Go. */}
        {ver('sistema') && d.sistemas.length > 0 && (
          <section id="sistema" className={`${sec} scroll-mt-20 py-12`} style={orden('sistema')}>
            <h2 className="text-[34px] sm:text-[48px]" style={ligero('', 1.02)}>{t.sistema_titulo}</h2>
            <p className="mt-4 max-w-xl text-lg leading-relaxed" style={{ color: C.piedra }}>{t.sistema_texto}</p>
            <button onClick={() => k.abrirRegistro('suite')} className="mt-7 min-h-[48px] rounded-xl border px-5 text-base" style={{ borderColor: C.violeta, color: C.violeta }}>{l.suite}</button>
            <div className="mt-12 space-y-12">
              {paquetes.map((x, i) => <BloqueProducto key={x.id} x={x} i={i} nombre={nombre(x)} desc={desc(x)} carac={carac(x)} l={l} k={k} />)}
            </div>
            {resto.length > 0 && (
              <div className="mt-10">
                <button onClick={() => setModulos((v) => !v)} aria-expanded={modulos} className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border px-5 text-base" style={{ borderColor: C.violeta, color: C.violeta }}>
                  {modulos ? l.menosModulos : `${l.masModulos} (${resto.length})`} <ChevronDown size={16} className={modulos ? 'rotate-180' : ''} />
                </button>
                {modulos && (
                  <Marco className="mt-6">
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3">
                      {resto.map((x) => (
                        <div key={x.id} className="border-b p-6 sm:border-r" style={{ borderColor: C.filete }}>
                          <Etiqueta icono={ICONO[x.categoria] || Sparkles}>{nombre(x)}</Etiqueta>
                          <p className="mt-3 text-sm leading-relaxed" style={{ color: C.piedra }}>{desc(x)}</p>
                          <Precio x={x} l={l} idioma={idioma} />
                          {d.whatsapp && <Enlace {...k.wa(x.codigo.toLowerCase(), `${d.mensajeWhatsapp} Me interesa: ${nombre(x)}.`)}>{l.loQuiero}</Enlace>}
                        </div>
                      ))}
                    </div>
                  </Marco>
                )}
              </div>
            )}
          </section>
        )}

        {ver('sueltos') && d.sueltos.length > 0 && (
          <section id="herramientas" className={`${sec} scroll-mt-20 py-12`} style={orden('sueltos')}>
            <h2 className="text-[30px] sm:text-[40px]" style={ligero('', 1.05)}>{t.sueltos_titulo}</h2>
            <p className="mt-3 max-w-xl text-lg" style={{ color: C.piedra }}>{t.sueltos_texto}</p>
            <Marco className="mt-8">
              {d.sueltos.filter((x) => x.codigo !== 'VISITA_PRESENCIAL').map((x, i) => {
                const normal = x.precio_unitario ?? 0, reg = x.precio_registrado ?? normal
                return (
                  <div key={x.id} className={`flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6 ${i ? 'border-t' : ''}`} style={{ borderColor: C.filete }}>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-[17px]" style={{ fontWeight: 500 }}>{nombre(x)}{x.estado === 'proximamente' && <span className="rounded-md px-2 py-0.5 text-xs" style={{ background: C.lila, color: C.noche }}>{l.pronto}</span>}</p>
                      <p className="mt-1 text-sm" style={{ color: C.piedra }}>{desc(x)}</p>
                    </div>
                    <div className="flex shrink-0 items-center justify-between gap-5 sm:justify-end">
                      <p className="text-sm sm:text-right">
                        {normal === 0 ? <b style={{ fontWeight: 540 }}>{l.gratis}</b>
                          : reg < normal ? <><span className="line-through" style={{ color: C.piedra }}>{formatoUSD(normal, idioma)}</span> <b className="text-base" style={{ fontWeight: 540 }}>{formatoUSD(reg, idioma)}</b><span className="block text-xs" style={{ color: C.piedra }}>{l.registrado}</span></>
                          : <b className="text-base" style={{ fontWeight: 540 }}>{formatoUSD(normal, idioma)}</b>}
                      </p>
                      {normal === 0 && d.whatsapp
                        ? <a {...k.wa(x.codigo.toLowerCase())} className="inline-flex min-h-[44px] items-center rounded-xl px-4 text-sm" style={{ background: C.vino, color: '#fff' }}>{t.consultoria_boton}</a>
                        : <button onClick={() => k.abrirRegistro(x.codigo.toLowerCase())} className="min-h-[44px] rounded-xl border px-4 text-sm" style={{ borderColor: C.violeta, color: C.violeta }}>{x.estado === 'proximamente' ? l.avisame : l.loQuiero}</button>}
                    </div>
                  </div>
                )
              })}
            </Marco>
          </section>
        )}

        {ver('regalos') && d.regalos.length > 0 && (
          <section className={`${sec} py-12`} style={orden('regalos')}>
            <h2 className="text-[30px] sm:text-[40px]" style={ligero('', 1.05)}>{t.regalos_titulo}</h2>
            <p className="mt-3 max-w-xl text-lg" style={{ color: C.piedra }}>{t.regalos_texto}</p>
            <Marco className="mt-8">
              <div className="grid sm:grid-cols-2 lg:grid-cols-3">
                {d.regalos.map((r) => (
                  <a key={r.url} href={r.url} target="_blank" rel="noopener" onClick={() => k.clic('clic_regalo')} className="border-b p-6 transition-colors hover:bg-white sm:border-r" style={{ borderColor: C.filete }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {r.portada && <img src={r.portada} alt="" loading="lazy" className="mb-4 aspect-[3/2] w-full rounded-lg object-cover" />}
                    <Etiqueta icono={FileText}>{r.titulo}</Etiqueta>
                    {r.texto && <p className="mt-3 text-sm leading-relaxed" style={{ color: C.piedra }}>{r.texto}</p>}
                    <span className="mt-4 inline-flex items-center gap-2 text-[15px] underline underline-offset-4" style={{ color: C.violeta }}>{l.abrir} <ArrowRight size={15} /></span>
                  </a>
                ))}
              </div>
            </Marco>
          </section>
        )}

        {ver('academy') && d.cursos.length > 0 && (
          <section id="academy" className={`${sec} scroll-mt-20 py-12`} style={orden('academy')}>
            <h2 className="text-[30px] sm:text-[40px]" style={ligero('', 1.05)}>{t.academy_titulo}</h2>
            <p className="mt-3 max-w-xl text-lg" style={{ color: C.piedra }}>{t.academy_texto}</p>
            <Marco className="mt-8">
              <div className="grid md:grid-cols-2">
                {d.cursos.map((c) => (
                  <a key={c.slug} href={c.url} target="_blank" rel="noopener" onClick={() => k.clic('clic_academy')} className="border-b p-6 transition-colors hover:bg-white sm:p-8 md:border-r" style={{ borderColor: C.filete }}>
                    <Etiqueta icono={GraduationCap}>AiUDA Academy</Etiqueta>
                    <p className="mt-5 text-[26px]" style={ligero('', 1.1)}>{c.titulo}</p>
                    {c.subtitulo && <p className="mt-3 leading-relaxed" style={{ color: C.piedra }}>{c.subtitulo}</p>}
                    {c.detalle && <p className="mt-3 flex items-center gap-2 text-sm" style={{ color: C.piedra }}><CalendarDays size={14} /> {c.detalle}</p>}
                    <span className="mt-5 inline-flex items-center gap-2 text-[15px] underline underline-offset-4" style={{ color: C.violeta }}>{l.curso} <ArrowRight size={15} /></span>
                  </a>
                ))}
              </div>
            </Marco>
          </section>
        )}

        {ver('prueba') && d.testimonios.length > 0 && (
          <section className={`${sec} py-12`} style={orden('prueba')}>
            <h2 className="text-[30px] sm:text-[40px]" style={ligero('', 1.05)}>{t.prueba_titulo}</h2>
            <Marco className="mt-8">
              <div className="grid md:grid-cols-3">
                {d.testimonios.map((x) => (
                  <figure key={x.nombre} className="border-b p-6 md:border-r" style={{ borderColor: C.filete }}>
                    <blockquote className="text-[17px] leading-relaxed">«{x.texto}»</blockquote>
                    <figcaption className="mt-5 flex items-center gap-3 text-sm">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {x.foto && <img src={x.foto} alt="" loading="lazy" className="h-10 w-10 rounded-full object-cover" />}
                      <span><b style={{ fontWeight: 540 }}>{x.nombre}</b>{x.cargo && <span className="block" style={{ color: C.piedra }}>{x.cargo}</span>}</span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </Marco>
          </section>
        )}

        {/* Banda verde laguna: el «Becoming Superhuman.» del original, para la consultoría. */}
        {ver('consultoria') && (
          <section id="consultoria" className="mt-10 scroll-mt-20" style={{ ...orden('consultoria'), background: C.laguna, color: '#fff' }}>
            <div className={`${sec} py-16 sm:py-24`}>
              <h2 className="max-w-2xl text-[34px] sm:text-[48px]" style={ligero('', 1.02)}>{t.consultoria_titulo}</h2>
              <p className="mt-5 max-w-xl text-lg leading-relaxed" style={{ color: 'rgba(255,255,255,.82)' }}>{t.consultoria_texto}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                {d.whatsapp && <a {...k.wa('consultoria')} className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-5 text-base" style={{ borderColor: 'rgba(255,255,255,.75)' }}><MessageCircle size={17} /> {t.consultoria_boton}</a>}
              </div>
              {visita && (visita.precio_unitario ?? 0) > 0 && <p className="mt-5 text-sm" style={{ color: 'rgba(255,255,255,.65)' }}>{l.visita}: {formatoUSD(visita.precio_unitario ?? 0, idioma)}</p>}
            </div>
          </section>
        )}

        {ver('preguntas') && t.preguntas.length > 0 && (
          <section className={`${sec} max-w-3xl py-16`} style={orden('preguntas')}>
            <div className="border-t" style={{ borderColor: C.filete }}>
              {t.preguntas.map((q) => (
                <details key={q.p} className="group border-b py-5" style={{ borderColor: C.filete }}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg" style={{ fontWeight: 460 }}>{q.p}<ChevronDown size={18} className="shrink-0 transition-transform group-open:rotate-180" /></summary>
                  <p className="mt-3 leading-relaxed" style={{ color: C.piedra }}>{q.r}</p>
                </details>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Cierre con degradado de cielo, como «AI that works everywhere you work». */}
      <section className="relative overflow-hidden" style={{ background: 'linear-gradient(100deg, #d9e6ff 0%, #8fb4f2 28%, #6f86e6 58%, #5a4fd8 100%)' }}>
        <div className={`${sec} py-20 sm:py-28`}>
          <h2 className="max-w-xl text-[38px] sm:text-[56px]" style={{ ...ligero('', 0.98), color: C.noche }}>{t.cierre_titulo}</h2>
          <button onClick={() => k.abrirRegistro('cierre')} className="mt-9 min-h-[52px] rounded-xl bg-white px-6 text-base" style={{ color: C.noche, fontWeight: 500 }}>{t.cierre_boton}</button>
        </div>
      </section>

      <footer style={{ background: C.vino, color: '#fff' }}>
        <div className={`${sec} grid gap-10 pb-28 pt-14 sm:grid-cols-3 sm:pb-14`}>
          <div>
            <p className="flex items-center gap-2 text-[15px] uppercase tracking-[0.14em]" style={{ fontWeight: 600 }}>{t.nombre}</p>
            <p className="mt-3 text-sm" style={{ color: 'rgba(255,255,255,.75)' }}>{t.cargo}</p>
            <p className="mt-1 text-sm" style={{ color: 'rgba(255,255,255,.6)' }}>{t.pie}</p>
          </div>
          <div className="space-y-2.5 text-sm">
            <p style={{ fontWeight: 600 }}>{idioma === 'es' ? 'Explora' : 'Explore'}</p>
            {l.menu.map(([id, txt]) => <a key={id} href={`#${id}`} className="block" style={{ color: 'rgba(255,255,255,.75)' }}>{txt}</a>)}
          </div>
          <div className="space-y-2.5 text-sm">
            <p style={{ fontWeight: 600 }}>Legal</p>
            <a href="/privacidad" className="block" style={{ color: 'rgba(255,255,255,.75)' }}>{idioma === 'es' ? 'Privacidad' : 'Privacy'}</a>
            <a href="/terminos" className="block" style={{ color: 'rgba(255,255,255,.75)' }}>{idioma === 'es' ? 'Términos' : 'Terms'}</a>
          </div>
        </div>
      </footer>

      {/* Barra fija en el celular cuando la portada sale de pantalla. */}
      <div className={`fixed inset-x-0 bottom-0 z-40 border-t px-4 py-3 transition-transform duration-300 sm:hidden ${fijo ? 'translate-y-0' : 'translate-y-full'}`} style={{ background: 'rgba(242,240,235,.94)', borderColor: C.filete, backdropFilter: 'blur(12px)' }}>
        <BotonNoche ancho onClick={() => k.abrirRegistro('barra')}>{t.boton}</BotonNoche>
      </div>
    </div>
  )
}

/* ── Piezas del tema ── */

function Menu({ k, l, claro }: { k: KitPagina; l: (typeof L)['es']; claro: boolean }) {
  const t = k.d.textos[k.idioma]
  const iniciales = t.nombre.split(' ').map((p) => p[0]).slice(0, 2).join('')
  return (
    <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-8" style={{ color: claro ? '#fff' : C.tinta }}>
      <a href="#inicio" className="flex min-w-0 items-center gap-2 text-[13px] uppercase tracking-[0.14em] sm:text-[15px]" style={{ fontWeight: 600 }}>
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-[11px] tracking-normal" style={{ background: claro ? 'rgba(255,255,255,.92)' : C.tinta, color: claro ? C.noche : '#fff' }}>{iniciales}</span>
        <span className="truncate">{t.nombre}</span>
      </a>
      <nav className="hidden items-center gap-7 text-sm lg:flex" style={{ opacity: 0.92 }}>
        {l.menu.map(([id, txt]) => <a key={id} href={`#${id}`} className="hover:opacity-70">{txt}</a>)}
      </nav>
      <div className="flex shrink-0 items-center gap-2 text-sm sm:gap-3">
        <div className="flex text-xs" role="group" aria-label="Idioma / Language">
          {(['es', 'en'] as const).map((i) => (
            <button key={i} onClick={() => k.cambiarIdioma(i)} aria-pressed={k.idioma === i} className="min-h-[32px] px-1.5 uppercase" style={{ opacity: k.idioma === i ? 1 : 0.55, fontWeight: k.idioma === i ? 600 : 400 }}>{i}</button>
          ))}
        </div>
        {k.d.whatsapp && <a {...k.wa('menu')} className="hidden hover:opacity-70 sm:inline">{l.agendar}</a>}
        {k.pase && <button onClick={k.abrirCompras} className="hidden hover:opacity-70 sm:inline">{k.idioma === 'es' ? 'Mis compras' : 'My purchases'}</button>}
        <button onClick={() => k.abrirRegistro('menu')} className="min-h-[36px] rounded-lg px-3 text-sm" style={{ background: C.lila, color: C.noche, fontWeight: 500 }}>{l.registrarme}</button>
      </div>
    </div>
  )
}

/** El botón del original: casi negro, borde lila tenue y un cuadro violeta con la flecha. */
function BotonNoche({ children, onClick, ancho }: { children: React.ReactNode; onClick: () => void; ancho?: boolean }) {
  return (
    <button onClick={onClick} className={`inline-flex min-h-[52px] items-center justify-between gap-4 rounded-xl py-1.5 pl-5 pr-1.5 text-base text-white transition-transform hover:-translate-y-px ${ancho ? 'w-full' : ''}`}
      style={{ background: C.noche, border: '1px solid rgba(212,199,255,.35)', fontWeight: 500 }}>
      <span>{children}</span>
      <span className="grid h-10 w-12 place-items-center rounded-lg" style={{ background: 'linear-gradient(135deg, #6a4fd6, #9d86f0)' }}><ArrowRight size={18} /></span>
    </button>
  )
}

/** Marco con franjas rayadas arriba y abajo y filetes a los lados (el «plano» del original). */
function Marco({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`border-x ${className}`} style={{ borderColor: C.filete }}>
      <div className="h-6 border-y" style={{ ...RAYADO, borderColor: C.filete }} />
      <div style={{ background: 'rgba(255,255,255,.35)' }}>{children}</div>
      <div className="h-6 border-y" style={{ ...RAYADO, borderColor: C.filete }} />
    </div>
  )
}

function Etiqueta({ icono: Icono, children }: { icono: typeof Bot; children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-2.5 text-[17px]" style={{ fontWeight: 500 }}>
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md" style={{ background: C.lila, color: C.vino }}><Icono size={15} /></span>
      {children}
    </p>
  )
}

function Enlace({ children, ...a }: { children: React.ReactNode; href?: string; target?: string; rel?: string; onClick?: () => void }) {
  return <a {...a} className="mt-5 inline-flex items-center gap-2 text-[15px] underline underline-offset-4" style={{ color: C.violeta }}>{children} <ArrowRight size={15} /></a>
}

function Precio({ x, l, idioma }: { x: ItemCatalogo; l: (typeof L)['es']; idioma: 'es' | 'en' }) {
  if (!x.precio_setup && !x.precio_mensual) return null
  return (
    <p className="mt-4 text-sm">
      {x.precio_setup > 0 && <><span style={{ color: C.piedra }}>{l.instalacion} </span><b style={{ fontWeight: 540 }}>{formatoUSD(x.precio_setup, idioma)}</b></>}
      {x.precio_setup > 0 && x.precio_mensual > 0 && <span style={{ color: C.piedra }}> · </span>}
      {x.precio_mensual > 0 && <><b style={{ fontWeight: 540 }}>{formatoUSD(x.precio_mensual, idioma)}</b><span style={{ color: C.piedra }}>{l.mes}</span></>}
      {x.usuarios_incluidos > 0 && <span className="block text-xs" style={{ color: C.piedra }}>{x.usuarios_incluidos} {l.usuarios}</span>}
    </p>
  )
}

/** Un bloque por sistema: texto con lista de círculos huecos y, al lado, una ventana del producto sobre un degradado. */
function BloqueProducto({ x, i, nombre, desc, carac, l, k }: { x: ItemCatalogo; i: number; nombre: string; desc: string; carac: string[]; l: (typeof L)['es']; k: KitPagina }) {
  const fondos = ['linear-gradient(135deg,#f6c9d0 0%,#9db8f0 55%,#6d7fe0 100%)', 'linear-gradient(135deg,#bfe3a8 0%,#5fb7b0 45%,#5a6fe0 100%)', 'linear-gradient(135deg,#ffd9b0 0%,#e5a3c4 50%,#7d6be0 100%)']
  return (
    <Marco>
      <div className={`grid lg:grid-cols-2 ${i % 2 ? 'lg:[&>*:first-child]:order-2' : ''}`}>
        <div className="p-6 sm:p-10">
          <Etiqueta icono={ICONO[x.categoria] || Sparkles}>{nombre}</Etiqueta>
          <p className="mt-6 text-[28px] sm:text-[36px]" style={ligero('', 1.08)}>{desc}</p>
          <Precio x={x} l={l} idioma={k.idioma} />
          {k.d.whatsapp && <Enlace {...k.wa(x.codigo.toLowerCase(), `${k.d.mensajeWhatsapp} Me interesa: ${nombre}.`)}>{l.loQuiero}</Enlace>}
          {carac.length > 0 && (
            <ul className="mt-8 space-y-4">
              {carac.slice(0, 6).map((c) => <li key={c} className="flex items-start gap-3 text-[16px]"><span className="mt-1.5 h-3.5 w-3.5 shrink-0 rounded-full border" style={{ borderColor: C.tinta }} />{c}</li>)}
            </ul>
          )}
        </div>
        <div className="relative min-h-[300px] overflow-hidden lg:min-h-full" style={{ background: fondos[i % fondos.length] }}>
          <div className="absolute inset-x-6 top-10 rounded-xl border bg-white/95 p-4 text-[12px] shadow-sm sm:inset-x-10" style={{ borderColor: 'rgba(255,255,255,.8)' }}>
            <div className="mb-3 flex gap-1.5"><span className="h-2 w-2 rounded-full bg-[#e3e3e2]" /><span className="h-2 w-2 rounded-full bg-[#e3e3e2]" /><span className="h-2 w-2 rounded-full bg-[#e3e3e2]" /></div>
            <p style={{ fontWeight: 600 }}>{nombre}</p>
            <div className="mt-3 space-y-2">
              {(carac.length ? carac : [desc]).slice(0, 4).map((c, j) => (
                <div key={c} className="flex items-center gap-2 rounded-md px-2 py-1.5" style={{ background: j === 0 ? '#f3efff' : C.lienzo }}>
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: j === 0 ? C.violeta : C.piedra }} /><span className="truncate" style={{ color: C.tinta }}>{c}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Marco>
  )
}

/* ── Vidrio del original: lila translúcido con desenfoque, sin sombra dura. Ilustrativas: sin cifras. ── */
const vidrio = { background: 'rgba(236,232,250,.58)', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)', border: '1px solid rgba(255,255,255,.55)', color: C.tinta }

function TarjetaChat({ idioma }: { idioma: 'es' | 'en' }) {
  const es = idioma === 'es'
  return (
    <div className="w-[300px] rounded-2xl p-4 text-[12.5px] leading-relaxed" style={vidrio}>
      <Bot size={15} style={{ color: C.vino }} />
      <p className="mt-2">{es ? 'Veo que estás hablando con un lead interesado en una casa en el valle. ¿Le propongo una visita?' : 'I see you are talking to a lead interested in a house in the valley. Shall I propose a visit?'}</p>
      <p className="ml-auto mt-3 w-fit rounded-xl px-3 py-1.5 text-white" style={{ background: C.vino }}>{es ? 'sí' : 'yes'}</p>
      <p className="mt-3">{es ? 'Tiene libre:' : 'Available:'}</p>
      <div className="mt-1.5 flex gap-2 text-[11px]"><span className="rounded-md bg-white/70 px-2 py-1">{es ? 'Sábado · mañana' : 'Saturday · morning'}</span><span className="rounded-md bg-white/70 px-2 py-1">{es ? 'Lunes · tarde' : 'Monday · afternoon'}</span></div>
      <div className="mt-3 flex items-center justify-between rounded-lg bg-white/80 px-3 py-2 text-[11.5px]" style={{ color: C.piedra }}>{es ? 'agéndala el sábado' : 'book it Saturday'} <ArrowRight size={12} /></div>
    </div>
  )
}

function Herramientas() {
  return (
    <div className="flex flex-col gap-3 rounded-2xl px-2 py-3" style={vidrio}>
      {[Bot, MessageCircle, Search, Phone, CalendarDays].map((I, j) => <I key={j} size={15} style={{ color: C.vino }} />)}
    </div>
  )
}

function TarjetaBandeja({ idioma }: { idioma: 'es' | 'en' }) {
  const es = idioma === 'es'
  const filas = es
    ? [['Lead · Cumbayá', 'Pidió visita para el sábado'], ['Constructora', 'Cotización de cabina lista'], ['Inversionista', 'Quiere el dossier del proyecto'], ['Lead · Tumbaco', 'Respondió al seguimiento']]
    : [['Lead · Cumbayá', 'Asked for a Saturday visit'], ['Builder', 'Cabin quote ready'], ['Investor', 'Wants the project deck'], ['Lead · Tumbaco', 'Replied to the follow-up']]
  return (
    <div className="w-[400px] rounded-2xl p-4 text-[12px]" style={vidrio}>
      <div className="mb-2 flex gap-4" style={{ color: C.piedra }}><b style={{ color: C.tinta, fontWeight: 600 }}>{es ? 'Importantes' : 'Important'}</b><span>{es ? 'Citas' : 'Meetings'}</span><span>{es ? 'Cotizaciones' : 'Quotes'}</span><span>{es ? 'Otros' : 'Other'}</span></div>
      {filas.map(([a, b]) => <div key={a} className="flex gap-4 border-t py-1.5" style={{ borderColor: 'rgba(255,255,255,.6)' }}><span className="w-28 shrink-0" style={{ fontWeight: 500 }}>{a}</span><span className="truncate" style={{ color: C.piedra }}>{b}</span></div>)}
    </div>
  )
}

function TarjetaDocumento({ idioma }: { idioma: 'es' | 'en' }) {
  const es = idioma === 'es'
  return (
    <div className="w-[330px] rounded-2xl p-4 text-[12.5px] leading-relaxed" style={vidrio}>
      <div className="flex items-center justify-between text-[11px]" style={{ color: C.piedra }}><span className="flex items-center gap-1.5"><FileText size={12} /> {es ? 'Propuesta · CREATOR' : 'Proposal · CREATOR'}</span><span>{es ? 'Compartir' : 'Share'}</span></div>
      <p className="mt-2" style={{ fontWeight: 600 }}>{es ? 'Sistema de IA para tu inmobiliaria' : 'AI system for your agency'}</p>
      <p className="mt-1.5" style={{ color: C.tinta }}>
        {es ? 'Tus leads esperan horas por una respuesta. ' : 'Your leads wait hours for a reply. '}
        <span className="rounded px-0.5" style={{ background: 'rgba(113,76,182,.18)' }}>{es ? 'Un agente de WhatsApp responde al instante, califica y agenda' : 'A WhatsApp agent replies instantly, qualifies and books'}</span>
        {es ? ' mientras tu equipo se dedica a cerrar.' : ' while your team focuses on closing.'}
      </p>
      <div className="mt-3 flex gap-3 border-t pt-2 text-[11px]" style={{ borderColor: 'rgba(255,255,255,.6)', color: C.piedra }}><b>B</b><i>I</i><u>U</u><s>S</s><span>≡</span></div>
    </div>
  )
}

function Pildora({ icono: I, children }: { icono: typeof Bot; children: React.ReactNode }) {
  return <div className="flex items-center gap-2 rounded-full px-3.5 py-2 text-[12px]" style={vidrio}><I size={13} style={{ color: C.vino }} />{children}</div>
}
