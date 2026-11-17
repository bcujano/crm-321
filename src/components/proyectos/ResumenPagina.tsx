'use client'

// Resumen de 20 segundos de /cargotectura (Byron, 2026-11-04: «para los que no les gusta leer extenso… el atajo al grueso: si le
// interesa se queda y va a donde debe, y si no, se va rapidito»). Aparece a los 4 segundos, una sola vez por visitante; queda el
// botón «Resumen» para volver a abrirlo. Abajo en el celular (al alcance del pulgar), al centro en la PC.
// Ningún número se escribe aquí (regla C): la promesa de precio, el ejemplo más rentable de la ciudad de `resumen.ciudad`
// (lib/calculadora-proyecto.ts → ejemploMasRentable, el mismo cálculo de la calculadora), los proyectos que ya reciben huéspedes y
// la oferta vigente. Si falta un dato, esa línea no aparece. Se mide cuántos lo abren y qué botón tocan (rastreo de la página).
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, X } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { marcar } from '@/lib/pagina/rastreo'
import { techoPromesa } from '@/lib/cargotectura-promesa'
import { ejemploMasRentable } from '@/lib/calculadora-proyecto'
import { EMPRESA, whatsappRedes } from '@/lib/empresa'
import { ahorroOferta, descuentoMaximo, etiquetaPct, faltan, ultimoDia, type OfertaPublica } from '@/lib/oferta-reserva'

const NEGRO = '#0b0a0f', CREMA = '#fdf8ec', LATON = '#c9a35a', CALENDULA = '#fcbd1c', CARBON = '#23212c'
const serif = { fontFamily: 'var(--font-newsreader), Georgia, serif', fontWeight: 300 }
const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')
const CLAVE = 'cargotectura_resumen_visto'
const ESPERA_MS = 4000
/** Igual que «Recuperas en» de la calculadora: «3,3 años» (o meses si es menos de dos años). */
const tiempo = (meses: number) => (meses < 24 ? `${meses} meses` : `${(meses / 12).toLocaleString('es-EC', { maximumFractionDigits: 1 })} años`)

export default function ResumenPagina({ operando, oferta }: { operando: number; oferta: OfertaPublica | null }) {
  const [abierto, setAbierto] = useState(false)
  const [ahora, setAhora] = useState<number | null>(null)
  // Se calcula en el navegador, ya con los precios vivos del catálogo aplicados por la página.
  const ej = useMemo(() => (abierto ? ejemploMasRentable() : null), [abierto])

  useEffect(() => {
    let visto = false
    try { visto = localStorage.getItem(CLAVE) === '1' } catch { /* sin almacenamiento: se muestra igual */ }
    if (visto) return
    const id = window.setTimeout(() => abrir('auto'), ESPERA_MS)
    return () => window.clearTimeout(id)
  }, [])
  useEffect(() => {
    if (!abierto) return
    setAhora(Date.now())
    const id = window.setInterval(() => setAhora(Date.now()), 30_000)
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') cerrar('escape') }
    window.addEventListener('keydown', tecla)
    return () => { window.clearInterval(id); window.removeEventListener('keydown', tecla) }
  }, [abierto])

  function abrir(como: string) {
    setAbierto(true); marcar('resumen_abierto', como)
    try { localStorage.setItem(CLAVE, '1') } catch { /* nada */ }
  }
  function cerrar(como: string) { setAbierto(false); marcar('resumen_cerrado', como) }
  function ir(destino: string, etiqueta: string) {
    marcar('resumen_cta', etiqueta); setAbierto(false)
    const el = destino.startsWith('#') ? document.getElementById(destino.slice(1)) : null
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const r = ej?.r
  const renta = r?.renta
  const menosTrad = ej && r && ej.tradicionalM2 > 0 && r.obraM2 < ej.tradicionalM2 ? Math.round((1 - r.obraM2 / ej.tradicionalM2) * 100) : null
  const bf = oferta && ej && r ? ahorroOferta(oferta.descuentos, r.lineas.map((l) => ({ m2: l.m2, monto: l.precio })), r.inversion > 0 ? r.iva / r.inversion : 0) : null
  const f = oferta && ahora != null ? faltan(oferta.termina, ahora) : null
  const wa = `https://wa.me/${whatsappRedes()}?text=${encodeURIComponent('Hola Byron, vi el resumen de la página de cargotectura y quiero conversar sobre mi proyecto.')}`

  const numeros = [
    { n: `Menos de ${usd(techoPromesa())}`, t: 'por m² de lujo, sin IVA' },
    menosTrad ? { n: `${menosTrad} % menos`, t: `que construir tradicional de lujo en ${ej!.ciudad.label}` } : null,
    r?.semanas ? { n: `${r.semanas} semanas`, t: 'de obra en tu terreno' } : null,
    operando > 0 ? { n: `${operando} proyectos`, t: 'ya reciben huéspedes' } : null,
  ].filter(Boolean) as { n: string; t: string }[]

  return (
    <>
      {/* Para volver a abrirlo */}
      <button type="button" onClick={() => abrir('boton')} aria-haspopup="dialog"
        className="fixed bottom-4 left-4 z-[40] rounded-full px-4 py-2.5 text-[13px] font-medium shadow-[0_10px_30px_rgba(0,0,0,.25)]" style={{ background: NEGRO, color: CREMA, boxShadow: `inset 0 0 0 1px ${LATON}` }}>
        Resumen
      </button>

      {abierto && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="La página en 20 segundos"
          onClick={(e) => { if (e.target === e.currentTarget) cerrar('afuera') }} style={{ background: 'rgba(11,10,15,.62)', backdropFilter: 'blur(2px)' }}>
          <div className="relative max-h-[92svh] w-full overflow-y-auto rounded-t-[28px] px-5 pt-6 sm:max-w-[640px] sm:rounded-[28px] sm:px-9 sm:pt-8 resumen-hoja"
            style={{ background: NEGRO, color: CREMA }}>
            <style>{'@keyframes resumen-sube{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}.resumen-hoja{animation:resumen-sube .45s cubic-bezier(.2,.7,.2,1)}@media (prefers-reduced-motion:reduce){.resumen-hoja{animation:none}}'}</style>
            <button type="button" onClick={() => cerrar('x')} aria-label="Cerrar el resumen" className="absolute right-4 top-4 rounded-full p-2 opacity-70 hover:opacity-100"><X size={20} /></button>

            <p className="text-[11px] font-medium uppercase tracking-[0.4em]" style={{ color: LATON }}>En 20 segundos</p>
            <h2 className="mt-3 pr-8 text-[26px] sm:text-[34px] leading-[1.08]" style={serif}>Cargotectura de lujo: tu suite, casa u oficina en contenedor, lista en semanas.</h2>
            <div className="mt-4 flex flex-wrap gap-2 text-[12px] sm:text-[13px]">
              {['Para invertir en renta: Airbnb, glamping, hotel', 'Para vivir', 'Para tu negocio'].map((x) => (
                <span key={x} className="rounded-full px-3 py-1" style={{ boxShadow: 'inset 0 0 0 1px rgba(253,248,236,.28)' }}>{x}</span>
              ))}
            </div>

            {numeros.length > 0 && (
              <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl" style={{ background: 'rgba(253,248,236,.14)' }}>
                {numeros.map((x) => (
                  <div key={x.n} className="p-4 sm:p-5" style={{ background: NEGRO }}>
                    <dt className="text-[22px] sm:text-[28px] leading-none tracking-[-0.02em]" style={{ ...serif, fontWeight: 400 }}>{x.n}</dt>
                    <dd className="mt-1.5 text-[12px] sm:text-[13px] leading-snug opacity-70">{x.t}</dd>
                  </div>
                ))}
              </dl>
            )}

            {/* El ejemplo más rentable de la ciudad: lo mismo que da la calculadora con ese módulo */}
            {ej && r && renta && (
              <div className="mt-4 rounded-2xl p-4 sm:p-5" style={{ background: CREMA, color: CARBON }}>
                <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.18em] opacity-70">El más rentable en {ej.ciudad.label} <Ayuda termino="resumen_ejemplo" /></p>
                <p className="mt-1.5 text-[18px] sm:text-[20px] font-medium leading-tight">{ej.producto.nombre}</p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <div><p className="text-[20px] sm:text-[24px] leading-none" style={{ color: '#006434' }}>{usd(renta.ganancia)}</p><p className="mt-1 text-[11px] opacity-70">al mes, lo administra 321</p></div>
                  <div><p className="text-[20px] sm:text-[24px] leading-none" style={{ color: '#006434' }}>{renta.roi.toLocaleString('es-EC', { maximumFractionDigits: 1 })} %</p><p className="mt-1 text-[11px] opacity-70">de rentabilidad al año</p></div>
                  <div><p className="text-[20px] sm:text-[24px] leading-none">{renta.mesRecupera ? tiempo(renta.mesRecupera) : '—'}</p><p className="mt-1 text-[11px] opacity-70">para recuperar tu inversión</p></div>
                </div>
                <p className="mt-3 text-[13px]">Desde <b>{usd(r.inversion)} + IVA</b>{bf && bf.ahorro > 0 ? <> · con Black Friday {etiquetaPct(bf.pcts)} ahorras <b>{usd(bf.ahorro)} + IVA</b></> : null}</p>
                <p className="mt-1 text-[11px] opacity-60">Proyección con datos del mercado de {ej.ciudad.label}, no una garantía.</p>
              </div>
            )}

            {oferta && (
              <p className="mt-4 text-[13px] sm:text-[14px]"><b style={{ color: CALENDULA }}>Black Friday:</b> hasta {descuentoMaximo(oferta)} % de descuento, hasta el {ultimoDia(oferta.termina)}{f ? ` · quedan ${f.dias} d ${f.horas} h` : ''}.</p>
            )}
            <p className="mt-2 text-[12px] sm:text-[13px] opacity-70">Energía propia · Lo administramos por ti · Precio cerrado · Garantía por escrito</p>

            {/* Los botones quedan siempre a la vista, pegados al pie de la hoja */}
            <div className="sticky bottom-0 -mx-5 mt-5 grid grid-cols-2 gap-2 px-5 pb-4 pt-3 sm:-mx-9 sm:px-9 sm:pb-6" style={{ background: `linear-gradient(to bottom, rgba(11,10,15,0), ${NEGRO} 18%)` }}>
              <button type="button" onClick={() => ir('#arma', 'calcular')} className="col-span-2 flex h-[48px] items-center justify-center gap-2 rounded-[14px] text-[16px] font-medium" style={{ background: CALENDULA, color: CARBON }}>Calcular mi proyecto <ArrowRight size={17} /></button>
              {oferta?.monto_reserva ? <button type="button" onClick={() => ir('#reservar', 'reservar')} className="flex h-[44px] items-center justify-center gap-2 rounded-[14px] text-[14px] sm:text-[15px] font-medium" style={{ background: CREMA, color: CARBON }}>Reservar con {usd(oferta.monto_reserva)}</button> : null}
              <a href={wa} target="_blank" rel="noopener noreferrer" onClick={() => marcar('resumen_cta', 'whatsapp')} className="flex h-[44px] items-center justify-center gap-2 rounded-[14px] text-[14px] sm:text-[15px]" style={{ boxShadow: 'inset 0 0 0 1px rgba(253,248,236,.4)' }}>Hablar con {EMPRESA.directorNombre.split(' ')[0]}</a>
              <button type="button" onClick={() => cerrar('ver_pagina')} className="col-span-2 pt-1 text-center text-[13px] underline underline-offset-4 opacity-70">Ver la página completa</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
