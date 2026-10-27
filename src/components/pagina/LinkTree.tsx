'use client'

// Link tree (la URL de la bio de las redes). Estilo que eligió Byron (refero · Regisgrumberg): póster tipográfico en blanco y
// negro. Anillos de Anton que giran alrededor de un punto blanco «ENTER», lista con filetes de 1 px, sin color de acento,
// sin sombras ni fotos, radios de 2 px. Todo sale de los datos de la página (panel → Mi página): nada escrito aquí.
import { useEffect } from 'react'
import type { DatosPublicos, Enlace, Idioma } from '@/lib/pagina/tipos'

const C = { negro: '#000000', blanco: '#ffffff', concreto: '#c4c4c4', carbon: '#363636' }
const ANTON = 'var(--font-anton), Oswald, sans-serif'
const MONT = 'var(--font-montserrat), Inter, sans-serif'
const MONO = 'var(--font-mono-cine), ui-monospace, monospace'

const L = {
  es: { pagina: 'Mi página', paginaNota: 'Todo lo que hago, en un recorrido', whatsapp: 'Escríbeme por WhatsApp', whatsappNota: 'Te respondo yo o mi equipo', lote: 'Consulta tu lote', loteNota: 'Normativa de cualquier predio de Quito, gratis', curso: 'Curso', redes: 'Redes', entrar: 'Entrar', derechos: 'Todos los derechos reservados.' },
  en: { pagina: 'My page', paginaNota: 'Everything I do, as a journey', whatsapp: 'Message me on WhatsApp', whatsappNota: 'I or my team will reply', lote: 'Check your lot', loteNota: 'Zoning for any lot in Quito, free', curso: 'Course', redes: 'Social', entrar: 'Enter', derechos: 'All rights reserved.' },
}

/** Un anillo de texto que gira (SVG textPath): el texto se repite hasta cerrar la circunferencia. */
function Anillo({ r, texto, tam, segundos, inverso }: { r: number; texto: string; tam: number; segundos: number; inverso?: boolean }) {
  const id = `anillo-${r}`
  const largo = 2 * Math.PI * r
  // Cuántas veces cabe el texto (aprox. 0,48 em por carácter en Anton) para que el anillo quede lleno.
  const veces = Math.max(1, Math.round(largo / Math.max(1, texto.length * tam * 0.5)))
  return (
    <g className="lt-gira" style={{ animationDuration: `${segundos}s`, animationDirection: inverso ? 'reverse' : 'normal' }}>
      <defs><path id={id} d={`M 300 ${300 - r} a ${r} ${r} 0 1 1 -0.01 0`} /></defs>
      <text fill={C.blanco} style={{ fontFamily: ANTON, fontSize: tam, letterSpacing: '0.04em' }}>
        <textPath href={`#${id}`} textLength={largo - 2} lengthAdjust="spacing">{Array(veces).fill(texto).join(' · ')} ·</textPath>
      </text>
    </g>
  )
}

export default function LinkTree({ d, vp, idioma }: { d: DatosPublicos; vp: string | null; idioma: Idioma }) {
  const t = d.textos[idioma], l = L[idioma]
  const base = `/${d.slug}${vp ? `?vp=${vp}` : ''}`
  const conLote = `/${d.slug}${vp ? `?vp=${vp}` : ''}#lote`
  const wa = d.whatsapp ? `https://wa.me/${d.whatsapp}?text=${encodeURIComponent(`${d.mensajeWhatsapp} (Ref: L-${d.slug})`)}` : ''

  // Los botones del panel; si no hay, los que ya existen en la página (nada inventado).
  const enlaces: Enlace[] = d.enlaces.length ? d.enlaces : [
    { titulo: l.pagina, url: base, nota: l.paginaNota },
    ...(wa ? [{ titulo: l.whatsapp, url: wa, nota: l.whatsappNota }] : []),
    { titulo: l.lote, url: conLote, nota: l.loteNota },
    ...d.cursos.slice(0, 3).map((c) => ({ titulo: c.titulo, url: c.url, nota: [l.curso, c.detalle].filter(Boolean).join(' · ') })),
  ]
  const marcas = t.cargo.split('·').map((x) => x.trim()).filter(Boolean)
  const palabras = (t.palabras.length ? t.palabras : marcas).join(' · ').toUpperCase()

  const evento = (e: string) => {
    if (d.vistaPrevia) return
    const utm = new URLSearchParams(window.location.search).get('utm_source') || ''
    fetch('/api/publico/pagina/evento', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: d.slug, evento: e, utm_source: utm, referer: document.referrer }), keepalive: true }).catch(() => undefined)
  }
  useEffect(() => { evento('vista_links') }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { document.documentElement.lang = idioma }, [idioma])
  const externo = (u: string) => /^https?:\/\//.test(u) && !u.includes(`/${d.slug}`)

  return (
    <div className="min-h-[100svh]" style={{ background: C.negro, color: C.blanco, fontFamily: MONT }}>
      <header className="flex items-center justify-between border-b px-5 py-4 sm:px-10" style={{ borderColor: C.blanco }}>
        <a href={base} className="text-[12px] uppercase tracking-[0.2em]" style={{ fontWeight: 600 }}>{t.nombre}</a>
        <nav className="flex items-center gap-6 text-[12px] uppercase tracking-[0.2em]" style={{ fontWeight: 600 }}>
          {(['es', 'en'] as const).map((i) => (
            <a key={i} href={`?${new URLSearchParams({ ...(vp ? { vp } : {}), ...(i === 'en' ? { lang: 'en' } : {}) }).toString()}`} className="pb-1" style={{ borderBottom: idioma === i ? `2px solid ${C.blanco}` : '2px solid transparent' }}>{i}</a>
          ))}
        </nav>
      </header>

      {/* Composición orbital: tres anillos de texto que giran alrededor del punto «ENTER» (lleva a la página). */}
      <section className="relative mx-auto flex w-full max-w-[640px] items-center justify-center px-4 pt-6">
        <div className="relative w-full">
        <svg viewBox="0 0 600 600" className="h-auto w-full" role="img" aria-label={`${t.nombre} · ${marcas.join(' · ')}`}>
          <Anillo r={270} texto={palabras} tam={44} segundos={90} />
          <Anillo r={200} texto={marcas.join(' · ').toUpperCase()} tam={30} segundos={70} inverso />
          <Anillo r={140} texto={t.nombre.toUpperCase()} tam={34} segundos={50} />
        </svg>
        <a href={base} onClick={() => evento('clic_link')} className="absolute left-1/2 top-1/2 grid h-[60px] w-[60px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-[11px] uppercase tracking-[0.14em]" style={{ background: C.blanco, color: C.negro, fontFamily: MONO }}>{l.entrar}</a>
        </div>
      </section>

      <main className="mx-auto w-full max-w-[680px] px-5 pb-[54px] sm:px-0">
        <h1 className="mt-[42px] text-center uppercase leading-none" style={{ fontFamily: ANTON, fontSize: 'clamp(48px, 13vw, 90px)', fontWeight: 500 }}>{t.nombre}</h1>
        <p className="mx-auto mt-[23px] max-w-[600px] text-center text-[14px] uppercase tracking-[0.14em]" style={{ fontFamily: MONO, color: C.concreto }}>{marcas.join(' · ')}</p>

        <ul className="mt-[54px] border-t" style={{ borderColor: C.concreto }}>
          {enlaces.map((e, i) => (
            <li key={`${e.url}-${i}`} className="border-b" style={{ borderColor: C.concreto }}>
              <a href={e.url} {...(externo(e.url) ? { target: '_blank', rel: 'noopener' } : {})} onClick={() => evento('clic_link')}
                className="flex min-h-[72px] items-center justify-between gap-6 py-[23px]">
                <span>
                  <span className="block text-[20px] uppercase leading-[1.2] sm:text-[24px]" style={{ fontFamily: ANTON, fontWeight: 500, letterSpacing: '0.02em' }}>{e.titulo}</span>
                  {e.nota && <span className="mt-1 block text-[13px]" style={{ fontFamily: MONO, color: C.concreto }}>{e.nota}</span>}
                </span>
                <span aria-hidden className="text-[13px]" style={{ fontFamily: MONO }}>{String(i + 1).padStart(2, '0')} ↗</span>
              </a>
            </li>
          ))}
        </ul>

        {d.redes.length > 0 && (
          <div className="mt-[54px]">
            <p className="text-[13px] uppercase tracking-[0.14em]" style={{ fontFamily: MONO, color: C.concreto }}>{l.redes}</p>
            <div className="mt-[23px] flex flex-wrap gap-3">
              {d.redes.map((r) => (
                <a key={r.url} href={r.url} target="_blank" rel="noopener" onClick={() => evento('clic_link')} className="border px-[23px] py-[12px] text-[12px] uppercase tracking-[0.14em]" style={{ borderColor: C.blanco, borderRadius: 2, fontWeight: 600 }}>{r.nombre}</a>
              ))}
            </div>
          </div>
        )}
      </main>

      <footer className="border-t px-5 py-5 text-center text-[12px] sm:px-10" style={{ borderColor: C.concreto, color: C.concreto }}>
        © {new Date().getFullYear()} {t.nombre} · {t.pie} · {l.derechos}
      </footer>

      <style>{`
        .lt-gira { transform-origin: 300px 300px; animation: lt-giro linear infinite; }
        @keyframes lt-giro { to { transform: rotate(360deg) } }
        @media (prefers-reduced-motion: reduce) { .lt-gira { animation: none } }
      `}</style>
    </div>
  )
}
