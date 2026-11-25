'use client'

// Embudo de /cargotectura: mide la visita (secciones, scroll, clics, WhatsApp) en pagina_sesiones, carga el Pixel de Meta y,
// antes de ir a WhatsApp, pide nombre y WhatsApp una sola vez para que el contacto entre al CRM con su origen y lo que armó.
// Funciona con cualquier enlace a wa.me de la página: no hay que tocar cada botón. Quien ya dejó sus datos va directo.
// Sirve a más de una landing: por defecto es el de /cargotectura; /aportantes lo usa cambiando `pagina`, `endpoint`, `contenido`,
// `textos` y `campos` (una función, un lugar).
import Script from 'next/script'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, X } from 'lucide-react'
import { iniciarRastreo, marcar } from '@/lib/pagina/rastreo'
import { SLUG_CARGOTECTURA } from '@/lib/cargotectura-embudo'
import { cotizacionArmada, pdfCotizacion } from '@/lib/cotizacion-cargotectura-pdf'
import { whatsappRedes } from '@/lib/empresa'
import type { OfertaPublica } from '@/lib/oferta-reserva'
import type { BonoListo } from '@/lib/bonos-cargotectura'

declare global { interface Window { fbq?: (...a: unknown[]) => void } }

const CARBON = '#23212c', CALENDULA = '#fcbd1c'
const cookie = (n: string) => document.cookie.split('; ').find((c) => c.startsWith(`${n}=`))?.split('=')[1] || ''
const idEvento = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
const leer = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const guardar = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* sin almacenamiento: se vuelve a pedir */ } }

type Pedido = { mensaje: string; origen: string; config: Record<string, unknown>; href: string }

/** Lo que cambia de una landing a otra. Sin nada, es el embudo de /cargotectura tal como estaba. */
export type OpcionesEmbudo = {
  /** Nombre de la página en la medición (pagina_sesiones.pagina_slug) y prefijo de lo que se recuerda en el navegador. */
  pagina?: string
  /** Ruta que registra el lead. */
  endpoint?: string
  /** Lo que el Pixel llama a esta página (ViewContent). */
  contenido?: { nombre: string; id: string; categoria: string }
  textos?: { etiqueta: string; titulo: string; explicacion: string; boton: string; consentimiento: string; listo: string }
  /** Campos extra del formulario (opcionales); llegan al endpoint dentro de `config`. */
  campos?: { clave: string; placeholder: string; tipo?: 'text' | 'number'; inputMode?: 'text' | 'numeric' }[]
  /** Ofrecer el PDF de la cotización armada (solo cargotectura). */
  conPdf?: boolean
}

const TEXTOS_CARGOTECTURA = {
  etiqueta: 'Recibe tu cotización', titulo: 'Recibe tu cotización formal',
  explicacion: 'Déjanos tu nombre y tu WhatsApp: te escribimos con tu propuesta y seguimos por ahí.',
  boton: 'Quiero mi cotización', consentimiento: 'sobre mi proyecto', listo: 'Ya tenemos tus datos. Sigue la conversación por WhatsApp.',
}

export default function Embudo({ pixelId, pagina = SLUG_CARGOTECTURA, endpoint = '/api/publico/cargotectura', contenido = { nombre: 'Cargotectura', id: 'cargotectura', categoria: 'cargotectura' }, textos = TEXTOS_CARGOTECTURA, campos = [], conPdf = true }: { pixelId: string | null } & OpcionesEmbudo) {
  const CLAVE_REGISTRO = `${pagina}_contacto`
  const [extra, setExtra] = useState<Record<string, string>>({})
  const utm = useRef<Record<string, string>>({})
  const [pedido, setPedido] = useState<Pedido | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [listo, setListo] = useState<string | null>(null)
  const [generando, setGenerando] = useState(false)
  const descargar = async () => {
    const d = conPdf ? cotizacionArmada() : null; if (!d) return
    setGenerando(true)
    try {
      const n = whatsappRedes()
      const r = await fetch('/api/publico/reserva').then((x) => x.json()).catch(() => null) as { disponible?: boolean; monto?: number; dias?: number; promo?: OfertaPublica | null; bonos?: BonoListo[]; condiciones?: string | null } | null
      const reserva = r?.disponible && r.monto ? { monto: r.monto, dias: r.dias || 30, promo: r.promo || null } : null
      const blob = await pdfCotizacion(d, { cliente: f.nombre || 'ti', marca: '321', contacto: `+${n.slice(0, 3)} ${n.slice(3, 5)} ${n.slice(5, 8)} ${n.slice(8)}`, web: window.location.host, reserva, bonos: r?.bonos || [], condiciones: r?.condiciones ?? null })
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'cotizacion-cargotectura-321.pdf'; a.click()
      marcar('descarga_cotizacion', d.uso)
    } finally { setGenerando(false) }
  }
  const [f, setF] = useState({ nombre: '', telefono: '', email: '', consentimiento: true, sitio: '' })

  // UTM y fbclid: los de esta visita, o los primeros que trajo (se guardan para no perder el origen al navegar).
  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    const ahora = Object.fromEntries(['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'ad_id'].filter((k) => p.get(k)).map((k) => [k, p.get(k)!]))
    if (Object.keys(ahora).length) { utm.current = ahora; guardar(`${pagina}_utm`, JSON.stringify(ahora)) }
    else { try { utm.current = JSON.parse(leer(`${pagina}_utm`) || '{}') } catch { utm.current = {} } }
    const fin = iniciarRastreo({ slug: pagina, pagina: '', pase: () => null, utm: utm.current, idioma: (navigator.language || 'es').slice(0, 2) })
    return fin
  }, [pagina])

  // Todos los enlaces a WhatsApp de la página pasan por aquí.
  useEffect(() => {
    const alClic = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.('a[href^="https://wa.me/"]') as HTMLAnchorElement | null
      if (!a) return
      const origen = (a.dataset.origen || a.textContent || 'WhatsApp').replace(/\s+/g, ' ').trim().slice(0, 60)
      if (leer(CLAVE_REGISTRO)) {
        marcar('clic_whatsapp', origen)
        if (pixelId && window.fbq) window.fbq('track', 'Contact', { content_name: origen }, { eventID: idEvento('wa') })
        return
      }
      e.preventDefault()
      let config: Record<string, unknown> = {}
      try { config = JSON.parse(a.dataset.config || '{}') } catch { config = {} }
      const mensaje = new URL(a.href).searchParams.get('text') || ''
      marcar('clic_registro', origen)
      setError(''); setListo(null); setPedido({ mensaje, origen, config, href: a.href })
    }
    document.addEventListener('click', alClic, true)
    return () => document.removeEventListener('click', alClic, true)
  }, [pixelId, CLAVE_REGISTRO])

  const enviar = async (ev: React.FormEvent) => {
    ev.preventDefault()
    if (!pedido) return
    setEnviando(true); setError('')
    const event_id = idEvento('lead')
    const fbc = cookie('_fbc') || (utm.current.fbclid ? `fb.1.${Date.now()}.${utm.current.fbclid}` : '')
    try {
      const r = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, mensaje: pedido.mensaje, origen: pedido.origen, config: { ...pedido.config, ...Object.fromEntries(Object.entries(extra).filter(([, v]) => v.trim())) }, utm: utm.current, fbp: cookie('_fbp'), fbc, event_id, anonimo: leer(`anon_${pagina}`) }),
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) { setError(j.error || 'No se pudo enviar.'); setListo(j.wa || pedido.href); return }
      guardar(CLAVE_REGISTRO, '1')
      marcar('registro', pedido.origen)
      if (pixelId && window.fbq) window.fbq('track', 'Lead', { content_name: pedido.origen, ...(Number(pedido.config.precio_con_iva) ? { value: Number(pedido.config.precio_con_iva), currency: 'USD' } : {}) }, { eventID: event_id })
      setListo(j.wa)
    } catch { setError('No se pudo enviar.'); setListo(pedido.href) } finally { setEnviando(false) }
  }

  const campo = 'w-full rounded-[12px] border px-4 py-3 text-[16px] font-normal outline-none focus:border-[#23212c]'
  return (
    <>
      {pixelId && (
        <Script id={`meta-pixel-${pagina}`} strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixelId}');fbq('track','PageView');fbq('track','ViewContent',{content_name:${JSON.stringify(contenido.nombre)},content_ids:[${JSON.stringify(contenido.id)}],content_type:'product',content_category:${JSON.stringify(contenido.categoria)}});`}</Script>
      )}
      {pedido && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 sm:items-center sm:p-6 font-[family-name:var(--font-inter)]" onClick={() => setPedido(null)} role="dialog" aria-modal="true" aria-label={textos.etiqueta}>
          <div className="relative w-full max-w-[480px] rounded-t-[28px] sm:rounded-[28px] bg-[#fffdf6] p-6 sm:p-8" style={{ color: CARBON }} onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setPedido(null)} className="absolute right-4 top-4 rounded-full p-2" aria-label="Cerrar"><X size={20} /></button>
            {listo && !error ? (
              <div>
                <p className="text-[13px] font-normal uppercase tracking-[0.06em]" style={{ color: '#006434' }}>Listo, {f.nombre.split(' ')[0]}</p>
                <p className="mt-2 text-[28px] leading-[1.1] tracking-[-0.02em]">{textos.listo}</p>
                {conPdf && cotizacionArmada() && (
                  <button type="button" onClick={descargar} disabled={generando} className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-[16px] border-2 px-6 py-3.5 text-[17px] font-normal disabled:opacity-60" style={{ borderColor: CARBON }}>
                    {generando ? 'Preparando tu cotización…' : 'Descargar mi cotización en PDF'}
                  </button>
                )}
                <a href={listo} target="_blank" rel="noopener noreferrer" onClick={() => setPedido(null)} className={`${conPdf && cotizacionArmada() ? 'mt-3' : 'mt-6'} inline-flex w-full items-center justify-center gap-2 rounded-[16px] px-6 py-4 text-[19px] font-normal`} style={{ background: CALENDULA, color: CARBON }}>
                  Abrir WhatsApp <ArrowRight size={18} />
                </a>
              </div>
            ) : (
              <form onSubmit={enviar}>
                <p className="text-[13px] font-normal uppercase tracking-[0.06em]" style={{ color: '#006434' }}>{pedido.origen}</p>
                <p className="mt-2 text-[28px] leading-[1.1] tracking-[-0.02em]">{textos.titulo}</p>
                <p className="mt-2 text-[15px] font-normal opacity-75">{textos.explicacion}</p>
                <div className="mt-5 space-y-3">
                  <input required autoComplete="name" placeholder="Tu nombre" value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} className={campo} style={{ borderColor: 'rgba(35,33,44,.25)' }} />
                  <input required type="tel" inputMode="tel" autoComplete="tel" placeholder="Tu WhatsApp (ej. 0991234567)" value={f.telefono} onChange={(e) => setF({ ...f, telefono: e.target.value })} className={campo} style={{ borderColor: 'rgba(35,33,44,.25)' }} />
                  {campos.map((c) => <input key={c.clave} type={c.tipo || 'text'} inputMode={c.inputMode} placeholder={c.placeholder} value={extra[c.clave] || ''} onChange={(e) => setExtra({ ...extra, [c.clave]: e.target.value })} className={campo} style={{ borderColor: 'rgba(35,33,44,.25)' }} />)}
                  <input type="email" autoComplete="email" placeholder="Tu correo (opcional)" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className={campo} style={{ borderColor: 'rgba(35,33,44,.25)' }} />
                  <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.sitio} onChange={(e) => setF({ ...f, sitio: e.target.value })} className="absolute -left-[9999px] h-0 w-0 opacity-0" />
                  <label className="flex items-start gap-2 text-[13px] font-normal opacity-80">
                    <input type="checkbox" checked={f.consentimiento} onChange={(e) => setF({ ...f, consentimiento: e.target.checked })} className="mt-0.5" />
                    Autorizo que 321 me contacte por WhatsApp {textos.consentimiento} y trate mis datos según su {" "}<a href="/privacidad" target="_blank" rel="noopener noreferrer" className="underline">política de privacidad</a>.
                  </label>
                </div>
                {error && <p className="mt-3 text-[14px] font-normal" style={{ color: '#b42318' }}>{error}{listo && <> · <a className="underline" href={listo} target="_blank" rel="noopener noreferrer">Escríbenos por WhatsApp</a></>}</p>}
                <button type="submit" disabled={enviando} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-[16px] px-6 py-4 text-[19px] font-normal disabled:opacity-60" style={{ background: CALENDULA, color: CARBON }}>
                  {enviando ? 'Enviando…' : <>{textos.boton} <ArrowRight size={18} /></>}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  )
}
