'use client'

// Regalos de los ebooks (página pública). El lector llega desde el botón o el QR del PDF, deja su nombre y WhatsApp una vez y abre sus regalos:
// packs de prompts para copiar, un mini-agente de IA, descargas y enlaces. Cada persona que entra queda como lead de Academy.
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Check, Copy, ExternalLink, Gift, Loader2, Send } from 'lucide-react'
import { guardarLector, leerLector } from '@/lib/regalo-lector'

interface Regalo { id: string; tipo: 'prompts' | 'agente' | 'html' | 'descarga' | 'enlace' | 'texto'; html?: string; titulo: string; descripcion: string; prompts?: { titulo: string; prompt: string }[]; agente?: { nombre: string; saludo: string; sugerencias: string[] }; url?: string; texto?: string }
interface Datos { libro: { titulo: string; autor: string }; regalo?: Regalo; regalos?: Regalo[] }

const campo = 'w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-base text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none'

export default function VisorRegalo({ libro, regalo }: { libro: string; regalo?: string }) {
  const [datos, setDatos] = useState<Datos | null>(null)
  const [error, setError] = useState('')
  const [lector, setLector] = useState<{ nombre: string; telefono: string } | null>(null)
  const [f, setF] = useState({ nombre: '', telefono: '', consentimiento: false, sitio: '' })
  const [enviando, setEnviando] = useState(false)
  const [errForm, setErrForm] = useState('')

  useEffect(() => {
    const g = leerLector()
    if (!g) return
    setLector(g)
    // Ya dejó sus datos antes (otro regalo de este u otro libro): se anota en su ficha qué regalo abrió ahora, sin volver a pedirle nada.
    void fetch('/api/publico/regalo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ libro, regalo, ...g, consentimiento: true }), keepalive: true }).catch(() => {})
  }, [libro, regalo])
  useEffect(() => {
    fetch(`/api/publico/regalo?libro=${encodeURIComponent(libro)}${regalo ? `&regalo=${encodeURIComponent(regalo)}` : ''}`).then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error || 'No disponible'); setDatos(j) }).catch((e) => setError(e.message))
  }, [libro, regalo])

  const entrar = async () => {
    setEnviando(true); setErrForm('')
    try {
      const r = await fetch('/api/publico/regalo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ libro, regalo, ...f }) })
      const j = await r.json(); if (!r.ok) throw new Error(j.error || 'No se pudo registrar')
      const l = { nombre: f.nombre.trim(), telefono: f.telefono.trim() }
      guardarLector(l)
      setLector(l)
    } catch (e) { setErrForm((e as Error).message) } finally { setEnviando(false) }
  }

  if (error) return <Marco><p className="py-20 text-center text-neutral-600">{error}</p></Marco>
  if (!datos) return <Marco><div className="flex justify-center py-24"><Loader2 className="animate-spin text-neutral-400" /></div></Marco>

  if (!lector) return (
    <Marco autor={datos.libro.autor}>
      <div className="mx-auto max-w-md py-10 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-neutral-900 text-white"><Gift size={24} /></span>
        <h1 className="mt-5 text-3xl font-semibold leading-tight text-neutral-900">{datos.regalo ? datos.regalo.titulo : 'Tus regalos te esperan'}</h1>
        <p className="mt-3 text-neutral-600">{datos.regalo ? datos.regalo.descripcion : `Por leer «${datos.libro.titulo}», tienes recursos que solo se abren desde el libro.`}</p>
        <div className="mt-8 grid gap-3 text-left">
          <input className={campo} placeholder="Tu nombre" value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} autoComplete="name" />
          <input className={campo} placeholder="Tu WhatsApp (con código de país)" inputMode="tel" value={f.telefono} onChange={(e) => setF({ ...f, telefono: e.target.value })} autoComplete="tel" />
          <input className="hidden" tabIndex={-1} autoComplete="off" value={f.sitio} onChange={(e) => setF({ ...f, sitio: e.target.value })} aria-hidden />
          <label className="flex items-start gap-3 text-sm text-neutral-600"><input type="checkbox" className="mt-1 h-4 w-4" checked={f.consentimiento} onChange={(e) => setF({ ...f, consentimiento: e.target.checked })} />Autorizo que me escriban por WhatsApp con novedades y recursos relacionados. Puedo pedir que me den de baja cuando quiera.</label>
          {errForm && <p className="text-sm text-red-600">{errForm}</p>}
          <button onClick={entrar} disabled={enviando || !f.nombre.trim() || f.telefono.replace(/\D/g, '').length < 9 || !f.consentimiento} className="mt-1 inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-neutral-900 px-6 text-base font-semibold text-white disabled:opacity-40">{enviando ? <Loader2 size={18} className="animate-spin" /> : null}Abrir mis regalos</button>
        </div>
      </div>
    </Marco>
  )

  return (
    <Marco autor={datos.libro.autor}>
      <div className="py-8">
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-neutral-500">Regalo de «{datos.libro.titulo}»</p>
        {datos.regalo ? <Contenido r={datos.regalo} libro={libro} nombre={lector.nombre} /> : (
          <>
            <h1 className="mt-2 text-3xl font-semibold text-neutral-900 sm:text-4xl">Hola, {lector.nombre.split(' ')[0]}. Estos son tus regalos</h1>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {(datos.regalos || []).map((r) => (
                <Link key={r.id} href={`/regalo/${libro}/${r.id}`} className="group rounded-2xl border border-neutral-200 bg-white p-6 transition hover:border-neutral-900">
                  <p className="text-[11px] font-semibold uppercase tracking-[.16em] text-neutral-500">{{ prompts: 'Pack de prompts', agente: 'Agente de IA', html: 'Herramienta interactiva', descarga: 'Descarga', enlace: 'Enlace', texto: 'Guía' }[r.tipo]}</p>
                  <h2 className="mt-2 text-xl font-semibold text-neutral-900">{r.titulo}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-600">{r.descripcion}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-neutral-900">Abrir <ExternalLink size={13} className="transition group-hover:translate-x-0.5" /></span>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </Marco>
  )
}

function Marco({ children, autor }: { children: React.ReactNode; autor?: string }) {
  return (
    <div className="min-h-screen bg-[#faf9f6] text-neutral-900" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      <main className="mx-auto max-w-3xl px-5 sm:px-8">{children}</main>
      <footer className="mx-auto max-w-3xl px-5 pb-10 pt-4 text-center text-xs text-neutral-500 sm:px-8">{autor ? `Un regalo de ${autor}. ` : ''}Este recurso es solo para lectores del libro.</footer>
    </div>
  )
}

function Contenido({ r, libro, nombre }: { r: Regalo; libro: string; nombre: string }) {
  return (
    <div>
      <h1 className="mt-2 text-3xl font-semibold leading-tight text-neutral-900 sm:text-4xl">{r.titulo}</h1>
      <p className="mt-3 max-w-2xl text-neutral-600">{r.descripcion}</p>
      <div className="mt-8">
        {r.tipo === 'prompts' && <Prompts items={r.prompts || []} />}
        {r.tipo === 'agente' && r.agente && <Agente libro={libro} regalo={r.id} a={r.agente} nombre={nombre} />}
        {(r.tipo === 'descarga' || r.tipo === 'enlace') && r.url && <a href={r.url} target="_blank" rel="noopener" className="inline-flex min-h-[52px] items-center gap-2 rounded-xl bg-neutral-900 px-6 text-base font-semibold text-white">{r.tipo === 'descarga' ? 'Descargar' : 'Abrir'}<ExternalLink size={16} /></a>}
        {r.tipo === 'html' && (r.html ? <iframe title={r.titulo} srcDoc={r.html} sandbox="allow-scripts allow-modals allow-downloads" className="h-[78vh] w-full rounded-2xl border border-neutral-200 bg-white" /> : <p className="text-neutral-600">Esta herramienta no está disponible por ahora.</p>)}
        {r.tipo === 'texto' && <div className="grid gap-4 text-lg leading-relaxed text-neutral-800">{(r.texto || '').split(/\n+/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}</div>}
      </div>
      <Link href={`/regalo/${libro}`} className="mt-10 inline-block text-sm font-semibold text-neutral-900 underline">Ver todos mis regalos</Link>
    </div>
  )
}

function Prompts({ items }: { items: { titulo: string; prompt: string }[] }) {
  const [ok, setOk] = useState<number | null>(null)
  return (
    <ol className="grid gap-4">
      {items.map((p, i) => (
        <li key={i} className="rounded-2xl border border-neutral-200 bg-white p-5">
          <div className="flex items-start justify-between gap-3"><h2 className="text-base font-semibold text-neutral-900"><span className="mr-2 text-neutral-400">{String(i + 1).padStart(2, '0')}</span>{p.titulo}</h2></div>
          <p className="mt-3 whitespace-pre-wrap rounded-xl bg-neutral-50 p-4 text-sm leading-relaxed text-neutral-800">{p.prompt}</p>
          <div className="mt-3 flex flex-wrap gap-2 text-sm">
            <button onClick={async () => { try { await navigator.clipboard.writeText(p.prompt); setOk(i); setTimeout(() => setOk(null), 1600) } catch { /* sin portapapeles */ } }} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-neutral-900 px-4 font-semibold text-white">{ok === i ? <Check size={14} /> : <Copy size={14} />}{ok === i ? 'Copiado' : 'Copiar'}</button>
            <a href={`https://chatgpt.com/?q=${encodeURIComponent(p.prompt)}`} target="_blank" rel="noopener" className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-neutral-300 px-4 font-semibold">Abrir en ChatGPT<ExternalLink size={13} /></a>
            <a href={`https://claude.ai/new?q=${encodeURIComponent(p.prompt)}`} target="_blank" rel="noopener" className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-neutral-300 px-4 font-semibold">Abrir en Claude<ExternalLink size={13} /></a>
          </div>
        </li>
      ))}
    </ol>
  )
}

function Agente({ libro, regalo, a, nombre }: { libro: string; regalo: string; a: { nombre: string; saludo: string; sugerencias: string[] }; nombre: string }) {
  const [msgs, setMsgs] = useState<{ rol: 'usuario' | 'agente'; texto: string }[]>([{ rol: 'agente', texto: a.saludo || `Hola, ${nombre.split(' ')[0]}. ¿En qué te ayudo?` }])
  const [txt, setTxt] = useState('')
  const [cargando, setCargando] = useState(false)
  const [err, setErr] = useState('')
  const fin = useRef<HTMLDivElement>(null)
  useEffect(() => { fin.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [msgs, cargando])
  const enviar = async (t: string) => {
    const texto = t.trim(); if (!texto || cargando) return
    const nuevos = [...msgs, { rol: 'usuario' as const, texto }]
    setMsgs(nuevos); setTxt(''); setCargando(true); setErr('')
    try {
      const r = await fetch('/api/publico/regalo/agente', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ libro, regalo, mensajes: nuevos.slice(1) }) })
      const j = await r.json(); if (!r.ok) throw new Error(j.error || 'No respondió')
      setMsgs([...nuevos, { rol: 'agente', texto: j.texto }])
    } catch (e) { setErr((e as Error).message) } finally { setCargando(false) }
  }
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white">
      <div className="flex items-center gap-3 border-b border-neutral-200 px-5 py-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-900 text-sm font-semibold text-white">{a.nombre.charAt(0)}</span><p className="text-sm font-semibold">{a.nombre}</p></div>
      <div className="grid max-h-[55vh] gap-3 overflow-y-auto px-5 py-5" aria-live="polite">
        {msgs.map((m, i) => <div key={i} className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed ${m.rol === 'usuario' ? 'ml-auto bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-900'}`}>{m.texto}</div>)}
        {cargando && <div className="flex w-14 justify-center rounded-2xl bg-neutral-100 px-4 py-3"><Loader2 size={16} className="animate-spin text-neutral-500" /></div>}
        <div ref={fin} />
      </div>
      {msgs.length === 1 && a.sugerencias.length > 0 && <div className="flex flex-wrap gap-2 px-5 pb-3">{a.sugerencias.map((s) => <button key={s} onClick={() => enviar(s)} className="rounded-full border border-neutral-300 px-3.5 py-1.5 text-sm text-neutral-700 hover:border-neutral-900">{s}</button>)}</div>}
      {err && <p className="px-5 pb-2 text-sm text-red-600">{err}</p>}
      <form onSubmit={(e) => { e.preventDefault(); enviar(txt) }} className="flex gap-2 border-t border-neutral-200 p-3">
        <input className="min-h-[48px] flex-1 rounded-xl border border-neutral-300 px-4 text-base focus:border-neutral-900 focus:outline-none" placeholder="Escribe tu mensaje…" value={txt} onChange={(e) => setTxt(e.target.value)} maxLength={1200} aria-label="Tu mensaje" />
        <button type="submit" disabled={cargando || !txt.trim()} className="inline-flex min-h-[48px] w-12 items-center justify-center rounded-xl bg-neutral-900 text-white disabled:opacity-40" aria-label="Enviar"><Send size={18} /></button>
      </form>
    </div>
  )
}
