'use client'

// Página de un regalo propio (crm.321archlab.com/<slug>/regalo-<id>), doc 35 §15. Antes de registrarse se ve qué trae y su valor
// de referencia (el precio del producto del catálogo del que sale); después del registro se abre la herramienta. Todo regalo
// termina en lo mismo: revisar el resultado con Byron por WhatsApp (la puerta a la consultoría o la mentoría).
import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowUpRight, Check, Copy, Gift, Printer } from 'lucide-react'
import type { KitPagina } from './PaginaPublica'
import { formatoUSD } from '@/lib/pagina/precios'
import { rutaProducto } from '@/lib/pagina/producto'
import { AREAS, MENSAJES, PREGUNTAS, REGALOS, calificarDiagnostico, valorRegalo } from '@/lib/pagina/regalos-propios'
import { marcar } from '@/lib/pagina/rastreo'
import { CINE as C } from './cine/colores'

const ANTON = 'var(--font-anton), Impact, sans-serif'
const SERIF = 'var(--font-serif-cine), Georgia, serif'
const MANO = 'var(--font-mano), cursive'
const MONO = 'var(--font-mono-cine), ui-monospace, monospace'

const L = {
  es: { regalo: 'Regalo', gratis: 'Recíbelo gratis', valor: 'Valor de referencia', trae: 'Lo que recibes', pide: 'Solo te pido tu nombre y tu WhatsApp: ahí te llega y puedes volver cuando quieras.', si: 'Sí', medias: 'A medias', no: 'No', faltan: (n: number) => `Te faltan ${n} respuestas`, tuPuntaje: 'Tu puntaje', primero: 'Lo primero que arreglaría', loResuelve: 'Lo resuelve', revisar: 'Revisar mi resultado con Byron', copiar: 'Copiar', copiado: 'Copiado', imprimir: 'Imprimir o guardar en PDF', solos: '¿Quieres que salgan solos, a la hora exacta y con supervisor?', verModulo: 'Ver el módulo', volver: 'Volver a la página', otro: 'Otro regalo', usa: 'Cambia lo que está entre {llaves} por tus datos.', msgDiag: (t: number, a: string) => `Hola Byron, hice el diagnóstico de mi área comercial: ${t}/100. Lo más débil: ${a}. Quiero revisarlo contigo.`, msgWa: 'Hola Byron, bajé los mensajes de seguimiento. Quiero que en mi negocio salgan solos.' },
  en: { regalo: 'Gift', gratis: 'Get it free', valor: 'Reference value', trae: 'What you get', pide: 'I only ask for your name and WhatsApp: it arrives there and you can come back anytime.', si: 'Yes', medias: 'Partly', no: 'No', faltan: (n: number) => `${n} answers to go`, tuPuntaje: 'Your score', primero: 'What I would fix first', loResuelve: 'Fixed by', revisar: 'Review my result with Byron', copiar: 'Copy', copiado: 'Copied', imprimir: 'Print or save as PDF', solos: 'Want them sent automatically, on time and supervised?', verModulo: 'See the module', volver: 'Back to the page', otro: 'Another gift', usa: 'Replace what is in {braces} with your details.', msgDiag: (t: number, a: string) => `Hi Byron, I did the sales check-up: ${t}/100. Weakest: ${a}. I want to review it with you.`, msgWa: 'Hi Byron, I downloaded the follow-up messages. I want them sent automatically in my business.' },
}

export default function RegaloPagina({ k, id }: { k: KitPagina; id: string }) {
  const { d, idioma } = k
  const l = L[idioma], t = d.textos[idioma]
  const r = REGALOS.find((x) => x.id === id)!
  const catalogo = useMemo(() => [...d.sistemas, ...d.sueltos], [d.sistemas, d.sueltos])
  const valor = valorRegalo(r, catalogo)
  const nombreP = (codigo: string) => { const p = catalogo.find((x) => x.codigo === codigo); return p ? (idioma === 'es' ? p.nombre_es : p.nombre_en) : '' }
  const q = (() => { const p = new URLSearchParams(); if (k.vp) p.set('vp', k.vp); if (idioma === 'en') p.set('lang', 'en'); const s = p.toString(); return s ? `?${s}` : '' })()
  const inicio = `/${d.slug}${q}`
  const otro = REGALOS.find((x) => x.id !== id)
  const abierto = !!k.pase

  useEffect(() => { if (abierto) marcar('regalo', `${id} abierto`) }, [abierto, id])
  // El CRM pone overflow-x: hidden en html y body y eso apaga lo pegajoso (sticky) del resultado; «clip» corta igual sin romperlo.
  useEffect(() => {
    const antes = [document.documentElement.style.overflowX, document.body.style.overflowX]
    document.documentElement.style.overflowX = 'clip'; document.body.style.overflowX = 'clip'
    return () => { document.documentElement.style.overflowX = antes[0]; document.body.style.overflowX = antes[1] }
  }, [])

  return (
    <div className="relative min-h-[100svh] overflow-x-clip print:bg-white print:text-black" style={{ background: C.noche, color: C.hielo }}>
      <div aria-hidden className="pointer-events-none absolute inset-0 print:hidden" style={{ backgroundImage: 'linear-gradient(rgba(159,216,255,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(159,216,255,.05) 1px, transparent 1px)', backgroundSize: '56px 56px', maskImage: 'radial-gradient(120% 80% at 50% 20%, #000 30%, transparent 75%)' }} />
      <header className="relative z-10 mx-auto flex max-w-[1100px] items-center justify-between px-5 py-5 sm:px-10 print:hidden">
        <a href={inicio} className="inline-flex items-center gap-2 text-[13px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.suave }}><ArrowLeft size={15} /> {t.nombre}</a>
        <nav className="flex gap-4 text-[13px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO }}>
          {(['es', 'en'] as const).map((i) => <button key={i} onClick={() => k.cambiarIdioma(i)} style={{ color: idioma === i ? C.lima : C.suave }}>{i}</button>)}
        </nav>
      </header>

      <main className="relative z-10 mx-auto max-w-[1100px] px-5 pb-16 sm:px-10">
        <p className="inline-flex items-center gap-2 text-[13px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: C.lima }}><Gift size={15} /> {l.regalo}</p>
        <h1 className="mt-3 uppercase leading-[0.88]" style={{ fontFamily: ANTON, fontSize: 'clamp(48px, 7vw, 104px)' }}>{r.titulo[idioma]}</h1>
        <p className="mt-4 max-w-[720px] text-[21px] leading-[1.3] sm:text-[24px]" style={{ fontFamily: SERIF, color: 'rgba(232,243,255,.88)' }}>{r.bajada[idioma]}</p>

        {!abierto ? (
          <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_0.9fr] lg:items-start">
            <div>
              <p className="text-[13px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.brillo }}>{l.trae}</p>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {r.incluye[idioma].map((x, i) => <li key={x} className="flex gap-3 rounded-2xl border p-4 text-[16px]" style={{ borderColor: C.filete, background: 'rgba(232,243,255,.03)' }}><span style={{ fontFamily: MONO, color: C.lima }}>{String(i + 1).padStart(2, '0')}</span>{x}</li>)}
              </ul>
              <button onClick={() => k.abrirRegistro(`regalo-${id}`)} className="group mt-8 inline-flex min-h-[60px] items-center gap-3 rounded-full px-8 text-[17px] transition-transform hover:scale-[1.03]" style={{ background: C.lima, color: C.tinta, fontWeight: 600, boxShadow: '0 0 40px rgba(212,255,58,.35)' }}>
                {l.gratis} <span className="grid h-8 w-8 place-items-center rounded-full transition-transform group-hover:rotate-45" style={{ background: C.tinta, color: C.lima }}><ArrowUpRight size={16} /></span>
              </button>
              <p className="mt-3 max-w-md text-[14px]" style={{ color: C.suave }}>{l.pide}</p>
            </div>
            {valor && (
              <div className="rounded-[28px] border p-7 sm:p-9" style={{ borderColor: 'rgba(212,255,58,.35)', background: 'linear-gradient(160deg, rgba(232,243,255,.06), rgba(7,9,13,.9) 60%)' }}>
                <p className="text-[13px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.brillo }}>{l.valor}</p>
                <p className="mt-2 leading-none" style={{ fontFamily: ANTON, fontSize: 'clamp(64px, 8vw, 112px)' }}><span className="relative inline-block">{formatoUSD(valor.precio, idioma)}<span aria-hidden className="absolute left-[-4%] right-[-4%] top-1/2 h-[3px] -rotate-6" style={{ background: C.lima }} /></span></p>
                <p className="mt-3 text-[16px]" style={{ color: 'rgba(232,243,255,.8)' }}>{r.referencia[idioma](idioma === 'es' ? valor.producto.nombre_es : valor.producto.nombre_en)}.</p>
                <p className="mt-4 -rotate-2 text-[44px] leading-none" style={{ fontFamily: MANO, color: C.lima }}>{idioma === 'es' ? 'Hoy: gratis' : 'Today: free'}</p>
              </div>
            )}
          </div>
        ) : id === 'diagnostico' ? <Diagnostico k={k} l={l} nombreP={nombreP} q={q} /> : <Mensajes k={k} l={l} q={q} nombreP={nombreP} />}

        <div className="mt-14 flex flex-wrap gap-5 border-t pt-6 text-[13px] uppercase tracking-[0.14em] print:hidden" style={{ borderColor: C.filete, fontFamily: MONO }}>
          <a href={inicio} className="hover:underline">{l.volver}</a>
          {otro && <a href={`/${d.slug}/regalo-${otro.id}${q}`} className="hover:underline" style={{ color: C.lima }}>{l.otro}: {otro.titulo[idioma]} →</a>}
        </div>
      </main>
    </div>
  )
}

type Ctx = { k: KitPagina; l: (typeof L)['es']; nombreP: (c: string) => string; q: string }

function Diagnostico({ k, l, nombreP, q }: Ctx) {
  const { idioma, d } = k
  const [resp, setResp] = useState<(number | null)[]>(() => PREGUNTAS.map(() => null))
  const faltan = resp.filter((x) => x == null).length
  const res = faltan ? null : calificarDiagnostico(resp as number[])
  useEffect(() => { if (res) marcar('regalo', `diagnóstico ${res.total}/100 · débil: ${AREAS[res.debil.area].es}`) }, [res?.total]) // eslint-disable-line react-hooks/exhaustive-deps
  const producto = res ? AREAS[res.debil.area].producto : ''
  return (
    <div className="mt-10 grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
      <ol className="space-y-3">
        {PREGUNTAS.map((p, i) => (
          <li key={i} className="rounded-2xl border p-4" style={{ borderColor: resp[i] == null ? C.filete : 'rgba(212,255,58,.4)', background: 'rgba(232,243,255,.03)' }}>
            <p className="text-[12px] uppercase tracking-[0.14em]" style={{ fontFamily: MONO, color: C.brillo }}>{String(i + 1).padStart(2, '0')} · {AREAS[p.area][idioma]}</p>
            <p className="mt-1 text-[17px] leading-snug">{p[idioma]}</p>
            <div className="mt-3 flex gap-2">
              {([[2, l.si], [1, l.medias], [0, l.no]] as const).map(([v, txt]) => (
                <button key={v} onClick={() => setResp((r) => r.map((x, j) => (j === i ? v : x)))} className="min-h-[40px] rounded-full border px-4 text-[14px] transition-colors"
                  style={resp[i] === v ? { background: C.lima, color: C.tinta, borderColor: C.lima, fontWeight: 600 } : { borderColor: 'rgba(232,243,255,.25)' }}>{txt}</button>
              ))}
            </div>
          </li>
        ))}
      </ol>
      <div className="lg:self-stretch"><div className="lg:sticky lg:top-6">
        <div className="rounded-[28px] border p-7" style={{ borderColor: 'rgba(212,255,58,.35)', background: 'rgba(11,15,20,.9)' }}>
          {!res ? <p className="text-[18px]" style={{ fontFamily: SERIF }}>{l.faltan(faltan)}</p> : (
            <>
              <p className="text-[13px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.brillo }}>{l.tuPuntaje}</p>
              <p className="leading-none" style={{ fontFamily: ANTON, fontSize: 96, color: res.total >= 70 ? C.lima : C.hielo }}>{res.total}<span className="text-[32px]" style={{ color: C.suave }}>/100</span></p>
              <ul className="mt-4 space-y-2">
                {res.areas.map((a) => (
                  <li key={a.area} className="text-[14px]">
                    <div className="flex justify-between"><span>{AREAS[a.area][idioma]}</span><span className="tabular-nums">{a.puntaje}</span></div>
                    <div className="mt-1 h-[6px] rounded-full" style={{ background: 'rgba(232,243,255,.08)' }}><div className="h-full rounded-full" style={{ width: `${a.puntaje}%`, background: a.area === res.debil.area ? '#ff8a5c' : C.lima }} /></div>
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-[13px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.brillo }}>{l.primero}</p>
              <p className="mt-1 text-[28px] uppercase leading-none" style={{ fontFamily: ANTON }}>{AREAS[res.debil.area][idioma]}</p>
              {nombreP(producto) && <a href={`/${d.slug}/${rutaProducto(producto)}${q}`} className="mt-3 inline-flex items-center gap-2 text-[15px] underline" style={{ color: C.lima }}>{l.loResuelve}: {nombreP(producto)} <ArrowUpRight size={14} /></a>}
              {d.whatsapp && <a {...k.wa('regalo-diagnostico', l.msgDiag(res.total, AREAS[res.debil.area][idioma]))} className="mt-6 flex min-h-[56px] items-center justify-center gap-2 rounded-full text-[16px]" style={{ background: C.lima, color: C.tinta, fontWeight: 600 }}>{l.revisar} <ArrowUpRight size={16} /></a>}
            </>
          )}
        </div>
      </div></div>
    </div>
  )
}

function Mensajes({ k, l, q, nombreP }: Ctx) {
  const { idioma, d } = k
  const [copiado, setCopiado] = useState<number | null>(null)
  const copiar = async (i: number, txt: string) => { try { await navigator.clipboard.writeText(txt); setCopiado(i); marcar('regalo', `whatsapp copió ${i + 1}`); setTimeout(() => setCopiado(null), 1500) } catch { /* sin portapapeles */ } }
  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-[15px]" style={{ color: C.suave }}>{l.usa}</p>
        <button onClick={() => window.print()} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 text-[14px]" style={{ borderColor: 'rgba(232,243,255,.35)' }}><Printer size={15} /> {l.imprimir}</button>
      </div>
      <ol className="mt-5 grid gap-3 md:grid-cols-2">
        {MENSAJES.map((m, i) => (
          <li key={i} className="flex flex-col rounded-2xl border p-5 print:break-inside-avoid print:border-black" style={{ borderColor: C.filete, background: 'rgba(232,243,255,.03)' }}>
            <p className="text-[12px] uppercase tracking-[0.14em]" style={{ fontFamily: MONO, color: C.lima }}>{String(i + 1).padStart(2, '0')} · {m.etapa[idioma]} · <span style={{ color: C.brillo }}>{m.cuando[idioma]}</span></p>
            <p className="mt-2 flex-1 text-[16px] leading-relaxed">{m[idioma]}</p>
            <button onClick={() => copiar(i, m[idioma])} className="mt-3 inline-flex items-center gap-2 self-start rounded-full border px-4 py-1.5 text-[13px] print:hidden" style={{ borderColor: 'rgba(232,243,255,.25)', color: copiado === i ? C.lima : C.hielo }}>
              {copiado === i ? <><Check size={14} /> {l.copiado}</> : <><Copy size={14} /> {l.copiar}</>}
            </button>
          </li>
        ))}
      </ol>
      <div className="mt-8 flex flex-col gap-4 rounded-[28px] p-7 sm:flex-row sm:items-center sm:justify-between print:hidden" style={{ background: C.lima, color: C.tinta }}>
        <p className="max-w-xl text-[28px] uppercase leading-[0.95]" style={{ fontFamily: ANTON }}>{l.solos}</p>
        <div className="flex flex-wrap gap-3">
          {nombreP('SEGUIMIENTOS') && <a href={`/${d.slug}/seguimientos${q}`} className="inline-flex min-h-[52px] items-center gap-2 rounded-full border-2 px-5 text-[15px]" style={{ borderColor: C.tinta, fontWeight: 600 }}>{l.verModulo}</a>}
          {d.whatsapp && <a {...k.wa('regalo-whatsapp', l.msgWa)} className="inline-flex min-h-[52px] items-center gap-2 rounded-full px-5 text-[15px]" style={{ background: C.tinta, color: C.lima, fontWeight: 600 }}>WhatsApp <ArrowUpRight size={15} /></a>}
        </div>
      </div>
    </div>
  )
}
