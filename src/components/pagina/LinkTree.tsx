'use client'

// Link tree (la URL de la bio de las redes). Estilo que eligió Byron (refero · Regisgrumberg): póster tipográfico en blanco y
// negro, UNA sola pantalla. Byron: «cada palabra o línea de ese círculo es un enlace… usa los colores de mi landing cuando pasa el
// cursor y selecciona… no quiero esa lista». Los anillos de Anton que giran SON los enlaces; al pasar el cursor el anillo se
// detiene, la palabra se enciende en lima y el centro dice a dónde lleva. Todo sale de los datos de la página (panel → Mi página).
import { useEffect, useState } from 'react'
import type { DatosPublicos, Enlace, Idioma } from '@/lib/pagina/tipos'
import { iniciarRastreo, marcar } from '@/lib/pagina/rastreo'

// Base en blanco y negro (la referencia); la lima y el azul hielo son los de la landing, solo al pasar el cursor o elegir.
const C = { negro: '#000000', blanco: '#ffffff', concreto: '#c4c4c4', lima: '#d4ff3a', brillo: '#9fd8ff', lava: '#ff5a00' }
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
            <a href={e.url} style={{ animationDelay: `${-((k / lista.length) * 4 + r / 90).toFixed(2)}s`, animationName: k % 2 ? 'lt-latido-lava' : 'lt-latido' }} {...(e.fuera ? { target: '_blank', rel: 'noopener' } : {})} className="lt-link" data-activo={activo === e.i ? '' : undefined}
              onMouseEnter={() => marcar(e.i)} onMouseLeave={() => marcar(null)} onFocus={() => marcar(e.i)} onBlur={() => marcar(null)} onClick={() => abrir(e)}>
              <text style={{ fontFamily: ANTON, fontSize: tam, letterSpacing: '0.03em' }} dominantBaseline="middle">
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
    <div className="flex h-[100svh] flex-col overflow-hidden" style={{ background: C.negro, color: C.blanco, fontFamily: MONT }}>
      <header className="flex shrink-0 items-center justify-between border-b px-5 py-4 sm:px-10" style={{ borderColor: C.blanco }}>
        <a href={base} className="text-[12px] uppercase tracking-[0.2em]" style={{ fontWeight: 600 }}>{t.nombre}</a>
        <nav className="flex items-center gap-6 text-[12px] uppercase tracking-[0.2em]" style={{ fontWeight: 600 }}>
          {(['es', 'en'] as const).map((i) => (
            <a key={i} href={`?${new URLSearchParams({ ...(vp ? { vp } : {}), ...(i === 'en' ? { lang: 'en' } : {}) }).toString()}`} className="pb-1" style={{ borderBottom: idioma === i ? `2px solid ${C.blanco}` : '2px solid transparent' }}>{i}</a>
          ))}
        </nav>
      </header>

      {/* Una sola pantalla: los anillos son los enlaces y el centro dice a dónde lleva cada uno. */}
      <main className="flex min-h-0 flex-1 items-center justify-center p-3">
        <div className="relative aspect-square h-full max-h-full w-auto max-w-full">
          {/* El margen del viewBox evita que el anillo de afuera se corte en el celular (las letras salen del círculo). */}
          <svg viewBox="-36 -36 672 672" className="h-full w-full overflow-visible" role="navigation" aria-label={`${t.nombre} · links`}>
            <defs>
              <filter id="lt-brillo" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
            </defs>
            {/* Pulsos que salen del centro, como el latido del iglú: lima y lava, uno tras otro. El sitio respira. */}
            {[0, 1, 2, 3].map((i) => <circle key={i} className="lt-pulso" cx={300} cy={300} r={290} fill="none" stroke={i % 2 ? C.lava : C.lima} strokeWidth={2} style={{ animationDelay: `${i * 1.1}s` }} />)}
            {/* Rayos: chispas que corren del centro hacia los anillos y encienden el camino a las palabras. */}
            <g className="lt-rayos">
              {Array.from({ length: 10 }, (_, i) => {
                const a = (i / 10) * Math.PI * 2 + 0.3
                // Coordenadas redondeadas: con todos los decimales, el servidor y el navegador las escriben distinto y React avisa.
                const q = (v: number) => Math.round(v * 100) / 100
                return <line key={i} className="lt-rayo" x1={q(300 + Math.cos(a) * 46)} y1={q(300 + Math.sin(a) * 46)} x2={q(300 + Math.cos(a) * 300)} y2={q(300 + Math.sin(a) * 300)}
                  stroke={i % 3 === 0 ? C.lava : C.lima} strokeWidth={1.6} strokeLinecap="round" filter="url(#lt-brillo)" style={{ animationDelay: `${((i * 7) % 10) * 0.53}s`, animationDuration: `${2.6 + (i % 4) * 0.7}s` }} />
              })}
            </g>
            <g className="lt-respira">
              {anillos.map((items, j) => items.length > 0 && (
                <Anillo key={j} r={radios[j]} items={items} max={[58, 44, 34][j]} segundos={[110, 85, 60][j]} inverso={j % 2 === 1}
                  activo={activo} marcar={setActivo} abrir={(e) => { evento('clic_link'); marcar('clic_link', e.titulo) }} />
              ))}
            </g>
          </svg>
          <div className="pointer-events-none absolute left-1/2 top-1/2 flex w-[34%] -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center">
            <a href={sel ? sel.url : base} className="lt-centro pointer-events-auto grid h-[64px] w-[64px] place-items-center rounded-full text-[11px] uppercase tracking-[0.14em] transition-colors duration-200"
              style={{ background: sel ? C.lima : C.blanco, color: C.negro, fontFamily: MONO }} onClick={() => evento('clic_link')}>{l.entrar}</a>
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
        .lt-link text { fill: ${C.blanco}; transition: fill .2s; cursor: pointer; }
        /* Latido de cada palabra: se enciende en lima y vuelve, en onda alrededor del anillo. */
        .lt-link { animation: lt-latido 4s ease-in-out infinite; }
        @keyframes lt-latido { 0%, 70%, 100% { filter: none; opacity: .92 } 80% { filter: drop-shadow(0 0 6px ${C.lima}) drop-shadow(0 0 14px ${C.lava}); opacity: 1 } }
        @keyframes lt-latido-lava { 0%, 70%, 100% { filter: none; opacity: .92 } 80% { filter: drop-shadow(0 0 6px ${C.lava}) drop-shadow(0 0 16px ${C.lava}); opacity: 1 } }
        .lt-link:hover text, .lt-link:focus text, .lt-link[data-activo] text { fill: ${C.lima}; }
        .lt-link:hover, .lt-link:focus, .lt-link[data-activo] { filter: drop-shadow(0 0 10px ${C.lima}); animation: none; }
        .lt-link:focus { outline: none; }
        .lt-pulso { transform-origin: 300px 300px; animation: lt-pulso 4.4s cubic-bezier(.2,.6,.3,1) infinite; opacity: 0; }
        @keyframes lt-pulso { 0% { transform: scale(.12); opacity: .9; stroke-width: 6 } 100% { transform: scale(1.06); opacity: 0; stroke-width: .5 } }
        .lt-rayos { transform-origin: 300px 300px; animation: lt-giro 40s linear infinite; }
        .lt-rayo { stroke-dasharray: 34 600; stroke-dashoffset: 34; opacity: 0; animation: lt-rayo 3s ease-out infinite; }
        @keyframes lt-rayo { 0% { stroke-dashoffset: 34; opacity: 0 } 6% { opacity: 1 } 30% { stroke-dashoffset: -260; opacity: 1 } 34%, 100% { stroke-dashoffset: -280; opacity: 0 } }
        .lt-respira { transform-origin: 300px 300px; animation: lt-respira 4.4s ease-in-out infinite; }
        @keyframes lt-respira { 0%, 100% { transform: scale(1) } 50% { transform: scale(1.018) } }
        .lt-centro { animation: lt-centro 2.2s ease-out infinite; }
        @keyframes lt-centro { 0% { box-shadow: 0 0 0 0 rgba(212,255,58,.7), 0 0 0 0 rgba(255,90,0,.5) } 70% { box-shadow: 0 0 0 18px rgba(212,255,58,0), 0 0 0 34px rgba(255,90,0,0) } 100% { box-shadow: 0 0 0 0 rgba(212,255,58,0), 0 0 0 0 rgba(255,90,0,0) } }
        @media (prefers-reduced-motion: reduce) { .lt-gira, .lt-link, .lt-pulso, .lt-rayos, .lt-rayo, .lt-respira, .lt-centro { animation: none } .lt-pulso, .lt-rayo { display: none } }
      `}</style>
    </div>
  )
}
