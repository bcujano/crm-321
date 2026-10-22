'use client'

// Estudio de ebooks PRO · Regalos: recursos que viven en nuestro sistema y a los que solo se llega desde el PDF (botón o QR): packs de prompts, mini-agentes de IA, descargas, enlaces y guías.
// Cada lector que abre un regalo deja su nombre y WhatsApp y queda como lead de Academy. Así el PDF es la llave: para volver a usar el regalo hay que volver al libro.
import { useEffect, useState } from 'react'
import { acaFetch } from '@/lib/academy/cliente'
import { BookmarkPlus, Copy, ExternalLink, Gift, Library, Plus, Sparkles, Trash2 } from 'lucide-react'
import QRCode from 'qrcode'
import Ayuda from '@/components/Ayuda'
import type { Regalo, TipoRegalo } from '@/lib/ebook/estudio/tipos'
import { boton, botonSec, campo, tarjeta, usd, type Ctx } from './ctx'

const TIPOS: { id: TipoRegalo; nombre: string; ayuda: string; ejemplo: string }[] = [
  { id: 'prompts', nombre: 'Pack de prompts', ayuda: 'Prompts listos para copiar y abrir en ChatGPT o Claude, sacados de lo que enseña el libro.', ejemplo: '20 prompts para cotizar y planificar tu obra' },
  { id: 'agente', nombre: 'Agente de IA', ayuda: 'Un asistente que conversa con el lector sobre tu tema (con límites de uso). Es el «juguete» que da ganas de volver.', ejemplo: 'Asistente de presupuesto para tu casa contenedor' },
  { id: 'descarga', nombre: 'Descarga', ayuda: 'Un archivo: plantilla, hoja de cálculo, checklist en PDF…', ejemplo: 'Plantilla de presupuesto en Excel' },
  { id: 'enlace', nombre: 'Enlace', ayuda: 'Lleva a un video, una herramienta, una reserva de llamada o una landing.', ejemplo: 'Reserva tu llamada de 15 minutos' },
  { id: 'texto', nombre: 'Guía en texto', ayuda: 'Un texto corto exclusivo (bonus) que se lee en la página.', ejemplo: 'Los 7 errores que no cupieron en el libro' },
]
const nuevoId = () => `r-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`

export default function Regalos({ ctx }: { ctx: Ctx }) {
  const { libro, est } = ctx
  const regalos = libro.extras?.pro?.regalos || []
  const set = (rs: Regalo[]) => ctx.editar({ pro: { regalos: rs } })
  const cambiar = (id: string, c: Partial<Regalo>) => set(regalos.map((r) => (r.id === id ? { ...r, ...c } : r)))
  const base = 'https://academy.321archlab.com'
  const [bib, setBib] = useState<{ id: string; titulo: string; tipo: TipoRegalo; descripcion: string | null; contenido: Record<string, unknown> }[] | null>(null)
  const [elegido, setElegido] = useState('')
  const abrirBib = async () => { try { const d = await acaFetch<{ regalos: NonNullable<typeof bib> }>('/api/academy/regalos-biblioteca'); setBib(d.regalos) } catch (e) { ctx.fallar((e as Error).message) } }
  const desdeBib = () => {
    const b = (bib || []).find((x) => x.id === elegido); if (!b) return
    set([...regalos, { id: nuevoId(), tipo: b.tipo, titulo: b.titulo, descripcion: b.descripcion || '', capitulo: null, biblioteca_id: b.id, ...(b.contenido as Partial<Regalo>) }]); setElegido(''); ctx.avisar('Regalo agregado desde la biblioteca. Puedes ajustarlo aquí sin cambiar el original.')
  }
  const aBib = async (r: Regalo) => { try { await acaFetch('/api/academy/regalos-biblioteca', { body: { accion: 'desde_libro', libro_id: libro.id, regalo_id: r.id } }); ctx.avisar('Guardado en la biblioteca: ya puedes usarlo en otros libros.') } catch (e) { ctx.fallar((e as Error).message) } }
  const agregar = (tipo: TipoRegalo) => { const t = TIPOS.find((x) => x.id === tipo)!; set([...regalos, { id: nuevoId(), tipo, titulo: t.ejemplo, descripcion: '', capitulo: null, ...(tipo === 'prompts' ? { prompts: [] } : tipo === 'agente' ? { agente: { nombre: 'Asistente', instrucciones: '', saludo: '', sugerencias: [] } } : {}) }]) }
  return (
    <div className="grid gap-4">
      <div className={`${tarjeta} grid gap-2`}>
        <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold"><Gift size={15} />Regalos que solo se abren desde el libro <Ayuda termino="ebook_regalos" /></h3>
        <p className="text-xs text-text-muted">En el PDF aparecen con su botón y su código QR (después del capítulo que elijas y en la «Zona de regalos» del final). Al abrirlos, el lector deja su nombre y WhatsApp una vez: queda como lead de Academy con el origen del libro. Para volver a usar el regalo tiene que volver a abrir el PDF.</p>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {bib === null ? <button className={boton} onClick={abrirBib} disabled={regalos.length >= 12}><Library size={13} />Agregar desde la biblioteca</button> : (
            <><select className={`${campo} !w-auto`} value={elegido} onChange={(e) => setElegido(e.target.value)}><option value="">Elige un regalo de la biblioteca ({bib.length})…</option>{bib.map((b) => <option key={b.id} value={b.id}>{b.titulo}</option>)}</select>
              <button className={boton} disabled={!elegido} onClick={desdeBib}>Agregar</button></>
          )}
          <span className="text-[11px] text-text-muted">La biblioteca se arma en Ebooks → Regalos (mini-apps, agentes, prompts…).</span>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">{TIPOS.map((t) => <button key={t.id} className={botonSec} title={t.ayuda} onClick={() => agregar(t.id)} disabled={regalos.length >= 12}><Plus size={12} />{t.nombre}</button>)}</div>
        {regalos.length === 0 && <p className="text-xs text-text-muted">Todavía no hay regalos. Empieza con un pack de prompts o con un agente: son los que más hacen volver al lector.</p>}
      </div>
      {regalos.map((r) => <Editor key={r.id} r={r} ctx={ctx} base={base} aBib={() => aBib(r)} cambiar={(c) => cambiar(r.id, c)} quitar={() => { if (confirm(`¿Quitar el regalo «${r.titulo}»? El enlace del PDF dejará de funcionar.`)) set(regalos.filter((x) => x.id !== r.id)) }} />)}
      {regalos.length > 0 && <p className="text-[11px] text-text-muted">Los cambios se ven en el PDF al generarlo de nuevo (pestaña Publicar o «Ver las páginas»). Los enlaces y los QR ya impresos siguen funcionando mientras no quites el regalo. Costo de cada generación con IA: unos {usd(est.regalo.tipico_usd)}.</p>}
      <div><button className={boton} onClick={() => ctx.ir('calidad')}>Seguir a Calidad</button></div>
    </div>
  )
}

function Editor({ r, ctx, base, cambiar, quitar, aBib }: { r: Regalo; ctx: Ctx; base: string; cambiar: (c: Partial<Regalo>) => void; quitar: () => void; aBib: () => void }) {
  const { libro, est } = ctx
  const url = `${base}/regalo/${libro.id}/${r.id}`
  const [qr, setQr] = useState('')
  const [n, setN] = useState(10)
  const [idea, setIdea] = useState('')
  useEffect(() => { QRCode.toDataURL(url, { margin: 1, width: 160 }).then(setQr).catch(() => setQr('')) }, [url])
  const caps = libro.capitulos
  const generarPrompts = async () => {
    const r2 = await ctx.post({ accion: 'regalo_prompts', capitulo: r.capitulo, cantidad: n }, `Creando ${n} prompts`, est.regalo)
    const ps = r2 && (r2 as { prompts?: { titulo: string; prompt: string }[] }).prompts
    if (ps) { cambiar({ prompts: ps }); ctx.avisar(`Se crearon ${ps.length} prompts. Revísalos y ajusta lo que quieras.`) }
  }
  const redactarAgente = async () => {
    const r2 = await ctx.post({ accion: 'regalo_agente', idea: idea || r.descripcion || r.titulo }, 'Diseñando el agente', est.regalo)
    const a = r2 && (r2 as { agente?: NonNullable<Regalo['agente']> }).agente
    if (a) { cambiar({ agente: a }); ctx.avisar('Agente listo. Pruébalo abriendo el regalo.') }
  }
  const tipo = TIPOS.find((t) => t.id === r.tipo) || { id: 'html' as TipoRegalo, nombre: 'Mini-app interactiva', ayuda: '', ejemplo: '' }
  return (
    <div className={`${tarjeta} grid gap-3`}>
      <div className="flex flex-wrap items-center justify-between gap-2"><span className="rounded-full bg-surface-alt px-2.5 py-0.5 text-[11px] font-semibold">{tipo.nombre}</span><span className="flex items-center gap-3">{!r.biblioteca_id && <button className="inline-flex items-center gap-1 text-[11px] text-accent underline" onClick={aBib} title="Guardarlo en la biblioteca para reutilizarlo en otros libros"><BookmarkPlus size={12} />Guardar en la biblioteca</button>}{r.biblioteca_id && <span className="text-[11px] text-text-muted">De la biblioteca</span>}<button className="text-text-muted hover:text-red-600" onClick={quitar} title="Quitar regalo"><Trash2 size={14} /></button></span></div>
      <div className="grid gap-3 lg:grid-cols-[1fr_170px]">
        <div className="grid gap-2">
          <label className="grid gap-1 text-xs text-text-muted">Título (lo que ve el lector)<input className={campo} value={r.titulo} onChange={(e) => cambiar({ titulo: e.target.value })} maxLength={100} /></label>
          <label className="grid gap-1 text-xs text-text-muted">Descripción corta<textarea className={campo} rows={2} maxLength={400} value={r.descripcion} onChange={(e) => cambiar({ descripcion: e.target.value })} /></label>
          <label className="grid gap-1 text-xs text-text-muted">¿En qué capítulo aparece el aviso con su QR?<select className={campo} value={r.capitulo === null ? '' : String(r.capitulo)} onChange={(e) => cambiar({ capitulo: e.target.value === '' ? null : Number(e.target.value) })}><option value="">Solo en la zona de regalos (al final)</option>{caps.map((c, i) => <option key={i} value={i}>{String(i + 1).padStart(2, '0')} · {c.titulo.slice(0, 60)}</option>)}</select></label>
        </div>
        <div className="grid content-start justify-items-center gap-1.5 rounded-lg bg-surface-alt p-3">
          {qr ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={qr} alt="Código QR del regalo" className="h-28 w-28" /> : <div className="h-28 w-28" />}
          <div className="flex gap-3 text-[11px]"><a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-accent underline">Probar<ExternalLink size={10} /></a><button className="inline-flex items-center gap-0.5 text-accent underline" onClick={() => navigator.clipboard.writeText(url).then(() => ctx.avisar('Enlace copiado.'))}>Copiar<Copy size={10} /></button></div>
        </div>
      </div>

      {r.tipo === 'prompts' && (
        <div className="grid gap-2 rounded-lg border border-border p-3">
          <div className="flex flex-wrap items-end gap-2"><label className="grid gap-0.5 text-[11px] text-text-muted">Cantidad<input type="number" min={5} max={20} className={`${campo} !w-20`} value={n} onChange={(e) => setN(Number(e.target.value))} /></label>
            <button className={botonSec} disabled={!!ctx.ocupado} onClick={generarPrompts}><Sparkles size={13} />{(r.prompts || []).length ? 'Rehacer con IA' : 'Crear con IA'} ({usd(est.regalo.tipico_usd)})</button>
            <button className={botonSec} onClick={() => cambiar({ prompts: [...(r.prompts || []), { titulo: '', prompt: '' }] })}><Plus size={12} />Agregar a mano</button></div>
          {(r.prompts || []).map((p, i) => (
            <div key={i} className="grid gap-1.5 rounded-lg bg-surface p-2">
              <div className="flex gap-1.5"><input className={campo} placeholder="Título del prompt" value={p.titulo} onChange={(e) => cambiar({ prompts: (r.prompts || []).map((x, j) => (j === i ? { ...x, titulo: e.target.value } : x)) })} /><button className="text-text-muted hover:text-red-600" onClick={() => cambiar({ prompts: (r.prompts || []).filter((_, j) => j !== i) })}><Trash2 size={13} /></button></div>
              <textarea className={campo} rows={3} placeholder="El prompt (usa [CORCHETES] donde la persona pone sus datos)" value={p.prompt} onChange={(e) => cambiar({ prompts: (r.prompts || []).map((x, j) => (j === i ? { ...x, prompt: e.target.value } : x)) })} />
            </div>))}
        </div>
      )}

      {r.tipo === 'agente' && r.agente && (
        <div className="grid gap-2 rounded-lg border border-border p-3">
          <div className="flex flex-col gap-2 sm:flex-row"><input className={campo} placeholder="Idea del agente (opcional). Ej.: ayuda a presupuestar una casa contenedor paso a paso" value={idea} onChange={(e) => setIdea(e.target.value)} /><button className={`${botonSec} shrink-0`} disabled={!!ctx.ocupado} onClick={redactarAgente}><Sparkles size={13} />{r.agente.instrucciones ? 'Rehacer con IA' : 'Diseñar con IA'} ({usd(est.regalo.tipico_usd)})</button></div>
          <label className="grid gap-1 text-xs text-text-muted">Nombre del agente<input className={campo} value={r.agente.nombre} maxLength={60} onChange={(e) => cambiar({ agente: { ...r.agente!, nombre: e.target.value } })} /></label>
          <label className="grid gap-1 text-xs text-text-muted">Saludo (primer mensaje)<textarea className={campo} rows={2} maxLength={300} value={r.agente.saludo} onChange={(e) => cambiar({ agente: { ...r.agente!, saludo: e.target.value } })} /></label>
          <label className="grid gap-1 text-xs text-text-muted">Instrucciones del agente (solo las ves tú; el lector nunca las ve)<textarea className={campo} rows={8} maxLength={2500} value={r.agente.instrucciones} onChange={(e) => cambiar({ agente: { ...r.agente!, instrucciones: e.target.value } })} /></label>
          <label className="grid gap-1 text-xs text-text-muted">Preguntas de ejemplo (una por línea, máx. 4)<textarea className={campo} rows={3} value={r.agente.sugerencias.join('\n')} onChange={(e) => cambiar({ agente: { ...r.agente!, sugerencias: e.target.value.split('\n').slice(0, 4) } })} /></label>
          <p className="text-[11px] text-text-muted">Límites automáticos: 12 mensajes por conversación, 40 por día por persona, respuestas cortas y el tope mensual de IA. Cada respuesta cuesta centavos y queda registrada en «Uso de IA».</p>
        </div>
      )}

      {(r.tipo === 'descarga' || r.tipo === 'enlace') && <label className="grid gap-1 text-xs text-text-muted">{r.tipo === 'descarga' ? 'Enlace del archivo (https; puedes copiarlo de la biblioteca de medios)' : 'Enlace (https)'}<input className={campo} value={r.url || ''} onChange={(e) => cambiar({ url: e.target.value })} placeholder="https://" /></label>}
      {r.tipo === 'html' && <p className="rounded-lg bg-surface-alt px-3 py-2 text-xs text-text-muted">Mini-app interactiva de la biblioteca. Pruébala con «Probar». Para cambiarla, edítala en Ebooks → Regalos y vuelve a agregarla.</p>}
      {r.tipo === 'texto' && <label className="grid gap-1 text-xs text-text-muted">Texto del bonus (un párrafo por línea)<textarea className={campo} rows={8} maxLength={4000} value={r.texto || ''} onChange={(e) => cambiar({ texto: e.target.value })} /></label>}
    </div>
  )
}

