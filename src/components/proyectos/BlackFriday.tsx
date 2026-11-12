'use client'

// Black Friday de cargotectura en /cargotectura (Byron, 2026-11-03: «super disruptivo… visible en todos lados. repetir repetir
// repetir»). Disruptivo pero de lujo: negro, alto contraste, cifras grandes, la fecha muy clara; un solo acento (caléndula) y
// nada que rebote. Todo sale de la oferta del Catálogo 321 (lib/oferta-reserva.ts, vía el servidor y GET /api/publico/reserva):
// aquí no hay ni un número ni una fecha escritos. Al llegar `termina` (hora de Ecuador) todo esto desaparece solo, sin recargar.
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronDown } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { descuentoMaximo, faltan, fraseCupos, fraseDescuento, promoVigente, textoTramos, type OfertaPublica } from '@/lib/oferta-reserva'

const NEGRO = '#0b0a0f', CALENDULA = '#fcbd1c', BLANCO = '#fdf8ec'
const marca = { fontFamily: 'var(--font-bricolage), var(--font-inter), sans-serif', fontWeight: 800 }
const usd = (n: number) => '$' + n.toLocaleString('es-EC', { maximumFractionDigits: 0 })
export const CONDICIONES_HREF = '/cargotectura/black-friday'

// Una sola lectura por página: la franja, la portada y los recordatorios comparten la misma respuesta.
let pedido: Promise<OfertaPublica | null> | null = null
const pedirOferta = () => (pedido ||= fetch('/api/publico/reserva').then((r) => r.json()).then((j) => (j?.promo as OfertaPublica) || null).catch(() => null))

/** La oferta vigente: arranca con la que trae el servidor, se refresca con el endpoint (cupos al día) y se apaga sola al vencer. */
export function useOferta(inicial: OfertaPublica | null) {
  const [o, setO] = useState(inicial)
  const [ahora, setAhora] = useState<number | null>(null)
  useEffect(() => { let vivo = true; pedirOferta().then((x) => { if (vivo && x) setO(x) }); return () => { vivo = false } }, [])
  useEffect(() => {
    setAhora(Date.now())
    const id = window.setInterval(() => setAhora(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])
  // Antes de montar se confía en el servidor (que ya filtró la vigencia); después, en el reloj del visitante.
  const vigente = !!o && (ahora == null || promoVigente(o, ahora))
  return { oferta: vigente ? o : null, ahora }
}

const dos = (n: number) => String(n).padStart(2, '0')

/** Cuenta regresiva hasta el cierre real. Antes de montar no pinta números (evita un salto entre servidor y navegador). */
export function CuentaRegresiva({ termina, ahora, grande = false }: { termina: string; ahora: number | null; grande?: boolean }) {
  const f = ahora == null ? null : faltan(termina, ahora)
  const partes = [['días', f?.dias], ['horas', f?.horas], ['min', f?.minutos], ['seg', f?.segundos]] as const
  return (
    <div role="timer" aria-live="off" className={`grid grid-cols-4 ${grande ? 'gap-2 sm:gap-4' : 'gap-1.5'}`}>
      {partes.map(([t, v]) => (
        <div key={t} className={`border text-center ${grande ? 'rounded-2xl px-1 py-3 sm:py-5' : 'rounded-lg px-1 py-1.5'}`} style={{ borderColor: 'rgba(253,248,236,.18)' }}>
          <span className={`block tabular-nums leading-none ${grande ? 'text-[40px] sm:text-[76px]' : 'text-[20px]'}`} style={marca}>{v == null ? '··' : t === 'días' ? v : dos(v)}</span>
          <span className={`mt-1 block uppercase tracking-[0.2em] opacity-60 ${grande ? 'text-[10px] sm:text-[12px]' : 'text-[9px]'}`}>{t}</span>
        </div>
      ))}
    </div>
  )
}

/** Cupos: al público solo «Cupos limitados», sin número ni barra (las tandas y el conteo son internos). */
export function Cupos({ o }: { o: OfertaPublica }) {
  const frase = fraseCupos(o)
  if (!frase) return null
  return <span className="font-normal">{frase} <Ayuda termino="cupos_fabricacion" /></span>
}

/** Franja fija arriba: la oferta en una línea, el tiempo que queda y el botón. No toca la portada (Byron: «la animación debe
 *  volver»): está fuera del flujo y solo aparece cuando la animación de la portada (#armado) ya salió de la pantalla. */
export function FranjaBlackFriday({ inicial }: { inicial: OfertaPublica | null }) {
  const { oferta: o, ahora } = useOferta(inicial)
  const [ver, setVer] = useState(false)
  const caja = useRef<HTMLDivElement>(null)
  // Lo que tapa la franja queda en --bf-franja: lo que va pegado arriba (el dibujo de la calculadora) se corre ese alto (Byron, 2026-11-04).
  useEffect(() => {
    const raiz = document.documentElement
    const poner = () => raiz.style.setProperty('--bf-franja', ver && o && caja.current ? `${caja.current.offsetHeight}px` : '0px')
    poner(); window.addEventListener('resize', poner)
    return () => { window.removeEventListener('resize', poner); raiz.style.setProperty('--bf-franja', '0px') }
  }, [ver, o])
  useEffect(() => {
    const portada = document.getElementById('armado')
    if (!portada) { setVer(true); return }
    const revisar = () => setVer(portada.getBoundingClientRect().bottom <= 0)
    revisar()
    window.addEventListener('scroll', revisar, { passive: true }); window.addEventListener('resize', revisar)
    return () => { window.removeEventListener('scroll', revisar); window.removeEventListener('resize', revisar) }
  }, [])
  if (!o) return null
  const fija = `fixed inset-x-0 top-0 z-[45] transition-transform duration-500 ${ver ? 'translate-y-0' : '-translate-y-full'}`
  const f = ahora == null ? null : faltan(o.termina, ahora)
  return (
    <div ref={caja} aria-hidden={!ver} className={`${fija} flex items-center justify-center gap-3 sm:gap-5 px-4 py-2.5 text-[13px] sm:text-[15px]`} style={{ background: NEGRO, color: BLANCO }}>
      <span className="shrink-0 font-semibold tracking-[0.18em] uppercase" style={{ color: CALENDULA }}>Black Friday</span>
      <span className="min-w-0 truncate sm:hidden">Hasta <b style={{ color: CALENDULA }}>{descuentoMaximo(o)} %</b> menos</span>
      <span className="hidden min-w-0 truncate sm:inline">Hasta <b style={{ color: CALENDULA }}>{descuentoMaximo(o)} % de descuento</b> en tu cargotectura<span className="hidden lg:inline"> · hasta el {o.termina_texto}</span></span>
      {f && <span className="hidden sm:inline shrink-0 tabular-nums opacity-80">{f.dias} d {dos(f.horas)} h {dos(f.minutos)} min</span>}
      <a href="#reservar" className="shrink-0 inline-flex items-center gap-1 rounded-[10px] px-3 py-1 font-semibold" style={{ background: CALENDULA, color: NEGRO }}>Reservar <ArrowRight size={14} /></a>
    </div>
  )
}

/** Portada de Black Friday: la oferta entera con cifras grandes, la cuenta regresiva, los cupos y el precio del año. */
export function PortadaBlackFriday({ inicial, base = '' }: { inicial: OfertaPublica | null; /** '/cargotectura' fuera de la página principal. */ base?: string }) {
  const { oferta: o, ahora } = useOferta(inicial)
  // Después de la cuenta regresiva todo va plegado (Byron, 2026-11-04: «muy larga de recorrer… lo lee quien decide hacerlo»).
  const [abierta, setAbierta] = useState(false)
  if (!o) return null
  return (
    <section id="black-friday" className="relative overflow-hidden px-4 sm:px-8 py-20 sm:py-28 scroll-mt-12" style={{ background: NEGRO, color: BLANCO }}>
      <div className="mx-auto max-w-[1400px]">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b pb-5" style={{ borderColor: 'rgba(253,248,236,.18)' }}>
          <p className="text-[13px] sm:text-[15px] font-semibold uppercase tracking-[0.32em]" style={{ color: CALENDULA }}>{o.nombre}</p>
          <p className="text-[15px] sm:text-[18px]">Hasta el <b className="font-semibold">{o.termina_texto}</b></p>
        </div>

        <div className="mt-10 sm:mt-14 grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:items-end">
          <div>
            <p className="mb-2 sm:mb-4 text-[15px] sm:text-[18px] opacity-70">Hasta</p>
            <p className="leading-[0.85] tracking-[-0.04em] text-[120px] sm:text-[220px] xl:text-[280px]" style={{ ...marca, color: CALENDULA }}>{descuentoMaximo(o)} %</p>
            <p className="mt-3 flex items-center gap-2 text-[22px] sm:text-[34px] leading-tight" style={marca}>de descuento en tu cargotectura <Ayuda termino="oferta_reserva" /></p>
            <p className="mt-3 max-w-[560px] text-[15px] sm:text-[17px] leading-relaxed opacity-75">{textoTramos(o)}, sobre el precio de cada módulo con el transporte incluido. Reservas con {usd(o.monto_reserva)}, que se descuentan completos al firmar.</p>
          </div>
          <div className="space-y-6">
            <div>
              <p className="mb-3 text-[12px] uppercase tracking-[0.28em] opacity-60">Termina en</p>
              <CuentaRegresiva termina={o.termina} ahora={ahora} grande />
            </div>
            <div className="text-[16px] sm:text-[18px]"><Cupos o={o} /></div>
          </div>
        </div>

        <button type="button" onClick={() => setAbierta((v) => !v)} aria-expanded={abierta} aria-controls="bf-detalle"
          className="mt-12 flex w-full items-center justify-between gap-4 border-y py-5 text-left" style={{ borderColor: 'rgba(253,248,236,.18)' }}>
          <span>
            <span className="block text-[18px] sm:text-[22px] font-semibold">{abierta ? 'Ocultar lo que incluye' : 'Ver lo que incluye'}</span>
            <span className="mt-1 block text-[14px] sm:text-[15px] opacity-70">Precio 2026 asegurado · {o.dias_firma} días para firmar{o.bonos.length ? ` · ${o.bonos.length === 1 ? 'un bono' : `${o.bonos.length} bonos`} de Black Friday` : ''}{o.bonos_minimo > 0 ? ` que valen al menos ${usd(o.bonos_minimo)}` : ''}</span>
          </span>
          <ChevronDown size={26} className={`shrink-0 transition-transform duration-300 ${abierta ? 'rotate-180' : ''}`} style={{ color: CALENDULA }} />
        </button>

        <div id="bf-detalle" hidden={!abierta}>
        <div className="mt-10 grid gap-px overflow-hidden rounded-2xl sm:grid-cols-2" style={{ background: 'rgba(253,248,236,.14)' }}>
          {[
            { t: 'Precio 2026 asegurado', x: o.precio_siguiente, a: 'precio_anio' },
            { t: `${o.dias_firma} días para firmar`, x: o.texto_reserva, a: 'plazo_firma' },
          ].filter((c) => c.x).map((c) => (
            <div key={c.t} className="p-6 sm:p-8" style={{ background: NEGRO }}>
              <p className="flex items-center gap-2 text-[18px] sm:text-[22px] font-semibold">{c.t} <Ayuda termino={c.a} /></p>
              <p className="mt-3 text-[15px] leading-relaxed opacity-75">{c.x}</p>
            </div>
          ))}
        </div>

        {o.bonos.length > 0 && (
          <div className="mt-14">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h3 className="flex items-center gap-2 text-[26px] sm:text-[40px] leading-none tracking-[-0.03em]" style={marca}>Bonos si reservas hasta el {o.termina_texto.split(' a las ')[0]} <Ayuda termino="bonos_oferta" /></h3>
              {o.bonos_minimo > 0 && <p className="text-[15px] sm:text-[18px] opacity-80">Valen al menos <b style={{ color: CALENDULA }}>{usd(o.bonos_minimo)}</b></p>}
            </div>
            <ul className="mt-6 grid gap-px overflow-hidden rounded-2xl sm:grid-cols-2" style={{ background: 'rgba(253,248,236,.14)' }}>
              {o.bonos.map((b) => (
                <li key={b.texto} className="flex flex-col gap-1 p-5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4 sm:p-6" style={{ background: NEGRO }}>
                  <span>{b.texto}{b.condicion && <span className="opacity-60"> · {b.condicion}</span>}</span>
                  <span className="text-[14px] opacity-80 sm:max-w-[45%] sm:shrink-0 sm:text-right">{b.precio || b.etiqueta || 'Incluido'}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[13px] opacity-60">Precios de la lista vigente de 321. Además recibes todo lo que recibe siempre un cliente de 321: <a href={`${base}#bonos`} className="underline underline-offset-4">mira lo que recibes</a>.</p>
          </div>
        )}

        {o.plazos && <p className="mt-8 text-[20px] sm:text-[28px] italic" style={{ fontFamily: 'var(--font-newsreader), Georgia, serif', fontWeight: 300 }}>{o.plazos}</p>}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <a href={`${base}#arma`} className="inline-flex h-14 items-center gap-2 rounded-[14px] px-6 text-[17px] font-semibold" style={{ background: CALENDULA, color: NEGRO }}>Arma tu proyecto y reserva <ArrowRight size={17} /></a>
          {!base && <a href={CONDICIONES_HREF} className="inline-flex h-14 items-center gap-2 rounded-[14px] border px-6 text-[17px]" style={{ borderColor: 'rgba(253,248,236,.4)' }}>Condiciones completas</a>}
        </div>
      </div>
    </section>
  )
}

/** Recordatorio corto entre secciones: la misma oferta, una línea, el tiempo y el botón. */
export function RecordatorioBlackFriday({ inicial, texto, href = '#reservar', cta = 'Reservar' }: { inicial: OfertaPublica | null; texto?: string; href?: string; cta?: string }) {
  const { oferta: o, ahora } = useOferta(inicial)
  if (!o) return null
  const f = ahora == null ? null : faltan(o.termina, ahora)
  const cupos = fraseCupos(o)
  return (
    <aside className="px-4 sm:px-8 py-8 sm:py-10" style={{ background: NEGRO, color: BLANCO }}>
      <div className="mx-auto flex max-w-[1400px] flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.3em]" style={{ color: CALENDULA }}>Black Friday · hasta el {o.termina_texto}</p>
          <p className="mt-2 text-[24px] sm:text-[34px] leading-tight" style={marca}>{texto || `${fraseDescuento(o)} en tu cargotectura.`}</p>
          <p className="mt-2 text-[14px] opacity-70">{[f ? `Quedan ${f.dias} días y ${f.horas} horas` : null, cupos].filter(Boolean).join(' · ')}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-3">
          <a href={href} className="inline-flex h-12 items-center gap-2 rounded-[12px] px-5 font-semibold" style={{ background: CALENDULA, color: NEGRO }}>{cta} <ArrowRight size={16} /></a>
          <a href={CONDICIONES_HREF} className="inline-flex h-12 items-center rounded-[12px] border px-5" style={{ borderColor: 'rgba(253,248,236,.4)' }}>Condiciones</a>
        </div>
      </div>
    </aside>
  )
}

/** Cinta de Black Friday arriba de todo (Byron, 2026-11-03: «súper llamativo… que se vea aunque no quiera… el texto desplazándose»).
 *  Va en el lugar de la franja de aviso de siempre, encima de la portada (no la toca). Negro, caléndula y letra de la marca: llama la
 *  atención sin bajar el nivel de 321. Toda la cinta lleva a la oferta. */
export function CintaBlackFriday({ inicial }: { inicial: OfertaPublica | null }) {
  const { oferta: o } = useOferta(inicial)
  if (!o) return null
  const frases = [
    fraseDescuento(o),
    `Hasta el ${o.termina_texto.split(' a las ')[0]}`,
    fraseCupos(o),
    o.bonos_minimo > 0 ? `Bonos que valen al menos ${usd(o.bonos_minimo)}` : null,
    'Precio 2026 asegurado',
  ].filter(Boolean) as string[]
  const tramo = (k: number) => (
    <span key={k} className="flex shrink-0 items-center" aria-hidden={k > 0}>
      <span className="px-6 font-semibold uppercase tracking-[0.22em]" style={{ color: CALENDULA }}>Black Friday</span>
      {frases.map((x) => (
        <span key={x} className="flex items-center"><span className="h-2 w-2 rotate-45" style={{ background: CALENDULA }} /><span className="px-6">{x}</span></span>
      ))}
      <span className="h-2 w-2 rotate-45" style={{ background: CALENDULA }} />
    </span>
  )
  return (
    <a href="#black-friday" aria-label={`${o.nombre}: ${frases.join('. ')}`} className="relative z-30 block overflow-hidden border-b-2 py-3.5 text-[16px] sm:text-[21px]" style={{ background: NEGRO, color: BLANCO, borderColor: CALENDULA, ...marca, fontWeight: 600 }}>
      <style>{`@keyframes cintaBF{from{transform:translateX(0)}to{transform:translateX(-50%)}}.cinta-bf{animation:cintaBF 38s linear infinite}.cinta-bf:hover{animation-play-state:paused}@media (prefers-reduced-motion:reduce){.cinta-bf{animation-duration:120s}}`}</style>
      <span className="cinta-bf flex w-max whitespace-nowrap">{[0, 1, 2, 3].map(tramo)}</span>
    </a>
  )
}
