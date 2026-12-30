'use client'

// Landing de un producto (crm.321archlab.com/<slug>/<producto>). Byron, 2026-10-28: «cada servicio, cada módulo y nivel del CRM con
// su landing… que informe, efecto wow… el precio alto debe parecer una ganga… más livianas y rápidas, una sola página, máximo un scroll».
// Liviana: sin 3D, sin GSAP ni scroll suavizado; solo CSS y un contador. Misma paleta y tipografía que la página.
// El precio se ve barato por cuentas reales, nunca por números inventados (regla C): lo que cuesta al día, lo que costaría por
// separado y cuánto baja la instalación con contrato. Si una cuenta no favorece, no aparece.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import type { KitPagina } from './PaginaPublica'
import type { ItemCatalogo } from '@/lib/pagina/tipos'
import { formatoUSD } from '@/lib/pagina/precios'
import { masImpuestos } from '@/lib/pagina/impuestos'
import { ganga, nombreCategoria, rutaProducto, vecinos } from '@/lib/pagina/producto'
import { CINE as C } from './cine/colores'
import { marcar } from '@/lib/pagina/rastreo'
import { AGENDABLES } from '@/lib/pagina/agenda'
import { DIAGNOSTICO_IA } from '@/lib/pagina/diagnostico'

const ANTON = 'var(--font-anton), Impact, sans-serif'
const SERIF = 'var(--font-serif-cine), Georgia, serif'
const MANO = 'var(--font-mano), cursive'
const MONO = 'var(--font-mono-cine), ui-monospace, monospace'

const L = {
  es: {
    volver: 'Volver a la página', nivel: 'Nivel', modulo: 'Módulo', servicio: 'Servicio', suelto: 'Al instante', loQuiero: 'Lo quiero', pregunta: 'Tengo una pregunta',
    instalacion: 'Instalación', unico: 'pago único', unicoTitulo: 'Inversión · pago único', mes: '/mes', alDia: 'al día', sonAlDia: 'Son', primerAnio: 'El primer año completo, instalación incluida:',
    separado: 'Comprado por separado', ahorras: 'Te ahorras', enInstalacion: 'en la instalación', contrato: 'Instalación según el contrato',
    contratos: { anual: '1 año', bienal: '2 años', trienal: '3 años' }, masBaja: 'la más baja',
    trae: 'Lo que trae', traeNivel: 'Lo que trae este nivel, módulo por módulo', total: 'Por separado', enEste: 'En este nivel',
    dentro: 'También viene dentro de', semanas: (n: number) => `Funcionando en ${n} ${n === 1 ? 'semana' : 'semanas'}`, dura: (n: number) => `${n} ${n === 1 ? 'semana' : 'semanas'} de trabajo contigo`, duranteSemanas: (n: number) => `repartido en las ${n} semanas que dura`, usuarios: (n: number) => `${n} usuarios incluidos`,
    incluido: (n: string, u: string) => `${n} ${u} al mes incluidos`, gratis: 'Gratis', registrado: 'si te registras', promo: 'Precio de promoción', normal: 'Precio normal',
    anterior: 'Anterior', siguiente: 'Siguiente', saludo: (n: string) => `Hola, vengo de la página de ${n}.`, interesa: 'Me interesa', duda: 'Tengo una pregunta sobre',
    estados: { listo: 'Disponible hoy', beta: 'En prueba', proximamente: 'Muy pronto' },
  },
  en: {
    volver: 'Back to the page', nivel: 'Level', modulo: 'Module', servicio: 'Service', suelto: 'Instant', loQuiero: 'I want it', pregunta: 'I have a question',
    instalacion: 'Setup', unico: 'one-time', unicoTitulo: 'Investment · one-time', mes: '/mo', alDia: 'a day', sonAlDia: "That's", primerAnio: 'The whole first year, setup included:',
    separado: 'Bought separately', ahorras: 'You save', enInstalacion: 'on setup', contrato: 'Setup by contract length',
    contratos: { anual: '1 year', bienal: '2 years', trienal: '3 years' }, masBaja: 'lowest',
    trae: "What's inside", traeNivel: 'What this level includes, module by module', total: 'Separately', enEste: 'In this level',
    dentro: 'Also included in', semanas: (n: number) => `Up and running in ${n} ${n === 1 ? 'week' : 'weeks'}`, dura: (n: number) => `${n} ${n === 1 ? 'week' : 'weeks'} working with you`, duranteSemanas: (n: number) => `spread over the ${n} weeks it lasts`, usuarios: (n: number) => `${n} users included`,
    incluido: (n: string, u: string) => `${n} ${u} a month included`, gratis: 'Free', registrado: 'when you sign up', promo: 'Promo price', normal: 'Regular price',
    anterior: 'Previous', siguiente: 'Next', saludo: (n: string) => `Hi, I come from ${n}'s page.`, interesa: "I'm interested in", duda: 'I have a question about',
    estados: { listo: 'Available today', beta: 'In beta', proximamente: 'Coming soon' },
  },
}

/** Cuenta desde 0 hasta el precio al abrir (con «reducir movimiento», el número queda quieto). */
function useContador(fin: number, ms = 1300) {
  const [v, setV] = useState(fin)
  useEffect(() => {
    if (!fin || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(fin); return }
    let id = 0
    const t0 = performance.now()
    const paso = (t: number) => {
      const p = Math.min(1, (t - t0) / ms)
      setV(Math.round(fin * (1 - Math.pow(1 - p, 4))))
      if (p < 1) id = requestAnimationFrame(paso)
    }
    setV(0); id = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(id)
  }, [fin, ms])
  return v
}

/** Pila de capas en isométrico: una por nivel, la de esta landing encendida. */
function Capas({ n, i }: { n: number; i: number }) {
  const alto = 26, sep = 10
  return (
    <svg viewBox={`0 0 220 ${n * (alto + sep) + 90}`} className="h-full w-full" aria-hidden>
      {Array.from({ length: n }, (_, k) => {
        const y = (n - 1 - k) * (alto + sep) + 30
        const on = k === i, bajo = k < i
        const color = on ? C.lima : bajo ? 'rgba(212,255,58,.32)' : 'rgba(232,243,255,.16)'
        return (
          <g key={k} className="lp-capa" style={{ animationDelay: `${0.15 + k * 0.12}s` }}>
            <path d={`M110 ${y} L200 ${y + 26} L110 ${y + 52} L20 ${y + 26} Z`} fill={on ? 'rgba(212,255,58,.22)' : 'rgba(7,9,13,.9)'} stroke={color} strokeWidth={on ? 2 : 1} />
            <path d={`M20 ${y + 26} L20 ${y + 26 + alto * 0.5} L110 ${y + 52 + alto * 0.5} L200 ${y + 26 + alto * 0.5} L200 ${y + 26}`} fill="none" stroke={color} strokeWidth={on ? 2 : 1} />
            {on && <path d={`M110 ${y} L200 ${y + 26} L110 ${y + 52} L20 ${y + 26} Z`} fill="none" stroke={C.lima} strokeWidth={6} opacity={0.25} style={{ filter: 'blur(6px)' }} />}
          </g>
        )
      })}
    </svg>
  )
}

export default function LandingProducto({ k, x, vp }: { k: KitPagina; x: ItemCatalogo; vp: string | null }) {
  const { d, idioma } = k
  const l = L[idioma], t = d.textos[idioma]
  const catalogo = useMemo(() => [...d.sistemas, ...d.sueltos], [d.sistemas, d.sueltos])
  const g = useMemo(() => ganga(x, catalogo, d.descuentos), [x, catalogo, d.descuentos])
  const v = useMemo(() => vecinos(x, catalogo), [x, catalogo])
  const nombre = (y: ItemCatalogo) => (idioma === 'es' ? y.nombre_es : y.nombre_en)
  const desc = idioma === 'es' ? x.descripcion_es : x.descripcion_en
  const carac = (idioma === 'es' ? x.caracteristicas_es : x.caracteristicas_en) || []
  const q = (() => { const p = new URLSearchParams(); if (vp) p.set('vp', vp); if (idioma === 'en') p.set('lang', 'en'); const s = p.toString(); return s ? `?${s}` : '' })()
  const ir = (y: ItemCatalogo) => `/${d.slug}/${rutaProducto(y.codigo)}${q}`
  const ancla = x.tipo === 'paquete' ? '#sistema' : x.tipo === 'modulo' ? '#modulos' : x.tipo === 'servicio' ? '#servicios' : x.codigo === 'INFORME_LOTE' ? '#lote' : '#mas'
  const inicio = `/${d.slug}${q}`
  // Los niveles que traen este módulo (para que vea que también viene dentro de algo más grande).
  const dentro = x.tipo === 'modulo' ? d.sistemas.filter((y) => y.tipo === 'paquete' && (y.incluye || []).includes(x.codigo)) : []
  const rotulo = x.tipo === 'paquete' ? `${l.nivel} ${String(v.i + 1).padStart(2, '0')} / ${String(v.grupo.length).padStart(2, '0')}` : x.tipo === 'modulo' ? `${l.modulo} · ${nombreCategoria(x.categoria, idioma)}` : x.tipo === 'servicio' ? l.servicio : l.suelto
  const grande = x.tipo === 'suelto' ? (g.suelto ? Math.min(g.suelto.normal, g.suelto.registrado) : 0) : x.precio_setup || x.precio_mensual
  const cuenta = useContador(grande)
  const mejor = g.contratos.length ? g.contratos[g.contratos.length - 1] : null

  // El botón principal: pedir (si se vende aquí mismo), WhatsApp con el producto escrito o el registro.
  const saludo = l.saludo(t.nombre)
  const quiero = (() => {
    const ref = rutaProducto(x.codigo)
    // La mentoría (servicio) también se paga y se agenda sola aquí mismo.
    if (x.tipo !== 'suelto' && AGENDABLES[x.codigo] && k.pedible(x.codigo)) return { onClick: () => k.pedir(x.codigo) }
    if (x.tipo === 'suelto') {
      if (x.codigo === 'INFORME_LOTE') return { href: `/${d.slug}${q}#lote` }
      // Diagnóstico gratis con IA: registro y directo a su formulario en CREATOR (doc 35 §21).
      if (x.codigo === DIAGNOSTICO_IA && k.pedible(x.codigo)) return { onClick: () => k.pedir(x.codigo) }
      // Lo que se agenda solo (diagnóstico, visita) va a pagar y elegir horario, aunque esté en $0 (doc 35 §19).
      if (AGENDABLES[x.codigo] && k.pedible(x.codigo)) return { onClick: () => k.pedir(x.codigo) }
      if (g.suelto?.normal === 0 && d.whatsapp) return k.wa(ref, `${saludo} ${l.interesa}: ${nombre(x)}.`)
      if (k.pedible(x.codigo)) return { onClick: () => k.pedir(x.codigo) }
    }
    if (d.whatsapp) return k.wa(ref, `${saludo} ${l.interesa}: ${nombre(x)}.`)
    return { onClick: () => k.abrirRegistro(ref) }
  })()
  const preguntar = d.whatsapp ? k.wa(`${rutaProducto(x.codigo)}-duda`, `${saludo} ${l.duda} ${nombre(x)}.`) : null

  // Lo de la segunda pantalla entra al aparecer.
  const raiz = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const els = raiz.current?.querySelectorAll('[data-entra]')
    if (!els?.length) return
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.setAttribute('data-visto', ''); io.unobserve(e.target) } }), { threshold: 0.15 })
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [x.codigo])

  const Boton = ({ claro = false }: { claro?: boolean }) => {
    const q0 = quiero as { href?: string; target?: string; rel?: string; onClick?: () => void }
    const p = { ...q0, onClick: () => { marcar('lo_quiero', x.codigo); q0.onClick?.() } }
    const cls = 'group inline-flex min-h-[56px] items-center justify-center gap-3 rounded-full px-7 text-[16px] transition-transform hover:scale-[1.03]'
    const st = claro ? { background: C.tinta, color: C.lima, fontWeight: 600 } : { background: C.lima, color: C.tinta, fontWeight: 600, boxShadow: '0 0 40px rgba(212,255,58,.35)' }
    const flecha = <span className="grid h-8 w-8 place-items-center rounded-full transition-transform group-hover:rotate-45" style={{ background: claro ? C.lima : C.tinta, color: claro ? C.tinta : C.lima }}><ArrowUpRight size={16} /></span>
    return p.href ? <a href={p.href} target={p.target} rel={p.rel} onClick={p.onClick} className={cls} style={st}>{l.loQuiero}{flecha}</a>
      : <button onClick={p.onClick} className={cls} style={st}>{l.loQuiero}{flecha}</button>
  }

  const datos = [
    x.semanas && x.tipo !== 'suelto' ? (x.tipo === 'servicio' ? l.dura(x.semanas) : l.semanas(x.semanas)) : '',
    x.usuarios_incluidos > 1 ? l.usuarios(x.usuarios_incluidos) : '',
    x.volumen?.incluido ? l.incluido(x.volumen.incluido.toLocaleString(idioma === 'es' ? 'es-EC' : 'en-US'), idioma === 'es' ? x.volumen.unidad_es : x.volumen.unidad_en) : '',
  ].filter(Boolean)
  const palabras = nombre(x).split(' ')

  return (
    <div ref={raiz} className="relative min-h-[100svh] overflow-x-clip" style={{ background: C.noche, color: C.hielo }}>
      {/* Plano de fondo: retícula fina y un halo lima detrás del precio. */}
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ backgroundImage: 'linear-gradient(rgba(159,216,255,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(159,216,255,.05) 1px, transparent 1px)', backgroundSize: '56px 56px', maskImage: 'radial-gradient(120% 80% at 70% 30%, #000 30%, transparent 75%)' }} />
      <div aria-hidden className="lp-halo pointer-events-none absolute right-[-10vw] top-[-10vh] h-[80vh] w-[70vw] rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(212,255,58,.16), rgba(212,255,58,0))' }} />

      <header className="relative z-10 mx-auto flex max-w-[1320px] items-center justify-between px-5 py-5 sm:px-10">
        <a href={`${inicio}${ancla}`} className="inline-flex items-center gap-2 text-[13px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.suave }}><ArrowLeft size={15} /> {t.nombre}</a>
        <nav className="flex gap-4 text-[13px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO }}>
          {(['es', 'en'] as const).map((i) => <button key={i} onClick={() => k.cambiarIdioma(i)} className="pb-0.5" style={{ color: idioma === i ? C.lima : C.suave, borderBottom: idioma === i ? `1px solid ${C.lima}` : '1px solid transparent' }}>{i}</button>)}
        </nav>
      </header>

      {/* ── Pantalla 1: qué es, cuánto vale y el botón. ── */}
      <main className="relative z-10 mx-auto grid min-h-[calc(100svh-76px)] max-w-[1320px] content-center gap-8 px-5 pb-12 sm:px-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:grid-rows-[auto_auto] lg:gap-x-16 lg:gap-y-0">
        <div className="lg:col-start-1 lg:row-start-1 lg:self-end">
          <p className="lp-sube text-[13px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: C.lima }}>{rotulo} <span style={{ color: C.suave }}>· {l.estados[x.estado]}</span></p>
          <h1 aria-label={nombre(x)} className="mt-4 uppercase leading-[0.86]" style={{ fontFamily: ANTON, fontSize: palabras.join(' ').length > 26 ? 'clamp(48px, 6.4vw, 104px)' : 'clamp(56px, 8.4vw, 136px)' }}>
            {palabras.map((p, i) => (
              <span key={i} className="-mt-[0.16em] mr-[0.22em] inline-block overflow-hidden pt-[0.16em] align-bottom"><span className="lp-palabra inline-block" style={{ animationDelay: `${0.08 + i * 0.08}s` }}>{p}</span></span>
            ))}
          </h1>
          <p className="lp-sube mt-6 max-w-[620px] text-[21px] leading-[1.3] sm:text-[25px]" style={{ fontFamily: SERIF, animationDelay: '.35s', color: 'rgba(232,243,255,.88)' }}>{desc}</p>
        </div>

        {/* El precio como monumento: primero lo que costaría por separado (tachado), después el número que cuenta y lo que es al día. */}
        <div className="lp-sube relative lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center" style={{ animationDelay: '.25s' }}>
          <div className="relative overflow-hidden rounded-[28px] border p-7 sm:p-9" style={{ borderColor: 'rgba(212,255,58,.35)', background: 'linear-gradient(160deg, rgba(232,243,255,.06), rgba(7,9,13,.9) 60%)' }}>
            {x.tipo === 'suelto' && g.suelto ? (
              <>
                {g.suelto.registrado < g.suelto.normal && <p className="text-[14px]" style={{ color: C.suave }}>{l.normal} <span className="lp-tacha relative inline-block text-[22px]" style={{ fontFamily: ANTON }}>{formatoUSD(g.suelto.normal, idioma)}</span></p>}
                <p className="mt-2 leading-none" style={{ fontFamily: ANTON, fontSize: 'clamp(76px, 9vw, 128px)', color: C.lima, textShadow: '0 0 50px rgba(212,255,58,.35)' }}>{g.suelto.normal === 0 ? l.gratis : formatoUSD(cuenta, idioma)}</p>
                {masImpuestos(x.codigo) && g.suelto.normal > 0 && <p className="mt-1 text-[14px]" style={{ color: C.suave }}>{idioma === 'en' ? '+ tax' : '+ imp.'}</p>}
                {g.suelto.registrado < g.suelto.normal && <p className="mt-2 text-[15px]" style={{ color: C.brillo }}>{g.suelto.promo ? l.promo : l.registrado}</p>}
                {(idioma === 'es' ? x.unidad_es : x.unidad_en) && g.suelto.normal > 0 && <p className="mt-1 text-[13px] uppercase tracking-[0.14em]" style={{ fontFamily: MONO, color: C.suave }}>/ {idioma === 'es' ? x.unidad_es : x.unidad_en}</p>}
              </>
            ) : (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    {g.separado && (
                      <p className="text-[14px]" style={{ color: C.suave }}>{l.separado} <span className="lp-tacha relative inline-block text-[24px]" style={{ fontFamily: ANTON }}>{formatoUSD(g.separado.instalacion, idioma)}</span></p>
                    )}
                    <p className="mt-3 text-[13px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.brillo }}>{x.tipo === 'servicio' ? l.unicoTitulo : x.precio_setup ? `${l.instalacion}${x.precio_mensual ? '' : ` · ${l.unico}`}` : ''}</p>
                  </div>
                  {/* Pila de niveles: este encendido; los de abajo ya vienen incluidos. */}
                  {x.tipo === 'paquete' && v.grupo.length > 1 && <div aria-hidden className="-mr-2 -mt-3 h-[96px] w-[80px] shrink-0 sm:h-[110px] sm:w-[92px]"><Capas n={v.grupo.length} i={v.i} /></div>}
                </div>
                <p className="leading-none" style={{ fontFamily: ANTON, fontSize: 'clamp(76px, 9vw, 132px)', textShadow: '0 0 60px rgba(212,255,58,.25)' }}>{formatoUSD(cuenta, idioma)}{!x.precio_setup && <span className="text-[0.4em]" style={{ color: C.suave }}>{l.mes}</span>}</p>
                {x.precio_setup > 0 && x.precio_mensual > 0 && <p className="mt-2 text-[22px]" style={{ fontFamily: ANTON }}>+ {formatoUSD(x.precio_mensual, idioma)}<span className="text-[15px]" style={{ color: C.suave }}>{l.mes}</span></p>}
                {g.separado && <p className="lp-sello mt-4 inline-block rounded-full px-4 py-1.5 text-[14px]" style={{ background: C.lima, color: C.tinta, fontWeight: 600 }}>{l.ahorras} {formatoUSD(g.separado.ahorroInstalacion, idioma)} {l.enInstalacion}</p>}
                {g.servicioDia != null && <p className="lp-mano mt-5 text-[34px] leading-none sm:text-[40px]" style={{ fontFamily: MANO, color: C.lima }}>{l.sonAlDia} {formatoUSD(g.servicioDia.dia, idioma)} {l.alDia}</p>}
                {g.servicioDia != null && <p className="mt-3 text-[13px]" style={{ fontFamily: MONO, color: C.suave }}>{l.duranteSemanas(g.servicioDia.semanas)}</p>}
                {g.mensualDia != null && <p className="lp-mano mt-5 text-[34px] leading-none sm:text-[40px]" style={{ fontFamily: MANO, color: C.lima }}>{l.sonAlDia} {formatoUSD(g.mensualDia, idioma)} {l.alDia}</p>}
                {g.primerAnioDia != null && x.precio_setup > 0 && x.precio_mensual > 0 && <p className="mt-3 text-[13px]" style={{ fontFamily: MONO, color: C.suave }}>{l.primerAnio} <b style={{ color: C.hielo }}>{formatoUSD(g.primerAnioDia, idioma)} {l.alDia}</b></p>}
                {g.contratos.length > 0 && (
                  <div className="mt-6 border-t pt-5" style={{ borderColor: C.filete }}>
                    <p className="text-[12px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.suave }}>{l.contrato}</p>
                    <ul className="mt-3 space-y-2">
                      {g.contratos.map((c) => (
                        <li key={c.contrato} className="grid grid-cols-[64px_1fr_auto] items-center gap-3 text-[14px]">
                          <span style={{ fontFamily: MONO, color: c === mejor ? C.lima : C.suave }}>{l.contratos[c.contrato as 'anual' | 'bienal' | 'trienal']}</span>
                          <span className="h-[6px] overflow-hidden rounded-full" style={{ background: 'rgba(232,243,255,.08)' }}>
                            <span className="lp-barra block h-full rounded-full" style={{ width: `${(c.instalacion / x.precio_setup) * 100}%`, background: c === mejor ? C.lima : 'rgba(232,243,255,.4)' }} />
                          </span>
                          <span className="tabular-nums" style={{ color: c === mejor ? C.lima : C.hielo, fontWeight: c === mejor ? 600 : 400 }}>{formatoUSD(c.instalacion, idioma)} <span className="text-[12px]" style={{ color: C.suave }}>−{c.pct} %{c === mejor ? ` · ${l.masBaja}` : ''}</span></span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <div className="lg:col-start-1 lg:row-start-2 lg:self-start">
          {datos.length > 0 && (
            <ul className="lp-sube flex flex-wrap gap-2 lg:mt-6" style={{ animationDelay: '.45s' }}>
              {datos.map((x2) => <li key={x2} className="rounded-full border px-4 py-2 text-[13px]" style={{ borderColor: C.filete, fontFamily: MONO, color: C.brillo }}>{x2}</li>)}
            </ul>
          )}
          <div className="lp-sube mt-8 flex flex-wrap items-center gap-4" style={{ animationDelay: '.55s' }}>
            <Boton />
            {preguntar && <a {...preguntar} className="inline-flex min-h-[56px] max-sm:hidden items-center rounded-full border px-6 text-[15px] transition-colors hover:bg-white/10" style={{ borderColor: 'rgba(232,243,255,.35)' }}>{l.pregunta}</a>}
          </div>
        </div>

      </main>

      {/* ── Pantalla 2: lo que trae, lo que costaría por separado y el cierre. ── */}
      {(carac.length > 0 || g.separado || dentro.length > 0) && (
        <section className="relative z-10 mx-auto max-w-[1320px] px-5 pb-10 sm:px-10">
          <div className="grid gap-10 border-t pt-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-16" style={{ borderColor: C.filete }}>
            {carac.length > 0 && (
              <div>
                <h2 data-entra className="lp-entra text-[44px] uppercase leading-[0.9] sm:text-[64px]" style={{ fontFamily: ANTON }}>{l.trae}</h2>
                <ol className="mt-6 grid gap-3 sm:grid-cols-2">
                  {carac.map((c, i) => (
                    <li key={c} data-entra className="lp-entra flex items-start gap-4 rounded-2xl border p-4 transition-colors hover:border-[#d4ff3a]" style={{ borderColor: C.filete, background: 'rgba(232,243,255,.03)', transitionDelay: `${i * 60}ms` }}>
                      <span className="pt-0.5 text-[12px]" style={{ fontFamily: MONO, color: C.lima }}>{String(i + 1).padStart(2, '0')}</span>
                      <span className="text-[16px] leading-snug">{c}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            <div className="space-y-8">
              {g.separado && (
                <div data-entra className="lp-entra">
                  <p className="text-[13px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.brillo }}>{l.traeNivel}</p>
                  <ul className="mt-3 border-t" style={{ borderColor: C.filete }}>
                    {g.separado.modulos.map((m) => (
                      <li key={m.codigo}><a href={ir(m)} className="group flex items-baseline justify-between gap-4 border-b py-3 transition-colors hover:text-[#d4ff3a]" style={{ borderColor: C.filete }}>
                        <span className="text-[17px] uppercase leading-tight" style={{ fontFamily: ANTON }}>{nombre(m)}</span>
                        <span className="shrink-0 text-[14px] tabular-nums" style={{ color: C.suave }}>{formatoUSD(m.precio_setup, idioma)}</span>
                      </a></li>
                    ))}
                  </ul>
                  <div className="mt-4 flex items-baseline justify-between text-[15px]"><span style={{ color: C.suave }}>{l.total}</span><span className="lp-tacha relative inline-block tabular-nums" style={{ color: C.suave }}>{formatoUSD(g.separado.instalacion, idioma)}</span></div>
                  <div className="mt-1 flex items-baseline justify-between"><span className="text-[15px]">{l.enEste}</span><span className="text-[30px] tabular-nums" style={{ fontFamily: ANTON, color: C.lima }}>{formatoUSD(x.precio_setup, idioma)}</span></div>
                </div>
              )}
              {dentro.length > 0 && (
                <div data-entra className="lp-entra">
                  <p className="text-[13px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.brillo }}>{l.dentro}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {dentro.map((p) => <a key={p.codigo} href={ir(p)} className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[14px] transition-colors hover:border-[#d4ff3a] hover:text-[#d4ff3a]" style={{ borderColor: C.filete }}>{nombre(p)} <ArrowUpRight size={14} /></a>)}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Cierre lima: el botón otra vez y el paso al anterior / siguiente del mismo grupo. */}
      <section className="relative z-10 px-3 pb-3 sm:px-5 sm:pb-5">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-6 rounded-[28px] px-6 py-10 sm:flex-row sm:items-center sm:justify-between sm:rounded-[40px] sm:px-12" style={{ background: C.lima, color: C.tinta }}>
          <p className="max-w-[640px] text-[38px] uppercase leading-[0.9] sm:text-[56px]" style={{ fontFamily: ANTON }}>{nombre(x)}</p>
          <div className="flex flex-col items-start gap-4 sm:items-end">
            <Boton claro />
            <div className="flex gap-5 text-[13px] uppercase tracking-[0.14em]" style={{ fontFamily: MONO }}>
              {v.anterior && <a href={ir(v.anterior)} className="inline-flex items-center gap-1.5 hover:underline"><ArrowLeft size={14} /> {l.anterior}</a>}
              {v.siguiente && <a href={ir(v.siguiente)} className="inline-flex items-center gap-1.5 hover:underline">{l.siguiente} <ArrowRight size={14} /></a>}
              <a href={`${inicio}${ancla}`} className="hover:underline">{l.volver}</a>
            </div>
          </div>
        </div>
      </section>

      <style>{`
        @keyframes lp-sube { from { opacity: 0; transform: translateY(28px) } to { opacity: 1; transform: none } }
        @keyframes lp-palabra { from { transform: translateY(105%) } to { transform: none } }
        @keyframes lp-tacha { from { transform: scaleX(0) } to { transform: scaleX(1) } }
        @keyframes lp-sello { 0% { opacity: 0; transform: scale(.6) rotate(-6deg) } 70% { opacity: 1; transform: scale(1.08) rotate(-2deg) } 100% { opacity: 1; transform: rotate(-2deg) } }
        @keyframes lp-mano { from { opacity: 0; clip-path: inset(0 100% 0 0) } to { opacity: 1; clip-path: inset(0 0 0 0) } }
        @keyframes lp-barra { from { transform: scaleX(0) } to { transform: scaleX(1) } }
        @keyframes lp-capa { from { opacity: 0; transform: translateY(-18px) } to { opacity: 1; transform: none } }
        @keyframes lp-halo { 0%, 100% { transform: scale(1); opacity: .9 } 50% { transform: scale(1.08); opacity: 1 } }
        .lp-sube { animation: lp-sube .8s cubic-bezier(.2,.8,.2,1) both }
        .lp-palabra { animation: lp-palabra .9s cubic-bezier(.2,.8,.2,1) both }
        .lp-tacha::after { content: ''; position: absolute; left: -4%; right: -4%; top: 52%; height: 2px; background: ${C.lima}; transform-origin: left; animation: lp-tacha .6s 1.1s cubic-bezier(.6,0,.2,1) both }
        .lp-sello { animation: lp-sello .7s 1.5s cubic-bezier(.2,.8,.2,1) both }
        .lp-mano { animation: lp-mano 1s 1.4s ease-out both; transform: rotate(-3deg); transform-origin: left }
        .lp-barra { transform-origin: left; animation: lp-barra 1s 1s cubic-bezier(.2,.8,.2,1) both }
        .lp-capa { animation: lp-capa .6s cubic-bezier(.2,.8,.2,1) both }
        .lp-halo { animation: lp-halo 7s ease-in-out infinite }
        .lp-entra { opacity: 0; transform: translateY(30px); transition: opacity .7s ease, transform .7s cubic-bezier(.2,.8,.2,1) }
        .lp-entra[data-visto] { opacity: 1; transform: none }
        @media (prefers-reduced-motion: reduce) {
          .lp-sube, .lp-palabra, .lp-sello, .lp-mano, .lp-barra, .lp-capa, .lp-halo, .lp-tacha::after { animation: none !important }
          .lp-entra { opacity: 1; transform: none }
        }
      `}</style>
    </div>
  )
}
