'use client'

// Banda de regalo dentro de una sección de la página (doc 35 §15): qué es, su valor de referencia, el botón y un QR
// (para pasar del computador al celular o para escanearlo en una charla o una pieza impresa).
import { useEffect, useState } from 'react'
import { ArrowUpRight, Gift } from 'lucide-react'
import type { Idioma, ItemCatalogo } from '@/lib/pagina/tipos'
import { formatoUSD } from '@/lib/pagina/precios'
import { valorRegalo, type RegaloPropio } from '@/lib/pagina/regalos-propios'
import { CINE as C } from './cine/colores'

const ANTON = 'var(--font-anton), Impact, sans-serif'
const MANO = 'var(--font-mano), cursive'
const MONO = 'var(--font-mono-cine), ui-monospace, monospace'

export default function TarjetaRegalo({ r, href, idioma, catalogo }: { r: RegaloPropio; href: string; idioma: Idioma; catalogo: ItemCatalogo[] }) {
  const [qr, setQr] = useState('')
  useEffect(() => {
    let vivo = true
    // El QR lleva la dirección completa y la red «qr» para medir cuántos llegan escaneando.
    const destino = new URL(href, window.location.origin)
    destino.searchParams.set('utm_source', 'qr')
    import('qrcode').then((m) => m.toDataURL(destino.toString(), { margin: 2, width: 240, color: { dark: '#07090d', light: '#ff7a33' } })).then((u) => { if (vivo) setQr(u) }).catch(() => undefined)
    return () => { vivo = false }
  }, [href])
  const valor = valorRegalo(r, catalogo)
  return (
    <div className="mx-auto my-10 max-w-[1280px] px-5 sm:px-10">
      <div className="relative grid items-center gap-6 overflow-hidden rounded-[28px] border p-6 sm:grid-cols-[1fr_auto] sm:p-9" style={{ borderColor: 'rgba(255,74,20,.45)', background: 'linear-gradient(120deg, rgba(255,74,20,.10), rgba(7,9,13,.92) 55%)' }}>
        <div>
          <p className="inline-flex items-center gap-2 text-[13px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: C.regaloClaro }}><Gift size={15} /> {idioma === 'es' ? 'Regalo' : 'Gift'}</p>
          <p className="mt-2 text-[34px] uppercase leading-[0.92] sm:text-[48px]" style={{ fontFamily: ANTON }}>{r.titulo[idioma]}</p>
          <p className="mt-3 max-w-2xl text-[16px] leading-relaxed" style={{ color: 'rgba(232,243,255,.8)' }}>{r.bajada[idioma]}</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a href={href} className="pp-lava group inline-flex min-h-[54px] items-center gap-3 rounded-full px-6 text-[16px] transition-transform hover:scale-[1.03]" style={{ color: '#140600', fontWeight: 700 }}>
              {idioma === 'es' ? 'Lo quiero gratis' : 'Get it free'} <span className="grid h-7 w-7 place-items-center rounded-full transition-transform group-hover:rotate-45" style={{ background: C.tinta, color: C.regaloClaro }}><ArrowUpRight size={15} /></span>
            </a>
            {valor && (
              <p className="text-[14px]" style={{ color: C.suave }}>
                {idioma === 'es' ? 'Valor de referencia' : 'Reference value'} <span className="relative inline-block text-[26px] leading-none" style={{ fontFamily: ANTON, color: C.hielo }}>{formatoUSD(valor.precio, idioma)}<span aria-hidden className="absolute left-[-4%] right-[-4%] top-1/2 h-[2px] -rotate-6" style={{ background: C.regaloClaro }} /></span>
                <span className="ml-2 -rotate-3 inline-block text-[26px]" style={{ fontFamily: MANO, color: C.regaloClaro }}>{idioma === 'es' ? 'gratis' : 'free'}</span>
              </p>
            )}
          </div>
        </div>
        {qr && (
          <div className="hidden text-center sm:block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {/* Con holgura alrededor (Byron: «el fondo de los QR está muy justo, debe tener margen»): el marco es del mismo color que el
                fondo del código, así el margen también cuenta para que el celular lo lea. */}
            <span className="inline-block rounded-[22px] p-4" style={{ background: '#ff7a33', boxShadow: '0 0 30px rgba(255,90,0,.35)' }}>
              <img src={qr} alt={idioma === 'es' ? `QR de ${r.titulo.es}` : `QR for ${r.titulo.en}`} width={140} height={140} className="block" />
            </span>
            <p className="mt-2 text-[11px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.suave }}>{idioma === 'es' ? 'Escanéalo con tu celular' : 'Scan with your phone'}</p>
          </div>
        )}
      </div>
    </div>
  )
}
