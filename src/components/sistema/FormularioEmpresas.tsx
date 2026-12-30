'use client'

// «Hablar con el equipo» del plan Empresas: un formulario corto de calificación (3 pasos) que alimenta el CRM y, al terminar, deja elegir si seguir por WhatsApp con el agente o volver.
import { useEffect, useState } from 'react'
import { ArrowRight, Check, MessageCircle, X } from 'lucide-react'
import { EMPRESA } from '@/lib/empresa'
import { PRECIOS_BASE, dolares, type PreciosVitrina } from '@/lib/suscripciones/vitrina'
import { OPCIONES_CUANDO, OPCIONES_EQUIPO, OPCIONES_INVERSION, OPCIONES_LEADS, OPCIONES_QUIERE } from '@/lib/suscripciones/empresas-formulario'

export const ABRIR_EMPRESAS = 'abrir-formulario-empresas'
export const abrirFormularioEmpresas = () => window.dispatchEvent(new Event(ABRIR_EMPRESAS))

const campo = 'mt-1 w-full rounded-xl border border-border bg-surface-alt px-3 py-2.5 text-sm text-text outline-none focus:border-accent'
function Opciones({ valor, opciones, onChange }: { valor: string; opciones: readonly string[]; onChange: (v: string) => void }) {
  return <div className="mt-2 flex flex-wrap gap-2">{opciones.map((o) => <button key={o} type="button" onClick={() => onChange(o)} className={`rounded-full border px-3.5 py-2 text-sm transition-colors ${valor === o ? 'border-accent bg-accent/15 text-text' : 'border-border text-text-muted hover:border-accent/50'}`}>{o}</button>)}</div>
}

export default function FormularioEmpresas({ precios = PRECIOS_BASE }: { precios?: PreciosVitrina }) {
  const [abierto, setAbierto] = useState(false)
  const [paso, setPaso] = useState(1)
  const [d, setD] = useState({ nombre: '', telefono: '', email: '', empresa: '', cargo: '', equipo: '', leads_mes: '', quiere: [] as string[], cuando: '', inversion: '', sitio: '' })
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [listo, setListo] = useState(false)
  const poner = (k: string, v: string) => setD((x) => ({ ...x, [k]: v }))

  useEffect(() => {
    const abrir = () => { setAbierto(true); setPaso(1); setListo(false); setError('') }
    window.addEventListener(ABRIR_EMPRESAS, abrir)
    return () => window.removeEventListener(ABRIR_EMPRESAS, abrir)
  }, [])
  useEffect(() => { document.body.style.overflow = abierto ? 'hidden' : ''; return () => { document.body.style.overflow = '' } }, [abierto])
  if (!abierto) return null

  const sigue = () => {
    setError('')
    if (paso === 1 && (!d.nombre.trim() || d.telefono.replace(/\D/g, '').length < 7)) return setError('Escribe tu nombre y un teléfono válido.')
    if (paso === 2 && (!d.equipo || !d.leads_mes)) return setError('Elige el tamaño de tu equipo y cuántos leads recibes.')
    setPaso(paso + 1)
  }
  const enviar = async () => {
    if (!d.cuando || !d.inversion) return setError('Cuéntanos cuándo quieres empezar y cómo ves la inversión.')
    setEnviando(true); setError('')
    let origen = ''
    try { origen = localStorage.getItem('inmo_atribucion') || '' } catch { /* sin almacenamiento */ }
    const r = await fetch('/api/publico/saas/hablar-con-el-equipo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...d, origen }) }).catch(() => null)
    const j = await r?.json().catch(() => ({}))
    setEnviando(false)
    if (!r || !r.ok) return setError(j?.error || 'No pudimos enviar tus datos. Escríbenos por WhatsApp.')
    setListo(true)
  }
  const wa = `https://wa.me/${EMPRESA.whatsapp}?text=${encodeURIComponent(`Hola, soy ${d.nombre}${d.empresa ? ` de ${d.empresa}` : ''}. Llené el formulario del plan Empresas de aiuda. INMO y quiero hablar con el equipo.`)}`
  const cierra = () => setAbierto(false)

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Hablar con el equipo">
      <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-border bg-surface p-6 sm:rounded-3xl">
        <button onClick={cierra} className="absolute right-4 top-4 text-text-muted hover:text-text" aria-label="Cerrar"><X size={20} /></button>
        {!listo ? (<>
          <p className="eyebrow">Plan Empresas · paso {paso} de 3</p>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-alt"><div className="h-full bg-accent transition-all" style={{ width: `${paso * 33.4}%` }} /></div>
          {paso === 1 && (<div className="mt-5 space-y-3">
            <h3 className="font-display text-2xl text-text">¿Con quién hablamos?</h3>
            <label className="block text-xs text-text-muted">Tu nombre<input className={campo} value={d.nombre} onChange={(e) => poner('nombre', e.target.value)} autoComplete="name" /></label>
            <label className="block text-xs text-text-muted">WhatsApp o teléfono<input className={campo} value={d.telefono} onChange={(e) => poner('telefono', e.target.value)} inputMode="tel" autoComplete="tel" placeholder="+593…" /></label>
            <label className="block text-xs text-text-muted">Correo (opcional)<input className={campo} value={d.email} onChange={(e) => poner('email', e.target.value)} type="email" autoComplete="email" /></label>
            <div className="grid grid-cols-2 gap-3"><label className="block text-xs text-text-muted">Tu inmobiliaria<input className={campo} value={d.empresa} onChange={(e) => poner('empresa', e.target.value)} /></label><label className="block text-xs text-text-muted">Tu cargo<input className={campo} value={d.cargo} onChange={(e) => poner('cargo', e.target.value)} /></label></div>
            <input className="hidden" tabIndex={-1} autoComplete="off" value={d.sitio} onChange={(e) => poner('sitio', e.target.value)} aria-hidden />
          </div>)}
          {paso === 2 && (<div className="mt-5 space-y-4">
            <h3 className="font-display text-2xl text-text">Tu operación hoy</h3>
            <div><p className="text-sm text-text">¿Cuántas personas venden?</p><Opciones valor={d.equipo} opciones={OPCIONES_EQUIPO} onChange={(v) => poner('equipo', v)} /></div>
            <div><p className="text-sm text-text">¿Cuántos leads nuevos recibes al mes?</p><Opciones valor={d.leads_mes} opciones={OPCIONES_LEADS} onChange={(v) => poner('leads_mes', v)} /></div>
            <div><p className="text-sm text-text">¿Qué quieres que tenga tu sistema? <span className="text-text-muted">(elige varios)</span></p>
              <div className="mt-2 flex flex-wrap gap-2">{OPCIONES_QUIERE.map((o) => { const on = d.quiere.includes(o); return <button key={o} type="button" onClick={() => setD((x) => ({ ...x, quiere: on ? x.quiere.filter((q) => q !== o) : [...x.quiere, o] }))} className={`rounded-full border px-3.5 py-2 text-sm transition-colors ${on ? 'border-accent bg-accent/15 text-text' : 'border-border text-text-muted hover:border-accent/50'}`}>{o}</button> })}</div></div>
          </div>)}
          {paso === 3 && (<div className="mt-5 space-y-4">
            <h3 className="font-display text-2xl text-text">Para ver si somos el equipo correcto</h3>
            <div><p className="text-sm text-text">¿Cuándo quieres empezar?</p><Opciones valor={d.cuando} opciones={OPCIONES_CUANDO} onChange={(v) => poner('cuando', v)} /></div>
            <div><p className="text-sm text-text">El sistema propio parte desde {dolares(precios.empresasInstalacion)} de instalación y {dolares(precios.empresasMes)} al mes. ¿Cómo lo ves?</p><Opciones valor={d.inversion} opciones={OPCIONES_INVERSION} onChange={(v) => poner('inversion', v)} /></div>
          </div>)}
          {error && <p className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-400">{error}</p>}
          <div className="mt-6 flex items-center justify-between gap-3">
            {paso > 1 ? <button onClick={() => setPaso(paso - 1)} className="text-sm text-text-muted hover:text-text">Atrás</button> : <span />}
            {paso < 3 ? <button onClick={sigue} className="btn btn-primario !rounded-full !px-6">Siguiente <ArrowRight size={15} /></button> : <button onClick={enviar} disabled={enviando} className="btn btn-primario !rounded-full !px-6">{enviando ? 'Enviando…' : 'Enviar'}</button>}
          </div>
        </>) : (
          <div className="py-4 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400"><Check size={28} /></span>
            <h3 className="mt-4 font-display text-2xl text-text">Recibimos tus datos, {d.nombre.split(' ')[0]}</h3>
            <p className="mt-2 text-sm text-text-muted">Ya están en nuestro sistema. Puedes seguir ahora por WhatsApp con nuestro agente o volver a la página; el equipo te escribe igual.</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <a href={wa} target="_blank" rel="noreferrer" onClick={cierra} className="btn btn-primario !rounded-full !px-6"><MessageCircle size={16} /> Seguir por WhatsApp</a>
              <button onClick={cierra} className="btn btn-borde !rounded-full !px-6">Volver a la página</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
