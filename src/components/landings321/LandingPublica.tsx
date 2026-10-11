'use client'

// Landing pública de 321: Pixel de Meta, contadores, barra fija en móvil, formulario en ventana y el diseño elegido.
// Lo que se ve lo decide cada diseño; la lógica es una sola (igual que en las landings de Academy).
import dynamic from 'next/dynamic'
import Script from 'next/script'
import { useEffect, useRef, useState } from 'react'
import { OBJETIVOS, type DatosLanding321 } from '@/lib/landings321/tipos'
import { Formulario, cookie, type Kit321 } from './kit'

declare global { interface Window { fbq?: (...a: unknown[]) => void } }

const DISENOS: Record<string, React.ComponentType<{ k: Kit321 }>> = {
  editorial: dynamic(() => import('./Editorial')),
  conversion: dynamic(() => import('./Conversion')),
  minimalista: dynamic(() => import('./Minimalista')),
}

export default function LandingPublica({ d }: { d: DatosLanding321 }) {
  const [modal, setModal] = useState(false)
  const [fijo, setFijo] = useState(false)
  const utm = useRef<Record<string, string>>({})
  const heroRef = useRef<HTMLElement>(null)
  const acento = /^#[0-9a-f]{6}$/i.test(d.landing.color_acento || '') ? d.landing.color_acento! : d.marca.color_acento || '#e8501c'

  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    utm.current = Object.fromEntries(['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'ad_id'].filter((k) => p.get(k)).map((k) => [k, p.get(k)!]))
    if (d.titular_n > 1 && !d.vista_previa) document.cookie = `l321_hv_${d.slug}=${d.titular_idx}; max-age=2592000; path=/; SameSite=Lax`
    if (!d.vp) fetch('/api/publico/landing/evento', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: d.slug, evento: 'vista', titular_idx: d.titular_idx }), keepalive: true }).catch(() => undefined)
  }, [d.slug, d.titular_n, d.titular_idx, d.vista_previa, d.vp])

  useEffect(() => {
    const el = heroRef.current
    if (!el || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([e]) => setFijo(!e.isIntersecting), { threshold: 0 })
    io.observe(el); return () => io.disconnect()
  }, [])

  const clic = () => { if (!d.vp) fetch('/api/publico/landing/evento', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: d.slug, evento: 'clic', titular_idx: d.titular_idx }), keepalive: true }).catch(() => undefined) }
  const evento = (nombre: string, id: string, extra: Record<string, unknown> = {}) => {
    if (d.pixel_id && !d.vista_previa && window.fbq) window.fbq('track', nombre, { content_name: d.ficha.titulo, content_ids: [d.slug], content_type: 'product', content_category: d.tipo, ...(d.titular_n > 1 ? { titular_variante: d.titular_idx } : {}), ...extra }, { eventID: id })
  }
  const kit: Kit321 = {
    d: { ...d, landing: { ...d.landing, color_acento: acento } }, acento, primario: d.marca.color_primario, heroRef, cta: d.landing.cta_texto || OBJETIVOS[d.objetivo].boton, ctaSec: d.objetivo === 'visita' ? 'Agendar' : d.objetivo === 'whatsapp' ? 'WhatsApp' : 'Cotizar',
    abrir: () => { clic(); setModal(true) },
    wa: () => ({ href: d.wa_mensaje, target: '_blank', rel: 'noopener', onClick: () => { clic(); evento('Contact', `wa-${d.slug}-${Date.now().toString(36)}`) } }),
    enviar: async (datos) => {
      const id = `lead-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
      const fbc = cookie('_fbc') || (utm.current.fbclid ? `fb.1.${Date.now()}.${utm.current.fbclid}` : '')
      const r = await fetch('/api/publico/landing', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...datos, slug: d.slug, vp: d.vp, utm: utm.current, fbp: cookie('_fbp'), fbc, event_id: id, titular_idx: d.titular_idx }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error || 'No se pudo enviar. Escríbenos por WhatsApp.')
      if (!j.vista_previa) evento('Lead', id)
      return j as { wa: string; vista_previa?: boolean }
    },
  }
  const Diseno = DISENOS[d.estilo] || DISENOS.editorial
  const boton = { background: acento, color: '#fff' }

  return (
    <div className="antialiased">
      {d.pixel_id && <Script id="meta-pixel-321" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${d.pixel_id}');fbq('track','PageView');fbq('track','ViewContent',{content_name:${JSON.stringify(d.ficha.titulo)},content_ids:[${JSON.stringify(d.slug)}],content_type:'product',content_category:${JSON.stringify(d.tipo)}${d.titular_n > 1 ? `,titular_variante:${d.titular_idx}` : ''}});`}</Script>}
      {d.vista_previa && <div className="sticky top-0 z-50 bg-amber-400 py-2 text-center text-sm font-medium text-black">Vista previa privada: esta landing todavía no está publicada y los formularios no guardan nada.</div>}

      <Diseno k={kit} />

      <footer className="px-5 pb-28 pt-8 text-center text-xs" style={{ background: '#f4f4f5', color: '#52525b' }}>
        <p>© {new Date().getFullYear()} {d.marca.nombre}</p>
        <p className="mt-2 space-x-4">
          {d.marca.privacidad_url && <a href={d.marca.privacidad_url} className="underline" target="_blank" rel="noopener">Política de privacidad</a>}
          {d.marca.terminos_url && <a href={d.marca.terminos_url} className="underline" target="_blank" rel="noopener">Términos y condiciones</a>}
        </p>
      </footer>

      {/* Barra fija en móvil: aparece cuando el hero ya salió de pantalla (precio + botón). */}
      <div className={`fixed inset-x-0 bottom-0 z-40 border-t px-4 py-3 shadow-[0_-8px_24px_rgba(0,0,0,.12)] transition-transform duration-300 sm:hidden ${fijo && !modal ? 'translate-y-0' : 'translate-y-full'}`} style={{ background: 'rgba(255,255,255,.97)', borderColor: '#e5e7eb' }}>
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1"><p className="truncate text-xs text-zinc-500">{d.ficha.titulo}</p>{d.ficha.precio && <p className="text-base font-bold text-zinc-900">{d.ficha.precio.etiqueta}</p>}</div>
          <button onClick={kit.abrir} className="min-h-[48px] shrink-0 px-5 text-sm font-bold" style={{ ...boton, borderRadius: 10 }}>{kit.ctaSec}</button>
        </div>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-6" onClick={() => setModal(false)} role="dialog" aria-modal="true">
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-6 sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-start justify-between gap-4"><div><h2 className="text-xl font-bold text-zinc-900">{OBJETIVOS[d.objetivo].nombre}</h2><p className="mt-1 text-sm text-zinc-600">{d.ficha.titulo}</p></div><button onClick={() => setModal(false)} aria-label="Cerrar" className="min-h-[44px] min-w-[44px] text-2xl text-zinc-500">×</button></div>
            <Formulario k={kit} tinta="#18181b" fondoCampo="#fff" borde="#d4d4d8" boton={boton} radio={10} />
          </div>
        </div>
      )}
    </div>
  )
}
