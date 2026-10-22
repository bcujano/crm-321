'use client'

// Academy → Ebooks → Regalos: la BIBLIOTECA central de regalos. Un solo lugar con packs de prompts, agentes de IA, mini-apps interactivas,
// descargas, enlaces y guías. Cada libro elige de aquí cuáles regala (en el libro, pestaña Regalos → «Agregar desde la biblioteca»).
// La IA ayuda a crearlos con el costo a la vista; la mini-app la escribe Claude (con respaldo) y se ve aquí mismo antes de guardarla.
import { useCallback, useEffect, useState } from 'react'
import { Gift, Loader2, Plus, Sparkles, Trash2, Upload, Wand2, X } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import ListaPro from '@/components/ListaPro'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'
import type { TipoRegalo } from '@/lib/ebook/estudio/tipos'

interface Item { id: string; titulo: string; tipo: TipoRegalo; descripcion: string | null; contenido: any; etiquetas: string[]; origen: string; costo_usd: number; updated_at: string }
const TIPOS: { id: TipoRegalo; nombre: string; ayuda: string }[] = [
  { id: 'html', nombre: 'Mini-app interactiva', ayuda: 'Calculadora, checklist, quiz, planificador… la herramienta que hace volver al PDF.' },
  { id: 'agente', nombre: 'Agente de IA', ayuda: 'Un asistente que conversa sobre un tema concreto, con límites de uso.' },
  { id: 'prompts', nombre: 'Pack de prompts', ayuda: 'Prompts listos para copiar y abrir en ChatGPT o Claude.' },
  { id: 'texto', nombre: 'Guía en texto', ayuda: 'Un bonus corto que se lee en la página.' },
  { id: 'descarga', nombre: 'Descarga', ayuda: 'Plantilla, hoja de cálculo, checklist en PDF…' },
  { id: 'enlace', nombre: 'Enlace', ayuda: 'Video, herramienta externa, reserva de llamada o landing.' },
]
const nombreTipo = (t: string) => TIPOS.find((x) => x.id === t)?.nombre || t
const campo = 'w-full rounded-lg border border-border px-3 py-2 text-sm bg-white'
const usd = (n: number) => `$${(n || 0).toFixed(n < 0.01 ? 4 : 3).replace('.', ',')}`
const vacio = (tipo: TipoRegalo): Item => ({ id: '', titulo: '', tipo, descripcion: '', contenido: tipo === 'prompts' ? { prompts: [] } : tipo === 'agente' ? { agente: { nombre: 'Asistente', instrucciones: '', saludo: '', sugerencias: [] } } : {}, etiquetas: [], origen: 'manual', costo_usd: 0, updated_at: '' })

export default function BibliotecaRegalos() {
  const [items, setItems] = useState<Item[]>([])
  const [usos, setUsos] = useState<Record<string, { id: string; titulo: string }[]>>({})
  const [sinTabla, setSinTabla] = useState(false)
  const [costoIa, setCostoIa] = useState(0.003)
  const [ed, setEd] = useState<Item | null>(null)

  const cargar = useCallback(async () => {
    try { const d = await acaFetch<{ sin_tabla: boolean; regalos: Item[]; usos: typeof usos; costo_ia: { tipico_usd: number } }>('/api/academy/regalos-biblioteca'); setItems(d.regalos); setUsos(d.usos); setSinTabla(d.sin_tabla); setCostoIa(d.costo_ia?.tipico_usd || 0.003) } catch (e) { toast.error((e as Error).message) }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  return (
    <div className="grid gap-4">
      <div className="rounded-xl border border-border bg-white p-4">
        <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold"><Gift size={15} /> Biblioteca de regalos <Ayuda termino="ebook_regalos" /></h3>
        <p className="mt-1 text-xs text-text-muted">La fuente de todos los regalos de tus libros. Se nutre de tres formas: <b className="text-text">tu material</b> (subes tus prompts, agentes, HTML, plantillas), <b className="text-text">la IA</b> (crea packs de prompts, agentes y mini-apps a partir de un tema, con el costo a la vista) y <b className="text-text">los libros</b> (un regalo bueno de un libro se guarda aquí para reutilizarlo). Cada libro elige de aquí cuáles regala.</p>
        {sinTabla && <p className="mt-2 text-xs text-amber-700">Falta activar una tabla (migración 057).</p>}
        <div className="mt-3 flex flex-wrap gap-2">{TIPOS.map((t) => <button key={t.id} title={t.ayuda} onClick={() => setEd(vacio(t.id))} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent"><Plus size={12} /> {t.nombre}</button>)}</div>
      </div>
      <ListaPro<Item>
        id="academy-regalos-biblioteca" items={items} clave={(r) => r.id} nombrePlural="regalos" placeholderBuscar="Buscar regalo…"
        buscar={(r) => `${r.titulo} ${r.descripcion || ''} ${r.etiquetas.join(' ')}`} alAbrir={(r) => setEd(r)}
        filtros={[{ id: 'tipo', titulo: 'Tipo', botones: true, valor: (r) => r.tipo, etiqueta: nombreTipo, orden: TIPOS.map((t) => t.id) }, { id: 'uso', titulo: 'Uso', valor: (r) => (usos[r.id]?.length ? 'si' : 'no'), etiqueta: (v) => (v === 'si' ? 'En algún libro' : 'Sin usar') }]}
        columnas={[
          { id: 'titulo', titulo: 'Regalo', render: (r) => <div><p className="font-medium">{r.titulo}</p>{r.descripcion && <p className="max-w-md truncate text-[11px] text-text-muted">{r.descripcion}</p>}</div>, orden: (r) => r.titulo },
          { id: 'tipo', titulo: 'Tipo', render: (r) => <span className="text-xs">{nombreTipo(r.tipo)}</span>, orden: (r) => r.tipo },
          { id: 'usos', titulo: 'Libros', alinear: 'der', render: (r) => <span className="text-xs" title={(usos[r.id] || []).map((x) => x.titulo).join(', ')}>{usos[r.id]?.length || '—'}</span>, orden: (r) => usos[r.id]?.length || 0 },
          { id: 'origen', titulo: 'Origen', ocultarMovil: true, render: (r) => <span className="text-xs text-text-muted">{r.origen === 'ia' ? 'IA' : r.origen === 'libro' ? 'De un libro' : 'Tuyo'}</span>, orden: (r) => r.origen },
          { id: 'fecha', titulo: 'Actualizado', ocultarMovil: true, render: (r) => <span className="text-xs text-text-muted">{new Date(r.updated_at).toLocaleDateString('es-EC')}</span>, orden: (r) => r.updated_at },
        ]}
        vacio="Nada coincide."
      />
      {ed && <Editor item={ed} costoIa={costoIa} cerrar={() => setEd(null)} guardado={() => { setEd(null); cargar() }} />}
    </div>
  )
}

function Editor({ item, costoIa, cerrar, guardado }: { item: Item; costoIa: number; cerrar: () => void; guardado: () => void }) {
  const [r, setR] = useState<Item>(item)
  const [html, setHtml] = useState('')
  const [ocupado, setOcupado] = useState('')
  const [tema, setTema] = useState(''), [publico, setPublico] = useState(''), [idea, setIdea] = useState(''), [ajuste, setAjuste] = useState(''), [n, setN] = useState(10)
  const c = r.contenido || {}
  const setC = (x: any) => setR({ ...r, contenido: { ...c, ...x } })
  useEffect(() => { if (item.tipo === 'html' && item.contenido?.html_url) fetch(item.contenido.html_url).then((x) => x.text()).then(setHtml).catch(() => undefined) }, [item])

  const ia = async (accion: string, cuerpo: Record<string, unknown>, k: string) => {
    setOcupado(k)
    try { return await acaFetch<any>('/api/academy/regalos-biblioteca', { body: { accion, ...cuerpo } }) } catch (e) { toast.error((e as Error).message); return null } finally { setOcupado('') }
  }
  const guardar = async () => {
    const res = await ia('guardar', { id: r.id || undefined, titulo: r.titulo, tipo: r.tipo, descripcion: r.descripcion, contenido: r.contenido, etiquetas: r.etiquetas, origen: r.origen, costo_usd: r.costo_usd, html: r.tipo === 'html' && html && (!item.contenido?.html_url || html !== item.contenido._html) ? html : undefined }, 'guardar')
    if (res?.ok) { toast.success('Guardado en la biblioteca'); guardado() }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={cerrar}>
      <aside className="h-full w-full max-w-3xl overflow-y-auto bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3"><div><p className="eyebrow">{nombreTipo(r.tipo)}</p><h2 className="text-lg font-semibold">{r.id ? r.titulo : 'Nuevo regalo'}</h2></div><button onClick={cerrar} aria-label="Cerrar" className="text-text-muted hover:text-text"><X size={18} /></button></div>
        <div className="mt-4 grid gap-2">
          <label className="block text-xs text-text-muted">Título (lo ve el lector)<input className={campo} value={r.titulo} maxLength={100} onChange={(e) => setR({ ...r, titulo: e.target.value })} /></label>
          <label className="block text-xs text-text-muted">Descripción corta<textarea className={campo} rows={2} maxLength={400} value={r.descripcion || ''} onChange={(e) => setR({ ...r, descripcion: e.target.value })} /></label>
          <label className="block text-xs text-text-muted">Etiquetas (separadas por coma)<input className={campo} value={r.etiquetas.join(', ')} onChange={(e) => setR({ ...r, etiquetas: e.target.value.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 8) })} placeholder="construcción, presupuesto, IA" /></label>
        </div>

        {(r.tipo === 'prompts' || r.tipo === 'agente' || r.tipo === 'html') && (
          <div className="mt-4 grid gap-2 rounded-xl border border-accent/30 bg-surface/40 p-3">
            <p className="text-xs font-semibold inline-flex items-center gap-1"><Sparkles size={13} /> Crear con IA</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <input className={campo} placeholder="Tema (ej.: construir una casa contenedor en Ecuador)" value={tema} onChange={(e) => setTema(e.target.value)} />
              <input className={campo} placeholder="Para quién (ej.: emprendedores sin experiencia en obra)" value={publico} onChange={(e) => setPublico(e.target.value)} />
            </div>
            {r.tipo === 'prompts' && <div className="flex flex-wrap items-center gap-2"><label className="text-xs text-text-muted">Cantidad <input type="number" min={5} max={20} value={n} onChange={(e) => setN(Number(e.target.value))} className={`${campo} !inline-block !w-20`} /></label>
              <button disabled={!!ocupado} onClick={async () => { const x = await ia('ia_prompts', { tema, publico, cantidad: n }, 'ia'); if (x?.prompts) { setC({ prompts: x.prompts }); setR((v) => ({ ...v, origen: 'ia', costo_usd: (v.costo_usd || 0) + (x.costo_usd || 0), contenido: { ...v.contenido, prompts: x.prompts } })); toast.success(`${x.prompts.length} prompts creados`) } }} className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50">{ocupado === 'ia' ? <Loader2 size={12} className="animate-spin" /> : <Wand2 size={12} />} Crear prompts (~{usd(costoIa)})</button></div>}
            {r.tipo === 'agente' && <div className="flex flex-col gap-2 sm:flex-row"><input className={campo} placeholder="Qué hace el agente (ej.: arma un presupuesto paso a paso)" value={idea} onChange={(e) => setIdea(e.target.value)} />
              <button disabled={!!ocupado} onClick={async () => { const x = await ia('ia_agente', { tema, publico, idea }, 'ia'); if (x?.agente) { setR((v) => ({ ...v, origen: 'ia', costo_usd: (v.costo_usd || 0) + (x.costo_usd || 0), contenido: { agente: x.agente } })); toast.success('Agente listo') } }} className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50">{ocupado === 'ia' ? <Loader2 size={12} className="animate-spin" /> : <Wand2 size={12} />} Diseñar agente (~{usd(costoIa)})</button></div>}
            {r.tipo === 'html' && <>
              <textarea className={campo} rows={3} placeholder="Qué debe hacer la mini-app. Ej.: calculadora de presupuesto de una casa contenedor: la persona pone m², nivel de acabado y su precio por m² de referencia, y ve el total por etapas con imprevistos." value={idea} onChange={(e) => setIdea(e.target.value)} />
              <div className="flex flex-wrap items-center gap-2">
                <button disabled={!!ocupado} onClick={async () => { const x = await ia('ia_miniapp', { idea, tema, publico }, 'ia'); if (x?.html) { setHtml(x.html); setR((v) => ({ ...v, origen: 'ia', costo_usd: (v.costo_usd || 0) + (x.costo_usd || 0) })); toast.success(x.aviso || 'Mini-app lista: pruébala abajo') } }} className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50">{ocupado === 'ia' ? <Loader2 size={12} className="animate-spin" /> : <Wand2 size={12} />} {html ? 'Crear otra' : 'Crear mini-app'} (centavos)</button>
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent"><Upload size={12} /> Subir un .html tuyo<input type="file" accept=".html,text/html" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setHtml(await f.text()) }} /></label>
                {ocupado === 'ia' && <span className="text-[11px] text-text-muted">Claude la está escribiendo (puede tardar hasta un minuto)…</span>}
              </div>
            </>}
            {!!r.costo_usd && <p className="text-[11px] text-text-muted">Costo de IA acumulado de este regalo: {usd(r.costo_usd)}</p>}
          </div>
        )}

        {r.tipo === 'html' && html && (
          <div className="mt-4 grid gap-2">
            <p className="text-xs font-semibold">Vista previa (así la usa el lector; funciona aislada, sin internet)</p>
            <iframe title="Mini-app" srcDoc={html} sandbox="allow-scripts allow-modals" className="h-[560px] w-full rounded-xl border border-border" />
            <div className="flex gap-2"><input className={campo} placeholder="Afínala: «agrega un paso de imprevistos», «más grande el resultado»…" value={ajuste} onChange={(e) => setAjuste(e.target.value)} />
              <button disabled={!!ocupado || !ajuste.trim()} onClick={async () => { const x = await ia('ia_miniapp', { idea: idea || r.titulo, tema, publico, previo: html, ajuste }, 'aj'); if (x?.html) { setHtml(x.html); setAjuste(''); setR((v) => ({ ...v, costo_usd: (v.costo_usd || 0) + (x.costo_usd || 0) })) } }} className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50">{ocupado === 'aj' ? <Loader2 size={12} className="animate-spin" /> : <Wand2 size={12} />} Aplicar</button></div>
          </div>
        )}

        {r.tipo === 'prompts' && (
          <div className="mt-4 grid gap-2">
            {(c.prompts || []).map((p: any, i: number) => (
              <div key={i} className="grid gap-1.5 rounded-lg border border-border p-2">
                <div className="flex gap-1.5"><input className={campo} placeholder="Título" value={p.titulo} onChange={(e) => setC({ prompts: c.prompts.map((x: any, j: number) => (j === i ? { ...x, titulo: e.target.value } : x)) })} /><button className="text-text-muted hover:text-red-600" onClick={() => setC({ prompts: c.prompts.filter((_: any, j: number) => j !== i) })}><Trash2 size={13} /></button></div>
                <textarea className={campo} rows={3} value={p.prompt} onChange={(e) => setC({ prompts: c.prompts.map((x: any, j: number) => (j === i ? { ...x, prompt: e.target.value } : x)) })} placeholder="El prompt ([CORCHETES] donde la persona pone sus datos)" />
              </div>))}
            <button onClick={() => setC({ prompts: [...(c.prompts || []), { titulo: '', prompt: '' }] })} className="justify-self-start text-xs text-accent underline">+ Agregar prompt a mano</button>
          </div>
        )}
        {r.tipo === 'agente' && c.agente && (
          <div className="mt-4 grid gap-2">
            <label className="block text-xs text-text-muted">Nombre<input className={campo} value={c.agente.nombre} onChange={(e) => setC({ agente: { ...c.agente, nombre: e.target.value } })} /></label>
            <label className="block text-xs text-text-muted">Saludo<textarea className={campo} rows={2} value={c.agente.saludo} onChange={(e) => setC({ agente: { ...c.agente, saludo: e.target.value } })} /></label>
            <label className="block text-xs text-text-muted">Instrucciones (el lector no las ve)<textarea className={campo} rows={8} value={c.agente.instrucciones} onChange={(e) => setC({ agente: { ...c.agente, instrucciones: e.target.value } })} /></label>
            <label className="block text-xs text-text-muted">Preguntas de ejemplo (una por línea, máx. 4)<textarea className={campo} rows={3} value={(c.agente.sugerencias || []).join('\n')} onChange={(e) => setC({ agente: { ...c.agente, sugerencias: e.target.value.split('\n').slice(0, 4) } })} /></label>
          </div>
        )}
        {(r.tipo === 'descarga' || r.tipo === 'enlace') && <label className="mt-4 block text-xs text-text-muted">Enlace (https){r.tipo === 'descarga' ? ' del archivo: puedes copiarlo de la biblioteca de medios' : ''}<input className={campo} value={c.url || ''} onChange={(e) => setC({ url: e.target.value })} placeholder="https://" /></label>}
        {r.tipo === 'texto' && <label className="mt-4 block text-xs text-text-muted">Texto del bonus (un párrafo por línea)<textarea className={campo} rows={10} maxLength={4000} value={c.texto || ''} onChange={(e) => setC({ texto: e.target.value })} /></label>}

        <div className="mt-5 flex flex-wrap gap-2">
          <button onClick={guardar} disabled={!!ocupado || !r.titulo.trim()} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{ocupado === 'guardar' ? <Loader2 size={14} className="animate-spin" /> : null} Guardar en la biblioteca</button>
          {r.id && <button onClick={async () => { if (confirm('¿Quitar este regalo de la biblioteca? Los libros que ya lo tienen lo conservan.')) { const x = await ia('borrar', { id: r.id }, 'b'); if (x?.ok) guardado() } }} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm text-red-600"><Trash2 size={14} /> Quitar</button>}
          <button onClick={cerrar} className="text-sm text-text-muted">Cancelar</button>
        </div>
      </aside>
    </div>
  )
}
