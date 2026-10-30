'use client'

// Link tree (la URL de la bio de las redes). Estilo que eligió Byron (refero · Regisgrumberg): póster tipográfico en blanco y
// negro, UNA sola pantalla. Byron: «cada palabra o línea de ese círculo es un enlace… usa los colores de mi landing cuando pasa el
// cursor y selecciona… no quiero esa lista». Los anillos de Anton que giran SON los enlaces; al pasar el cursor el anillo se
// detiene, la palabra se enciende en lima y el centro dice a dónde lleva. Todo sale de los datos de la página (panel → Mi página).
import { useEffect, useState } from 'react'
import type { DatosPublicos, Enlace, Idioma } from '@/lib/pagina/tipos'
import { iniciarRastreo, marcar } from '@/lib/pagina/rastreo'

// Base en blanco y negro (la referencia); la lima y el azul hielo son los de la landing, solo al pasar el cursor o elegir.
// La luz del entorno: champán y ámbar cálidos (opulencia sin oro ni dinero, Byron 2026-10-30), como la luz orgánica del iglú.
const C = { negro: '#050403', blanco: '#f4efe6', concreto: '#a89f90', lima: '#d4ff3a', brillo: '#e9d3a3', ambar: '#c8963e', champan: '#efdcb4' }
const ANTON = 'var(--font-anton), Oswald, sans-serif'
const MONT = 'var(--font-montserrat), Inter, sans-serif'
const MONO = 'var(--font-mono-cine), ui-monospace, monospace'

const L = {
  es: { pagina: 'Mi página', paginaNota: 'Todo lo que hago, en un recorrido', whatsapp: 'Escríbeme por WhatsApp', whatsappNota: 'Te respondo yo o mi equipo', lote: 'Consulta tu predio', loteNota: 'Normativa de cualquier predio de Quito, gratis', curso: 'Curso', redes: 'Redes', entrar: 'Entrar', derechos: 'Todos los derechos reservados.' },
  en: { pagina: 'My page', paginaNota: 'Everything I do, as a journey', whatsapp: 'Message me on WhatsApp', whatsappNota: 'I or my team will reply', lote: 'Check your property', loteNota: 'Zoning for any lot in Quito, free', curso: 'Course', redes: 'Social', entrar: 'Enter', derechos: 'All rights reserved.' },
}

interface Item extends Enlace { i: number; fuera: boolean }

/** Reparte los enlaces sin anillo elegido según lo que mide cada anillo (el de afuera lleva más). Devuelve uno por anillo, aunque quede vacío. */
function repartir<T>(xs: T[], radios: number[]) {
  const total = radios.reduce((a, b) => a + b, 0)
  const out: T[][] = radios.map(() => [])
  let k = 0
  radios.forEach((r, j) => {
    const n = j === radios.length - 1 ? xs.length - k : Math.max(1, Math.round((xs.length * r) / total))
    out[j] = xs.slice(k, k + n); k += n
  })
  return out
}

/** Un anillo que gira; cada palabra es un enlace. Se detiene mientras el cursor está encima. */
function Anillo({ r, items, max, segundos, inverso, activo, marcar, abrir }: {
  r: number; items: Item[]; max: number; segundos: number; inverso?: boolean
  activo: number | null; marcar: (i: number | null) => void; abrir: (e: Item) => void
}) {
  const id = `anillo-${r}`
  const largo = 2 * Math.PI * r
  // Como en la referencia, el anillo se cierra: los enlaces se repiten hasta llenar la circunferencia (cada copia es el mismo enlace).
  const natural = items.reduce((a, e) => a + (e.titulo.length * 0.5 + 1.2) * max, 0)
  const veces = Math.min(4, Math.max(1, Math.floor((largo * 0.95) / natural)))
  const lista = Array.from({ length: veces }, () => items).flat()
  const tramo = largo / lista.length
  return (
    <g className="lt-gira" style={{ animationDuration: `${segundos}s`, animationDirection: inverso ? 'reverse' : 'normal' }}>
      <defs><path id={id} d={`M 300 ${300 - r} a ${r} ${r} 0 1 1 -0.01 0`} /></defs>
      {lista.map((e, k) => {
        // El tamaño se ajusta para que cada palabra quepa en su tramo del anillo (Anton ≈ 0,5 em por letra).
        const tam = Math.min(max, (tramo * 0.82) / Math.max(4, e.titulo.length * 0.5))
        return (
          <g key={k}>
            {/* Cada palabra late a su turno (la onda recorre el anillo): así se nota que es un enlace sin flechas ni «toca aquí». */}
            <a href={e.url} style={{ animationDelay: `${-((k / lista.length) * 6 + r / 60).toFixed(2)}s` }} {...(e.fuera ? { target: '_blank', rel: 'noopener' } : {})} className="lt-link" data-activo={activo === e.i ? '' : undefined}
              onMouseEnter={() => marcar(e.i)} onMouseLeave={() => marcar(null)} onFocus={() => marcar(e.i)} onBlur={() => marcar(null)} onClick={() => abrir(e)}>
              <text fill="url(#lt-luz)" style={{ fontFamily: ANTON, fontSize: tam, letterSpacing: '0.03em' }} dominantBaseline="middle">
                <textPath href={`#${id}`} startOffset={`${((k + 0.5) / lista.length) * 100}%`} textAnchor="middle">{e.titulo.toUpperCase()}</textPath>
              </text>
            </a>
            <text fill={C.concreto} style={{ fontFamily: ANTON, fontSize: Math.min(max, 28) }} dominantBaseline="middle" aria-hidden>
              <textPath href={`#${id}`} startOffset={`${(k / lista.length) * 100}%`} textAnchor="middle">·</textPath>
            </text>
          </g>
        )
      })}
    </g>
  )
}

export default function LinkTree({ d, vp, idioma }: { d: DatosPublicos; vp: string | null; idioma: Idioma }) {
  const t = d.textos[idioma], l = L[idioma]
  const base = `/${d.slug}${vp ? `?vp=${vp}` : ''}`
  const conLote = `/${d.slug}${vp ? `?vp=${vp}` : ''}#lote`
  const wa = d.whatsapp ? `https://wa.me/${d.whatsapp}?text=${encodeURIComponent(`${d.mensajeWhatsapp} (Ref: L-${d.slug})`)}` : ''
  const [activo, setActivo] = useState<number | null>(null)

  // Los enlaces del panel; si no hay, los que ya existen en la página (nada inventado). Las redes también son palabras del círculo.
  const propios: Enlace[] = d.enlaces.length ? d.enlaces : [
    { titulo: l.pagina, url: base, nota: l.paginaNota },
    ...(wa ? [{ titulo: 'WhatsApp', url: wa, nota: l.whatsappNota }] : []),
    { titulo: l.lote, url: conLote, nota: l.loteNota },
    ...d.cursos.slice(0, 3).map((c) => ({ titulo: c.titulo, url: c.url, nota: [l.curso, c.detalle].filter(Boolean).join(' · ') })),
  ]
  const todos: Item[] = [...propios, ...d.redes.map((r) => ({ titulo: r.nombre, url: r.url, nota: l.redes }))].map((e, i) => ({ ...e, i, fuera: /^https?:\/\//.test(e.url) && !e.url.includes(`/${d.slug}`) }))
  // Byron elige en el panel en qué anillo va cada enlace (1 afuera · 2 medio · 3 adentro); los demás se reparten solos.
  const tres = todos.length > 5 || todos.some((e) => e.anillo === '3')
  const radios = tres ? [270, 205, 145] : [262, 180]
  const fijo = (e: Item) => (e.anillo && Number(e.anillo) <= radios.length ? Number(e.anillo) - 1 : -1)
  const auto = repartir(todos.filter((e) => fijo(e) < 0), radios)
  const anillos = radios.map((_, j) => [...todos.filter((e) => fijo(e) === j), ...(auto[j] || [])])
  const marcas = t.cargo.split('·').map((x) => x.trim()).filter(Boolean)
  const sel = activo == null ? null : todos[activo]

  const evento = (e: string) => {
    if (d.vistaPrevia) return
    const utm = new URLSearchParams(window.location.search).get('utm_source') || ''
    fetch('/api/publico/pagina/evento', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: d.slug, evento: e, utm_source: utm, referer: document.referrer }), keepalive: true }).catch(() => undefined)
  }
  useEffect(() => {
    evento('vista_links')
    if (d.vistaPrevia) return
    const sp = new URLSearchParams(window.location.search)
    const utm = Object.fromEntries(['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'].filter((k) => sp.get(k)).map((k) => [k, sp.get(k)!.slice(0, 120)]))
    let pase: string | null = null
    try { pase = localStorage.getItem(`pase_${d.slug}`) } catch { /* sin almacenamiento */ }
    return iniciarRastreo({ slug: d.slug, pagina: 'links', pase: () => pase, utm, idioma })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { document.documentElement.lang = idioma }, [idioma])

  return (
    <div className="relative flex h-[100svh] flex-col overflow-hidden" style={{ background: `radial-gradient(80% 60% at 50% 55%, #1a140c 0%, ${C.negro} 70%)`, color: C.blanco, fontFamily: MONT }}>
      <div aria-hidden className="lt-grano" />
      <header className="flex shrink-0 items-center justify-between border-b px-5 py-4 sm:px-10" style={{ borderColor: 'rgba(239,220,180,.35)' }}>
        <a href={base} className="text-[12px] uppercase tracking-[0.2em]" style={{ fontWeight: 600 }}>{t.nombre}</a>
        <nav className="flex items-center gap-6 text-[12px] uppercase tracking-[0.2em]" style={{ fontWeight: 600 }}>
          {(['es', 'en'] as const).map((i) => (
            <a key={i} href={`?${new URLSearchParams({ ...(vp ? { vp } : {}), ...(i === 'en' ? { lang: 'en' } : {}) }).toString()}`} className="pb-1" style={{ borderBottom: idioma === i ? `2px solid ${C.champan}` : '2px solid transparent' }}>{i}</a>
          ))}
        </nav>
      </header>

      {/* Una sola pantalla: los anillos son los enlaces y el centro dice a dónde lleva cada uno. */}
      <main className="flex min-h-0 flex-1 items-center justify-center p-3">
        <div className="relative aspect-square h-full max-h-full w-auto max-w-full">
          {/* El margen del viewBox evita que el anillo de afuera se corte en el celular (las letras salen del círculo). */}
          <svg viewBox="-36 -36 672 672" className="h-full w-full overflow-visible" role="navigation" aria-label={`${t.nombre} · links`}>
            <defs>
              {/* Brillo especular: una franja de luz cálida que recorre las letras despacio, como luz sobre metal pulido. */}
              <linearGradient id="lt-luz" gradientUnits="userSpaceOnUse" x1="-600" y1="0" x2="0" y2="600">
                <stop offset="0" stopColor={C.blanco} /><stop offset=".42" stopColor={C.blanco} /><stop offset=".5" stopColor={C.champan} />
                <stop offset=".53" stopColor="#fff8e8" /><stop offset=".58" stopColor={C.blanco} /><stop offset="1" stopColor={C.blanco} />
                <animateTransform attributeName="gradientTransform" type="translate" values="0 0; 1200 0" dur="9s" repeatCount="indefinite" />
              </linearGradient>
              <radialGradient id="lt-halo"><stop offset="0" stopColor={C.champan} stopOpacity=".55" /><stop offset=".45" stopColor={C.ambar} stopOpacity=".18" /><stop offset="1" stopColor={C.ambar} stopOpacity="0" /></radialGradient>
              <filter id="lt-suave" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18" /></filter>
            </defs>
            {/* La luz del entorno respira desde el centro: una sola, cálida y difusa, que se expande y vuelve (el latido del iglú). */}
            <circle className="lt-aliento" cx={300} cy={300} r={260} fill="url(#lt-halo)" />
            <circle className="lt-aliento lt-aliento-2" cx={300} cy={300} r={260} fill="url(#lt-halo)" />
            {/* Dos luces que derivan lentas detrás de los anillos, como reflejos de agua en un techo. */}
            <circle className="lt-deriva" cx={210} cy={220} r={120} fill={C.ambar} opacity={0.16} filter="url(#lt-suave)" />
            <circle className="lt-deriva lt-deriva-2" cx={400} cy={390} r={140} fill={C.champan} opacity={0.12} filter="url(#lt-suave)" />
            <g className="lt-respira">
              {anillos.map((items, j) => items.length > 0 && (
                <Anillo key={j} r={radios[j]} items={items} max={[58, 44, 34][j]} segundos={[110, 85, 60][j]} inverso={j % 2 === 1}
                  activo={activo} marcar={setActivo} abrir={(e) => { evento('clic_link'); marcar('clic_link', e.titulo) }} />
              ))}
            </g>
          </svg>
          <div className="pointer-events-none absolute left-1/2 top-1/2 flex w-[34%] -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center">
            <a href={sel ? sel.url : base} className="lt-centro pointer-events-auto grid h-[64px] w-[64px] place-items-center rounded-full text-[11px] uppercase tracking-[0.14em] transition-colors duration-200"
              style={{ background: sel ? C.lima : C.champan, color: C.negro, fontFamily: MONO }} onClick={() => evento('clic_link')}>{l.entrar}</a>
            <p className="mt-3 min-h-[2.6em] text-[11px] uppercase leading-[1.3] tracking-[0.12em] sm:text-[12px]" style={{ fontFamily: MONO, color: sel ? C.brillo : C.concreto }}>
              {sel ? sel.nota || sel.titulo : <span className="max-sm:hidden">{marcas.join(' · ')}</span>}
            </p>
          </div>
        </div>
      </main>

      <footer className="shrink-0 border-t px-5 py-3 text-center text-[11px] sm:px-10" style={{ borderColor: C.concreto, color: C.concreto }}>
        © {new Date().getFullYear()} {t.nombre} · {t.pie}
      </footer>

      <style>{`
        .lt-gira { transform-origin: 300px 300px; animation: lt-giro linear infinite; }
        .lt-gira:hover, .lt-gira:focus-within { animation-play-state: paused; }
        @keyframes lt-giro { to { transform: rotate(360deg) } }
        .lt-link text { transition: fill .3s; cursor: pointer; }
        /* Cada palabra respira a su turno: la luz pasa por ella como una onda lenta alrededor del anillo (así se sabe que es un enlace). */
        .lt-link { animation: lt-latido 6s ease-in-out infinite; }
        @keyframes lt-latido { 0%, 100% { opacity: .78; filter: none } 50% { opacity: 1; filter: drop-shadow(0 0 7px rgba(239,220,180,.55)) drop-shadow(0 0 18px rgba(200,150,62,.35)) } }
        .lt-link:hover text, .lt-link:focus text, .lt-link[data-activo] text { fill: ${C.lima}; }
        .lt-link:hover, .lt-link:focus, .lt-link[data-activo] { opacity: 1; filter: drop-shadow(0 0 10px rgba(212,255,58,.45)); animation: none; }
        .lt-link:focus { outline: none; }
        .lt-aliento { transform-origin: 300px 300px; animation: lt-aliento 7s ease-in-out infinite; mix-blend-mode: screen; }
        .lt-aliento-2 { animation-delay: -3.5s; }
        @keyframes lt-aliento { 0% { transform: scale(.35); opacity: 0 } 35% { opacity: .9 } 100% { transform: scale(1.15); opacity: 0 } }
        .lt-deriva { animation: lt-deriva 23s ease-in-out infinite alternate; mix-blend-mode: screen; }
        .lt-deriva-2 { animation-duration: 31s; animation-direction: alternate-reverse; }
        @keyframes lt-deriva { 0% { transform: translate(-40px, 20px) } 50% { transform: translate(50px, -30px) } 100% { transform: translate(-10px, 45px) } }
        .lt-respira { transform-origin: 300px 300px; animation: lt-respira 7s ease-in-out infinite; }
        @keyframes lt-respira { 0%, 100% { transform: scale(1) } 50% { transform: scale(1.012) } }
        .lt-centro { animation: lt-centro 7s ease-in-out infinite; }
        @keyframes lt-centro { 0%, 100% { box-shadow: 0 0 24px 4px rgba(239,220,180,.25), 0 0 60px 10px rgba(200,150,62,.12) } 50% { box-shadow: 0 0 34px 10px rgba(239,220,180,.5), 0 0 90px 24px rgba(200,150,62,.25) } }
        /* Grano de película sobre todo: la textura que hace que la luz se sienta física, no digital. */
        .lt-grano { position: absolute; inset: -50%; pointer-events: none; opacity: .09; mix-blend-mode: overlay; animation: lt-grano 1.2s steps(6) infinite;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); }
        @keyframes lt-grano { 0% { transform: translate(0, 0) } 20% { transform: translate(-3%, 2%) } 40% { transform: translate(2%, -3%) } 60% { transform: translate(-2%, -1%) } 80% { transform: translate(3%, 3%) } 100% { transform: translate(0, 0) } }
        @media (prefers-reduced-motion: reduce) { .lt-gira, .lt-link, .lt-aliento, .lt-deriva, .lt-respira, .lt-centro, .lt-grano { animation: none } }
      `}</style>
    </div>
  )
}
