'use client'

// MEDICIÓN DE LA PUBLICIDAD de aiuda. INMO: Pixel de Meta + captura de UTM y fbclid para saber de qué anuncio llegó cada empresa.
// El Pixel que se usa lo decide Byron (INMO_PIXEL_ID; si no está, el de AiUDA). Sin Pixel no se carga nada, pero la atribución (UTM) se guarda igual.
import Script from 'next/script'
import { useEffect } from 'react'

declare global { interface Window { fbq?: (...a: unknown[]) => void } }
const LLAVE = 'inmo_atribucion'
const CAMPOS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'] as const

/** Lo que se sabe del origen de esta visita (se guarda la PRIMERA vez que llega con parámetros y no se pisa). */
export function leerAtribucion(): Record<string, string> {
  try { return JSON.parse(window.localStorage.getItem(LLAVE) || '{}') } catch { return {} }
}
const cookie = (n: string) => document.cookie.split('; ').find((c) => c.startsWith(n + '='))?.split('=')[1] || ''
/** Datos para el servidor: origen + cookies del Pixel (para unir el evento de compra con el anuncio). */
export function datosDeMedicion() { return { ...leerAtribucion(), fbp: cookie('_fbp'), fbc: cookie('_fbc') } }
export const nuevoEventId = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
/** Evento del Pixel del navegador (el mismo event_id se manda por servidor para que Meta no lo cuente dos veces). */
export function evento(nombre: string, datos: Record<string, unknown> = {}, eventId?: string) {
  try { window.fbq?.('track', nombre, datos, eventId ? { eventID: eventId } : undefined) } catch { /* sin Pixel: no pasa nada */ }
}

export default function PixelInmo({ pixelId, vista }: { pixelId: string | null; vista?: string }) {
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search)
      const nuevo: Record<string, string> = {}
      for (const c of CAMPOS) { const v = q.get(c); if (v) nuevo[c] = v.slice(0, 120) }
      if (Object.keys(nuevo).length && !Object.keys(leerAtribucion()).length) window.localStorage.setItem(LLAVE, JSON.stringify({ ...nuevo, primera_visita: new Date().toISOString(), pagina: window.location.pathname }))
    } catch { /* modo privado */ }
  }, [])
  if (!pixelId) return null
  return (
    <Script id="meta-pixel-inmo" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixelId.replace(/[^0-9]/g, '')}');fbq('track','PageView');${vista ? `fbq('track','ViewContent',{content_name:${JSON.stringify(vista)},content_category:'aiuda-inmo'});` : ''}`}</Script>
  )
}
