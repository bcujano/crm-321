'use client'

// Estudio de ebooks PRO · Escribir: esquema de capítulos a la izquierda, el capítulo abierto a la derecha. Se edita cada bloque (texto, listas, cifras, gráficos, tablas, casos…),
// se reordena, se rehace con una instrucción, se ilustra con IA o con tu propia imagen, y se escriben la bienvenida, el cierre y el glosario. Todo se guarda solo.
import { useRef, useState } from 'react'
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Sparkles, Trash2, Upload } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { dinero } from '@/lib/academy/precios'
import { NIVELES_LIBRO, type Bloque, type CapituloLibro } from '@/lib/ebook/estudio/tipos'
import { numerosDe } from '@/lib/ebook/estudio/calidad'
import { analizarCapitulo, parrafosAReescribir, PREGUNTAS_MATERIAL } from '@/lib/ebook/estudio/humanidad'
import Dictar from './Dictar'
import { boton, botonSec, campo, costoHumanizar, miles, usd, type Ctx, type Seccion } from './ctx'

const ETIQUETA: Record<Bloque['t'], string> = {
  p: 'Párrafo', h: 'Subtítulo', lista: 'Lista', destacado: 'Recuadro', cita: 'Cita', cifras: 'Cifras', grafico: 'Gráfico', tabla: 'Tabla', caso: 'Caso', pasos: 'Pasos', ejercicio: 'Ejercicio', checklist: 'Lista de verificación', imagen: 'Imagen', boton: 'Botón con enlace',
}
const NUEVO: Record<Bloque['t'], () => Bloque> = {
  p: () => ({ t: 'p', texto: '' }), h: () => ({ t: 'h', texto: '' }), lista: () => ({ t: 'lista', items: [''], numerada: false }), pasos: () => ({ t: 'pasos', items: ['', ''] }),
  destacado: () => ({ t: 'destacado', tipo: 'idea', texto: '' }), cita: () => ({ t: 'cita', texto: '' }), cifras: () => ({ t: 'cifras', items: [{ valor: '', etiqueta: '' }] }),
  grafico: () => ({ t: 'grafico', tipo: 'barras', titulo: '', datos: [{ etiqueta: '', valor: 0 }, { etiqueta: '', valor: 0 }], fuente: '', origen: 'propio' }),
  tabla: () => ({ t: 'tabla', columnas: ['', ''], filas: [['', '']] }), caso: () => ({ t: 'caso', tipo: 'ilustrativo', titulo: '', contexto: '', accion: '', resultado: '', aprendizaje: '' }),
  ejercicio: () => ({ t: 'ejercicio', consigna: '', lineas: 4 }), checklist: () => ({ t: 'checklist', items: [''] }), imagen: () => ({ t: 'imagen', url: '', pie: '' }), boton: () => ({ t: 'boton', texto: 'Abrir', url: 'https://' }),
}

const filas = (n: number, ancho = 95, tope = 10) => Math.min(tope, Math.max(2, Math.ceil(n / ancho) + 1))
function Lineas({ items, onChange, ph }: { items: string[]; onChange: (x: string[]) => void; ph?: string }) {
  return <textarea className={campo} rows={Math.min(10, Math.max(2, items.length + 1))} placeholder={ph || 'Uno por línea'} value={items.join('\n')} onChange={(e) => onChange(e.target.value.split('\n'))} onBlur={() => onChange(items.map((x) => x.trim()).filter(Boolean))} />
}

function EditorBloque({ b, set, ctx }: { b: Bloque; set: (x: Bloque) => void; ctx: Ctx }) {
  const mini = 'rounded border border-border bg-white px-2 py-1 text-xs'
  switch (b.t) {
    case 'p': return <textarea className={campo} rows={filas(b.texto.length)} value={b.texto} onChange={(e) => set({ ...b, texto: e.target.value })} />
    case 'h': return <input className={`${campo} font-semibold`} value={b.texto} onChange={(e) => set({ ...b, texto: e.target.value })} />
    case 'lista': return <div className="grid gap-1.5"><Lineas items={b.items} onChange={(items) => set({ ...b, items })} /><label className="flex items-center gap-1.5 text-xs text-text-muted"><input type="checkbox" checked={!!b.numerada} onChange={(e) => set({ ...b, numerada: e.target.checked })} />Numerada</label></div>
    case 'checklist': return <Lineas items={b.items} onChange={(items) => set({ ...b, items })} ph="Un punto por línea" />
    case 'pasos': return <div className="grid gap-1.5"><input className={campo} placeholder="Título (opcional)" value={b.titulo || ''} onChange={(e) => set({ ...b, titulo: e.target.value })} /><Lineas items={b.items} onChange={(items) => set({ ...b, items })} ph="Un paso por línea (empieza con un verbo)" /></div>
    case 'destacado': return (
      <div className="grid gap-1.5"><div className="flex gap-2"><select className={`${mini} shrink-0`} value={b.tipo} onChange={(e) => set({ ...b, tipo: e.target.value as 'idea' })}><option value="idea">Idea</option><option value="cuidado">Cuidado</option><option value="dato">Dato</option></select><input className={campo} placeholder="Título (opcional)" value={b.titulo || ''} onChange={(e) => set({ ...b, titulo: e.target.value })} /></div>
        <textarea className={campo} rows={filas(b.texto.length, 90, 6)} value={b.texto} onChange={(e) => set({ ...b, texto: e.target.value })} /></div>)
    case 'cita': return <div className="grid gap-1.5"><textarea className={campo} rows={3} value={b.texto} onChange={(e) => set({ ...b, texto: e.target.value })} /><input className={campo} placeholder="Quién lo dijo (solo citas reales que tú aportas)" value={b.autor || ''} onChange={(e) => set({ ...b, autor: e.target.value })} /></div>
    case 'cifras': return (
      <div className="grid gap-1.5">{b.items.map((c, i) => (
        <div key={i} className="grid grid-cols-[110px_1fr_1fr_auto] gap-1.5"><input className={campo} placeholder="37 %" value={c.valor} onChange={(e) => set({ ...b, items: b.items.map((x, j) => (j === i ? { ...x, valor: e.target.value } : x)) })} /><input className={campo} placeholder="Qué mide" value={c.etiqueta} onChange={(e) => set({ ...b, items: b.items.map((x, j) => (j === i ? { ...x, etiqueta: e.target.value } : x)) })} /><input className={campo} placeholder="Fuente" value={c.fuente || ''} onChange={(e) => set({ ...b, items: b.items.map((x, j) => (j === i ? { ...x, fuente: e.target.value } : x)) })} /><button type="button" className="text-text-muted hover:text-red-600" onClick={() => set({ ...b, items: b.items.filter((_, j) => j !== i) })}><Trash2 size={12} /></button></div>))}
        {b.items.length < 4 && <button type="button" className="text-left text-xs text-accent" onClick={() => set({ ...b, items: [...b.items, { valor: '', etiqueta: '' }] })}>+ Agregar cifra</button>}
        <p className="text-[11px] text-text-muted">Escribe solo cifras que conoces o que están en Investigación, con su fuente.</p></div>)
    case 'grafico': return (
      <div className="grid gap-1.5"><div className="grid gap-1.5 sm:grid-cols-[1fr_120px_90px]"><input className={campo} placeholder="Título del gráfico" value={b.titulo} onChange={(e) => set({ ...b, titulo: e.target.value })} /><select className={campo} value={b.tipo} onChange={(e) => set({ ...b, tipo: e.target.value as 'barras' })}><option value="barras">Barras</option><option value="lineas">Líneas</option><option value="dona">Dona</option></select><input className={campo} placeholder="Unidad (%)" value={b.unidad || ''} onChange={(e) => set({ ...b, unidad: e.target.value })} /></div>
        {b.datos.map((d, i) => <div key={i} className="grid grid-cols-[1fr_110px_auto] gap-1.5"><input className={campo} placeholder="Etiqueta" value={d.etiqueta} onChange={(e) => set({ ...b, datos: b.datos.map((x, j) => (j === i ? { ...x, etiqueta: e.target.value } : x)) })} /><input className={campo} inputMode="decimal" placeholder="Valor" value={d.valor || ''} onChange={(e) => set({ ...b, datos: b.datos.map((x, j) => (j === i ? { ...x, valor: Number(e.target.value.replace(',', '.')) || 0 } : x)) })} /><button type="button" className="text-text-muted hover:text-red-600" onClick={() => set({ ...b, datos: b.datos.filter((_, j) => j !== i) })}><Trash2 size={12} /></button></div>)}
        {b.datos.length < 8 && <button type="button" className="text-left text-xs text-accent" onClick={() => set({ ...b, datos: [...b.datos, { etiqueta: '', valor: 0 }] })}>+ Agregar punto</button>}
        <div className="grid gap-1.5 sm:grid-cols-[1fr_150px]"><input className={campo} placeholder="Fuente (obligatoria)" value={b.fuente} onChange={(e) => set({ ...b, fuente: e.target.value })} /><select className={campo} value={b.origen} onChange={(e) => set({ ...b, origen: e.target.value as 'propio' })}><option value="propio">Dato mío</option><option value="investigado">Investigado</option><option value="calculado">Calculado</option></select></div></div>)
    case 'tabla': return (
      <div className="grid gap-1.5"><input className={campo} placeholder="Título (opcional)" value={b.titulo || ''} onChange={(e) => set({ ...b, titulo: e.target.value })} />
        <input className={campo} placeholder="Columnas separadas por |" value={b.columnas.join(' | ')} onChange={(e) => { const columnas = e.target.value.split('|').map((x) => x.trim()); set({ ...b, columnas, filas: b.filas.map((f) => columnas.map((_, k) => f[k] || '')) }) }} />
        <textarea className={campo} rows={Math.min(10, b.filas.length + 2)} placeholder="Una fila por línea, celdas separadas por |" value={b.filas.map((f) => f.join(' | ')).join('\n')} onChange={(e) => set({ ...b, filas: e.target.value.split('\n').map((l) => { const c = l.split('|').map((x) => x.trim()); return b.columnas.map((_, k) => c[k] || '') }) })} />
        <input className={campo} placeholder="Fuente (opcional)" value={b.fuente || ''} onChange={(e) => set({ ...b, fuente: e.target.value })} /></div>)
    case 'caso': {
      const t = (k: 'contexto' | 'accion' | 'resultado' | 'aprendizaje', ph: string) => <textarea className={campo} rows={2} placeholder={ph} value={b[k]} onChange={(e) => set({ ...b, [k]: e.target.value })} />
      return (
        <div className="grid gap-1.5"><div className="flex gap-2"><select className={`${mini} shrink-0`} value={b.tipo} onChange={(e) => set({ ...b, tipo: e.target.value as 'real' })}><option value="ilustrativo">Ilustrativo</option><option value="real">Real (tuyo)</option></select><input className={campo} placeholder="Título del caso" value={b.titulo} onChange={(e) => set({ ...b, titulo: e.target.value })} /></div>
          {t('contexto', 'Contexto: quién y qué situación')}{t('accion', 'Qué se hizo')}{t('resultado', 'Resultado')}{t('aprendizaje', 'Aprendizaje')}
          {b.tipo === 'real' && <p className="text-[11px] text-amber-700">«Real» solo si ocurrió de verdad y lo puedes demostrar. Si no, déjalo «ilustrativo»: se rotula así en la página.</p>}</div>)
    }
    case 'ejercicio': return <div className="grid gap-1.5 sm:grid-cols-[1fr_110px]"><textarea className={campo} rows={3} value={b.consigna} onChange={(e) => set({ ...b, consigna: e.target.value })} /><label className="grid gap-0.5 text-[11px] text-text-muted">Renglones<input className={campo} type="number" min={2} max={10} value={b.lineas} onChange={(e) => set({ ...b, lineas: Math.min(10, Math.max(2, Number(e.target.value) || 4)) })} /></label></div>
    case 'imagen': return <EditorImagen b={b} set={set} ctx={ctx} />
    case 'boton': return <div className="grid gap-1.5 sm:grid-cols-2"><input className={campo} placeholder="Texto del botón (ej. Reserva tu llamada)" value={b.texto} maxLength={40} onChange={(e) => set({ ...b, texto: e.target.value })} /><input className={campo} placeholder="Enlace https://…" value={b.url} onChange={(e) => set({ ...b, url: e.target.value })} /><p className="text-[11px] text-text-muted sm:col-span-2">En el PDF es un botón clicable. Funciona en lectores de PDF (celular, computador, Kindle no).</p></div>
  }
}

/** Imagen dentro del texto: enlace, subida propia o creada con IA (calidad baja, centavos). */
function EditorImagen({ b, set, ctx }: { b: Extract<Bloque, { t: 'imagen' }>; set: (x: Bloque) => void; ctx: Ctx }) {
  const archivo = useRef<HTMLInputElement>(null)
  const [desc, setDesc] = useState('')
  const subir = async (f: File | undefined) => {
    if (!f) return
    if (f.size > 8 * 1024 * 1024) { ctx.fallar('La imagen pesa más de 8 MB.'); return }
    try { const base64 = await leerImagen(f); const r = await ctx.post({ accion: 'subir_imagen_bloque', base64 }, 'Subiendo la imagen'); const u = r && (r as { url?: string }).url; if (u) set({ ...b, url: u }) } catch (e) { ctx.fallar((e as Error).message) }
  }
  const crear = async () => {
    const c = { tipico_usd: ctx.est.imagen_baja_usd, maximo_usd: ctx.est.imagen_baja_usd, detalle: 'imagen' }
    const r = await ctx.post({ accion: 'ilustrar_bloque', descripcion: desc }, 'Creando la imagen', c)
    const u = r && (r as { url?: string }).url
    if (u) { set({ ...b, url: u }); setDesc('') }
  }
  return (
    <div className="grid gap-1.5">
      {b.url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={b.url} alt="" className="max-h-44 rounded-lg border border-border object-contain" />}
      <div className="flex flex-wrap gap-2"><button type="button" className={botonSec} disabled={!!ctx.ocupado} onClick={() => archivo.current?.click()}><Upload size={13} />Subir mi imagen</button><input ref={archivo} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => { subir(e.target.files?.[0]); e.target.value = '' }} /></div>
      <div className="flex flex-col gap-2 sm:flex-row"><input className={campo} placeholder="…o descríbela y la crea la IA (ej. una casa de contenedores al atardecer, vista lateral)" value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={400} /><button type="button" className={`${botonSec} shrink-0`} disabled={!!ctx.ocupado || desc.trim().length < 8} onClick={crear}><Sparkles size={13} />Crear con IA ({usd(ctx.est.imagen_baja_usd)})</button></div>
      <input className={campo} placeholder="Pie de foto (opcional)" value={b.pie || ''} onChange={(e) => set({ ...b, pie: e.target.value })} />
      <input className={campo} placeholder="O pega un enlace https de la imagen" value={b.url} onChange={(e) => set({ ...b, url: e.target.value })} />
    </div>
  )
}

function leerImagen(archivo: File): Promise<string> {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(new Error('No se pudo leer la imagen')); r.readAsDataURL(archivo) })
}

export default function Escribir({ ctx }: { ctx: Ctx }) {
  const { libro, est } = ctx
  const caps = libro.capitulos, esq = libro.esquema!, nivel = NIVELES_LIBRO[libro.brief.nivel], n = numerosDe(libro)
  const [sel, setSel] = useState<Seccion>(ctx.seccionInicial ?? 0)
  const [instr, setInstr] = useState('')
  const [partir, setPartir] = useState(true)
  const [lote, setLote] = useState(false)
  const archivo = useRef<HTMLInputElement>(null)
  const pendientes = caps.map((c, i) => (c.redactado ? -1 : i)).filter((i) => i >= 0)
  const num = typeof sel === 'number' ? sel : null
  const cap = num !== null ? caps[num] : null
  const setCap = (i: number, c: CapituloLibro) => ctx.editar({ capitulos: caps.map((x, j) => (j === i ? c : x)) })
  const ex = libro.extras || {}

  const todos = async () => {
    if (!confirm(`Redactar ${pendientes.length} capítulos.\nCosto típico ${usd(est.capitulo.tipico_usd * pendientes.length)} (máximo ${usd(est.capitulo.maximo_usd * pendientes.length)}). ¿Seguir?`)) return
    setLote(true)
    for (const i of pendientes) { const r = await ctx.post({ accion: 'redactar', capitulo: i }, `Redactando el capítulo ${i + 1}`, est.capitulo, true); if (!r) break }
    setLote(false)
  }
  const mover = (i: number, d: -1 | 1) => { ctx.estructura.mover(i, d); if (sel === i) setSel(i + d) }
  const subir = async (f: File | undefined) => {
    if (!f || num === null) return
    if (f.size > 8 * 1024 * 1024) { ctx.fallar('La imagen pesa más de 8 MB.'); return }
    try { const base64 = await leerImagen(f); await ctx.post({ accion: 'subir_imagen', capitulo: num, base64 }, 'Subiendo la imagen') } catch (e) { ctx.fallar((e as Error).message) }
  }
  const item = (s: Seccion, titulo: string, sub: string, listo: boolean, extra?: React.ReactNode) => (
    <div key={String(s)} className={`group flex items-center gap-2 rounded-lg px-2 py-1.5 text-left ${sel === s ? 'bg-primary text-white' : 'hover:bg-surface-alt'}`}>
      <button className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => setSel(s)}>
        <span className={`h-2 w-2 shrink-0 rounded-full ${listo ? 'bg-emerald-500' : sel === s ? 'bg-white/50' : 'bg-gray-300'}`} />
        <span className="min-w-0"><span className="block truncate text-xs font-medium">{titulo}</span><span className={`block text-[10px] ${sel === s ? 'text-white/70' : 'text-text-muted'}`}>{sub}</span></span>
      </button>{extra}
    </div>
  )

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2 overflow-hidden rounded-xl border border-border bg-white p-3 lg:sticky lg:top-4">
        <div className="flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-wider text-text-muted">Capítulos</p><span className="text-[11px] text-text-muted">{n.redactados}/{n.capitulos} · {miles(n.palabras)} palabras</span></div>
        {caps.map((c, i) => item(i, `${String(i + 1).padStart(2, '0')} ${c.titulo || 'Sin título'}`, c.redactado ? `${miles(n.por_capitulo[i].palabras)} palabras` : 'Sin redactar', c.redactado,
          <span className={`flex shrink-0 ${sel === i ? '' : 'opacity-0 group-hover:opacity-100'}`}><button title="Subir" disabled={i === 0} onClick={() => mover(i, -1)} className="p-0.5 disabled:opacity-30"><ArrowUp size={12} /></button><button title="Bajar" disabled={i === caps.length - 1} onClick={() => mover(i, 1)} className="p-0.5 disabled:opacity-30"><ArrowDown size={12} /></button></span>))}
        <button className={`${botonSec} justify-center`} onClick={() => { ctx.estructura.agregar(); setSel(caps.length) }}><Plus size={12} />Agregar capítulo</button>
        {pendientes.length > 0 && <button className={`${boton} justify-center`} disabled={!!ctx.ocupado || lote} onClick={todos}>{lote ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}Redactar los {pendientes.length} pendientes</button>}
        <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-text-muted">Textos del libro</p>
        {item('bienvenida', 'Bienvenida', ex.introduccion ? 'Redactada' : 'Falta', !!ex.introduccion)}
        {item('cierre', 'Cierre', ex.cierre ? 'Redactado' : 'Falta', !!ex.cierre)}
        {item('contraportada', 'Contraportada', ex.contraportada ? 'Redactada' : 'Falta', !!ex.contraportada)}
        {item('glosario', 'Glosario', `${(ex.glosario || []).length} términos`, (ex.glosario || []).length > 0)}
      </aside>

      <section className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
        {cap && num !== null && (
          <>
            <div className="grid gap-2 rounded-xl border border-border bg-white p-4">
              <div className="flex items-center gap-2"><span className="text-sm font-semibold text-accent">{String(num + 1).padStart(2, '0')}</span>
                <input className={`${campo} text-base font-semibold`} value={cap.titulo} onChange={(e) => ctx.editar({ capitulos: caps.map((x, j) => (j === num ? { ...x, titulo: e.target.value } : x)), esquema: { ...esq, capitulos: esq.capitulos.map((c, j) => (j === num ? { ...c, titulo: e.target.value } : c)) } })} aria-label="Título del capítulo" /></div>
              <input className={campo} placeholder="Bajada: la promesa del capítulo en una frase" value={cap.bajada} onChange={(e) => setCap(num, { ...cap, bajada: e.target.value })} />
              {cap.redactado && (
                <div className="flex items-center gap-3 text-[11px] text-text-muted">
                  <div className="h-1.5 w-40 overflow-hidden rounded-full bg-surface-alt"><div className="h-full bg-accent" style={{ width: `${Math.min(100, (n.por_capitulo[num].palabras / nivel.palabras) * 100)}%` }} /></div>
                  <span>{miles(n.por_capitulo[num].palabras)} de unas {miles(nivel.palabras)} palabras (nivel {nivel.nombre})</span>
                </div>
              )}
              <details className="rounded-lg border border-border bg-surface-alt p-3" open={!cap.redactado && !(cap.material || []).some(Boolean)}>
                <summary className="cursor-pointer text-xs font-semibold">Tu material para este capítulo — lo que lo hace tuyo ({(cap.material || []).filter((x) => x && x.trim()).length}/5) <Ayuda termino="ebook_material" /></summary>
                <p className="mt-1.5 text-[11px] text-text-muted">Responde con tus palabras (puedes dictar). La IA lo usa casi textual y tus cifras pueden aparecer en el capítulo. No hace falta responder todo; con una anécdota real ya cambia el libro.</p>
                <div className="mt-2 grid gap-2">
                  {PREGUNTAS_MATERIAL.map((q, k) => {
                    const m = Array.from({ length: 5 }, (_, j) => (cap.material || [])[j] || '')
                    const poner = (t: string) => setCap(num, { ...cap, material: m.map((x, j) => (j === k ? t : x)) })
                    return (
                      <label key={k} className="grid gap-1 text-[11px] text-text-muted"><span className="flex items-center justify-between gap-2"><span>{q}</span><Dictar onTexto={(t) => poner(`${m[k]}${m[k] ? ' ' : ''}${t}`)} /></span>
                        <textarea className={campo} rows={2} value={m[k]} onChange={(e) => poner(e.target.value)} /></label>
                    )
                  })}
                </div>
                {cap.redactado && (cap.material || []).some((x) => x && x.trim()) && <p className="mt-2 text-[11px] text-text-muted">Para que el capítulo use este material, usa «Rehacer con una instrucción» o «Rehacer».</p>}
              </details>
              <div className="flex flex-wrap gap-2 pt-1">
                <button className={cap.redactado ? botonSec : boton} disabled={!!ctx.ocupado || lote} onClick={() => ctx.post({ accion: 'redactar', capitulo: num }, `Redactando el capítulo ${num + 1}`, est.capitulo)}><Sparkles size={13} />{cap.redactado ? 'Rehacer' : 'Redactar'} ({usd(est.capitulo.tipico_usd)})</button>
                {libro.brief.imagenes && <button className={botonSec} disabled={!!ctx.ocupado} onClick={() => ctx.post({ accion: 'ilustrar', capitulo: num }, `Creando la ilustración del capítulo ${num + 1}`, { tipico_usd: est.imagen_usd, maximo_usd: est.imagen_usd, detalle: 'ilustración' })}><ImagePlus size={13} />{cap.imagen_url ? 'Rehacer ilustración' : 'Ilustrar con IA'} ({dinero(est.imagen_usd)})</button>}
                <button className={botonSec} disabled={!!ctx.ocupado} onClick={() => archivo.current?.click()}><Upload size={13} />Subir mi imagen</button>
                <input ref={archivo} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => { subir(e.target.files?.[0]); e.target.value = '' }} />
                {cap.imagen_url && <button className={botonSec} onClick={() => setCap(num, { ...cap, imagen_url: undefined })}>Quitar imagen</button>}
              </div>
              {cap.imagen_url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={cap.imagen_url} alt="" className="mt-1 h-28 w-28 rounded-lg border border-border object-cover" />}
              <div className="mt-1 grid gap-1.5 rounded-lg bg-surface-alt p-3">
                <p className="inline-flex items-center gap-1 text-xs font-semibold">Rehacer con una instrucción <Ayuda termino="ebook_instruccion" /></p>
                <div className="flex flex-col gap-2 sm:flex-row"><input className={campo} placeholder="Ej.: más corto y con un ejemplo de una familia de Cumbayá" value={instr} onChange={(e) => setInstr(e.target.value)} maxLength={500} />
                  <button className={`${boton} shrink-0`} disabled={!!ctx.ocupado || lote || instr.trim().length < 6} onClick={async () => { const r = await ctx.post({ accion: 'redactar', capitulo: num, instruccion: instr, ...(partir ? {} : { desde_cero: true }) }, `Rehaciendo el capítulo ${num + 1} con tu instrucción`, est.capitulo); if (r) setInstr('') }}><Sparkles size={13} />Rehacer ({usd(est.capitulo.tipico_usd)})</button></div>
                {cap.redactado && <label className="flex items-center gap-1.5 text-[11px] text-text-muted"><input type="checkbox" checked={partir} onChange={(e) => setPartir(e.target.checked)} />Partir del texto actual (si no, la IA escribe de nuevo desde cero)</label>}
              </div>
              {cap.redactado && (() => {
                const a = analizarCapitulo(cap), idx = parrafosAReescribir(cap), c = costoHumanizar(est, idx.length)
                const color = a.banda === 'alta' ? 'bg-emerald-50 text-emerald-700' : a.banda === 'media' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'
                return (
                  <div className="grid gap-1.5 rounded-lg border border-border p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2"><p className="inline-flex items-center gap-1 text-xs font-semibold">Humanidad del texto <Ayuda termino="ebook_humanidad" /></p><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${color}`}>{a.puntaje}/100 · {a.banda === 'alta' ? 'suena a una persona' : a.banda === 'media' ? 'mejorable' : 'suena a plantilla'}</span></div>
                    {a.motivos.length > 0 ? <ul className="list-disc pl-4 text-[11px] text-text-muted">{a.motivos.map((m) => <li key={m}>{m}</li>)}</ul> : <p className="text-[11px] text-emerald-700">Buen ritmo y detalle concreto.</p>}
                    {a.muletillas.length > 0 && <p className="text-[11px] text-text-muted">Muletillas: {a.muletillas.slice(0, 6).map((m) => `${m.texto} ×${m.veces}`).join(' · ')}</p>}
                    {idx.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2"><button className={botonSec} disabled={!!ctx.ocupado || lote} onClick={async () => { const r = await ctx.post({ accion: 'humanizar', capitulo: num }, `Reescribiendo ${idx.length} pasajes del capítulo ${num + 1}`, c); if (r) ctx.avisar(`Se reescribieron ${(r as { cambiados?: number }).cambiados ?? 0} párrafos${(r as { omitidos?: number }).omitidos ? ` (${(r as { omitidos?: number }).omitidos} se dejaron igual porque la reescritura no mejoraba)` : ''}.`) }}><Sparkles size={13} />Reescribir {idx.length} pasajes marcados ({usd(c.tipico_usd)})</button><span className="text-[11px] text-text-muted">Conserva las ideas y no agrega cifras.</span></div>
                    )}
                  </div>
                )
              })()}
              <label className="grid gap-0.5 text-[11px] text-text-muted">Nota para ti (no se publica)<input className={campo} value={cap.nota || ''} onChange={(e) => setCap(num, { ...cap, nota: e.target.value })} placeholder="Ej.: falta el caso de la casa de Cumbayá" /></label>
              {(libro.hechos || []).filter((h) => h.aprobado && h.capitulo === num).length > 0 && <p className="text-[11px] text-text-muted">Datos aprobados para este capítulo: {(libro.hechos || []).filter((h) => h.aprobado && h.capitulo === num).map((h) => `${h.valor} (${h.fuente})`).join(' · ')}</p>}
            </div>

            {cap.bloques.length === 0 && <p className="rounded-xl border border-dashed border-border bg-white p-6 text-center text-sm text-text-muted">{cap.redactado ? 'Este capítulo no tiene bloques. Agrega el primero abajo.' : 'Redáctalo con IA o agrega tus propios bloques abajo.'}</p>}
            {cap.bloques.map((b, k) => (
              <div key={k} className="group rounded-xl border border-border bg-white p-3">
                <div className="mb-1.5 flex items-center justify-between"><span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">{ETIQUETA[b.t]}</span>
                  <span className="flex gap-0.5 text-text-muted">
                    <button title="Subir" disabled={k === 0} className="p-1 disabled:opacity-30" onClick={() => { const nb = [...cap.bloques]; [nb[k - 1], nb[k]] = [nb[k], nb[k - 1]]; setCap(num, { ...cap, bloques: nb }) }}><ArrowUp size={12} /></button>
                    <button title="Bajar" disabled={k === cap.bloques.length - 1} className="p-1 disabled:opacity-30" onClick={() => { const nb = [...cap.bloques]; [nb[k + 1], nb[k]] = [nb[k], nb[k + 1]]; setCap(num, { ...cap, bloques: nb }) }}><ArrowDown size={12} /></button>
                    <button title="Quitar bloque" className="p-1 hover:text-red-600" onClick={() => setCap(num, { ...cap, bloques: cap.bloques.filter((_, j) => j !== k) })}><Trash2 size={12} /></button></span></div>
                <EditorBloque ctx={ctx} b={b} set={(x) => setCap(num, { ...cap, bloques: cap.bloques.map((y, j) => (j === k ? x : y)), redactado: true })} />
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-border bg-white p-3">
              <span className="text-xs text-text-muted">Agregar bloque:</span>
              {(Object.keys(ETIQUETA) as Bloque['t'][]).map((t) => <button key={t} className="rounded-full border border-border px-2.5 py-1 text-[11px] hover:border-accent hover:text-accent" onClick={() => setCap(num, { ...cap, bloques: [...cap.bloques, NUEVO[t]()], redactado: true })}>{ETIQUETA[t]}</button>)}
            </div>
          </>
        )}

        {(sel === 'bienvenida' || sel === 'cierre' || sel === 'contraportada') && (() => {
          const clave = sel === 'bienvenida' ? 'introduccion' : sel
          const tope = sel === 'bienvenida' ? 2500 : sel === 'cierre' ? 1500 : 700
          const titulo = sel === 'bienvenida' ? 'Bienvenida' : sel === 'cierre' ? 'Cierre' : 'Contraportada'
          const valor = (ex[clave as 'introduccion'] as string) || ''
          return (
            <div className="grid gap-2 rounded-xl border border-border bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">{titulo}</h3>
                <button className={botonSec} disabled={!!ctx.ocupado || caps.some((c) => !c.redactado)} onClick={() => ctx.post({ accion: 'extras' }, 'Redactando bienvenida, cierre, contraportada y glosario', est.extras)}><Sparkles size={13} />Redactar los 4 textos con IA ({usd(est.extras.tipico_usd)})</button></div>
              {caps.some((c) => !c.redactado) && <p className="text-[11px] text-amber-700">La IA los escribe con lo que dicen tus capítulos: faltan {pendientes.length} por redactar. Mientras tanto puedes escribirlos tú.</p>}
              <textarea className={campo} rows={sel === 'contraportada' ? 6 : 10} maxLength={tope} value={valor} onChange={(e) => ctx.editar({ extras: { ...ex, [clave]: e.target.value } })} />
              <p className="text-right text-[11px] text-text-muted">{valor.length} / {tope}</p>
            </div>)
        })()}

        {sel === 'glosario' && (
          <div className="grid gap-2 rounded-xl border border-border bg-white p-4">
            <div className="flex items-center justify-between"><h3 className="text-sm font-semibold">Glosario</h3><button className={botonSec} onClick={() => ctx.editar({ extras: { ...ex, glosario: [...(ex.glosario || []), { termino: '', definicion: '' }] } })}><Plus size={12} />Agregar término</button></div>
            {(ex.glosario || []).length === 0 && <p className="text-xs text-text-muted">Sin términos. La IA propone 8 a 12 al redactar los textos finales (nivel Pro y Premium), o los escribes tú.</p>}
            {(ex.glosario || []).map((g, i) => (
              <div key={i} className="grid grid-cols-[160px_1fr_auto] gap-2"><input className={campo} placeholder="Término" value={g.termino} onChange={(e) => ctx.editar({ extras: { ...ex, glosario: (ex.glosario || []).map((x, j) => (j === i ? { ...x, termino: e.target.value } : x)) } })} /><input className={campo} placeholder="Definición" value={g.definicion} onChange={(e) => ctx.editar({ extras: { ...ex, glosario: (ex.glosario || []).map((x, j) => (j === i ? { ...x, definicion: e.target.value } : x)) } })} /><button className="text-text-muted hover:text-red-600" onClick={() => ctx.editar({ extras: { ...ex, glosario: (ex.glosario || []).filter((_, j) => j !== i) } })}><Trash2 size={13} /></button></div>))}
          </div>
        )}
      </section>
    </div>
  )
}
