'use client'

// Envoltura de la página personal: idioma, UTM, Pixel de Meta, contadores y el registro. El tema solo dibuja.
// Para sumar un tema: crear su componente en esta carpeta, agregarlo a TEMAS (lib/pagina/tipos.ts) y a DIBUJOS aquí.
import { useCallback, useEffect, useRef, useState } from 'react'
import Script from 'next/script'
import dynamic from 'next/dynamic'
import Registro, { type ColoresRegistro } from './Registro'
import Superhuman, { COLORES_SUPERHUMAN } from './Superhuman'
import HerramientaLote from './HerramientaLote'
import { Comprar, MisCompras, Pedido, TuDiagnostico } from './Compras'
import { PRODUCTOS, SIN_FORMULARIO } from '@/lib/pagina/pedidos'
import { DIAGNOSTICO_IA } from '@/lib/pagina/diagnostico'
import { AGENDABLES } from '@/lib/pagina/agenda'
import { iniciarRastreo, marcar } from '@/lib/pagina/rastreo'
import { rutaProducto } from '@/lib/pagina/producto'
import { COLORES_CINE } from './cine/colores'
import Bienvenida from './Bienvenida'
import type { DatosPublicos, Idioma, ItemCatalogo } from '@/lib/pagina/tipos'

declare global { interface Window { fbq?: (...a: unknown[]) => void } }

export interface KitPagina {
  d: DatosPublicos
  /** Token de vista previa (solo si la página no está publicada); viaja en los enlaces a las landings. */
  vp: string | null
  /** Versión nueva del recorrido en prueba (?borrador=1): se ve al lado de la actual hasta que Byron la apruebe. */
  borrador: boolean
  idioma: Idioma
  cambiarIdioma: (i: Idioma) => void
  abrirRegistro: (origen: string) => void
  /** Enlace a WhatsApp del iAgente AiUDA con el mensaje y la referencia de dónde se tocó. */
  wa: (origen: string, mensaje?: string) => { href: string; target: string; rel: string; onClick: () => void }
  clic: (evento: string) => void
  /** Pase del visitante ya registrado (abre las herramientas y sus compras). */
  pase: string | null
  abrirCompras: () => void
  /** Los productos con formulario (lista de lotes, factibilidad, ebooks…): abre el pedido o, sin registro, el registro. */
  pedible: (codigo: string) => boolean
  pedir: (codigo: string) => void
  /** La herramienta «Consulta tu lote» ya armada con los colores del tema. */
  lote: React.ReactNode
  /** Regalo de bienvenida (informe del predio gratis, uno por persona): si se muestra el sello y cómo abrirlo. */
  bienvenida: { visible: boolean; valor: number; abrir: () => void }
}

// El cinematográfico se carga aparte (three, gsap, lenis) para no pesar en los otros temas.
const Cinematico = dynamic(() => import('./cine/Cinematico'))
// La landing de un producto es liviana (sin 3D ni scroll suavizado): se carga sola, sin el tema.
const LandingProducto = dynamic(() => import('./LandingProducto'))
const RegaloPagina = dynamic(() => import('./RegaloPagina'))
const DIBUJOS: Record<string, { Componente: React.ComponentType<{ k: KitPagina }>; colores: ColoresRegistro }> = {
  cinematico: { Componente: Cinematico, colores: COLORES_CINE },
  superhuman: { Componente: Superhuman, colores: COLORES_SUPERHUMAN },
}

const cookie = (n: string) => (typeof document === 'undefined' ? '' : document.cookie.split('; ').find((c) => c.startsWith(n + '='))?.split('=')[1] || '')
const nuevoId = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export default function PaginaPublica({ d, vp, idiomaInicial, producto, regalo, borrador = false }: { d: DatosPublicos; vp: string | null; idiomaInicial: Idioma; producto?: ItemCatalogo; regalo?: string; borrador?: boolean }) {
  const [idioma, setIdioma] = useState<Idioma>(idiomaInicial)
  const [registro, setRegistro] = useState(false)
  // Compra directa sin pase: registro corto (solo los datos para la compra) y al terminar sigue al pago de ese producto, sin el filtro del sistema.
  const [compraPendiente, setCompraPendiente] = useState<string | null>(null)
  const [pase, setPase] = useState<string | null>(null)
  const [compra, setCompra] = useState<{ codigo: string; detalle: Record<string, unknown> } | null>(null)
  const [verCompras, setVerCompras] = useState(false)
  // La compra que se abre con su agenda a la vista (al volver de pagar o al pedir una sesión en $0).
  const [enfocar, setEnfocar] = useState<string | null>(null)
  const [pedido, setPedido] = useState<string | null>(null)
  const [verDiagnostico, setVerDiagnostico] = useState(false)
  // Regalo de bienvenida: se esconde en este navegador cuando ya se entregó (el servidor es quien manda).
  const [verBienvenida, setVerBienvenida] = useState(false)
  const [bienvenidaUsada, setBienvenidaUsada] = useState(false)
  useEffect(() => { try { if (localStorage.getItem(`bienvenida_${d.slug}`)) setBienvenidaUsada(true) } catch { /* sin almacenamiento */ } }, [d.slug])
  const utm = useRef<Record<string, string>>({})
  const paseRef = useRef<string | null>(null)
  // Qué botón abrió el registro (regalo-diagnostico, lote, menú…): va al lead para saber qué lo trajo.
  const origenRef = useRef('')
  useEffect(() => { paseRef.current = pase }, [pase])
  const clavePase = `pase_${d.slug}`

  const enviarEvento = useCallback((evento: string) => {
    if (d.vistaPrevia) return
    fetch('/api/publico/pagina/evento', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: d.slug, evento, utm_source: utm.current.utm_source || '', referer: document.referrer }), keepalive: true }).catch(() => undefined)
  }, [d.slug, d.vistaPrevia])

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search)
    for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid']) { const v = sp.get(k); if (v) utm.current[k] = v.slice(0, 120) }
    enviarEvento(producto ? 'vista_producto' : 'vista')
    // El pase vive en este navegador; si vuelve de pagar (?compra=…), se abren sus compras.
    let p0: string | null = null
    try { p0 = localStorage.getItem(clavePase); if (p0) setPase(p0) } catch { /* sin almacenamiento */ }
    if (sp.get('compra')) { setEnfocar(sp.get('compra')); setVerCompras(true) }
    // Vuelve de su diagnóstico con IA (?diagnostico=…, desde CREATOR o el WhatsApp): su siguiente paso.
    if (sp.get('diagnostico')) { if (p0) setVerDiagnostico(true); else setRegistro(true) }
    // Medición por visita (doc 35 §14): quién, de dónde, qué vio y qué tocó. En vista previa no se mide.
    if (d.vistaPrevia) return
    paseRef.current = p0
    return iniciarRastreo({ slug: d.slug, pagina: producto ? rutaProducto(producto.codigo) : regalo ? `regalo-${regalo}` : '', pase: () => paseRef.current, utm: utm.current, idioma: idiomaInicial })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enviarEvento, clavePase, producto])

  useEffect(() => { document.documentElement.lang = idioma }, [idioma])

  const pixel = (nombre: string, id: string, extra: Record<string, unknown> = {}) => {
    if (d.pixelId && !d.vistaPrevia && window.fbq) window.fbq(nombre === 'LeadCalificado' ? 'trackCustom' : 'track', nombre, { content_name: 'Página personal', content_ids: [d.slug], content_category: 'pagina_personal', ...extra }, { eventID: id })
  }

  const kit: KitPagina = {
    d, vp, borrador, idioma, cambiarIdioma: setIdioma,
    abrirRegistro: (origen) => { enviarEvento('clic_registro'); marcar('clic_registro', origen); origenRef.current = origen; setCompraPendiente(null); setRegistro(true) },
    wa: (origen, mensaje) => ({
      href: `https://wa.me/${d.whatsapp}?text=${encodeURIComponent(`${mensaje || d.mensajeWhatsapp} (Ref: P-${d.slug}-${origen})`)}`,
      target: '_blank', rel: 'noopener',
      onClick: () => { enviarEvento('clic_whatsapp'); marcar('clic_whatsapp', origen); pixel('Contact', nuevoId('wa'), producto ? { content_ids: [producto.codigo], content_name: producto.nombre_es, value: producto.precio_setup || producto.precio_unitario || 0, currency: 'USD' } : {}) },
    }),
    clic: (e) => { enviarEvento(e); marcar(e) },
    pase, abrirCompras: () => setVerCompras(true),
    pedible: (codigo) => codigo === DIAGNOSTICO_IA ? d.sueltos.some((x) => x.codigo === codigo) : (!!PRODUCTOS[codigo] || SIN_FORMULARIO.includes(codigo) || !!AGENDABLES[codigo])
      && (d.sueltos.some((x) => x.codigo === codigo && ((x.precio_unitario ?? 0) > 0 || !!AGENDABLES[codigo])) || d.sistemas.some((x) => x.codigo === codigo && !!AGENDABLES[codigo] && (x.precio_setup || 0) > 0)),
    pedir: (codigo) => {
      enviarEvento('clic_registro')
      marcar('lo_quiero', codigo)
      if (!pase) {
        // El diagnóstico gratis con IA pasa por el registro completo (califica). Lo demás se compra directo: solo los datos para la compra.
        if (codigo !== DIAGNOSTICO_IA) { origenRef.current = codigo; setCompraPendiente(codigo) }
        setRegistro(true); return
      }
      seguirPedido(codigo, pase)
    },
    lote: null,
    bienvenida: {
      visible: !bienvenidaUsada && d.sueltos.some((x) => x.codigo === 'INFORME_LOTE'),
      valor: Number(d.sueltos.find((x) => x.codigo === 'INFORME_LOTE')?.precio_unitario) || 0,
      abrir: () => { marcar('regalo', 'bienvenida abierto'); setVerBienvenida(true) },
    },
  }
  function seguirPedido(codigo: string, pase: string) {
      // Diagnóstico gratis con IA (doc 35 §21): se abre su formulario en CREATOR; al terminar vuelve aquí con su propuesta.
      if (codigo === DIAGNOSTICO_IA) {
        fetch('/api/publico/pagina/diagnostico', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accion: 'iniciar', pase, idioma }) })
          .then((r) => r.json()).then((j) => { if (j.url) window.location.href = j.url; else if (j.error) alert(j.error) }).catch(() => undefined)
        return
      }
      // Sin formulario (diagnóstico, visita): directo al pago y después elige su horario (agenda automática, doc 35 §19).
      // Si está en $0 en el catálogo, no hay pago: se abre la agenda de una vez.
      if (!PRODUCTOS[codigo]) {
        // La mentoría es un servicio (precio de pago único); el diagnóstico y la visita son sueltos (precio por unidad).
        const gratis = !d.sistemas.some((x) => x.codigo === codigo) && (d.sueltos.find((x) => x.codigo === codigo)?.precio_unitario ?? 0) <= 0
        if (gratis) {
          fetch('/api/publico/pagina/agenda', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accion: 'gratis', pase, codigo }) })
            .then((r) => r.json()).then((j) => { if (j.compra) { setEnfocar(j.compra); setVerCompras(true) } else if (j.error) alert(j.error) }).catch(() => undefined)
          return
        }
        pixel('InitiateCheckout', nuevoId('chk'), { content_ids: [codigo], currency: 'USD' }); setCompra({ codigo, detalle: {} }); return
      }
      setPedido(codigo)
  }
  // Terminó el registro corto de una compra directa: sigue al pago de lo que pidió.
  useEffect(() => {
    if (!compraPendiente || !pase || registro) return
    setCompraPendiente(null)
    seguirPedido(compraPendiente, pase)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compraPendiente, pase, registro])
  const dibujo = DIBUJOS[d.tema] || DIBUJOS.superhuman
  kit.lote = <HerramientaLote pase={pase} idioma={idioma} colores={dibujo.colores} informe={d.sueltos.find((x) => x.codigo === 'INFORME_LOTE')}
    registrarse={() => kit.abrirRegistro('lote')} comprar={(consulta) => { enviarEvento('clic_registro'); pixel('InitiateCheckout', nuevoId('chk')); setCompra({ codigo: 'INFORME_LOTE', detalle: consulta }) }} />
  const Tema = dibujo.Componente

  return (
    <>
      {d.pixelId && !d.vistaPrevia && <Script id="meta-pixel-pagina" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${d.pixelId}');fbq('track','PageView');fbq('track','ViewContent',${JSON.stringify(producto ? { content_name: producto.nombre_es, content_ids: [producto.codigo], content_type: 'product', content_category: producto.tipo, value: producto.precio_setup || producto.precio_unitario || producto.precio_mensual || 0, currency: 'USD' } : { content_name: 'Página personal', content_ids: [d.slug], content_category: 'pagina_personal' })});`}</Script>}
      {d.vistaPrevia && <div className="fixed left-1/2 top-[72px] z-[70] -translate-x-1/2 rounded-full bg-amber-400 px-4 py-1.5 text-center text-xs font-medium text-black shadow">Vista previa privada: la página no está publicada y el registro no guarda nada.</div>}
      {regalo ? <RegaloPagina k={kit} id={regalo} /> : producto ? <LandingProducto k={kit} x={producto} vp={vp} /> : <Tema k={kit} />}
      {registro && (
        <Registro slug={d.slug} vp={vp} idioma={idioma} colores={dibujo.colores} cerrar={() => { setRegistro(false); if (!pase) setCompraPendiente(null) }}
          compra={compraPendiente ? (() => { const y = [...d.sueltos, ...d.sistemas].find((z) => z.codigo === compraPendiente); return { codigo: compraPendiente, nombre: y ? (idioma === 'en' ? y.nombre_en : y.nombre_es) : compraPendiente } })() : undefined}
          datosEnvio={() => ({ origen: origenRef.current, utm: utm.current, fbp: cookie('_fbp'), fbc: cookie('_fbc') || (utm.current.fbclid ? `fb.1.${Date.now()}.${utm.current.fbclid}` : ''), eventId: nuevoId('reg') })}
          alRegistrar={({ eventId, califica, pase: p }) => {
            pixel('Lead', eventId); if (califica) pixel('LeadCalificado', `${eventId}-c`)
            marcar('registro', califica ? 'califica' : 'no califica')
            if (p) { setPase(p); try { localStorage.setItem(clavePase, p) } catch { /* sin almacenamiento */ } }
            if (p && new URLSearchParams(window.location.search).get('diagnostico')) { setRegistro(false); setVerDiagnostico(true) }
            // Compra directa: se cierra el registro y el efecto de arriba abre el pago.
            else if (p && compraPendiente) setRegistro(false)
          }} />
      )}
      {pedido && pase && d.sueltos.find((x) => x.codigo === pedido) && (
        <Pedido pase={pase} item={d.sueltos.find((x) => x.codigo === pedido)!} idioma={idioma} colores={dibujo.colores} cerrar={() => setPedido(null)}
          continuar={(detalle) => { pixel('InitiateCheckout', nuevoId('chk'), { content_ids: [pedido], currency: 'USD' }); marcar('pedido', pedido); setCompra({ codigo: pedido, detalle }); setPedido(null) }} />
      )}
      {compra && pase && <Comprar pase={pase} codigo={compra.codigo} detalle={compra.detalle} idioma={idioma} colores={dibujo.colores} whatsapp={d.whatsapp} cerrar={() => setCompra(null)} />}
      {verBienvenida && (
        <Bienvenida pase={pase} idioma={idioma} colores={dibujo.colores} valor={kit.bienvenida.valor} cerrar={() => setVerBienvenida(false)}
          registrarse={() => kit.abrirRegistro('bienvenida')} verCompras={() => { setVerBienvenida(false); setVerCompras(true) }}
          alEntregar={() => { marcar('regalo', 'bienvenida entregado'); setBienvenidaUsada(true); try { localStorage.setItem(`bienvenida_${d.slug}`, '1') } catch { /* sin almacenamiento */ } }} />
      )}
      {verDiagnostico && pase && <TuDiagnostico pase={pase} idioma={idioma} colores={dibujo.colores} cerrar={() => setVerDiagnostico(false)}
        pedir={(codigo, detalle) => { pixel('InitiateCheckout', nuevoId('chk'), { content_ids: [codigo], currency: 'USD' }); marcar('lo_quiero', codigo); setVerDiagnostico(false); setCompra({ codigo, detalle }) }} />}
      {verCompras && pase && <MisCompras pase={pase} idioma={idioma} colores={dibujo.colores} cerrar={() => setVerCompras(false)} enfocar={enfocar} />}
    </>
  )
}
