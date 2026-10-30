'use client'

// Foto con personalidad (doc 35 §34). Byron, 2026-10-30: «las fotos deben tener personalidad, no solo ser una cosa con borde
// blanco, deben hacer algo woooow; obvio, aparecer yo debe ser woooow».
// Entra como un escaneo de IA: se abre de abajo arriba, barre una línea fluorescente (lima → lava), pasa de gris a color y deja
// las esquinas de un visor. Con el cursor se inclina. El modo «heroe» es el retrato: más grande, con aura de lava y su ficha.
// La entrada espera a que el bloque que la contiene sea visible (los textos del viaje entran con opacidad, no con scroll).
import { useEffect, useRef } from 'react'

const MONO = 'var(--font-mono-cine), ui-monospace, monospace'

export default function FotoViva({ url, pie, alt, giro = 0, className = '', heroe, ficha, posicion, aspecto = 'aspect-[4/5]', vel, sangrado, mascara, claro }: {
  url: string
  pie?: string
  alt: string
  giro?: number
  className?: string
  /** El retrato: aura de lava, visor más marcado y una ficha («BYRON CUJANO · DESARROLLADOR INMOBILIARIO»). */
  heroe?: boolean
  ficha?: [string, string]
  posicion?: string
  aspecto?: string
  /** Paralaje: velocidad para el scroll (data-vel del recorrido). */
  vel?: number
  /** Sin marco: la foto ocupa todo su lugar y se funde con la sección (Byron: «es un objeto fuera del diseño, no se ajusta a
   *  nada»). Va con `mascara` (un degradado) para que sus bordes se disuelvan en el color de alrededor. */
  sangrado?: boolean
  mascara?: string
  /** Sobre fondo claro: pie y esquinas en tonos oscuros para que se lean (el lima no se lee sobre el caqui). */
  claro?: boolean
}) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let raf = 0, dentro = false
    // Visible de verdad: en pantalla y con su bloque (data-c) ya encendido.
    const mirar = () => {
      raf = 0
      if (!dentro || el.classList.contains('pp-in')) return
      const bloque = el.closest<HTMLElement>('[data-c]')
      const op = bloque ? Number(getComputedStyle(bloque).opacity) : 1
      if (op > 0.5) el.classList.add('pp-in')
      else raf = requestAnimationFrame(mirar)
    }
    const io = new IntersectionObserver(([e]) => { dentro = e.isIntersecting; if (dentro && !raf) raf = requestAnimationFrame(mirar) }, { threshold: 0.25 })
    io.observe(el)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [])

  const inclinar = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--rx', `${(((e.clientY - r.top) / r.height) - 0.5) * -10}deg`)
    e.currentTarget.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width) - 0.5) * 12}deg`)
  }
  const soltar = (e: React.PointerEvent<HTMLElement>) => { e.currentTarget.style.setProperty('--rx', '0deg'); e.currentTarget.style.setProperty('--ry', '0deg') }

  const esq = heroe ? 26 : 16
  return (
    // El paralaje (data-vel) mueve la envoltura; la inclinación y el giro van en la foto, para que no se pisen los transform.
    <div data-vel={vel} className={className}>
    <figure ref={ref} onPointerMove={sangrado ? undefined : inclinar} onPointerLeave={sangrado ? undefined : soltar} className={`pp-foto relative ${sangrado ? 'h-full' : ''}`}
      style={{ '--giro': `${giro}deg` } as React.CSSProperties}>
      {heroe && <span aria-hidden className="pp-lava pointer-events-none absolute -inset-3 rounded-[28px] opacity-60 blur-2xl" />}
      <div className={`pp-marco relative overflow-hidden ${sangrado ? 'h-full' : heroe ? 'rounded-[22px]' : 'rounded-[14px]'}`}
        style={sangrado ? { maskImage: mascara, WebkitMaskImage: mascara } : { boxShadow: '0 40px 80px -30px rgba(0,0,0,.8)', outline: '1px solid rgba(212,255,58,.35)', outlineOffset: -1 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={alt} loading="lazy" className={`${aspecto} w-full object-cover`} style={{ objectPosition: posicion || 'center' }} />
        <span aria-hidden className="pp-rejilla" />
        <span aria-hidden className="pp-scan" />
        {heroe && <span aria-hidden className="pointer-events-none absolute inset-0" style={{ background: 'linear-gradient(180deg, transparent 55%, rgba(7,9,13,.85))' }} />}
        {heroe && ficha && (
          <figcaption className="absolute inset-x-4 bottom-4 sm:inset-x-5 sm:bottom-5">
            <p className="text-[9px] uppercase tracking-[0.16em] sm:text-[11px] sm:tracking-[0.22em]" style={{ fontFamily: MONO, color: '#d4ff3a' }}>◉ {ficha[1]}</p>
            <p className="pp-texto-lava mt-1 text-[16px] uppercase leading-none tracking-[0.04em] sm:text-[28px]" style={{ fontFamily: 'var(--font-anton), Impact, sans-serif' }}>{ficha[0]}</p>
          </figcaption>
        )}
      </div>
      {/* Esquinas de visor: lo que la IA «encontró». */}
      {!sangrado && [['top', 'left'], ['top', 'right'], ['bottom', 'left'], ['bottom', 'right']].map(([v, h]) => (
        <span key={v + h} aria-hidden className="pp-esq" style={{ [v]: -6, [h]: -6, width: esq, height: esq, [`border${v === 'top' ? 'Top' : 'Bottom'}`]: '2px solid', [`border${h === 'left' ? 'Left' : 'Right'}`]: '2px solid', borderColor: heroe ? '#ff6a00' : claro ? '#5c7300' : '#d4ff3a' } as React.CSSProperties} />
      ))}
      {!heroe && pie && <figcaption className={`${sangrado ? 'absolute bottom-6 right-6' : 'mt-2'}`}><span className="block text-[11px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: claro ? '#15170f' : '#d4ff3a', fontWeight: claro ? 600 : undefined }}><span style={{ color: claro ? '#5c7300' : undefined }}>◉</span> {pie}</span></figcaption>}
    </figure>
    </div>
  )
}
