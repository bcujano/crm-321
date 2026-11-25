'use client'

// «¿Tu terreno califica?»: el dueño escribe el número de predio, la clave catastral, las coordenadas o la dirección; el servidor consulta
// el catastro del Municipio (la herramienta de predios del CRM), precalifica y SIEMPRE lo registra en el CRM. Si califica, aparece el
// botón para agendar reunión, videollamada o visita; si queda en revisión o no califica, no. Ver /api/publico/aportantes/precalificar.
import { useState } from 'react'
import { ArrowRight, Check, Loader2, Link2, LocateFixed, X, Hourglass } from 'lucide-react'
import requisitos from '@/data/aportantes-requisitos.json'
import { marcar } from '@/lib/pagina/rastreo'
import { SLUG_APORTANTES } from '@/lib/aportantes-embudo'
import { VideoChip } from './Explicador'

const ANTON = 'var(--font-anton), Impact, sans-serif'
const MONO = 'var(--font-mono-cine), ui-monospace, monospace'
declare global { interface Window { fbq?: (...a: unknown[]) => void } }
const cookie = (n: string) => document.cookie.split('; ').find((c) => c.startsWith(`${n}=`))?.split('=')[1] || ''
const leer = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const guardar = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* sin almacenamiento */ } }

interface Respuesta { ok?: boolean; error?: string; candidatos?: string[]; veredicto?: 'califica' | 'revision' | 'no_califica'; motivos?: string[]; wa?: string; ficha?: { clave: string | null; parroquia: string | null; area_m2: number | null; zonificacion: string | null; pisos: number | null } | null }

export default function Precalifica({ wa }: { wa: string }) {
  const [f, setF] = useState({ entrada: '', nombre: '', telefono: '', email: '', consentimiento: true, sitio: '' })
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [r, setR] = useState<Respuesta | null>(null)
  const [ubicando, setUbicando] = useState(false)
  const usarMiUbicacion = () => {
    if (!navigator.geolocation) { setError('Tu navegador no permite ubicarte. Pega el enlace de Google Maps.'); return }
    setError(''); setUbicando(true)
    navigator.geolocation.getCurrentPosition(
      (p) => { setF((v) => ({ ...v, entrada: `${p.coords.latitude.toFixed(6)}, ${p.coords.longitude.toFixed(6)}` })); setUbicando(false) },
      () => { setError('No pudimos ubicarte. Pega el enlace de Google Maps de tu terreno.'); setUbicando(false) },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  const enviar = async (ev: React.FormEvent) => {
    ev.preventDefault(); setError(''); setCargando(true)
    let utm: Record<string, string> = {}
    try { utm = JSON.parse(leer(`${SLUG_APORTANTES}_utm`) || '{}') } catch { utm = {} }
    const event_id = `lead-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
    const fbc = cookie('_fbc') || (utm.fbclid ? `fb.1.${Date.now()}.${utm.fbclid}` : '')
    try {
      const res = await fetch('/api/publico/aportantes/precalificar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, origen: 'Precalificación del terreno', utm, fbp: cookie('_fbp'), fbc, event_id, anonimo: leer(`anon_${SLUG_APORTANTES}`) }) })
      const j = (await res.json().catch(() => ({}))) as Respuesta
      if (!res.ok || !j.veredicto) { setError(j.error || 'No pudimos revisar tu terreno. Intenta de nuevo.'); return }
      guardar(`${SLUG_APORTANTES}_contacto`, '1')
      marcar('registro', `Precalificación · ${j.veredicto}`)
      if (window.fbq) window.fbq('track', j.veredicto === 'califica' ? 'LeadCalificado' : 'Lead', { content_name: 'Precalificación', content_category: 'aportantes' }, { eventID: event_id })
      setR(j)
    } catch { setError('No pudimos revisar tu terreno. Intenta de nuevo.') } finally { setCargando(false) }
  }

  const campo = 'w-full rounded-[14px] border px-4 py-3.5 text-[16px] font-normal outline-none focus:border-[#ff5a00]'
  const est = { borderColor: 'rgba(232,243,255,.28)', background: 'rgba(232,243,255,.06)', color: '#e8f3ff' }
  return (
    <section id="califica" className="px-4 sm:px-8 pt-24 sm:pt-32">
      <div className="rounded-[36px] p-6 sm:p-12 grid gap-10 lg:grid-cols-12" style={{ background: '#07090d', color: '#e8f3ff', boxShadow: '0 0 90px rgba(255,90,0,.2)' }}>
        <div className="lg:col-span-5">
          <p className="text-[12px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: '#d4ff3a' }}>Precalificación automática</p>
          <h2 className="mt-3 text-[clamp(44px,8vw,100px)] uppercase leading-[0.95]" style={{ fontFamily: ANTON }}>¿Tu terreno califica?</h2>
          <p className="mt-5 max-w-[44ch] text-[17px] leading-[1.5]" style={{ color: 'rgba(232,243,255,.85)' }}>Solo con la ubicación de tu terreno ya podemos precalificarlo: pega el enlace de Google Maps y consultamos los datos del Municipio de Quito (tamaño, zonificación y pisos permitidos). Al instante te decimos si pasa a reunión, videollamada o visita.</p>
          <ul className="mt-6 space-y-2 text-[15px]" style={{ color: 'rgba(232,243,255,.85)' }}>
            {[`Mide ${requisitos.m2_minimo} m² o más`, `Está en ${requisitos.zonas}`, 'La normativa permite construir un edificio', `Escrituras ${requisitos.escrituras}`].map((t) => <li key={t} className="flex gap-2"><Check size={18} className="mt-0.5 shrink-0" style={{ color: '#d4ff3a' }} aria-hidden="true" />{t}</li>)}
          </ul>
          <p className="mt-5 text-[13px]" style={{ color: 'rgba(232,243,255,.6)' }}>Si no encontramos tu terreno en el catastro, no lo descartamos: un especialista lo revisa a mano.</p>
        </div>
        <div className="lg:col-span-7">
          {!r ? (
            <form onSubmit={enviar} className="space-y-3">
              <div className="rounded-[24px] border p-4 sm:p-5" style={{ borderColor: 'rgba(255,90,0,.55)', background: 'rgba(255,90,0,.06)' }}>
                <p className="flex items-center gap-2 text-[12px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: '#ff7a00' }}><span className="flex h-6 w-6 items-center justify-center rounded-full text-[12px]" style={{ background: '#ff5a00', color: '#140600' }}>1</span> Ubicación de tu terreno · lo único que necesitamos</p>
                <label className="mt-3 block">
                  <span className="sr-only">Enlace de Google Maps, número de predio, coordenadas o dirección</span>
                  <span className="flex items-center gap-2 rounded-[14px] border px-3" style={{ ...est, borderColor: 'rgba(255,90,0,.7)' }}><Link2 size={18} aria-hidden="true" /><input required value={f.entrada} onChange={(e) => setF({ ...f, entrada: e.target.value })} placeholder="Enlace de Google Maps" inputMode="url" className="min-h-[56px] w-full bg-transparent text-[16px] outline-none placeholder:opacity-60" /></span>
                </label>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]" style={{ color: 'rgba(232,243,255,.8)' }}>
                  <button type="button" onClick={usarMiUbicacion} disabled={ubicando} className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 disabled:opacity-60" style={{ borderColor: 'rgba(232,243,255,.35)' }}>{ubicando ? <Loader2 size={15} className="animate-spin" /> : <LocateFixed size={15} />} Estoy en mi terreno: usar mi ubicación</button>
                </div>
                <div className="mt-3"><VideoChip id="predio" texto="Cómo copio el enlace de Google Maps" oscuro /></div>
                <p className="mt-3 text-[12px]" style={{ fontFamily: MONO, color: 'rgba(232,243,255,.55)' }}>También sirve: número de predio · clave catastral · coordenadas · dirección</p>
              </div>
              <p className="flex items-center gap-2 pt-2 text-[12px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: '#ff7a00' }}><span className="flex h-6 w-6 items-center justify-center rounded-full text-[12px]" style={{ background: '#ff5a00', color: '#140600' }}>2</span> Para avisarte el resultado</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <input required autoComplete="name" placeholder="Tu nombre" value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} className={campo} style={est} />
                <input required type="tel" inputMode="tel" autoComplete="tel" placeholder="Tu WhatsApp (ej. 0991234567)" value={f.telefono} onChange={(e) => setF({ ...f, telefono: e.target.value })} className={campo} style={est} />
              </div>
              <input type="email" autoComplete="email" placeholder="Tu correo (opcional)" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className={campo} style={est} />
              <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.sitio} onChange={(e) => setF({ ...f, sitio: e.target.value })} className="absolute -left-[9999px] h-0 w-0 opacity-0" />
              <label className="flex items-start gap-2 text-[13px]" style={{ color: 'rgba(232,243,255,.75)' }}>
                <input type="checkbox" checked={f.consentimiento} onChange={(e) => setF({ ...f, consentimiento: e.target.checked })} className="mt-0.5" />
                <span>Autorizo que 321 me contacte por WhatsApp sobre mi terreno y trate mis datos según su <a href="/privacidad" target="_blank" rel="noopener noreferrer" className="underline">política de privacidad</a>.</span>
              </label>
              {error && <p className="text-[14px]" style={{ color: '#ff8a65' }}>{error}</p>}
              <button type="submit" disabled={cargando} className="pp-lava inline-flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-full px-8 text-[20px] uppercase tracking-[0.04em] disabled:opacity-70" style={{ fontFamily: ANTON, color: '#140600' }}>
                {cargando ? <><Loader2 size={20} className="animate-spin" /> Consultando el catastro…</> : <>Revisar mi terreno <ArrowRight size={20} /></>}
              </button>
              <p className="text-[12px]" style={{ color: 'rgba(232,243,255,.55)' }}>Consultamos solo datos públicos del Municipio. Tu información queda registrada para que el equipo te dé seguimiento.</p>
            </form>
          ) : (
            <div aria-live="polite">
              {r.veredicto === 'califica' && <Veredicto tono="lima" Icono={Check} titulo="Tu terreno califica" />}
              {r.veredicto === 'revision' && <Veredicto tono="lava" Icono={Hourglass} titulo="Un especialista lo revisa" />}
              {r.veredicto === 'no_califica' && <Veredicto tono="noche" Icono={X} titulo="Por ahora no pasa a reunión" />}
              {r.ficha && (
                <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-[16px] border text-[14px]" style={{ borderColor: 'rgba(232,243,255,.18)', background: 'rgba(232,243,255,.12)' }}>
                  {[['Predio', r.ficha.clave], ['Parroquia', r.ficha.parroquia], ['Tamaño del lote', r.ficha.area_m2 ? `${Math.round(r.ficha.area_m2)} m²` : null], ['Zonificación', r.ficha.zonificacion], ['Pisos permitidos', r.ficha.pisos != null ? String(r.ficha.pisos) : null]].filter(([, v]) => v).map(([k, v]) => (
                    <div key={k as string} className="p-3.5" style={{ background: '#0d1117' }}><dt className="text-[11px] uppercase tracking-[0.14em]" style={{ fontFamily: MONO, color: 'rgba(232,243,255,.55)' }}>{k}</dt><dd className="mt-1 text-[16px]">{v}</dd></div>
                  ))}
                </dl>
              )}
              <ul className="mt-5 space-y-2 text-[16px] leading-[1.45]">
                {(r.motivos || []).map((m) => <li key={m} className="flex gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: '#ff5a00' }} />{m}</li>)}
              </ul>
              {r.veredicto === 'califica' && (
                <div className="mt-6">
                  <p className="text-[17px] leading-[1.45]">Ya quedaste registrado. El siguiente paso es agendar tu <b>reunión, videollamada o visita</b> con el equipo:</p>
                  <a href={r.wa || wa} data-origen="Precalificación · Agendar" target="_blank" rel="noopener noreferrer" className="pp-lava mt-4 inline-flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-full px-8 text-[20px] uppercase tracking-[0.04em]" style={{ fontFamily: ANTON, color: '#140600' }}>Agendar por WhatsApp <ArrowRight size={20} /></a>
                </div>
              )}
              {r.veredicto === 'revision' && <p className="mt-6 text-[16px] leading-[1.45]">Ya quedaste registrado. Un especialista de 321 revisa tu caso y te escribe por WhatsApp para decirte cómo seguir.</p>}
              {r.veredicto === 'no_califica' && <p className="mt-6 text-[16px] leading-[1.45]" style={{ color: 'rgba(232,243,255,.8)' }}>Guardamos tus datos. Si más adelante cambia algo (por ejemplo, la normativa o el tamaño del lote), el equipo puede volver a revisarlo.</p>}
              <button type="button" onClick={() => setR(null)} className="mt-6 text-[14px] underline underline-offset-4" style={{ color: 'rgba(232,243,255,.75)' }}>Revisar otro terreno</button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

function Veredicto({ tono, Icono, titulo }: { tono: 'lima' | 'lava' | 'noche'; Icono: typeof Check; titulo: string }) {
  const bg = tono === 'lima' ? '#d4ff3a' : tono === 'lava' ? 'linear-gradient(135deg,#ff2a00,#ffc400)' : '#1c2531'
  const fg = tono === 'noche' ? '#e8f3ff' : '#15170f'
  return (
    <div className="flex items-center gap-4 rounded-[20px] p-5" style={{ background: bg, color: fg }}>
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full" style={{ background: 'rgba(0,0,0,.15)' }}><Icono size={26} /></span>
      <p className="text-[clamp(28px,5vw,44px)] uppercase leading-[0.95]" style={{ fontFamily: ANTON }}>{titulo}</p>
    </div>
  )
}
