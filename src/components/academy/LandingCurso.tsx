'use client'

// Landing de un curso de Academy: titular, precio por etapa con cuenta regresiva, wizard de diagnóstico,
// botón de WhatsApp al agente y botón de pago. El estilo (colores, tipografía) sale del estilo elegido en el editor.
import { useEffect, useMemo, useRef, useState } from 'react'
import Script from 'next/script'
import { CheckCircle2, ChevronDown, Clock, MapPin, MessageCircle, CreditCard, Users, CalendarDays, X, ArrowRight, Loader2 } from 'lucide-react'
import type { LandingCurso as Landing, Modulo, PreguntaWizard, Auspiciante } from '@/lib/academy/tipos'
import { NOMBRE_MADUREZ, type ResultadoDiagnostico } from '@/lib/academy/diagnostico'

export interface DatosLanding {
  slug: string; titulo: string; estilo: string; landing: Landing; malla: Modulo[]
  duracion_horas: number | null; sesiones: number | null; modalidad: string; lugar: string | null; nivel: string | null
  dicta: string; auspiciantes: Auspiciante[]; facilitadores: { nombre: string; bio: string | null; avatar_url: string | null }[]
  fecha_inicio: string | null; fecha_fin?: string | null; wa_mensaje: string | null
  etapa: { nombre: string; precio: number; hasta: string | null } | null
  precio_lista: number | null; proxima_etapa: { nombre: string; desde: string | null } | null
  marca: { nombre: string; whatsapp: string; logo_url: string; logo_blanco_url?: string; color_primario: string; color_acento: string; privacidad_url: string; terminos_url: string }
  preguntas: PreguntaWizard[]; pixel_id: string | null; vista_previa: boolean; vp: string | null; cerrado: boolean
  aviso: 'pagado' | 'registrada' | null
}

declare global { interface Window { fbq?: (...a: unknown[]) => void } }

const TEMAS: Record<string, { bg: string; surf: string; text: string; muted: string; borde: string; serif: boolean; heroBg: string; heroText: string }> = {
  tecnologico: { bg: '#0b1020', surf: '#131a33', text: '#e8ecff', muted: '#9aa6d0', borde: 'rgba(255,255,255,.1)', serif: false, heroBg: 'linear-gradient(180deg,#0b1020,#111a3a)', heroText: '#ffffff' },
  editorial: { bg: '#faf7f2', surf: '#ffffff', text: '#1c1917', muted: '#6b645c', borde: '#e7e0d6', serif: true, heroBg: '#f1ebe0', heroText: '#1c1917' },
  minimalista: { bg: '#ffffff', surf: '#f6f6f7', text: '#111111', muted: '#6b7280', borde: '#e5e7eb', serif: false, heroBg: '#ffffff', heroText: '#111111' },
  conversion: { bg: '#ffffff', surf: '#f8fafc', text: '#0f172a', muted: '#475569', borde: '#e2e8f0', serif: false, heroBg: '#0f172a', heroText: '#ffffff' },
}

const dinero = (n: number) => new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD', minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n)
const fechaLarga = (iso: string) => new Date(iso).toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Guayaquil' })
const hora = (iso: string) => new Date(iso).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Guayaquil' })
const diaMes = (iso: string) => new Date(iso).toLocaleDateString('es-EC', { day: 'numeric', month: 'long', timeZone: 'America/Guayaquil' })
const diaClave = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
/** «21 al 23 de octubre · 14:00 a 17:00» si dura varios días; «martes, 21 de octubre · 14:00» si es uno solo. */
const rangoFechas = (ini: string, fin?: string | null) => {
  if (fin && diaClave(fin) !== diaClave(ini)) {
    const mes = diaMes(fin).split(' de ')[1], dIni = diaMes(ini).split(' de ')[0]
    return `${dIni} al ${diaMes(fin)}${diaMes(ini).split(' de ')[1] !== mes ? ` (desde el ${diaMes(ini)})` : ''} · ${hora(ini)} a ${hora(fin)}`
  }
  return `${fechaLarga(ini)} · ${hora(ini)}`
}
const cookie = (n: string) => document.cookie.split('; ').find((c) => c.startsWith(n + '='))?.split('=')[1] || ''

function Cuenta({ hasta }: { hasta: string }) {
  const [s, setS] = useState<number | null>(null)
  useEffect(() => {
    const t = () => setS(Math.max(0, Math.floor((new Date(hasta).getTime() - Date.now()) / 1000)))
    t(); const i = setInterval(t, 1000); return () => clearInterval(i)
  }, [hasta])
  if (s == null) return null
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), x = s % 60
  const caja = (v: number, e: string) => <div className="text-center"><div className="text-2xl font-semibold tabular-nums">{String(v).padStart(2, '0')}</div><div className="text-[10px] uppercase opacity-70">{e}</div></div>
  return <div className="flex gap-4 justify-center">{caja(d, 'días')}{caja(h, 'horas')}{caja(m, 'min')}{caja(x, 'seg')}</div>
}

export default function LandingCurso({ d }: { d: DatosLanding }) {
  const t = TEMAS[d.estilo] || TEMAS.tecnologico
  const acento = d.landing.color_acento || d.marca.color_acento || '#6366f1'
  const primario = d.landing.color_primario || d.marca.color_primario
  const [modal, setModal] = useState<null | 'wizard' | 'pago'>(null)
  const [lead, setLead] = useState<{ lead_id: string; inscripcion_id: string } | null>(null)
  const [resultado, setResultado] = useState<ResultadoDiagnostico | null>(null)
  const utm = useRef<Record<string, string>>({})

  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    utm.current = Object.fromEntries(['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'ad_id'].filter((k) => p.get(k)).map((k) => [k, p.get(k)!]))
    if (d.pixel_id && window.fbq) { window.fbq('track', 'ViewContent', { content_name: d.titulo }) }
  }, [d.pixel_id, d.titulo])

  const waUrl = (leadId?: string) => {
    const base = d.wa_mensaje || `Hola, quiero inscribirme en ${d.titulo}`
    const f = d.fecha_inicio ? ` (${fechaLarga(d.fecha_inicio)})` : ''
    const ref = `Ref: ACA-${d.slug}${leadId ? '-' + leadId.slice(0, 8) : ''}`
    return `https://wa.me/${d.marca.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`${base}${f}. ${ref}`)}`
  }
  const irAPagar = (inscripcionId: string) => { window.location.href = `/api/academy/pagar/${inscripcionId}` }

  const inscribir = async (datos: Record<string, string | boolean>) => {
    const eventoId = `lead-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
    const fbc = cookie('_fbc') || (utm.current.fbclid ? `fb.1.${Date.now()}.${utm.current.fbclid}` : '')
    const r = await fetch('/api/academy/publico/inscribir', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...datos, slug: d.slug, vp: d.vp, utm: utm.current, fbp: cookie('_fbp'), fbc, evento_id: eventoId }),
    })
    const j = await r.json()
    if (!r.ok) throw new Error(j.error || 'No se pudo registrar')
    if (d.pixel_id && window.fbq && !j.vista_previa) window.fbq('track', 'Lead', { content_name: d.titulo }, { eventID: eventoId })
    if (!j.vista_previa) setLead({ lead_id: j.lead_id, inscripcion_id: j.inscripcion_id })
    return j as { lead_id: string | null; inscripcion_id: string | null; vista_previa?: boolean }
  }

  const aprenderas = d.landing.aprenderas || [], paraQuien = d.landing.para_quien || [], incluye = d.landing.incluye || []
  const botonP = { background: acento, color: '#fff' }
  const fuente = t.serif ? 'font-serif' : ''
  const oscuroHero = d.estilo === 'tecnologico' || d.estilo === 'conversion'

  return (
    <div style={{ background: t.bg, color: t.text, minHeight: '100vh' }} className={`${fuente} antialiased`}>
      {d.pixel_id && (
        <Script id="meta-pixel" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${d.pixel_id}');fbq('track','PageView');`}</Script>
      )}
      {d.vista_previa && <div className="sticky top-0 z-50 bg-amber-400 text-black text-center text-sm font-medium py-2">Vista previa privada: este curso todavía no está publicado y las inscripciones no se guardan.</div>}
      {d.aviso === 'pagado' && <div className="bg-emerald-500 text-white text-center text-sm py-2">¡Pago recibido! Te escribiremos por WhatsApp con los detalles.</div>}
      {d.aviso === 'registrada' && <div className="bg-emerald-500 text-white text-center text-sm py-2">Tu inscripción quedó registrada. Te confirmamos por WhatsApp muy pronto.</div>}

      {/* Barra superior */}
      <header className="sticky top-0 z-40 backdrop-blur" style={{ background: `${t.bg}ee`, borderBottom: `1px solid ${t.borde}`, top: d.vista_previa ? 36 : 0 }}>
        <div className="max-w-5xl mx-auto px-5 h-14 flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 font-semibold text-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {d.marca.logo_url && <img src={(d.estilo === 'tecnologico' && d.marca.logo_blanco_url) || d.marca.logo_url} alt="" className="h-8 w-auto" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none' }} />}
            {d.marca.nombre}
          </span>
          <div className="flex gap-2">
            <a href={waUrl(lead?.lead_id)} target="_blank" rel="noopener" className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium border" style={{ borderColor: t.borde }}><MessageCircle size={15} /> WhatsApp</a>
            {d.etapa && !d.cerrado && <button onClick={() => (lead ? irAPagar(lead.inscripcion_id) : setModal('pago'))} className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold" style={botonP}><CreditCard size={15} /> Pagar ahora</button>}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section style={{ background: t.heroBg, color: t.heroText }}>
        <div className="max-w-5xl mx-auto px-5 py-14 sm:py-20 grid gap-10 lg:grid-cols-[1.3fr_1fr] items-center">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] opacity-70 mb-4">{d.modalidad === 'presencial' ? 'Curso presencial' : d.modalidad}{d.dicta ? ` · ${d.dicta}` : ''}</p>
            <h1 className={`text-4xl sm:text-5xl leading-[1.05] font-semibold ${t.serif ? 'font-serif' : ''}`}>{d.landing.hero_titulo || d.titulo}</h1>
            {d.landing.hero_subtitulo && <p className="mt-5 text-lg opacity-80 max-w-xl">{d.landing.hero_subtitulo}</p>}
            {d.landing.promesa && <p className="mt-4 font-medium" style={{ color: oscuroHero ? '#fff' : acento }}>{d.landing.promesa}</p>}
            <div className="flex flex-wrap gap-x-5 gap-y-2 mt-6 text-sm opacity-90">
              {d.fecha_inicio && <span className="inline-flex items-center gap-1.5"><CalendarDays size={15} />{rangoFechas(d.fecha_inicio, d.fecha_fin)}</span>}
              {d.lugar && <span className="inline-flex items-center gap-1.5"><MapPin size={15} />{d.lugar}</span>}
              {d.duracion_horas && <span className="inline-flex items-center gap-1.5"><Clock size={15} />{d.duracion_horas} horas{d.sesiones ? ` · ${d.sesiones} sesión${d.sesiones > 1 ? 'es' : ''}` : ''}</span>}
              <span className="inline-flex items-center gap-1.5"><Users size={15} />Cupos limitados</span>
            </div>
          </div>

          {/* Caja de precio */}
          <div className="rounded-2xl p-6 text-center" style={{ background: oscuroHero ? 'rgba(255,255,255,.08)' : t.surf, border: `1px solid ${t.borde}`, color: oscuroHero ? '#fff' : t.text }}>
            {d.etapa ? (
              <>
                <p className="text-xs uppercase tracking-wider opacity-70">{d.etapa.nombre}</p>
                <div className="mt-2 flex items-end justify-center gap-3">
                  <span className="text-5xl font-semibold tabular-nums">{dinero(d.etapa.precio)}</span>
                  {d.precio_lista && d.precio_lista > d.etapa.precio && <span className="text-lg line-through opacity-50 mb-1">{dinero(d.precio_lista)}</span>}
                </div>
                {d.etapa.hasta && <div className="mt-4"><p className="text-xs opacity-70 mb-2">Este precio termina en</p><Cuenta hasta={d.etapa.hasta} /></div>}
                <div className="mt-6 grid gap-2.5">
                  <button onClick={() => setModal('wizard')} className="w-full rounded-xl py-3.5 font-semibold inline-flex items-center justify-center gap-2" style={botonP}>Reservar mi lugar y ver mi diagnóstico <ArrowRight size={16} /></button>
                  <div className="grid grid-cols-2 gap-2.5">
                    <a href={waUrl(lead?.lead_id)} target="_blank" rel="noopener" className="rounded-xl py-3 text-sm font-semibold inline-flex items-center justify-center gap-1.5 bg-[#25D366] text-white"><MessageCircle size={16} /> Comprar por WhatsApp</a>
                    <button onClick={() => (lead ? irAPagar(lead.inscripcion_id) : setModal('pago'))} className="rounded-xl py-3 text-sm font-semibold inline-flex items-center justify-center gap-1.5 border" style={{ borderColor: oscuroHero ? 'rgba(255,255,255,.35)' : t.borde }}><CreditCard size={16} /> Pagar ahora</button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <p className="text-lg font-semibold">{d.cerrado ? 'Inscripciones cerradas' : d.proxima_etapa?.desde ? `Abre el ${fechaLarga(d.proxima_etapa.desde)}` : 'Próximamente'}</p>
                <p className="text-sm opacity-70 mt-2">Escríbenos y te avisamos cuando abra la siguiente convocatoria.</p>
                <a href={waUrl(lead?.lead_id)} target="_blank" rel="noopener" className="mt-5 w-full rounded-xl py-3 text-sm font-semibold inline-flex items-center justify-center gap-1.5 bg-[#25D366] text-white"><MessageCircle size={16} /> Escribir por WhatsApp</a>
              </>
            )}
          </div>
        </div>
      </section>

      {d.landing.video_url && (
        <section className="max-w-3xl mx-auto px-5 pt-14">
          <div className="aspect-video rounded-2xl overflow-hidden" style={{ border: `1px solid ${t.borde}` }}>
            <iframe src={d.landing.video_url} className="w-full h-full" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen title="Video del curso" />
          </div>
        </section>
      )}

      <div className="max-w-5xl mx-auto px-5 py-14 grid gap-14">
        {aprenderas.length > 0 && (
          <section>
            <h2 className={`text-3xl font-semibold mb-6 ${t.serif ? 'font-serif' : ''}`}>Lo que vas a lograr</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {aprenderas.map((a, i) => <li key={i} className="flex gap-3 rounded-xl p-4" style={{ background: t.surf, border: `1px solid ${t.borde}` }}><CheckCircle2 size={20} className="shrink-0 mt-0.5" style={{ color: acento }} /><span>{a}</span></li>)}
            </ul>
          </section>
        )}
        {paraQuien.length > 0 && (
          <section>
            <h2 className={`text-3xl font-semibold mb-6 ${t.serif ? 'font-serif' : ''}`}>¿Es para ti?</h2>
            <ul className="grid gap-2.5">{paraQuien.map((p, i) => <li key={i} className="flex gap-3"><span style={{ color: acento }}>●</span><span>{p}</span></li>)}</ul>
          </section>
        )}
        {d.malla.length > 0 && (
          <section>
            <h2 className={`text-3xl font-semibold mb-6 ${t.serif ? 'font-serif' : ''}`}>Qué verás, módulo por módulo</h2>
            <div className="grid gap-3">{d.malla.map((m, i) => <ModuloItem key={i} n={i + 1} m={m} t={t} acento={acento} />)}</div>
          </section>
        )}
        {d.facilitadores.length > 0 && (
          <section>
            <h2 className={`text-3xl font-semibold mb-6 ${t.serif ? 'font-serif' : ''}`}>Quién lo dicta</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {d.facilitadores.map((f, i) => (
                <div key={i} className="flex gap-4 rounded-xl p-4" style={{ background: t.surf, border: `1px solid ${t.borde}` }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {f.avatar_url ? <img src={f.avatar_url} alt={f.nombre} className="w-16 h-16 rounded-full object-cover" /> : <div className="w-16 h-16 rounded-full flex items-center justify-center text-xl font-semibold" style={{ background: acento, color: '#fff' }}>{f.nombre[0]}</div>}
                  <div><p className="font-semibold">{f.nombre}</p>{f.bio && <p className="text-sm mt-1" style={{ color: t.muted }}>{f.bio}</p>}</div>
                </div>
              ))}
            </div>
          </section>
        )}
        {incluye.length > 0 && (
          <section>
            <h2 className={`text-3xl font-semibold mb-6 ${t.serif ? 'font-serif' : ''}`}>Incluye</h2>
            <ul className="grid gap-2.5 sm:grid-cols-2">{incluye.map((p, i) => <li key={i} className="flex gap-3"><CheckCircle2 size={18} style={{ color: acento }} className="shrink-0 mt-0.5" /><span>{p}</span></li>)}</ul>
          </section>
        )}
        {(d.landing.testimonios || []).length > 0 && (
          <section>
            <h2 className={`text-3xl font-semibold mb-6 ${t.serif ? 'font-serif' : ''}`}>Lo que dicen quienes ya asistieron</h2>
            <div className="grid gap-4 sm:grid-cols-2">{d.landing.testimonios!.map((x, i) => <blockquote key={i} className="rounded-xl p-5" style={{ background: t.surf, border: `1px solid ${t.borde}` }}><p>“{x.texto}”</p><footer className="text-sm mt-3" style={{ color: t.muted }}>{x.nombre}{x.cargo ? ` · ${x.cargo}` : ''}</footer></blockquote>)}</div>
          </section>
        )}
        {(d.landing.faq || []).length > 0 && (
          <section>
            <h2 className={`text-3xl font-semibold mb-6 ${t.serif ? 'font-serif' : ''}`}>Preguntas frecuentes</h2>
            <div className="grid gap-2.5">{d.landing.faq!.map((f, i) => <Faq key={i} q={f.q} a={f.a} t={t} />)}</div>
          </section>
        )}
        {d.auspiciantes.length > 0 && (
          <section className="text-center">
            <p className="text-xs uppercase tracking-widest mb-5" style={{ color: t.muted }}>Con el respaldo de</p>
            <div className="flex flex-wrap justify-center items-center gap-8">
              {d.auspiciantes.map((a, i) => /* eslint-disable-next-line @next/next/no-img-element */ (a.logo_url ? <img key={i} src={a.logo_url} alt={a.nombre} className="h-10 w-auto opacity-80" /> : <span key={i} className="font-semibold opacity-80">{a.nombre}</span>))}
            </div>
          </section>
        )}
        {d.etapa && !d.cerrado && (
          <section className="rounded-2xl p-8 text-center" style={{ background: primario, color: '#fff' }}>
            <h2 className={`text-3xl font-semibold ${t.serif ? 'font-serif' : ''}`}>{d.landing.cta_texto || 'Asegura tu lugar'}</h2>
            <p className="mt-2 opacity-80">{dinero(d.etapa.precio)} · precio {d.etapa.nombre.toLowerCase()}</p>
            <div className="mt-6 flex flex-wrap gap-3 justify-center">
              <button onClick={() => setModal('wizard')} className="rounded-xl px-6 py-3 font-semibold" style={botonP}>Reservar mi lugar</button>
              <a href={waUrl(lead?.lead_id)} target="_blank" rel="noopener" className="rounded-xl px-6 py-3 font-semibold bg-[#25D366] text-white inline-flex items-center gap-2"><MessageCircle size={16} /> WhatsApp</a>
              <button onClick={() => (lead ? irAPagar(lead.inscripcion_id) : setModal('pago'))} className="rounded-xl px-6 py-3 font-semibold border border-white/40 inline-flex items-center gap-2"><CreditCard size={16} /> Pagar ahora</button>
            </div>
          </section>
        )}
      </div>

      <footer className="text-center text-xs py-8 px-5" style={{ color: t.muted, borderTop: `1px solid ${t.borde}` }}>
        <p>© {new Date().getFullYear()} {d.marca.nombre}</p>
        <p className="mt-2 space-x-4">
          {d.marca.privacidad_url && <a href={d.marca.privacidad_url} className="underline" target="_blank" rel="noopener">Política de privacidad</a>}
          {d.marca.terminos_url && <a href={d.marca.terminos_url} className="underline" target="_blank" rel="noopener">Términos y condiciones</a>}
        </p>
      </footer>

      {modal && (
        <Modal onClose={() => setModal(null)} t={t}>
          {modal === 'wizard'
            ? <Wizard d={d} t={t} acento={acento} lead={lead} resultado={resultado} setResultado={setResultado} inscribir={inscribir} waUrl={waUrl} irAPagar={irAPagar} />
            : <PagoRapido d={d} t={t} acento={acento} inscribir={inscribir} irAPagar={irAPagar} />}
        </Modal>
      )}
    </div>
  )
}

type Tema = typeof TEMAS[string]

function ModuloItem({ n, m, t, acento }: { n: number; m: Modulo; t: Tema; acento: string }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <div className="rounded-xl" style={{ background: t.surf, border: `1px solid ${t.borde}` }}>
      <button onClick={() => setAbierto(!abierto)} className="w-full flex items-center gap-4 p-4 text-left">
        <span className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold shrink-0" style={{ background: acento, color: '#fff' }}>{n}</span>
        <span className="flex-1 font-semibold">{m.titulo}</span>
        <span className="text-sm" style={{ color: t.muted }}>{m.horas} h</span>
        <ChevronDown size={18} className={`transition-transform ${abierto ? 'rotate-180' : ''}`} />
      </button>
      {abierto && (
        <div className="px-4 pb-4 pl-[4.25rem] text-sm grid gap-2" style={{ color: t.muted }}>
          {m.objetivos?.length > 0 && <ul className="list-disc pl-4">{m.objetivos.map((o, i) => <li key={i}>{o}</li>)}</ul>}
          {m.temas?.length > 0 && <p><b style={{ color: t.text }}>Temas:</b> {m.temas.join(' · ')}</p>}
          {m.practica && <p><b style={{ color: t.text }}>Práctica:</b> {m.practica}</p>}
        </div>
      )}
    </div>
  )
}

function Faq({ q, a, t }: { q: string; a: string; t: Tema }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <div className="rounded-xl" style={{ background: t.surf, border: `1px solid ${t.borde}` }}>
      <button onClick={() => setAbierto(!abierto)} className="w-full flex items-center justify-between gap-3 p-4 text-left font-medium">{q}<ChevronDown size={18} className={`shrink-0 transition-transform ${abierto ? 'rotate-180' : ''}`} /></button>
      {abierto && <p className="px-4 pb-4 text-sm" style={{ color: t.muted }}>{a}</p>}
    </div>
  )
}

function Modal({ children, onClose, t }: { children: React.ReactNode; onClose: () => void; t: Tema }) {
  useEffect(() => { document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = '' } }, [])
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4" onClick={onClose}>
      <div className="relative w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl p-6" style={{ background: t.bg, color: t.text, border: `1px solid ${t.borde}` }} onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} aria-label="Cerrar" className="absolute right-4 top-4 opacity-60 hover:opacity-100"><X size={20} /></button>
        {children}
      </div>
    </div>
  )
}

const campo = (t: Tema) => ({ background: t.surf, border: `1px solid ${t.borde}`, color: t.text })

function Contacto({ t, acento, d, onListo, etiqueta, pidoFactura }: {
  t: Tema; acento: string; d: DatosLanding; etiqueta: string; pidoFactura?: boolean
  onListo: (v: Record<string, string | boolean>) => Promise<void>
}) {
  const [v, setV] = useState({ nombre: '', telefono: '', email: '', empresa: '', documento: '', sitio: '' })
  const [ok, setOk] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault(); setError('')
    if (!ok) { setError('Necesitamos tu autorización para usar tus datos.'); return }
    setCargando(true)
    try { await onListo({ ...v, consentimiento: true }) } catch (err) { setError(err instanceof Error ? err.message : 'Error'); setCargando(false) }
  }
  return (
    <form onSubmit={enviar} className="grid gap-3">
      <input required placeholder="Tu nombre completo" value={v.nombre} onChange={(e) => setV({ ...v, nombre: e.target.value })} className="rounded-xl px-4 py-3 outline-none" style={campo(t)} autoComplete="name" />
      <input required type="tel" inputMode="tel" placeholder="Tu WhatsApp (ej. 0991234567)" value={v.telefono} onChange={(e) => setV({ ...v, telefono: e.target.value })} className="rounded-xl px-4 py-3 outline-none" style={campo(t)} autoComplete="tel" />
      <input type="email" placeholder="Tu correo" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} className="rounded-xl px-4 py-3 outline-none" style={campo(t)} autoComplete="email" />
      {pidoFactura && <input placeholder="Cédula o RUC (para la factura)" value={v.documento} onChange={(e) => setV({ ...v, documento: e.target.value })} className="rounded-xl px-4 py-3 outline-none" style={campo(t)} />}
      {/* Campo trampa para bots: una persona nunca lo ve ni lo llena */}
      <input tabIndex={-1} autoComplete="off" value={v.sitio} onChange={(e) => setV({ ...v, sitio: e.target.value })} className="absolute -left-[9999px] h-0 w-0 opacity-0" aria-hidden="true" />
      <label className="flex gap-2.5 text-xs items-start" style={{ color: t.muted }}>
        <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} className="mt-0.5" />
        <span>Autorizo a {d.marca.nombre} a usar mis datos para contactarme sobre este curso, según su {d.marca.privacidad_url ? <a href={d.marca.privacidad_url} target="_blank" rel="noopener" className="underline">política de privacidad</a> : 'política de privacidad'}.</span>
      </label>
      {error && <p className="text-sm text-red-500">{error}</p>}
      <button disabled={cargando} className="rounded-xl py-3.5 font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60" style={{ background: acento, color: '#fff' }}>{cargando ? <Loader2 size={16} className="animate-spin" /> : null}{etiqueta}</button>
    </form>
  )
}

function PagoRapido({ d, t, acento, inscribir, irAPagar }: { d: DatosLanding; t: Tema; acento: string; inscribir: (v: Record<string, string | boolean>) => Promise<{ inscripcion_id: string | null; vista_previa?: boolean }>; irAPagar: (id: string) => void }) {
  const [aviso, setAviso] = useState('')
  return (
    <div>
      <h3 className="text-xl font-semibold pr-8">Pagar «{d.titulo}»</h3>
      {d.etapa && <p className="text-sm mt-1 mb-5" style={{ color: t.muted }}>{d.etapa.nombre}: {dinero(d.etapa.precio)}. Déjanos tus datos y te llevamos al pago seguro.</p>}
      {aviso ? <p className="text-sm">{aviso}</p> : (
        <Contacto t={t} acento={acento} d={d} etiqueta="Ir al pago" pidoFactura onListo={async (v) => {
          const r = await inscribir(v)
          if (r.vista_previa || !r.inscripcion_id) { setAviso('Vista previa: aquí te llevaríamos al pago.'); return }
          irAPagar(r.inscripcion_id)
        }} />
      )}
    </div>
  )
}

function Wizard({ d, t, acento, lead, resultado, setResultado, inscribir, waUrl, irAPagar }: {
  d: DatosLanding; t: Tema; acento: string; lead: { lead_id: string; inscripcion_id: string } | null
  resultado: ResultadoDiagnostico | null; setResultado: (r: ResultadoDiagnostico) => void
  inscribir: (v: Record<string, string | boolean>) => Promise<{ lead_id: string | null; inscripcion_id: string | null; vista_previa?: boolean }>
  waUrl: (id?: string) => string; irAPagar: (id: string) => void
}) {
  const [paso, setPaso] = useState(lead ? 0 : -1) // -1 = datos de contacto; 0..n-1 = preguntas
  const [leadId, setLeadId] = useState<string | null>(lead?.lead_id || null)
  const [resp, setResp] = useState<Record<string, string>>({})
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const qs = d.preguntas
  const q = qs[paso]

  const avanzar = async () => {
    if (q?.obligatoria && !(resp[q.id] || '').trim()) { setError('Responde esta pregunta para continuar.'); return }
    setError('')
    if (paso < qs.length - 1) { setPaso(paso + 1); return }
    setEnviando(true)
    try {
      if (!leadId) { // vista previa: se calcula en el navegador con las mismas reglas del servidor
        const { diagnosticar } = await import('@/lib/academy/diagnostico')
        setResultado(diagnosticar(resp, qs)); return
      }
      const r = await fetch('/api/academy/publico/diagnostico', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lead_id: leadId, respuestas: resp }) })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error || 'No se pudo calcular')
      setResultado(j.resultado)
    } catch (e) { setError(e instanceof Error ? e.message : 'Error') } finally { setEnviando(false) }
  }

  if (resultado) {
    const insc = lead?.inscripcion_id
    return (
      <div>
        <p className="text-xs uppercase tracking-wider" style={{ color: acento }}>Tu diagnóstico</p>
        <h3 className="text-2xl font-semibold mt-1 pr-8">{NOMBRE_MADUREZ[resultado.madurez_nivel]}</h3>
        <div className="mt-4 rounded-xl p-4" style={{ background: t.surf, border: `1px solid ${t.borde}` }}>
          <div className="flex justify-between text-sm"><span>Uso de IA en tu día a día</span><b>{resultado.madurez}/100</b></div>
          <div className="h-2 rounded-full mt-2" style={{ background: t.borde }}><div className="h-2 rounded-full" style={{ width: `${resultado.madurez}%`, background: acento }} /></div>
        </div>
        <div className="mt-4">
          <p className="font-semibold">Lo que más te frena: {resultado.brecha.titulo}</p>
          <p className="text-sm mt-1" style={{ color: t.muted }}>{resultado.brecha.detalle}</p>
        </div>
        <div className="mt-4"><p className="text-sm font-semibold mb-2">Tu ruta sugerida</p><ol className="grid gap-1.5 text-sm">{resultado.ruta.map((r, i) => <li key={i} className="flex gap-2"><b style={{ color: acento }}>{i + 1}.</b>{r}</li>)}</ol></div>
        <p className="text-sm mt-4" style={{ color: t.muted }}>Este curso trabaja justo esto con ejemplos de tu propio negocio.</p>
        <div className="mt-5 grid gap-2.5">
          {d.etapa && !d.cerrado && <button onClick={() => (insc ? irAPagar(insc) : alert('Vista previa: aquí te llevaríamos al pago.'))} className="rounded-xl py-3.5 font-semibold inline-flex items-center justify-center gap-2" style={{ background: acento, color: '#fff' }}><CreditCard size={16} /> Pagar y asegurar mi lugar · {dinero(d.etapa.precio)}</button>}
          <a href={waUrl(leadId || undefined)} target="_blank" rel="noopener" className="rounded-xl py-3 font-semibold inline-flex items-center justify-center gap-2 bg-[#25D366] text-white"><MessageCircle size={16} /> Hablar por WhatsApp para inscribirme</a>
        </div>
      </div>
    )
  }

  if (paso === -1) {
    return (
      <div>
        <h3 className="text-xl font-semibold pr-8">Reserva tu lugar y recibe tu diagnóstico</h3>
        <p className="text-sm mt-1 mb-5" style={{ color: t.muted }}>Primero tus datos; después, {qs.length} preguntas cortas sobre tu negocio.</p>
        <Contacto t={t} acento={acento} d={d} etiqueta="Continuar" onListo={async (v) => {
          const r = await inscribir(v)
          setLeadId(r.lead_id); setPaso(0)
        }} />
      </div>
    )
  }

  return (
    <div>
      <div className="h-1.5 rounded-full mb-5 mr-8" style={{ background: t.borde }}><div className="h-1.5 rounded-full transition-all" style={{ width: `${((paso + 1) / qs.length) * 100}%`, background: acento }} /></div>
      <p className="text-xs mb-1" style={{ color: t.muted }}>Pregunta {paso + 1} de {qs.length}</p>
      <h3 className="text-xl font-semibold">{q.texto}</h3>
      {q.ayuda && <p className="text-sm mt-1" style={{ color: t.muted }}>{q.ayuda}</p>}
      <div className="mt-4 grid gap-2.5">
        {q.tipo === 'opcion' && q.opciones?.map((o) => (
          <button key={o.valor} onClick={() => { setResp({ ...resp, [q.id]: o.valor }); setError('') }} className="text-left rounded-xl px-4 py-3 transition" style={{ ...campo(t), borderColor: resp[q.id] === o.valor ? acento : t.borde, boxShadow: resp[q.id] === o.valor ? `0 0 0 2px ${acento}` : 'none' }}>{o.etiqueta}</button>
        ))}
        {q.tipo === 'texto' && <input autoFocus value={resp[q.id] || ''} onChange={(e) => setResp({ ...resp, [q.id]: e.target.value })} className="rounded-xl px-4 py-3 outline-none" style={campo(t)} />}
        {q.tipo === 'texto_largo' && <textarea rows={4} value={resp[q.id] || ''} onChange={(e) => setResp({ ...resp, [q.id]: e.target.value })} className="rounded-xl px-4 py-3 outline-none resize-none" style={campo(t)} />}
      </div>
      {error && <p className="text-sm text-red-500 mt-3">{error}</p>}
      <div className="flex justify-between items-center mt-5">
        <button onClick={() => setPaso(Math.max(0, paso - 1))} disabled={paso === 0} className="text-sm opacity-70 disabled:opacity-0">← Atrás</button>
        <button onClick={avanzar} disabled={enviando} className="rounded-xl px-6 py-3 font-semibold inline-flex items-center gap-2 disabled:opacity-60" style={{ background: acento, color: '#fff' }}>{enviando && <Loader2 size={16} className="animate-spin" />}{paso === qs.length - 1 ? 'Ver mi diagnóstico' : 'Siguiente'}</button>
      </div>
      {!q.obligatoria && <button onClick={avanzar} className="block mx-auto mt-3 text-xs underline opacity-60">Omitir</button>}
    </div>
  )
}
