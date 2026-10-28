'use client'

// «Consulta tu lote»: la herramienta de prueba del Municipio en la página personal (5 por semana).
// Muestra la normativa normal; lo valioso llega «bloqueado» desde el servidor y se descubre comprando el informe.
// Sirve a cualquier tema: recibe sus colores.
import { useState } from 'react'
import { Loader2, Lock, MapPin, Search } from 'lucide-react'
import type { PredioDemo } from '@/lib/pagina/predio-demo'
import type { Idioma, ItemCatalogo } from '@/lib/pagina/tipos'
import { formatoUSD } from '@/lib/pagina/precios'
import type { ColoresRegistro } from './Registro'

const T = {
  es: { ph: 'Número de predio, clave catastral, dirección o coordenadas (lat, lon)', consultar: 'Consultar', restan: 'consultas te quedan esta semana',
    registrate: 'Regístrate para consultar', soloRegistrados: 'Abierta para quienes se registran y califican: 5 consultas gratis por semana.',
    zon: 'Zonificación', clas: 'Clasificación', uso: 'Uso', ocup: 'Forma de ocupación', pisos: 'Pisos permitidos', altura: 'Altura máxima', lote: 'Lote mínimo', area: 'Área del lote', ret: 'Retiros (frontal · lateral · posterior)',
    prop: 'Propietario', avaluo: 'Avalúo municipal', suelo: 'Valor del suelo (AIVA)', cap: 'Capacidad edificatoria', costo: 'Costo del m² construible', riesgos: 'Riesgos del Municipio', sri: 'Ficha del SRI de la empresa dueña',
    descubrir: 'Descubrir con el informe del predio', registrado: 'precio para registrados' },
  en: { ph: 'Lot number, cadastral key, address or coordinates (lat, lon)', consultar: 'Search', restan: 'searches left this week',
    registrate: 'Sign up to search', soloRegistrados: 'Open to people who sign up and qualify: 5 free searches per week.',
    zon: 'Zoning', clas: 'Land class', uso: 'Use', ocup: 'Building type', pisos: 'Allowed floors', altura: 'Max height', lote: 'Minimum lot', area: 'Lot area', ret: 'Setbacks (front · side · rear)',
    prop: 'Owner', avaluo: 'Municipal appraisal', suelo: 'Land value (AIVA)', cap: 'Buildable capacity', costo: 'Land cost per buildable m²', riesgos: 'Municipal risks', sri: "Owner company's tax record",
    descubrir: 'Unlock with the property report', registrado: 'price for members' },
}

export default function HerramientaLote({ pase, idioma, colores, informe, registrarse, comprar }: {
  pase: string | null; idioma: Idioma; colores: ColoresRegistro; informe: ItemCatalogo | undefined
  registrarse: () => void; comprar: (consulta: { clave: string | null; lat?: number; lon?: number }) => void
}) {
  const t = T[idioma], c = colores
  const [q, setQ] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [res, setRes] = useState<{ predio: PredioDemo; consulta: { clave: string | null; lat?: number; lon?: number }; restantes: number } | null>(null)

  const consultar = async () => {
    setError(''); setCargando(true)
    const s = q.trim()
    const coords = s.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/)
    const cuerpo = coords ? { lat: coords[1], lon: coords[2] } : /^[\d\s-]{5,}$/.test(s) ? { clave: s } : { direccion: s }
    try {
      const r = await fetch('/api/publico/pagina/predio', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pase, ...cuerpo }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok || !j.predio) throw new Error(j.candidatos ? `${j.error || ''} ${(j.candidatos as { nombre: string }[]).slice(0, 3).map((x) => x.nombre).join(' · ')}`.trim() : j.error || 'Error')
      setRes(j)
      // El tema puede escuchar la consulta para dibujar el lote (el cinematográfico lo levanta en 3D).
      window.dispatchEvent(new CustomEvent('lote-consultado', { detail: { forma: j.predio.forma, pisos: j.predio.zonificacion?.pisos_maximos } }))
    } catch (e) { setError(e instanceof Error ? e.message : 'Error') } finally { setCargando(false) }
  }

  const precioNormal = Number(informe?.precio_unitario) || 0
  const precioReg = informe?.precio_registrado == null ? precioNormal : Number(informe.precio_registrado)
  const fila = (k: string, v: React.ReactNode) => (
    <div className="flex items-start justify-between gap-4 border-t py-2.5 text-sm" style={{ borderColor: c.borde }}><span style={{ color: c.suave }}>{k}</span><span className="text-right" style={{ fontWeight: 500 }}>{v ?? '—'}</span></div>
  )
  const oculto = (k: string) => (
    <div className="flex items-center justify-between gap-4 border-t py-2.5 text-sm" style={{ borderColor: c.borde }}>
      <span style={{ color: c.suave }}>{k}</span>
      <span className="flex items-center gap-2"><span aria-hidden className="h-3.5 w-24 rounded" style={{ background: c.texto, filter: 'blur(5px)', opacity: 0.45 }} /><Lock size={13} style={{ color: c.enlace }} /></span>
    </div>
  )

  if (!pase) {
    return (
      <div className="rounded-2xl border p-6" style={{ borderColor: c.borde, background: '#fff' }}>
        <p className="text-sm" style={{ color: c.suave }}>{t.soloRegistrados}</p>
        <button onClick={registrarse} className="mt-4 min-h-[48px] rounded-xl px-5 text-base" style={{ background: c.boton, color: c.botonTexto }}>{t.registrate}</button>
      </div>
    )
  }

  const p = res?.predio
  const r = p?.zonificacion.retiros as { frontal?: number | null; lateral?: number | null; posterior?: number | null; crudo?: string | null } | undefined
  return (
    <div className="rounded-2xl border p-4 sm:p-6" style={{ borderColor: c.borde, background: '#fff' }}>
      <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) void consultar() }} className="flex flex-col gap-2 sm:flex-row">
        <label className="flex flex-1 items-center gap-2 rounded-xl border px-3" style={{ borderColor: c.borde }}>
          <MapPin size={16} style={{ color: c.suave }} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.ph} aria-label={t.ph} className="min-h-[48px] w-full bg-transparent text-base outline-none" style={{ color: c.texto }} />
        </label>
        <button disabled={cargando || !q.trim()} className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-5 text-base disabled:opacity-60" style={{ background: c.boton, color: c.botonTexto }}>
          {cargando ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />} {t.consultar}
        </button>
      </form>
      {error && <p className="mt-3 text-sm text-red-700" role="alert">{error}</p>}
      {p && (
        <div className="mt-5">
          <p className="text-lg" style={{ fontWeight: 500 }}>{p.clave_catastral ? `Clave ${p.clave_catastral}` : p.ubicado}</p>
          <p className="text-sm" style={{ color: c.suave }}>{[p.ubicado, p.parroquia].filter(Boolean).join(' · ')}</p>
          <div className="mt-4 grid gap-x-8 md:grid-cols-2">
            <div>
              {fila(t.zon, p.zonificacion.codigo)}{fila(t.clas, p.zonificacion.clasificacion)}{fila(t.uso, p.zonificacion.uso_principal)}{fila(t.ocup, p.zonificacion.forma_ocupacion)}
              {fila(t.pisos, p.zonificacion.pisos_maximos)}{fila(t.altura, p.zonificacion.altura_maxima_m != null ? `${p.zonificacion.altura_maxima_m} m` : null)}
              {fila(t.lote, p.zonificacion.lote_minimo_m2 != null ? `${p.zonificacion.lote_minimo_m2} m²` : null)}{fila(t.area, p.area_lote_m2 != null ? `${p.area_lote_m2} m²` : null)}
              {fila(t.ret, r?.frontal != null ? `${r.frontal} · ${r.lateral} · ${r.posterior} m` : r?.crudo)}
            </div>
            <div>
              {p.bloqueado.propietario && oculto(t.prop)}{p.bloqueado.empresa_sri && oculto(t.sri)}{p.bloqueado.avaluo_municipal && oculto(t.avaluo)}
              {p.bloqueado.valor_suelo && oculto(t.suelo)}{p.bloqueado.capacidad_edificatoria && oculto(t.cap)}{p.bloqueado.costo_m2_construible && oculto(t.costo)}
              {p.bloqueado.riesgos > 0 && oculto(`${t.riesgos} (${p.bloqueado.riesgos})`)}
              {informe && (
                <button onClick={() => comprar(res!.consulta)} className="mt-4 flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl px-4 text-left text-base" style={{ background: c.boton, color: c.botonTexto }}>
                  <span>{t.descubrir}</span>
                  <span className="shrink-0 text-sm">{precioReg < precioNormal && <span className="mr-1.5 line-through opacity-60">{formatoUSD(precioNormal, idioma)}</span>}<b>{formatoUSD(precioReg, idioma)}</b></span>
                </button>
              )}
            </div>
          </div>
          <p className="mt-3 text-xs" style={{ color: c.suave }}>{res!.restantes} {t.restan}</p>
        </div>
      )}
    </div>
  )
}
