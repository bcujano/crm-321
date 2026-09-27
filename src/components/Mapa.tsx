'use client'

// Mapa reutilizable del CRM, sobre Google Maps.
//
// Se usa donde ubicar el bien en el terreno cambia la decisión: Avalúos, Consulta de predio,
// Oportunidades y Propiedades. Dibuja el contorno real del lote cuando el Municipio lo devuelve,
// que es lo que deja ver de un golpe si el punto cayó en el predio correcto: el centro del
// polígono de un lote irregular cae dentro del vecino, y ese error ya ensució una ficha catastral.
//
// Costo: la Maps JavaScript API entra en el crédito mensual gratuito de Google (unas 28.000 cargas
// de mapa al mes). Con el volumen del CRM no se paga nada, pero cada mapa es una carga: por eso
// solo se monta cuando hay coordenadas de verdad, nunca "por si acaso".
//
// La clave vive en NEXT_PUBLIC_GOOGLE_MAPS_API_KEY. Es pública por diseño (viaja al navegador en
// cualquier sitio que use Google Maps); lo que la protege es la restricción por dominio en la
// consola de Google, no esconderla.

import { useEffect, useRef, useState } from 'react'

type LatLng = { lat: number; lng: number }

declare global {
  interface Window { google?: any; __mapa321?: Promise<void>; gm_authFailure?: () => void; __mapa321Auth?: boolean }
}

/** Carga el script de Google Maps una sola vez por pestaña, aunque haya varios mapas. */
function cargarGoogle(clave: string) {
  if (typeof window === 'undefined') return Promise.reject(new Error('sin navegador'))
  if (window.google?.maps) return Promise.resolve()
  if (window.__mapa321) return window.__mapa321
  window.__mapa321 = new Promise<void>((resolve, reject) => {
    const s = document.createElement('script')
    s.src = `https://maps.googleapis.com/maps/api/js?key=${clave}&language=es&region=EC`
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => reject(new Error('No se pudo cargar Google Maps'))
    document.head.appendChild(s)
  })
  return window.__mapa321
}

export default function Mapa({
  lat, lon, poligono, etiqueta, alto = 260, onMover, ayuda,
}: {
  lat?: number | null
  lon?: number | null
  /** Contorno del lote, tal como lo devuelve el Municipio. */
  poligono?: LatLng[] | null
  etiqueta?: string | null
  alto?: number
  /** Si se pasa, el usuario puede corregir el punto haciendo clic en el mapa. */
  onMover?: (p: { lat: number; lon: number }) => void
  /** Una línea explicando para qué sirve mirar este mapa. */
  ayuda?: string
}) {
  const clave = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
  const caja = useRef<HTMLDivElement>(null)
  const mapa = useRef<any>(null)
  const marca = useRef<any>(null)
  const forma = useRef<any>(null)
  const [error, setError] = useState('')
  // Google no lanza una excepción cuando la clave es inválida o no está autorizada: pinta una caja gris
  // con «Se ha producido un error» encima del mapa y avisa por esta función global. Sin engancharla, el
  // usuario ve un cuadro roto sin saber por qué ni qué hacer.
  const [authFalla, setAuthFalla] = useState(false)

  const hayPunto = Number.isFinite(Number(lat)) && Number.isFinite(Number(lon)) && (Number(lat) !== 0 || Number(lon) !== 0)

  useEffect(() => {
    if (!clave || !hayPunto || !caja.current) return
    let vivo = true
    window.gm_authFailure = () => { window.__mapa321Auth = true; if (vivo) setAuthFalla(true) }
    if (window.__mapa321Auth) setAuthFalla(true)
    cargarGoogle(clave).then(() => {
      if (!vivo || !caja.current) return
      const g = window.google
      const centro = { lat: Number(lat), lng: Number(lon) }
      if (!mapa.current) {
        mapa.current = new g.maps.Map(caja.current, {
          center: centro,
          zoom: 18,
          // Híbrido: la foto satelital muestra lo que hay construido de verdad, y las etiquetas
          // dejan leer las calles. Para un avalúo las dos cosas importan.
          mapTypeId: 'hybrid',
          streetViewControl: true,
          mapTypeControl: true,
          fullscreenControl: true,
        })
        if (onMover) {
          mapa.current.addListener('click', (e: any) => {
            onMover({ lat: e.latLng.lat(), lon: e.latLng.lng() })
          })
        }
      } else {
        mapa.current.setCenter(centro)
      }
      marca.current?.setMap(null)
      marca.current = new g.maps.Marker({ position: centro, map: mapa.current, title: etiqueta || undefined })

      forma.current?.setMap(null)
      if (poligono?.length && poligono.length > 2) {
        forma.current = new g.maps.Polygon({
          paths: poligono, map: mapa.current,
          strokeColor: '#e11d48', strokeOpacity: 0.95, strokeWeight: 2,
          fillColor: '#e11d48', fillOpacity: 0.12,
        })
        // Encuadrar el lote completo: en un terreno grande el zoom fijo se queda corto.
        const limites = new g.maps.LatLngBounds()
        poligono.forEach((p) => limites.extend(p))
        mapa.current.fitBounds(limites)
      }
    }).catch((e) => { if (vivo) setError(e.message) })
    return () => { vivo = false }
  }, [clave, lat, lon, poligono, etiqueta, hayPunto, onMover])

  if (!hayPunto) return null

  if (!clave) {
    return (
      <div className="rounded-xl border border-border bg-surface-alt p-4 text-xs text-text-muted">
        Falta la clave de Google Maps (<code>NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code>), así que el mapa no se
        muestra. Las coordenadas del predio son <b className="text-text">{Number(lat).toFixed(6)}, {Number(lon).toFixed(6)}</b>:
        se pueden pegar en Google Maps.
      </div>
    )
  }

  if (authFalla) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <b>Google rechazó la clave del mapa.</b> Las causas posibles son tres: la clave está mal copiada,
        la <b>Maps JavaScript API</b> no está habilitada en ese proyecto de Google Cloud, o al proyecto le
        falta una <b>cuenta de facturación</b> (aunque el uso entre en el crédito gratuito, Google la exige).
        El dato del predio no se ve afectado: solo el mapa.
        <div className="mt-2">
          Coordenadas: <b>{Number(lat).toFixed(6)}, {Number(lon).toFixed(6)}</b>{' '}
          <a className="text-accent underline" target="_blank" rel="noreferrer"
            href={`https://www.google.com/maps/@${Number(lat)},${Number(lon)},18z/data=!3m1!1e3`}>abrirlas en Google Maps</a>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div ref={caja} style={{ height: alto }} className="w-full rounded-xl border border-border overflow-hidden bg-surface-alt" />
      {error && <p className="text-xs text-amber-700 mt-2">{error}. Coordenadas: {Number(lat).toFixed(6)}, {Number(lon).toFixed(6)}</p>}
      <p className="text-[11px] text-text-muted mt-2">
        {poligono?.length
          ? <><b className="text-text">El contorno rojo es el lote exacto</b> según el catastro del Municipio. Si no coincide con el inmueble que estás valorando, el predio está mal identificado: revisa el número de predio o la clave catastral. </>
          : <>Punto aproximado. Para ver el contorno exacto del lote, busca por número de predio o clave catastral. </>}
        {onMover && <>Haz clic en el mapa para corregir la ubicación. </>}
        {ayuda}
      </p>
    </div>
  )
}
