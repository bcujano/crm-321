'use client'

// «Ver en el mapa» para las pantallas que solo tienen una dirección escrita o una clave catastral
// (Oportunidades, Propiedades, Estudio ACM). Regla R7 de Byron: poder ubicar el bien en un mapa
// donde eso cambie la decisión.
//
// Carga a petición, nunca al abrir la pantalla. Dos razones:
//   · cada mapa es una carga de la Maps JavaScript API (gratis hasta ~28.000 al mes, pero no infinito);
//   · ubicar por texto pega a OpenStreetMap, que pide no golpearlo en bucle.
//
// Si no se puede ubicar, se dice y no se pinta ningún mapa: un punto equivocado es peor que ninguno,
// porque el usuario le cree.
import { useEffect, useRef, useState } from 'react'
import { MapPin, Loader2 } from 'lucide-react'
import Mapa from '@/components/Mapa'
import { getAuthHeaders } from '@/lib/auth-context'

type Ubicacion = {
  lat: number
  lon: number
  poligono?: { lat: number; lng: number }[] | null
  etiqueta?: string | null
  aproximado?: boolean
  fuente?: string
}

export function MapaUbicable({
  clave,
  lugar,
  ciudad,
  etiquetaBoton = 'Ver en el mapa',
  alto = 260,
  ayuda,
  className = '',
  auto = false,
}: {
  /** Número de predio o clave catastral: trae el contorno real del lote. */
  clave?: string | null
  /** Dirección o zona escrita a mano: ubicación aproximada. */
  lugar?: string | null
  ciudad?: string | null
  etiquetaBoton?: string
  alto?: number
  ayuda?: string
  className?: string
  /** Buscar al montar, sin botón: para cuando el usuario ya pidió ver ESTE sitio. */
  auto?: boolean
}) {
  const [ubi, setUbi] = useState<Ubicacion | null>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  const puedeBuscar = !!(clave || lugar)
  const pedido = useRef<string | null>(null)

  const buscar = async () => {
    setCargando(true)
    setError('')
    try {
      const q = clave ? `clave=${encodeURIComponent(clave)}` : `lugar=${encodeURIComponent(lugar || '')}${ciudad ? `&ciudad=${encodeURIComponent(ciudad)}` : ''}`
      const res = await fetch(`/api/municipio/ubicar?${q}`, { headers: await getAuthHeaders() })
      const d = await res.json()
      if (!res.ok) throw new Error(d?.error || 'No se pudo ubicar')
      setUbi(d)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'No se pudo ubicar')
    }
    setCargando(false)
  }

  // Con `auto`, se busca en cuanto cambia el sitio pedido. El ref evita repetir la misma consulta.
  useEffect(() => {
    if (!auto || !puedeBuscar) return
    const llave = clave ? `c:${clave}` : `l:${lugar}|${ciudad || ''}`
    if (pedido.current === llave) return
    pedido.current = llave
    setUbi(null)
    void buscar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, clave, lugar, ciudad, puedeBuscar])

  if (!puedeBuscar) return null

  return (
    <div className={className}>
      {!ubi && !auto && (
        <button
          onClick={buscar}
          disabled={cargando}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-border rounded-lg hover:bg-surface-alt disabled:opacity-50"
        >
          {cargando ? <Loader2 size={13} className="animate-spin" /> : <MapPin size={13} />}
          {etiquetaBoton}
        </button>
      )}
      {auto && cargando && !ubi && (
        <p className="text-xs text-text-muted inline-flex items-center gap-2"><Loader2 size={13} className="animate-spin" /> Ubicando…</p>
      )}
      {error && <p className="text-xs text-amber-700 mt-1.5">{error}</p>}
      {ubi && (
        <div className="mt-2">
          <Mapa
            lat={ubi.lat}
            lon={ubi.lon}
            poligono={ubi.poligono || null}
            etiqueta={ubi.etiqueta || null}
            alto={alto}
            ayuda={ayuda}
          />
          <p className="text-[11px] text-text-muted mt-1">
            {ubi.aproximado ? (
              <>
                <b>Ubicación aproximada</b>, sacada del nombre del sitio: sirve para situarse, no para
                discutir linderos. Para el contorno exacto del lote hace falta el número de predio.
              </>
            ) : (
              <>Contorno real del lote según el catastro. Si el polígono no calza con el predio, el identificador no es el correcto.</>
            )}
            {ubi.fuente ? ` · ${ubi.fuente}` : ''}
          </p>
        </div>
      )}
    </div>
  )
}
