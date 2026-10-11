'use client'

// Piezas compartidas por todos los diseños de las landings de 321: el kit que cada diseño recibe, el formulario de contacto y utilidades.
// La lógica (formulario, WhatsApp, Pixel, barra fija) es una sola; cada diseño solo decide cómo se ve.
import { useEffect, useRef, useState } from 'react'
import { OBJETIVOS, type DatosLanding } from '@/lib/landings/tipos'

export interface KitLanding {
  d: DatosLanding; acento: string; primario: string
  heroRef: React.RefObject<HTMLElement | null>
  abrir: () => void
  wa: () => { href: string; target: string; rel: string; onClick: () => void }
  enviar: (datos: Record<string, string | boolean>) => Promise<{ wa: string; vista_previa?: boolean }>
  cta: string; ctaSec: string
}

export const cookie = (n: string) => (typeof document === 'undefined' ? '' : document.cookie.split('; ').find((c) => c.startsWith(n + '='))?.split('=')[1] || '')
export const esVideo = (u?: string | null) => !!u && /\.(mp4|webm|mov)(\?|$)/i.test(u)

/** Animación al entrar en pantalla (usa las clases aca-rev / aca-in del CSS global). */
export function Reveal({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current; if (!el) return
    if (!('IntersectionObserver' in window)) { el.classList.add('aca-in'); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('aca-in'); io.disconnect() } }, { threshold: 0.12 })
    io.observe(el); return () => io.disconnect()
  }, [])
  return <div ref={ref} className={`aca-rev ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>
}

export function Foto({ src, className, style, alta = false }: { src: string; className?: string; style?: React.CSSProperties; alta?: boolean }) {
  if (!src) return null
  // eslint-disable-next-line @next/next/no-img-element
  return esVideo(src) ? <video src={src} autoPlay muted loop playsInline preload="metadata" className={className} style={style} aria-hidden /> : <img src={src} alt="" referrerPolicy="no-referrer" className={className} style={style} {...(alta ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })} />
}

const INTERES: Record<string, string> = {
  cotizar: '¿Qué necesitas? (medidas, ubicación, para cuándo)', visita: '¿Algo que quieras que sepamos antes de la visita? (opcional)', whatsapp: '¿Algo que quieras contarnos? (opcional)',
  reservar: '¿Alguna pregunta sobre las unidades o el plan de pagos? (opcional)', dossier: '¿Qué te gustaría saber del proyecto? (opcional)',
}
const FORMAS_PAGO = ['Contado', 'Crédito hipotecario', 'Plan de pagos del proyecto', 'Aún no lo sé']
const RANGOS_MONTO = ['Menos de $10.000', 'Entre $10.000 y $50.000', 'Entre $50.000 y $200.000', 'Más de $200.000', 'Prefiero hablarlo']
const TIPOS_INVERSIONISTA = ['Persona natural', 'Empresa o fondo']

/** Formulario corto: nombre, teléfono, correo y una nota; con autorización de contacto y trampa para bots. Al enviar abre la opción de WhatsApp. */
export function Formulario({ k, tinta, fondoCampo, borde, boton, radio = 8, compacto = false, etiquetas = false }: {
  k: KitLanding; tinta: string; fondoCampo: string; borde: string; boton: React.CSSProperties; radio?: number; compacto?: boolean; etiquetas?: boolean
}) {
  const [f, setF] = useState({ nombre: '', telefono: '', email: '', mensaje: '', tipologia: '', forma_pago: '', monto: '', inversionista: '', horario: '', consentimiento: false, sitio: '' })
  const [estado, setEstado] = useState<'edit' | 'enviando' | 'ok'>('edit')
  const [error, setError] = useState('')
  const [wa, setWa] = useState('')
  const campo: React.CSSProperties = { background: fondoCampo, border: `1px solid ${borde}`, color: tinta, borderRadius: radio, minHeight: 48, padding: '0 14px', width: '100%', fontSize: 16 }
  const L = (t: string) => (etiquetas ? <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[.14em]" style={{ opacity: 0.7 }}>{t}</span> : null)
  if (estado === 'ok') return (
    <div className="grid gap-3 text-center" style={{ color: tinta }}>
      <p className="text-lg font-semibold">¡Listo! Recibimos tus datos.</p>
      <p className="text-sm opacity-80">Un asesor te contacta muy pronto. Si quieres avanzar ahora, escríbenos por WhatsApp.</p>
      <a href={wa} target="_blank" rel="noopener" className="inline-flex min-h-[48px] items-center justify-center px-6 text-sm font-semibold" style={{ ...boton, borderRadius: radio }}>Escribir por WhatsApp</a>
    </div>
  )
  return (
    <form className="grid gap-3" style={{ color: tinta }} onSubmit={async (e) => {
      e.preventDefault(); setError(''); setEstado('enviando')
      try { const r = await k.enviar({ ...f, interes: k.d.ficha.titulo }); setWa(r.wa); setEstado('ok') } catch (x) { setError((x as Error).message); setEstado('edit') }
    }}>
      <label>{L('Tu nombre')}<input required autoComplete="name" placeholder="Tu nombre" value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} style={campo} /></label>
      <label>{L('WhatsApp')}<input required inputMode="tel" autoComplete="tel" placeholder="Tu WhatsApp (ej. 0991234567)" value={f.telefono} onChange={(e) => setF({ ...f, telefono: e.target.value })} style={campo} /></label>
      {!compacto && k.d.objetivo === 'reservar' && (
        <>
          <label>{L('Unidad de interés')}<select value={f.tipologia} onChange={(e) => setF({ ...f, tipologia: e.target.value })} style={campo}><option value="">Unidad de interés (opcional)</option>{(k.d.landing.unidades || []).filter((u) => u.estado !== 'vendida').map((u) => <option key={u.nombre} value={u.nombre}>{u.nombre}</option>)}</select></label>
          <label>{L('Forma de pago')}<select value={f.forma_pago} onChange={(e) => setF({ ...f, forma_pago: e.target.value })} style={campo}><option value="">Forma de pago (opcional)</option>{FORMAS_PAGO.map((x) => <option key={x}>{x}</option>)}</select></label>
        </>
      )}
      {!compacto && k.d.objetivo === 'dossier' && (
        <>
          <label>{L('Monto que podrías considerar')}<select value={f.monto} onChange={(e) => setF({ ...f, monto: e.target.value })} style={campo}><option value="">Monto que podrías considerar (opcional)</option>{RANGOS_MONTO.map((x) => <option key={x}>{x}</option>)}</select></label>
          <label>{L('Tipo de inversionista')}<select value={f.inversionista} onChange={(e) => setF({ ...f, inversionista: e.target.value })} style={campo}><option value="">Tipo de inversionista (opcional)</option>{TIPOS_INVERSIONISTA.map((x) => <option key={x}>{x}</option>)}</select></label>
        </>
      )}
      {!compacto && k.d.objetivo === 'visita' && <label>{L('Día y horario preferido')}<input placeholder="Día y horario que te queda mejor (ej. sábado en la mañana)" value={f.horario} onChange={(e) => setF({ ...f, horario: e.target.value })} style={campo} /></label>}
      {!compacto && <label>{L('Correo (opcional)')}<input type="email" autoComplete="email" placeholder="Correo (opcional)" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} style={campo} /></label>}
      {!compacto && <label>{L('Cuéntanos')}<textarea rows={3} placeholder={INTERES[k.d.objetivo]} value={f.mensaje} onChange={(e) => setF({ ...f, mensaje: e.target.value })} style={{ ...campo, padding: 12, minHeight: 84 }} /></label>}
      <input tabIndex={-1} autoComplete="off" aria-hidden value={f.sitio} onChange={(e) => setF({ ...f, sitio: e.target.value })} style={{ position: 'absolute', left: -9999, width: 1, height: 1, opacity: 0 }} />
      <label className="flex items-start gap-2 text-xs leading-snug" style={{ opacity: 0.85 }}>
        <input type="checkbox" required checked={f.consentimiento} onChange={(e) => setF({ ...f, consentimiento: e.target.checked })} className="mt-0.5 h-4 w-4 shrink-0" />
        <span>Autorizo que {k.d.marca.nombre} me contacte por WhatsApp o teléfono sobre esta solicitud.{k.d.marca.privacidad_url ? <> <a href={k.d.marca.privacidad_url} target="_blank" rel="noopener" className="underline">Privacidad</a></> : null}</span>
      </label>
      {error && <p className="text-sm font-medium" style={{ color: '#dc2626' }}>{error}</p>}
      <button disabled={estado === 'enviando'} className="inline-flex min-h-[52px] w-full items-center justify-center px-6 text-base font-semibold transition hover:opacity-90 disabled:opacity-60" style={{ ...boton, borderRadius: radio }}>{estado === 'enviando' ? 'Enviando…' : OBJETIVOS[k.d.objetivo].enviar}</button>
    </form>
  )
}

/** Datos clave de la ficha (precio y características) listos para pintar. */
export const precioTexto = (k: KitLanding) => k.d.ficha.precio?.etiqueta || null
export const especificaciones = (k: KitLanding) => k.d.ficha.specs.slice(0, 8)
export function Contador({ hasta, render }: { hasta: string; render: (c: { d: number; h: number; m: number; s: number }) => React.ReactNode }) {
  const [s, setS] = useState<number | null>(null)
  useEffect(() => { const t = () => setS(Math.max(0, Math.floor((new Date(hasta).getTime() - Date.now()) / 1000))); t(); const i = setInterval(t, 1000); return () => clearInterval(i) }, [hasta])
  if (s == null) return null
  return <>{render({ d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 })}</>
}
