'use client'

// Regalo de bienvenida (doc 35 §16): por visitar la página, el informe completo del predio gratis. Una sola vez por persona (lo
// controla el servidor por su WhatsApp). Pide registrarse, luego la clave catastral o las coordenadas, y lo entrega al instante.
import { useEffect, useState } from 'react'
import { Gift, Loader2, X } from 'lucide-react'
import type { Idioma } from '@/lib/pagina/tipos'
import { formatoUSD } from '@/lib/pagina/precios'
import type { ColoresRegistro } from './Registro'

const T = {
  es: { titulo: 'Tu regalo por visitarme', bajada: 'El informe completo de tu predio: normativa, catastro, propietario, valor del suelo y riesgos del Municipio de Quito, en PDF.', valor: 'Valor', gratis: 'Hoy: gratis', una: 'Es uno por persona.',
    registrate: 'Regístrate para recibirlo', ph: 'Clave catastral, número de predio o coordenadas (lat, lon)', ayuda: '¿No la sabes? Está en tu carta del impuesto predial.', pedir: 'Quiero mi informe', listo: '¡Listo! Tu informe está en «Mis compras».', ver: 'Ver mi informe', usado: 'Tu regalo de bienvenida ya fue entregado. Lo ves en «Mis compras».', preparando: 'Preparando tu informe (puede tardar un minuto)…' },
  en: { titulo: 'Your gift for visiting', bajada: 'The full report of your property: zoning, cadastre, owner, land value and Quito municipal risks, as a PDF.', valor: 'Value', gratis: 'Today: free', una: 'One per person.',
    registrate: 'Sign up to get it', ph: 'Cadastral key, lot number or coordinates (lat, lon)', ayuda: "Don't know it? It's on your property tax bill.", pedir: 'I want my report', listo: 'Done! Your report is in “My purchases”.', ver: 'See my report', usado: 'Your welcome gift was already delivered. See it in “My purchases”.', preparando: 'Preparing your report (it may take a minute)…' },
}

export default function Bienvenida({ pase, idioma, colores: c, valor, cerrar, registrarse, verCompras, alEntregar }: {
  pase: string | null; idioma: Idioma; colores: ColoresRegistro; valor: number; cerrar: () => void; registrarse: () => void; verCompras: () => void; alEntregar: () => void
}) {
  const t = T[idioma]
  const [q, setQ] = useState('')
  const [estado, setEstado] = useState<'libre' | 'enviando' | 'listo' | 'usado'>('libre')
  const [error, setError] = useState('')
  useEffect(() => {
    if (!pase) return
    fetch('/api/publico/pagina/bienvenida', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accion: 'estado', pase }) })
      .then((r) => r.json()).then((j) => { if (j.disponible === false) { setEstado('usado'); alEntregar() } }).catch(() => undefined)
  }, [pase]) // eslint-disable-line react-hooks/exhaustive-deps

  const pedir = async () => {
    const s = q.trim()
    const coords = s.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/)
    const detalle = coords ? { lat: coords[1], lon: coords[2] } : { clave: s }
    setError(''); setEstado('enviando')
    try {
      const r = await fetch('/api/publico/pagina/bienvenida', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accion: 'reclamar', pase, detalle }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error || 'Error')
      if (j.estado === 'error_entrega') throw new Error(idioma === 'es' ? 'No pudimos generar el informe de esa clave. Revisa el número y vuelve a intentarlo, o escríbenos por WhatsApp.' : 'We could not generate the report for that key. Check the number and try again, or message us on WhatsApp.')
      setEstado('listo'); alEntregar()
    } catch (e) { setError(e instanceof Error ? e.message : 'Error'); setEstado('libre') }
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={t.titulo} className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 p-3 sm:items-center" onClick={cerrar}>
      <div className="relative w-full max-w-[520px] rounded-3xl p-6 sm:p-8" style={{ background: c.fondo, color: c.texto }} onClick={(e) => e.stopPropagation()}>
        <button onClick={cerrar} aria-label="Cerrar" className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full" style={{ color: c.suave }}><X size={18} /></button>
        <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em]" style={{ color: c.enlace }}><Gift size={14} /> {t.titulo}</p>
        <p className="mt-3 text-[26px] leading-tight" style={{ fontWeight: 600 }}>{t.bajada}</p>
        <p className="mt-4 flex items-baseline gap-3">
          {valor > 0 && <span className="text-sm" style={{ color: c.suave }}>{t.valor} <span className="text-xl line-through">{formatoUSD(valor, idioma)}</span></span>}
          <span className="text-2xl" style={{ fontWeight: 700 }}>{t.gratis}</span>
        </p>
        <p className="mt-1 text-xs" style={{ color: c.suave }}>{t.una}</p>

        {estado === 'usado' ? (
          <div className="mt-6"><p>{t.usado}</p><button onClick={verCompras} className="mt-3 min-h-[48px] w-full rounded-xl text-base" style={{ background: c.boton, color: c.botonTexto }}>{t.ver}</button></div>
        ) : estado === 'listo' ? (
          <div className="mt-6"><p style={{ fontWeight: 600 }}>{t.listo}</p><button onClick={verCompras} className="mt-3 min-h-[48px] w-full rounded-xl text-base" style={{ background: c.boton, color: c.botonTexto }}>{t.ver}</button></div>
        ) : !pase ? (
          <button onClick={registrarse} className="mt-6 min-h-[52px] w-full rounded-xl text-base" style={{ background: c.boton, color: c.botonTexto }}>{t.registrate}</button>
        ) : (
          <form className="mt-6" onSubmit={(e) => { e.preventDefault(); if (q.trim()) void pedir() }}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.ph} aria-label={t.ph} className="min-h-[50px] w-full rounded-xl border px-4 text-base outline-none" style={{ borderColor: c.borde, background: '#fff', color: c.texto }} />
            <p className="mt-1.5 text-xs" style={{ color: c.suave }}>{t.ayuda}</p>
            {error && <p className="mt-2 text-sm text-red-700" role="alert">{error}</p>}
            <button disabled={estado === 'enviando' || !q.trim()} className="mt-4 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl text-base disabled:opacity-60" style={{ background: c.boton, color: c.botonTexto }}>
              {estado === 'enviando' ? <><Loader2 size={16} className="animate-spin" /> {t.preparando}</> : t.pedir}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
