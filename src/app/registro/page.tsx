'use client'

// REGISTRO DE EMPRESA (autoservicio): elige plan y período, crea su cuenta y paga. Pública: la landing apunta aquí (/registro?plan=BASICO).
// PayPal = cobro automático; PayPhone / transferencia = el sistema le muestra el enlace de cada período dentro de su sistema.
import { Suspense, useEffect, useMemo, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Check, Loader2, ShieldCheck } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { datosDeMedicion, evento, nuevoEventId } from '@/components/sistema/PixelInmo'
import MarcaInmo from '@/components/MarcaInmo'
import { EMPRESA } from '@/lib/empresa'
import { supabase } from '@/lib/supabase'

interface Plan { codigo: string; nombre: string; descripcion: string; caracteristicas: string[]; precio_mensual: number; precio_anual: number | null; ahorro_anual: number; cuota_inicial: number; usuarios_max: number | null; leads_max: number | null; modulos: string[]; proximamente: boolean; es_demo: boolean }
type Forma = 'paypal' | 'payphone' | 'transferencia'
const FORMA: Record<Forma, { titulo: string; detalle: string }> = {
  paypal: { titulo: 'PayPal', detalle: 'Cobro automático: PayPal cobra solo cada período. No tienes que acordarte.' },
  payphone: { titulo: 'Tarjeta (PayPhone)', detalle: 'Antes de cada vencimiento te aparece el enlace de pago dentro del sistema.' },
  transferencia: { titulo: 'Transferencia', detalle: 'Te mostramos los datos del banco antes de cada vencimiento; confirmamos al ver el dinero.' },
}
const usd = (n: number) => '$' + n.toLocaleString('es-EC', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })
const campo = 'w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-text placeholder:text-text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20'

function Formulario() {
  const sp = useSearchParams()
  const [planes, setPlanes] = useState<Plan[] | null>(null)
  const [formas, setFormas] = useState<Forma[]>([])
  const [plan, setPlan] = useState(sp.get('plan') || '')
  const [periodo, setPeriodo] = useState<'mensual' | 'anual'>(sp.get('periodo') === 'anual' ? 'anual' : 'mensual')
  const [forma, setForma] = useState<Forma | ''>('')
  const [d, setD] = useState({ empresa: '', nombre: '', email: '', password: '', telefono: '', sitio: '' })
  const [acepto, setAcepto] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [hecho, setHecho] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/publico/saas/planes').then((r) => r.json()).then((j) => {
      setPlanes(j.planes || []); setFormas(j.formas || [])
      setPlan((p) => (j.planes || []).some((x: Plan) => x.codigo === p && !x.proximamente) ? p : ((j.planes || []).find((x: Plan) => !x.proximamente && !x.es_demo) || j.planes?.[0])?.codigo || '')
      setForma((f) => f || (j.formas?.[0] ?? ''))
    }).catch(() => setPlanes([]))
  }, [])

  const elegido = useMemo(() => planes?.find((p) => p.codigo === plan) || null, [planes, plan])
  const gratis = !!elegido && elegido.precio_mensual === 0
  const precio = elegido ? (gratis ? 0 : periodo === 'anual' ? elegido.precio_anual : elegido.precio_mensual) : null
  useEffect(() => { if (elegido && periodo === 'anual' && !elegido.precio_anual) setPeriodo('mensual') }, [elegido, periodo])

  async function enviar(e: FormEvent) {
    e.preventDefault(); setError(null); setEnviando(true)
    const eventId = nuevoEventId('reg')
    try {
      const r = await fetch('/api/publico/saas/registro', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...d, plan, periodo: gratis ? 'mensual' : periodo, forma: gratis ? 'gratis' : forma, consentimiento: acepto, medicion: datosDeMedicion(), event_id: eventId }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) { setError(j.error || 'No se pudo registrar.'); return }
      // Medición: el registro (y el inicio de pago, si lo hay) al Pixel del navegador con el mismo event_id que el servidor.
      evento('CompleteRegistration', { content_name: plan, value: gratis ? 0 : precio || 0, currency: 'USD' }, eventId)
      if (!gratis) evento('InitiateCheckout', { content_name: plan, value: precio || 0, currency: 'USD' })
      // Quien llega desde el demo trae la sesión de «Visitante de la demo»: se cierra SIEMPRE, y si no hay que pagar afuera entra con su propio perfil.
      await supabase.auth.signOut().catch(() => undefined)
      if (j.paso?.url) { window.location.href = j.paso.url; return }
      const { error: eIn } = await supabase.auth.signInWithPassword({ email: String(d.email).trim().toLowerCase(), password: String(d.password) })
      if (!eIn) { window.location.href = '/'; return }
      setHecho(j.aviso || 'Tu cuenta quedó creada.')
    } catch { setError('No hay conexión. Intenta de nuevo.') } finally { setEnviando(false) }
  }

  if (hecho) return (
    <div className="mx-auto max-w-md rounded-2xl bg-surface p-8 text-center shadow-xl">
      <ShieldCheck className="mx-auto text-accent" size={40} />
      <h1 className="mt-4 font-display text-2xl text-text">Cuenta creada</h1>
      <p className="mt-2 text-sm text-text-muted">{hecho}</p>
      <Link href="/login?m=inmo" className="mt-6 inline-block rounded-lg bg-accent px-6 py-2.5 text-sm font-semibold text-white">Iniciar sesión</Link>
    </div>
  )

  if (planes === null) return <div className="flex justify-center py-24"><Loader2 className="animate-spin text-accent" size={32} /></div>
  if (!planes.length) return (
    <div className="mx-auto max-w-md rounded-2xl bg-surface p-8 text-center shadow-xl">
      <h1 className="font-display text-2xl text-text">Muy pronto</h1>
      <p className="mt-2 text-sm text-text-muted">Estamos terminando de abrir las suscripciones. Escríbenos por WhatsApp y te avisamos el día que abramos.</p>
      <a href={`https://wa.me/${EMPRESA.whatsapp}`} className="mt-6 inline-block rounded-lg bg-accent px-6 py-2.5 text-sm font-semibold text-white">Escribir por WhatsApp</a>
    </div>
  )

  return (
    <form onSubmit={enviar} className="mx-auto max-w-5xl space-y-8">
      <div className="text-center">
        <div className="mb-6 flex justify-center"><MarcaInmo sobreOscuro /></div>
        <p className="eyebrow">Empieza hoy</p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl text-white">Tu inmobiliaria con su propio sistema</h1>
        <p className="mt-2 text-sm text-white/70">Elige tu plan, crea tu cuenta y paga. Sin llamadas ni instalaciones.</p>
      </div>

      <section className="rounded-2xl bg-surface p-6 shadow-xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-text">1. Tu plan <Ayuda termino="plan_saas" /></h2>
          {planes.some((p) => p.precio_anual) && !gratis && (
            <div className="inline-flex rounded-lg border border-border p-0.5 text-sm" role="group" aria-label="Período de pago">
              {(['mensual', 'anual'] as const).map((x) => (
                <button type="button" key={x} onClick={() => setPeriodo(x)} className={`rounded-md px-4 py-1.5 ${periodo === x ? 'bg-accent text-white' : 'text-text-muted'}`}>{x === 'mensual' ? 'Mensual' : 'Anual'}</button>
              ))}
              <span className="self-center pl-2 pr-1"><Ayuda termino="periodo_suscripcion" /></span>
            </div>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {planes.map((p) => {
            const valor = periodo === 'anual' ? p.precio_anual : p.precio_mensual
            const activo = p.codigo === plan
            return (
              <button type="button" key={p.codigo} disabled={p.proximamente} onClick={() => setPlan(p.codigo)} className={`rounded-xl border-2 p-5 text-left transition ${activo ? 'border-accent bg-accent/5' : 'border-border'} ${p.proximamente ? 'opacity-60' : ''}`}>
                <div className="flex items-baseline justify-between"><span className="font-semibold text-text">{p.nombre}</span>{activo && <Check size={18} className="text-accent" />}</div>
                <p className="mt-1 text-xs text-text-muted">{p.descripcion}</p>
                <p className="mt-3 text-3xl font-bold text-text">{p.precio_mensual === 0 ? 'Gratis' : valor ? usd(valor) : usd(p.precio_mensual)}{p.precio_mensual > 0 && <span className="text-sm font-normal text-text-muted"> / {periodo === 'anual' && valor ? 'año' : 'mes'}</span>}</p>{p.proximamente && <p className="mt-1 text-xs font-semibold text-accent">Muy pronto</p>}
                {periodo === 'anual' && p.ahorro_anual > 0 && <p className="text-xs text-emerald-700">Ahorras {usd(p.ahorro_anual)} frente a pagar mes a mes</p>}
                {p.cuota_inicial > 0 && <p className="text-xs text-text-muted">+ {usd(p.cuota_inicial)} de instalación (solo el primer pago)</p>}
                <ul className="mt-3 space-y-1 text-sm text-text">{p.caracteristicas.slice(0, 9).map((c) => <li key={c} className="flex gap-2"><Check size={14} className="mt-1 shrink-0 text-accent" />{c.includes(': ') ? c.split(': ')[0] : c}</li>)}</ul>
                {p.usuarios_max && <p className="mt-2 text-xs text-text-muted">Hasta {p.usuarios_max} usuarios</p>}
              </button>
            )
          })}
        </div>
      </section>

      <section className="rounded-2xl bg-surface p-6 shadow-xl">
        <h2 className="mb-4 font-semibold text-text">2. Tus datos</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm text-text">Nombre de tu empresa<input required className={`${campo} mt-1`} value={d.empresa} onChange={(e) => setD({ ...d, empresa: e.target.value })} /></label>
          <label className="text-sm text-text">Tu nombre<input required className={`${campo} mt-1`} value={d.nombre} onChange={(e) => setD({ ...d, nombre: e.target.value })} /></label>
          <label className="text-sm text-text">Correo (con él inicias sesión)<input required type="email" autoComplete="email" className={`${campo} mt-1`} value={d.email} onChange={(e) => setD({ ...d, email: e.target.value })} /></label>
          <label className="text-sm text-text">WhatsApp<input required inputMode="tel" className={`${campo} mt-1`} value={d.telefono} onChange={(e) => setD({ ...d, telefono: e.target.value })} placeholder="0991234567" /></label>
          <label className="text-sm text-text sm:col-span-2">Contraseña (mínimo 8 caracteres)<input required type="password" autoComplete="new-password" minLength={8} className={`${campo} mt-1`} value={d.password} onChange={(e) => setD({ ...d, password: e.target.value })} /></label>
          {/* Trampa para bots: una persona no lo ve ni lo llena. */}
          <input tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" value={d.sitio} onChange={(e) => setD({ ...d, sitio: e.target.value })} />
        </div>
      </section>

      <section className="rounded-2xl bg-surface p-6 shadow-xl">
        {gratis ? <p className="text-sm text-text-muted">Tu demo no lleva pago ni tarjeta. Cuando quieras más, mejoras tu plan desde «Mi suscripción».</p> : <><h2 className="mb-4 font-semibold text-text">3. Cómo pagas <Ayuda termino="cobro_automatico" /></h2>
        {formas.length === 0 ? <p className="text-sm text-text-muted">Todavía no hay formas de pago abiertas. Escríbenos por WhatsApp.</p> : (
          <div className="grid gap-3 sm:grid-cols-3">
            {formas.map((f) => (
              <button type="button" key={f} onClick={() => setForma(f)} className={`rounded-xl border-2 p-4 text-left ${forma === f ? 'border-accent bg-accent/5' : 'border-border'}`}>
                <span className="font-semibold text-text">{FORMA[f].titulo}</span>
                <span className="mt-1 block text-xs text-text-muted">{FORMA[f].detalle}</span>
              </button>
            ))}
          </div>
        )}
        {forma && forma !== 'paypal' && <p className="mt-3 text-xs text-text-muted">Cobro con enlace <Ayuda termino="cobro_con_enlace" /></p>}
        </>}
      </section>

      <div className="rounded-2xl bg-surface p-6 shadow-xl">
        <label className="flex items-start gap-3 text-sm text-text">
          <input type="checkbox" className="mt-1" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} />
          <span>Acepto los <Link href="/terminos" target="_blank" className="underline">términos</Link> y la <Link href="/privacidad" target="_blank" className="underline">política de privacidad</Link>. Puedo pedir la baja y llevarme mis datos cuando quiera.</span>
        </label>
        {error && <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <button disabled={enviando || (!gratis && (!forma || !precio))} className="mt-5 w-full rounded-lg bg-accent py-3 text-sm font-semibold text-white hover:bg-accent-light disabled:opacity-60">
          {enviando ? 'Creando tu cuenta…' : gratis ? 'Crear mi demo gratis' : precio ? `Crear mi cuenta y pagar ${usd(precio + (elegido?.cuota_inicial || 0))}` : 'Elige un plan'}
        </button>
        <p className="mt-3 text-center text-xs text-text-muted">¿Ya tienes cuenta? <Link href="/login?m=inmo" className="underline">Inicia sesión</Link></p>
      </div>
    </form>
  )
}

export default function RegistroPage() {
  return (
    <div className="min-h-screen bg-primary px-4 py-10">
      <Suspense fallback={null}><Formulario /></Suspense>
    </div>
  )
}
