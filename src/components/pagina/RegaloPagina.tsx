'use client'

// Página de un regalo propio (crm.321archlab.com/<slug>/regalo-<id>), doc 35 §15. Antes de registrarse se ve qué trae y su valor
// de referencia (el precio del producto del catálogo del que sale); después del registro se abre la herramienta. Todo regalo
// termina en lo mismo: el sistema que resuelve lo que encontró y WhatsApp con el equipo. Con Byron se habla solo después de comprar.
import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowUpRight, Calculator, Check, ClipboardList, Copy, FileText, Gift, Home, Landmark, MessageCircle, Printer, Sparkles } from 'lucide-react'
import type { KitPagina } from './PaginaPublica'
import { formatoUSD } from '@/lib/pagina/precios'
import { rutaProducto } from '@/lib/pagina/producto'
import { AREAS, MENSAJES, PREGUNTAS, REGALOS, calificarDiagnostico, valorRegalo } from '@/lib/pagina/regalos-propios'
import { marcar } from '@/lib/pagina/rastreo'
import { PROMPTS, arriendo, credito, terreno } from '@/lib/pagina/kit'
import { GUIAS, guiaDe } from '@/lib/pagina/regalos-guias'
import { CINE } from './cine/colores'

// En la página de un regalo todo es regalo: el acento es la lava de los regalos, no el lima del resto de la página.
const C = { ...CINE, lima: '#ff5a1f' }

const ANTON = 'var(--font-anton), Impact, sans-serif'
const SERIF = 'var(--font-serif-cine), Georgia, serif'
const MANO = 'var(--font-mano), cursive'
const MONO = 'var(--font-mono-cine), ui-monospace, monospace'

const L = {
  es: { regalo: 'Regalo', gratis: 'Recíbelo gratis', valor: 'Valor de referencia', trae: 'Lo que recibes', pide: 'Solo te pido tu nombre y tu WhatsApp: ahí te llega y puedes volver cuando quieras.', si: 'Sí', medias: 'A medias', no: 'No', faltan: (n: number) => `Te faltan ${n} respuestas`, tuPuntaje: 'Tu puntaje', primero: 'Lo primero que arreglaría', loResuelve: 'Lo resuelve', revisar: 'Quiero resolverlo', copiar: 'Copiar', copiado: 'Copiado', imprimir: 'Imprimir o guardar en PDF', solos: '¿Quieres que salgan solos, a la hora exacta y con supervisor?', verModulo: 'Ver el módulo', volver: 'Volver a la página', otro: 'Otro regalo', usa: 'Cambia lo que está entre {llaves} por tus datos.', msgDiag: (t: number, a: string) => `Hola, hice el diagnóstico de mi área comercial: ${t}/100. Lo más débil: ${a}. Quiero ver cómo resolverlo.`, msgWa: 'Hola, bajé los mensajes de seguimiento. Quiero que en mi negocio salgan solos.' },
  en: { regalo: 'Gift', gratis: 'Get it free', valor: 'Reference value', trae: 'What you get', pide: 'I only ask for your name and WhatsApp: it arrives there and you can come back anytime.', si: 'Yes', medias: 'Partly', no: 'No', faltan: (n: number) => `${n} answers to go`, tuPuntaje: 'Your score', primero: 'What I would fix first', loResuelve: 'Fixed by', revisar: 'I want to fix it', copiar: 'Copy', copiado: 'Copied', imprimir: 'Print or save as PDF', solos: 'Want them sent automatically, on time and supervised?', verModulo: 'See the module', volver: 'Back to the page', otro: 'Another gift', usa: 'Replace what is in {braces} with your details.', msgDiag: (t: number, a: string) => `Hi, I did the sales check-up: ${t}/100. Weakest: ${a}. I want to see how to fix it.`, msgWa: 'Hi, I downloaded the follow-up messages. I want them sent automatically in my business.' },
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
              <button onClick={() => k.abrirRegistro(`regalo-${id}`)} className="group mt-8 inline-flex min-h-[60px] items-center gap-3 rounded-full px-8 text-[17px] transition-transform hover:scale-[1.03]" style={{ background: C.lima, color: C.tinta, fontWeight: 600, boxShadow: '0 0 40px rgba(255,90,31,.35)' }}>
                {l.gratis} <span className="grid h-8 w-8 place-items-center rounded-full transition-transform group-hover:rotate-45" style={{ background: C.tinta, color: C.lima }}><ArrowUpRight size={16} /></span>
              </button>
              <p className="mt-3 max-w-md text-[14px]" style={{ color: C.suave }}>{l.pide}</p>
            </div>
            {valor && (
              <div className="rounded-[28px] border p-7 sm:p-9" style={{ borderColor: 'rgba(255,90,31,.35)', background: 'linear-gradient(160deg, rgba(232,243,255,.06), rgba(7,9,13,.9) 60%)' }}>
                <p className="text-[13px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.brillo }}>{l.valor}</p>
                <p className="mt-2 leading-none" style={{ fontFamily: ANTON, fontSize: 'clamp(64px, 8vw, 112px)' }}><span className="relative inline-block">{formatoUSD(valor.precio, idioma)}<span aria-hidden className="absolute left-[-4%] right-[-4%] top-1/2 h-[3px] -rotate-6" style={{ background: C.lima }} /></span></p>
                <p className="mt-3 text-[16px]" style={{ color: 'rgba(232,243,255,.8)' }}>{r.referencia[idioma](idioma === 'es' ? valor.producto.nombre_es : valor.producto.nombre_en)}.</p>
                <p className="mt-4 -rotate-2 text-[44px] leading-none" style={{ fontFamily: MANO, color: C.lima }}>{idioma === 'es' ? 'Hoy: gratis' : 'Today: free'}</p>
              </div>
            )}
          </div>
        ) : id === 'kit' ? <Kit k={k} l={l} nombreP={nombreP} q={q} /> : id === 'diagnostico' ? <Diagnostico k={k} l={l} nombreP={nombreP} q={q} /> : id === 'whatsapp' ? <Mensajes k={k} l={l} q={q} nombreP={nombreP} /> : GUIAS[id] ? <Guia k={k} l={l} id={id} producto={valor?.producto.codigo || ''} nombreP={nombreP} q={q} /> : null}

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
          <li key={i} className="rounded-2xl border p-4" style={{ borderColor: resp[i] == null ? C.filete : 'rgba(255,90,31,.4)', background: 'rgba(232,243,255,.03)' }}>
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
        <div className="rounded-[28px] border p-7" style={{ borderColor: 'rgba(255,90,31,.35)', background: 'rgba(11,15,20,.9)' }}>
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

/* ── Guías del método (doc 35 §29): bloques para copiar línea por línea o para marcar, y para imprimir. ── */
function Guia({ k, l, id, producto, nombreP, q }: Ctx & { id: string; producto: string }) {
  const { idioma, d } = k
  const [copiado, setCopiado] = useState<string | null>(null)
  const [hecho, setHecho] = useState<Record<string, boolean>>({})
  const copiar = async (clave: string, txt: string) => { try { await navigator.clipboard.writeText(txt); setCopiado(clave); marcar('regalo', `${id} copió ${clave}`); setTimeout(() => setCopiado(null), 1500) } catch { /* sin portapapeles */ } }
  const bloques = guiaDe(id, idioma)
  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center justify-end gap-3 print:hidden">
        <button onClick={() => window.print()} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 text-[14px]" style={{ borderColor: 'rgba(232,243,255,.35)' }}><Printer size={15} /> {l.imprimir}</button>
      </div>
      {bloques.map((b, bi) => (
        <section key={b.titulo} className="mt-8">
          <h2 className="text-[28px] uppercase leading-[0.95] sm:text-[36px]" style={{ fontFamily: ANTON }}>{b.titulo}</h2>
          <ol className={`mt-4 grid gap-3 ${b.modo === 'copiar' ? 'md:grid-cols-2' : ''}`}>
            {b.items.map((x, i) => {
              const clave = `${bi}-${i}`
              return b.modo === 'copiar' ? (
                <li key={clave} className="flex flex-col rounded-2xl border p-5 print:break-inside-avoid print:border-black" style={{ borderColor: C.filete, background: 'rgba(232,243,255,.03)' }}>
                  <p className="text-[12px] uppercase tracking-[0.14em]" style={{ fontFamily: MONO, color: C.lima }}>{String(i + 1).padStart(2, '0')}</p>
                  <p className="mt-2 flex-1 text-[16px] leading-relaxed">{x}</p>
                  <button onClick={() => copiar(clave, x)} className="mt-3 inline-flex items-center gap-2 self-start rounded-full border px-4 py-1.5 text-[13px] print:hidden" style={{ borderColor: 'rgba(232,243,255,.25)', color: copiado === clave ? C.lima : C.hielo }}>
                    {copiado === clave ? <><Check size={14} /> {l.copiado}</> : <><Copy size={14} /> {l.copiar}</>}
                  </button>
                </li>
              ) : (
                <li key={clave}>
                  <button onClick={() => setHecho((h) => ({ ...h, [clave]: !h[clave] }))} className="flex w-full items-start gap-3 rounded-2xl border p-4 text-left text-[16px] leading-snug print:border-black" style={{ borderColor: hecho[clave] ? 'rgba(255,90,31,.6)' : C.filete, background: 'rgba(232,243,255,.03)' }}>
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded border" style={{ borderColor: hecho[clave] ? C.lima : 'rgba(232,243,255,.4)', background: hecho[clave] ? C.lima : 'transparent', color: C.tinta }}>{hecho[clave] && <Check size={13} />}</span>
                    <span style={{ opacity: hecho[clave] ? 0.6 : 1 }}>{x}</span>
                  </button>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
      <div className="mt-10 flex flex-col gap-4 rounded-[28px] p-7 sm:flex-row sm:items-center sm:justify-between print:hidden" style={{ background: C.lima, color: C.tinta }}>
        <p className="max-w-xl text-[28px] uppercase leading-[0.95]" style={{ fontFamily: ANTON }}>{idioma === 'es' ? 'Esto y más, hecho por mi equipo' : 'This and more, done by my team'}</p>
        <div className="flex flex-wrap gap-3">
          {producto && nombreP(producto) && <a href={`/${d.slug}/${rutaProducto(producto)}${q}`} className="inline-flex min-h-[52px] items-center gap-2 rounded-full border-2 px-5 text-[15px]" style={{ borderColor: C.tinta, fontWeight: 600 }}>{nombreP(producto)}</a>}
          {d.whatsapp && <a {...k.wa(`regalo-${id}`, idioma === 'es' ? 'Hola, usé tu regalo y quiero avanzar con mi proyecto.' : 'Hi, I used your gift and want to move forward with my project.')} className="inline-flex min-h-[52px] items-center gap-2 rounded-full px-5 text-[15px]" style={{ background: C.tinta, color: C.lima, fontWeight: 600 }}>WhatsApp <ArrowUpRight size={15} /></a>}
        </div>
      </div>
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

/* ── Kit de IA inmobiliaria: siete herramientas en una sola página. Las calculadoras solo usan lo que escribe la persona. ── */
const HERR = [
  { id: 'credito', icono: Landmark, es: 'Crédito hipotecario', en: 'Mortgage', des: { es: 'Tu cuota, los intereses y el ingreso que te piden', en: 'Your payment, interest and the income banks ask for' } },
  { id: 'arriendo', icono: Home, es: 'Rentabilidad de arriendo', en: 'Rental yield', des: { es: 'Cuánto te deja de verdad comprar para arrendar', en: 'What buying to rent really returns' } },
  { id: 'terreno', icono: Calculator, es: 'Cuánto pagar por un predio', en: 'How much to pay for land', des: { es: 'El máximo que aguanta tu proyecto', en: 'The most your project can pay' } },
  { id: 'prompts', icono: Sparkles, es: '15 prompts de IA', en: '15 AI prompts', des: { es: 'Para ChatGPT, Claude o Gemini, listos para copiar', en: 'For ChatGPT, Claude or Gemini, ready to copy' } },
  { id: 'mensajes', icono: MessageCircle, es: '12 mensajes de WhatsApp', en: '12 WhatsApp messages', des: { es: 'Para cada momento de la venta', en: 'For every moment of the sale' } },
  { id: 'diagnostico', icono: ClipboardList, es: 'Diagnóstico comercial', en: 'Sales check-up', des: { es: 'Tu puntaje y qué arreglar primero', en: 'Your score and what to fix first' } },
  { id: 'informe', icono: FileText, es: 'Informe de tu predio', en: 'Your property report', des: { es: 'Normativa, catastro, propietario y riesgos (uno por persona)', en: 'Zoning, cadastre, owner and risks (one per person)' } },
] as const

function Campo({ etiqueta, valor, poner, sufijo, ejemplo }: { etiqueta: string; valor: string; poner: (v: string) => void; sufijo?: string; ejemplo?: string }) {
  return (
    <label className="block">
      <span className="text-[13px]" style={{ color: C.suave }}>{etiqueta}</span>
      <span className="mt-1 flex items-center rounded-xl border px-3" style={{ borderColor: 'rgba(232,243,255,.2)', background: 'rgba(232,243,255,.04)' }}>
        <input inputMode="decimal" value={valor} onChange={(e) => poner(e.target.value.replace(/[^\d.,]/g, ''))} placeholder={ejemplo} className="min-h-[46px] w-full bg-transparent text-[17px] outline-none" style={{ color: C.hielo }} />
        {sufijo && <span className="pl-2 text-[13px]" style={{ color: C.suave }}>{sufijo}</span>}
      </span>
    </label>
  )
}
const num = (v: string) => Number(v.replace(/\./g, '').replace(',', '.')) || 0
const pct = (v: string) => Number(v.replace(',', '.')) || 0

function Dato({ t, v, grande = false }: { t: string; v: string; grande?: boolean }) {
  return (
    <div className="border-t py-3" style={{ borderColor: C.filete }}>
      <p className="text-[13px]" style={{ color: C.suave }}>{t}</p>
      <p className={grande ? 'text-[44px] leading-none' : 'text-[24px] leading-tight'} style={{ fontFamily: ANTON, color: grande ? C.lima : C.hielo }}>{v}</p>
    </div>
  )
}

function Kit({ k, l, nombreP, q }: Ctx) {
  const { idioma } = k
  const es = idioma === 'es'
  const [h, setH] = useState<(typeof HERR)[number]['id']>('credito')
  const usd = (n: number) => formatoUSD(n, idioma)
  // Crédito
  const [cm, setCm] = useState(''), [ct, setCt] = useState(''), [ca, setCa] = useState('')
  const rc = credito(num(cm), pct(ct), num(ca))
  // Arriendo
  const [ap, setAp] = useState(''), [aa, setAa] = useState(''), [ag, setAg] = useState(''), [av, setAv] = useState('')
  const ra = arriendo(num(ap), num(aa), num(ag), num(av))
  // Terreno
  const [tv, setTv] = useState(''), [tp, setTp] = useState(''), [tc, setTc] = useState(''), [tcc, setTcc] = useState(''), [to, setTo] = useState(''), [tg, setTg] = useState('')
  const rt = terreno(num(tv), num(tp), num(tc), num(tcc), pct(to), pct(tg))
  const [copiado, setCopiado] = useState<number | null>(null)
  const elegir = (id: (typeof HERR)[number]['id']) => { setH(id); marcar('regalo', `kit ${id}`); if (id === 'informe') k.bienvenida.abrir() }
  const grupos = [...new Set(PROMPTS.map((p) => p.grupo))]

  return (
    <div className="mt-10">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {HERR.map((x) => {
          const I = x.icono
          return (
            <button key={x.id} onClick={() => elegir(x.id)} className="flex flex-col items-start gap-2 rounded-2xl border p-3 text-left transition-colors"
              style={h === x.id ? { borderColor: C.lima, background: 'rgba(255,90,31,.12)' } : { borderColor: C.filete, background: 'rgba(232,243,255,.03)' }}>
              <I size={20} style={{ color: C.lima }} />
              <span className="text-[14px] leading-tight" style={{ fontWeight: 600 }}>{x[idioma]}</span>
            </button>
          )
        })}
      </div>

      <div className="mt-6 rounded-[28px] border p-6 sm:p-8" style={{ borderColor: 'rgba(255,90,31,.3)', background: 'rgba(11,15,20,.9)' }}>
        <p className="text-[28px] uppercase leading-none sm:text-[36px]" style={{ fontFamily: ANTON }}>{HERR.find((x) => x.id === h)![idioma]}</p>
        <p className="mt-2 text-[15px]" style={{ color: C.suave }}>{HERR.find((x) => x.id === h)!.des[idioma]}</p>

        {h === 'credito' && (
          <div className="mt-6 grid gap-8 md:grid-cols-2">
            <div className="space-y-4">
              <Campo etiqueta={es ? 'Monto del crédito' : 'Loan amount'} valor={cm} poner={setCm} sufijo="USD" ejemplo="100000" />
              <Campo etiqueta={es ? 'Tasa de interés anual (la de tu banco)' : 'Annual interest rate (your bank’s)'} valor={ct} poner={setCt} sufijo="%" ejemplo="9,5" />
              <Campo etiqueta={es ? 'Plazo' : 'Term'} valor={ca} poner={setCa} sufijo={es ? 'años' : 'years'} ejemplo="20" />
            </div>
            <div>{rc ? <>
              <Dato t={es ? 'Tu cuota mensual' : 'Monthly payment'} v={usd(rc.cuota)} grande />
              <Dato t={es ? `Pagas en total (${rc.meses} cuotas)` : `Total paid (${rc.meses} payments)`} v={usd(rc.total)} />
              <Dato t={es ? 'De eso, intereses' : 'Of which interest'} v={usd(rc.intereses)} />
              <Dato t={es ? 'Ingreso familiar para que la cuota no pase del 30 %' : 'Household income so the payment stays under 30%'} v={usd(rc.ingresoMinimo)} />
            </> : <p style={{ color: C.suave }}>{es ? 'Escribe el monto, la tasa y el plazo.' : 'Enter amount, rate and term.'}</p>}</div>
          </div>
        )}

        {h === 'arriendo' && (
          <div className="mt-6 grid gap-8 md:grid-cols-2">
            <div className="space-y-4">
              <Campo etiqueta={es ? 'Precio del inmueble' : 'Property price'} valor={ap} poner={setAp} sufijo="USD" ejemplo="120000" />
              <Campo etiqueta={es ? 'Arriendo mensual' : 'Monthly rent'} valor={aa} poner={setAa} sufijo="USD" ejemplo="650" />
              <Campo etiqueta={es ? 'Gastos al año (alícuota, predial, mantenimiento, seguro)' : 'Yearly costs (HOA, tax, upkeep, insurance)'} valor={ag} poner={setAg} sufijo="USD" ejemplo="1200" />
              <Campo etiqueta={es ? 'Meses sin arrendatario al año' : 'Vacant months per year'} valor={av} poner={setAv} sufijo={es ? 'meses' : 'months'} ejemplo="1" />
            </div>
            <div>{ra ? <>
              <Dato t={es ? 'Rentabilidad neta al año' : 'Net yearly yield'} v={`${ra.netaPct.toLocaleString(es ? 'es-EC' : 'en-US')} %`} grande />
              <Dato t={es ? 'Rentabilidad bruta (sin gastos ni meses vacíos)' : 'Gross yield (no costs or vacancy)'} v={`${ra.brutaPct.toLocaleString(es ? 'es-EC' : 'en-US')} %`} />
              <Dato t={es ? 'Te queda al año' : 'You keep per year'} v={usd(ra.netoAnio)} />
              <Dato t={es ? 'Años para recuperar lo invertido' : 'Years to earn it back'} v={ra.aniosRecuperar ? ra.aniosRecuperar.toLocaleString(es ? 'es-EC' : 'en-US') : '—'} />
            </> : <p style={{ color: C.suave }}>{es ? 'Escribe el precio y el arriendo.' : 'Enter price and rent.'}</p>}</div>
          </div>
        )}

        {h === 'terreno' && (
          <div className="mt-6 grid gap-8 md:grid-cols-2">
            <div className="space-y-4">
              <Campo etiqueta={es ? 'Metros que vas a vender' : 'Sellable m²'} valor={tv} poner={setTv} sufijo="m²" ejemplo="1000" />
              <Campo etiqueta={es ? 'Precio de venta por m²' : 'Sale price per m²'} valor={tp} poner={setTp} sufijo="USD" ejemplo="1500" />
              <Campo etiqueta={es ? 'Metros que vas a construir (con circulaciones y parqueaderos)' : 'Built m² (with circulation and parking)'} valor={tc} poner={setTc} sufijo="m²" ejemplo="1300" />
              <Campo etiqueta={es ? 'Costo de construcción por m²' : 'Construction cost per m²'} valor={tcc} poner={setTcc} sufijo="USD" ejemplo="600" />
              <Campo etiqueta={es ? 'Diseño, permisos y gastos de venta (% de la obra)' : 'Design, permits and sales costs (% of build)'} valor={to} poner={setTo} sufijo="%" ejemplo="15" />
              <Campo etiqueta={es ? 'Ganancia que buscas (% de las ventas)' : 'Target profit (% of sales)'} valor={tg} poner={setTg} sufijo="%" ejemplo="20" />
            </div>
            <div>{rt ? <>
              <Dato t={es ? 'Lo máximo que puedes pagar por el predio' : 'The most you can pay for the land'} v={rt.sale ? usd(rt.maximo) : (es ? 'No sale' : 'Does not work')} grande />
              <Dato t={es ? 'Ventas' : 'Sales'} v={usd(rt.ventas)} />
              <Dato t={es ? 'Obra' : 'Construction'} v={usd(rt.obra)} />
              <Dato t={es ? 'Diseño, permisos y venta' : 'Design, permits and sales'} v={usd(rt.otros)} />
              <Dato t={es ? 'Tu ganancia' : 'Your profit'} v={usd(rt.ganancia)} />
              {nombreP('FACTIBILIDAD') && <a href={`/${k.d.slug}/factibilidad${q}`} className="mt-4 inline-flex items-center gap-2 text-[15px] underline" style={{ color: C.lima }}>{es ? 'Haz el estudio completo con el predio real' : 'Run the full study with the real lot'}: {nombreP('FACTIBILIDAD')} <ArrowUpRight size={14} /></a>}
            </> : <p style={{ color: C.suave }}>{es ? 'Escribe los metros, el precio de venta y el costo de construir.' : 'Enter areas, sale price and build cost.'}</p>}</div>
          </div>
        )}

        {h === 'prompts' && (
          <div className="mt-6 space-y-6">
            <p className="text-[14px]" style={{ color: C.suave }}>{es ? 'Cambia lo que está entre {llaves} y pégalo en ChatGPT, Claude o Gemini.' : 'Replace what is in {braces} and paste it into ChatGPT, Claude or Gemini.'}</p>
            {grupos.map((g) => (
              <div key={g}>
                <p className="text-[13px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.lima }}>{g}</p>
                <div className="mt-2 grid gap-3 md:grid-cols-2">
                  {PROMPTS.map((p, i) => p.grupo !== g ? null : (
                    <div key={i} className="flex flex-col rounded-2xl border p-4" style={{ borderColor: C.filete, background: 'rgba(232,243,255,.03)' }}>
                      <p className="text-[16px]" style={{ fontWeight: 600 }}>{p.titulo}</p>
                      <p className="mt-1 flex-1 text-[14px] leading-relaxed" style={{ color: 'rgba(232,243,255,.8)' }}>{p.prompt}</p>
                      <button onClick={async () => { try { await navigator.clipboard.writeText(p.prompt); setCopiado(i); marcar('regalo', `kit prompt ${i + 1}`); setTimeout(() => setCopiado(null), 1500) } catch { /* sin portapapeles */ } }}
                        className="mt-3 inline-flex items-center gap-2 self-start rounded-full border px-4 py-1.5 text-[13px]" style={{ borderColor: 'rgba(232,243,255,.25)', color: copiado === i ? C.lima : C.hielo }}>
                        {copiado === i ? <><Check size={14} /> {l.copiado}</> : <><Copy size={14} /> {l.copiar}</>}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {h === 'mensajes' && <Mensajes k={k} l={l} q={q} nombreP={nombreP} />}
        {h === 'diagnostico' && <Diagnostico k={k} l={l} nombreP={nombreP} q={q} />}
        {h === 'informe' && (
          <div className="mt-6">
            <p className="max-w-2xl text-[17px]" style={{ color: 'rgba(232,243,255,.85)' }}>{es ? 'El informe completo de tu predio: normativa, catastro, propietario, valor del suelo y riesgos del Municipio de Quito, en PDF. Uno por persona.' : 'The full report of your property: zoning, cadastre, owner, land value and Quito municipal risks, as a PDF. One per person.'}</p>
            <button onClick={k.bienvenida.abrir} className="mt-5 inline-flex min-h-[54px] items-center gap-2 rounded-full px-6 text-[16px]" style={{ background: C.lima, color: C.tinta, fontWeight: 600 }}>{es ? 'Pedir mi informe' : 'Get my report'} <ArrowUpRight size={16} /></button>
          </div>
        )}
      </div>
    </div>
  )
}

