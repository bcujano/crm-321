'use client'

// Landings de 321: páginas públicas de venta para productos, servicios y propiedades (misma idea y reglas que las de Academy).
// Se arman desde el Catálogo 321 o las propiedades: el precio y las fotos se leen de ahí. La IA propone textos (costo visible antes) y tú decides.
import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, ExternalLink, Loader2, Plus, Sparkles, Trash2 } from 'lucide-react'
import { PageHeader, Pills } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { getAuthHeaders } from '@/lib/auth-context'
import { ANGULOS, ANGULO_POR_DEFECTO, OBJETIVOS, TIPOS_LANDING, type AnguloLanding, type Ficha, type Landing, type LandingTextos, type MarcaLanding, type ObjetivoLanding, type TipoLanding } from '@/lib/landings/tipos'
import DatosAngulo from './DatosAngulo'
import type { FuenteListada } from '@/lib/landings/fuentes'
import type { Lectura } from '@/lib/hoy-lectura'

interface Fila { id: string; slug: string; titulo: string; tipo: TipoLanding; angulo?: AnguloLanding; estado: string; estilo: string; objetivo: string; url: string; token_vista_previa: string; updated_at: string; metricas_30d: { vistas: number; clics: number; envios: number } }
interface Detalle { landing: Landing; ficha: Ficha; url: string; url_vista_previa: string; estimacion: { tipico_usd: number; maximo_usd: number }; metricas: { dia: string; titular_idx: number; vistas: number; clics: number; envios: number }[]; estilos: { id: string; nombre: string; descripcion: string }[]; es_admin: boolean; marca_ok: boolean }

async function api<T = unknown>(url: string, o: { method?: string; body?: unknown } = {}): Promise<T> {
  const r = await fetch(url, { method: o.method || (o.body !== undefined ? 'POST' : 'GET'), headers: { ...(await getAuthHeaders()), ...(o.body !== undefined ? { 'Content-Type': 'application/json' } : {}) }, body: o.body !== undefined ? JSON.stringify(o.body) : undefined })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) { const e = new Error(j.error || `Error ${r.status}`) as Error & { faltan?: string[] }; e.faltan = j.faltan; throw e }
  return j as T
}
const campo = 'w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm'
const boton = 'inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50'
const botonSec = 'inline-flex items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-50'
const usd = (x: number) => `$${x < 0.01 ? x.toFixed(4) : x.toFixed(2)}`.replace('.', ',')
const ESTADO: Record<string, string> = { borrador: 'Borrador', publicado: 'Publicada', archivado: 'Archivada' }

export default function Landings321() {
  const [filas, setFilas] = useState<Fila[] | null>(null)
  const [fuentes, setFuentes] = useState<FuenteListada[]>([])
  const [marca, setMarca] = useState<MarcaLanding | null>(null)
  const [sinTabla, setSinTabla] = useState(false)
  const [id, setId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<'landings' | 'marca'>('landings')
  const cargar = useCallback(() => api<{ landings?: Fila[]; fuentes?: FuenteListada[]; marca?: MarcaLanding; sin_tabla?: boolean }>('/api/landings').then((r) => { if (r.sin_tabla) setSinTabla(true); else { setFilas(r.landings || []); setFuentes(r.fuentes || []); setMarca(r.marca || null) } }).catch((e) => setError(e.message)), [])
  useEffect(() => { cargar() }, [cargar])

  if (sinTabla) return <div className="max-w-2xl"><PageHeader eyebrow="Marketing" title="Landings" /><div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm">Falta aplicar la migración <b>050</b> en Supabase (el archivo <code>sql/050_landings.sql</code> se pega en el SQL Editor).</div></div>
  if (id) return <Editor id={id} volver={() => { setId(null); cargar() }} />

  const lecturas: Lectura[] = []
  if (marca && !marca.nombre) lecturas.push({ titulo: 'Falta configurar la marca de 321', texto: 'Sin el nombre y el WhatsApp de la empresa no se puede publicar ninguna landing. Se configura una sola vez en la pestaña Marca.', fuente: 'Configuración de marca de landings.', tono: 'alerta', para: 'Administrador' })
  const pub = (filas || []).filter((f) => f.estado === 'publicado')
  const sinEnvios = pub.filter((f) => f.metricas_30d.vistas >= 50 && f.metricas_30d.envios === 0)
  if (sinEnvios.length) lecturas.push({ titulo: `${sinEnvios.length === 1 ? 'Una landing recibe' : `${sinEnvios.length} landings reciben`} visitas pero ningún formulario`, texto: 'Con más de 50 visitas y cero envíos en 30 días, el problema suele ser el titular, la oferta o el formulario, no el tráfico. Prueba otro titular o el diseño «Alta conversión», que pone el formulario en la primera pantalla.', fuente: 'Vistas y formularios de los últimos 30 días.', tono: 'alerta', para: 'Marketing', cruzar: { texto: 'Mira de qué anuncio llegan tus leads', href: '/marketing/publicidad' } })
  if (pub.length) lecturas.push({ titulo: 'Para medir cada landing, ponle un anuncio con su propio enlace', texto: 'Cada landing guarda de qué campaña llegó cada persona y cuántas la vieron, hicieron clic y dejaron sus datos. Usa el enlace con las marcas de campaña (utm) que se copia aquí para que Publicidad pueda comparar resultados.', fuente: 'Contadores diarios y datos de campaña de cada contacto.', tono: 'dato', para: 'Marketing' })

  return (
    <div className="max-w-5xl grid gap-5">
      <PageHeader eyebrow="Marketing" title="Landings" subtitle="Páginas de venta para tus productos, servicios y propiedades. Se arman con los datos del Catálogo 321 y de Propiedades; cada contacto llega al CRM con su campaña de origen." />
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <Lecturas items={lecturas} />
      <Pills value={tab} onChange={setTab} items={[{ id: 'landings', label: 'Landings' }, { id: 'marca', label: 'Marca' }]} />
      {tab === 'marca' && marca && <MarcaForm m={marca} guardar={async (m) => { await api('/api/landings', { body: { accion: 'marca', marca: m } }); await cargar() }} />}
      {tab === 'landings' && (
        <>
          <Nueva fuentes={fuentes} onCreada={(nid) => setId(nid)} />
          <div className="grid gap-3">
            {!filas ? <Loader2 className="animate-spin text-accent" /> : filas.length === 0 ? <p className="text-sm text-text-muted">Todavía no hay landings.</p> : filas.map((l) => (
              <button key={l.id} onClick={() => setId(l.id)} className="rounded-xl border border-border bg-white p-4 text-left hover:border-accent">
                <div className="flex items-center justify-between gap-3"><span className="text-sm font-semibold">{l.titulo}</span><span className={`rounded-full px-2 py-0.5 text-[11px] ${l.estado === 'publicado' ? 'bg-emerald-50 text-emerald-700' : 'bg-surface text-text-muted'}`}>{ESTADO[l.estado] || l.estado}</span></div>
                <p className="mt-1 text-xs text-text-muted">{TIPOS_LANDING[l.tipo]?.nombre} · /l/{l.slug} · últimos 30 días: {l.metricas_30d.vistas} vistas, {l.metricas_30d.clics} clics, {l.metricas_30d.envios} formularios</p>
              </button>))}
          </div>
        </>
      )}
    </div>
  )
}

function MarcaForm({ m, guardar }: { m: MarcaLanding; guardar: (m: MarcaLanding) => Promise<void> }) {
  const [f, setF] = useState(m)
  const [msg, setMsg] = useState('')
  const set = (k: keyof MarcaLanding, v: string) => setF({ ...f, [k]: v })
  const L = (t: string, k: keyof MarcaLanding, ph = '') => <label className="grid gap-1 text-xs text-text-muted">{t}<input className={campo} value={f[k]} placeholder={ph} onChange={(e) => set(k, e.target.value)} /></label>
  return (
    <div className="rounded-xl border border-border bg-white p-5 grid gap-3 max-w-2xl">
      <p className="text-xs text-text-muted">Estos datos se usan en todas las landings: el nombre, el WhatsApp al que escribe la gente y los colores.</p>
      <div className="grid gap-3 sm:grid-cols-2">{L('Nombre de la empresa', 'nombre')}{L('WhatsApp (con código de país, ej. 593…)', 'whatsapp')}{L('Color principal', 'color_primario', '#111827')}{L('Color del botón', 'color_acento', '#e8501c')}{L('Logo (https://…)', 'logo_url')}{L('Logo blanco (https://…)', 'logo_blanco_url')}{L('Política de privacidad (enlace)', 'privacidad_url')}{L('Términos (enlace)', 'terminos_url')}</div>
      {msg && <p className="text-sm text-emerald-700">{msg}</p>}
      <div><button className={boton} onClick={async () => { try { await guardar(f); setMsg('Guardado.') } catch (e) { setMsg((e as Error).message) } }}>Guardar marca</button></div>
    </div>
  )
}

function Nueva({ fuentes, onCreada }: { fuentes: FuenteListada[]; onCreada: (id: string) => void }) {
  const [abierto, setAbierto] = useState(false)
  const [sel, setSel] = useState('libre')
  const [titulo, setTitulo] = useState('')
  const [tipo, setTipo] = useState<TipoLanding>('servicio')
  const [angulo, setAngulo] = useState<AnguloLanding>('servicio')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  if (!abierto) return <div><button className={boton} onClick={() => setAbierto(true)}><Plus size={13} />Nueva landing</button></div>
  const f = fuentes.find((x) => `${x.tabla}:${x.id}` === sel)
  return (
    <div className="rounded-xl border border-border bg-white p-5 grid gap-3">
      <h3 className="text-sm font-semibold">¿De qué es la landing?</h3>
      <select className={campo} value={sel} onChange={(e) => { setSel(e.target.value); const x = fuentes.find((y) => `${y.tabla}:${y.id}` === e.target.value); if (x) { setTitulo(x.titulo); setTipo(x.tipo); setAngulo(ANGULO_POR_DEFECTO[x.tipo]) } }}>
        <option value="libre">Libre (sin producto de origen: escribo los datos a mano)</option>
        <optgroup label="Catálogo 321">{fuentes.filter((x) => x.tabla === 'catalogo_321').map((x) => <option key={x.id} value={`${x.tabla}:${x.id}`}>{x.titulo} · {x.categoria}</option>)}</optgroup>
        <optgroup label="Propiedades">{fuentes.filter((x) => x.tabla === 'properties').map((x) => <option key={x.id} value={`${x.tabla}:${x.id}`}>{x.titulo}</option>)}</optgroup>
      </select>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-xs text-text-muted">Nombre interno<input className={campo} value={titulo} onChange={(e) => setTitulo(e.target.value)} /></label>
        <label className="grid gap-1 text-xs text-text-muted">Tipo<select className={campo} value={tipo} onChange={(e) => { setTipo(e.target.value as TipoLanding); setAngulo(ANGULO_POR_DEFECTO[e.target.value as TipoLanding]) }} disabled={!!f}>{(Object.keys(TIPOS_LANDING) as TipoLanding[]).map((t) => <option key={t} value={t}>{TIPOS_LANDING[t].nombre}</option>)}</select></label>
      </div>
      <label className="grid gap-1 text-xs text-text-muted"><span className="inline-flex items-center gap-1">¿Qué quieres lograr? (el ángulo; el diseño se elige después)<Ayuda termino="landing_angulo" /></span>
        <select className={campo} value={angulo} onChange={(e) => setAngulo(e.target.value as AnguloLanding)}>{(Object.keys(ANGULOS) as AnguloLanding[]).filter((a) => ANGULOS[a].tipos.includes(tipo) || a === angulo).map((a) => <option key={a} value={a}>{ANGULOS[a].nombre}</option>)}</select>
        <span>{ANGULOS[angulo].descripcion}</span></label>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2"><button className={boton} disabled={cargando || titulo.trim().length < 3} onClick={async () => { setCargando(true); setError(''); try { const r = await api<{ id: string }>('/api/landings', { body: { titulo, tipo, angulo, fuente_tabla: f?.tabla, fuente_id: f?.id } }); onCreada(r.id) } catch (e) { setError((e as Error).message) } setCargando(false) }}>Crear y editar</button><button className={botonSec} onClick={() => setAbierto(false)}>Cancelar</button></div>
    </div>
  )
}

function Lista({ items, onChange, ph, max = 6 }: { items: string[]; onChange: (x: string[]) => void; ph: string; max?: number }) {
  return (
    <div className="grid gap-1.5">
      {items.map((x, i) => <div key={i} className="flex gap-1.5"><input className={campo} value={x} onChange={(e) => onChange(items.map((y, j) => (j === i ? e.target.value : y)))} /><button title="Quitar" className="text-text-muted hover:text-red-600" onClick={() => onChange(items.filter((_, j) => j !== i))}><Trash2 size={13} /></button></div>)}
      {items.length < max && <button className="text-left text-xs text-accent" onClick={() => onChange([...items, ''])}>+ {ph}</button>}
    </div>
  )
}
function Pares({ items, onChange, a, b, max = 6 }: { items: { titulo: string; texto: string }[]; onChange: (x: { titulo: string; texto: string }[]) => void; a: string; b: string; max?: number }) {
  return (
    <div className="grid gap-2">
      {items.map((x, i) => <div key={i} className="grid gap-1 rounded-lg border border-border p-2"><div className="flex gap-1.5"><input className={campo} placeholder={a} value={x.titulo} onChange={(e) => onChange(items.map((y, j) => (j === i ? { ...y, titulo: e.target.value } : y)))} /><button title="Quitar" className="text-text-muted hover:text-red-600" onClick={() => onChange(items.filter((_, j) => j !== i))}><Trash2 size={13} /></button></div><textarea className={campo} rows={2} placeholder={b} value={x.texto} onChange={(e) => onChange(items.map((y, j) => (j === i ? { ...y, texto: e.target.value } : y)))} /></div>)}
      {items.length < max && <button className="text-left text-xs text-accent" onClick={() => onChange([...items, { titulo: '', texto: '' }])}>+ Agregar</button>}
    </div>
  )
}

function Editor({ id, volver }: { id: string; volver: () => void }) {
  const [d, setD] = useState<Detalle | null>(null)
  const [t, setT] = useState<LandingTextos>({})
  const [meta, setMeta] = useState({ titulo: '', estilo: 'editorial', objetivo: 'cotizar' as ObjetivoLanding, angulo: 'servicio' as AnguloLanding, wa_mensaje: '' })
  const [manual, setManual] = useState({ descripcion: '', categoria: '', ubicacion: '', precio: '', fotos: '', specs: '' })
  const [propuesta, setPropuesta] = useState<Partial<LandingTextos> | null>(null)
  const [ocupado, setOcupado] = useState('')
  const [error, setError] = useState('')
  const [faltan, setFaltan] = useState<string[]>([])
  const [aviso, setAviso] = useState('')

  const cargar = useCallback(async () => {
    const r = await api<Detalle>(`/api/landings/${id}`)
    setD(r); setT(r.landing.landing || {}); setMeta({ titulo: r.landing.titulo, estilo: r.landing.estilo, objetivo: r.landing.objetivo, angulo: r.landing.angulo || 'servicio', wa_mensaje: r.landing.wa_mensaje || '' })
    const m = r.landing.ficha_manual || {}
    setManual({ descripcion: m.descripcion || '', categoria: m.categoria || '', ubicacion: m.ubicacion || '', precio: m.precio?.valor ? String(m.precio.valor) : '', fotos: (m.fotos || []).join('\n'), specs: (m.specs || []).map((s) => `${s.etiqueta}: ${s.valor}`).join('\n') })
  }, [id])
  useEffect(() => { cargar().catch((e) => setError(e.message)) }, [cargar])

  if (!d) return error ? <p className="text-sm text-red-600">{error}</p> : <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>
  const l = d.landing, libre = !l.fuente_tabla
  const guardar = async () => {
    setOcupado('Guardando'); setError(''); setAviso('')
    try {
      const ficha_manual = libre ? {
        descripcion: manual.descripcion, categoria: manual.categoria, ubicacion: manual.ubicacion, precio: Number(manual.precio) > 0 ? { valor: Number(manual.precio) } : null,
        fotos: manual.fotos.split('\n').map((x) => x.trim()).filter(Boolean), specs: manual.specs.split('\n').map((x) => { const [a, ...b] = x.split(':'); return { etiqueta: (a || '').trim(), valor: b.join(':').trim() } }).filter((s) => s.etiqueta && s.valor),
      } : undefined
      await api(`/api/landings/${id}`, { method: 'PATCH', body: { ...meta, landing: t, ficha_manual } }); await cargar(); setAviso('Guardado.')
    } catch (e) { setError((e as Error).message) } finally { setOcupado('') }
  }
  const generar = async () => {
    if (!confirm(`La IA propondrá los textos a partir de la ficha.\nCosto típico ${usd(d.estimacion.tipico_usd)} (máximo ${usd(d.estimacion.maximo_usd)}). No escribe precios ni cifras. ¿Seguir?`)) return
    setOcupado('Generando textos'); setError('')
    try { const r = await api<{ textos: Partial<LandingTextos>; costo_usd: number }>(`/api/landings/${id}`, { body: { accion: 'generar', max_usd: d.estimacion.maximo_usd } }); setPropuesta(r.textos); setAviso(`Propuesta lista (costó ${usd(r.costo_usd)}). Revísala y acéptala si te sirve.`) } catch (e) { setError((e as Error).message) } finally { setOcupado('') }
  }
  const estado = async (e: 'borrador' | 'publicado' | 'archivado') => {
    setOcupado('Cambiando estado'); setError(''); setFaltan([])
    try { await guardar(); await api(`/api/landings/${id}`, { body: { accion: 'estado', estado: e } }); await cargar(); setAviso(e === 'publicado' ? 'Landing publicada.' : 'Estado actualizado.') } catch (x) { setError((x as Error).message); setFaltan((x as Error & { faltan?: string[] }).faltan || []) } finally { setOcupado('') }
  }
  const set = <K extends keyof LandingTextos>(k: K, v: LandingTextos[K]) => setT({ ...t, [k]: v })
  const L = (txt: string, hijo: React.ReactNode, ayuda?: string) => <label className="grid gap-1 text-xs text-text-muted"><span className="inline-flex items-center gap-1">{txt}{ayuda ? <Ayuda termino={ayuda} /> : null}</span>{hijo}</label>
  const enlaceUtm = `${d.url}?utm_source=facebook&utm_medium=paid&utm_campaign=${l.slug}`
  const fotosFicha = [...new Set([...(t.fotos?.galeria || []), ...d.ficha.fotos])]
  const m = d.metricas.reduce((a, x) => ({ vistas: a.vistas + x.vistas, clics: a.clics + x.clics, envios: a.envios + x.envios }), { vistas: 0, clics: 0, envios: 0 })

  return (
    <div className="max-w-5xl grid gap-5">
      <div><button className={botonSec} onClick={volver}><ArrowLeft size={13} />Landings</button></div>
      <PageHeader eyebrow={`${TIPOS_LANDING[l.tipo].nombre} · ${ESTADO[l.estado]}`} title={meta.titulo} subtitle={`${d.url}`} actions={<><a className={botonSec} href={d.url_vista_previa} target="_blank" rel="noreferrer">Ver vista previa<ExternalLink size={12} /></a>{l.estado === 'publicado' && <a className={botonSec} href={d.url} target="_blank" rel="noreferrer">Ver pública<ExternalLink size={12} /></a>}</>} />
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}{faltan.length > 0 && <ul className="mt-1 list-disc pl-5">{faltan.map((x) => <li key={x}>{x}</li>)}</ul>}</p>}
      {aviso && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{aviso}</p>}
      {ocupado && <p className="inline-flex items-center gap-2 rounded-lg bg-surface px-3 py-2 text-sm"><Loader2 size={14} className="animate-spin" />{ocupado}…</p>}

      <div className="grid gap-3 sm:grid-cols-4">
        {[['Vistas', m.vistas], ['Clics en botones', m.clics], ['Formularios', m.envios], ['De cada 100 vistas, formularios', m.vistas ? Math.round((m.envios / m.vistas) * 1000) / 10 : '—']].map(([a, b]) => <div key={String(a)} className="rounded-xl border border-border bg-white p-4"><p className="eyebrow">{a}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{b}</p></div>)}
      </div>

      <div className="rounded-xl border border-border bg-white p-5 grid gap-3">
        <h3 className="text-sm font-semibold">Qué muestra</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {L('Nombre interno', <input className={campo} value={meta.titulo} onChange={(e) => setMeta({ ...meta, titulo: e.target.value })} />)}
          {L('Ángulo: qué quieres lograr', <select className={campo} value={meta.angulo} onChange={(e) => setMeta({ ...meta, angulo: e.target.value as AnguloLanding, objetivo: ANGULOS[e.target.value as AnguloLanding].objetivo })}>{(Object.keys(ANGULOS) as AnguloLanding[]).map((a) => <option key={a} value={a}>{ANGULOS[a].nombre}</option>)}</select>, 'landing_angulo')}
        </div>
        <p className="text-xs text-text-muted">{ANGULOS[meta.angulo].descripcion} {ANGULOS[meta.angulo].requisitos.length ? `Para publicar necesita: ${ANGULOS[meta.angulo].requisitos.join('; ')}.` : ''}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {L('Diseño (cómo se ve)', <select className={campo} value={meta.estilo} onChange={(e) => setMeta({ ...meta, estilo: e.target.value })}>{d.estilos.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}</select>)}
          {L('Acción del botón', <select className={campo} value={meta.objetivo} onChange={(e) => setMeta({ ...meta, objetivo: e.target.value as ObjetivoLanding })}>{(Object.keys(OBJETIVOS) as ObjetivoLanding[]).map((o) => <option key={o} value={o}>{OBJETIVOS[o].nombre}</option>)}</select>)}
        </div>
        <p className="text-xs text-text-muted">{d.estilos.find((e) => e.id === meta.estilo)?.descripcion}</p>
        {L('Mensaje que viaja a WhatsApp (se le agrega la referencia de la landing)', <input className={campo} value={meta.wa_mensaje} onChange={(e) => setMeta({ ...meta, wa_mensaje: e.target.value })} placeholder={`Hola, quiero información de ${d.ficha.titulo}`} />)}
        <div className="rounded-lg bg-surface p-3 text-xs"><b>Ficha (viene del origen):</b> {d.ficha.titulo} · {d.ficha.precio?.etiqueta || 'sin precio'} · {d.ficha.fotos.length} fotos · {d.ficha.specs.length} características{!d.ficha.disponible && ' · NO disponible'}</div>
      </div>

      {libre && (
        <div className="rounded-xl border border-border bg-white p-5 grid gap-3">
          <h3 className="text-sm font-semibold">Datos de la ficha (landing libre)</h3>
          <div className="grid gap-3 sm:grid-cols-3">{L('Categoría', <input className={campo} value={manual.categoria} onChange={(e) => setManual({ ...manual, categoria: e.target.value })} />)}{L('Ubicación', <input className={campo} value={manual.ubicacion} onChange={(e) => setManual({ ...manual, ubicacion: e.target.value })} />)}{L('Precio en dólares (opcional)', <input className={campo} inputMode="decimal" value={manual.precio} onChange={(e) => setManual({ ...manual, precio: e.target.value })} />)}</div>
          {L('Descripción', <textarea className={campo} rows={3} value={manual.descripcion} onChange={(e) => setManual({ ...manual, descripcion: e.target.value })} />)}
          {L('Características (una por línea, «Etiqueta: valor»)', <textarea className={campo} rows={3} value={manual.specs} onChange={(e) => setManual({ ...manual, specs: e.target.value })} />)}
          {L('Fotos (enlaces https, uno por línea)', <textarea className={campo} rows={3} value={manual.fotos} onChange={(e) => setManual({ ...manual, fotos: e.target.value })} />)}
        </div>
      )}

      <div className="rounded-xl border border-border bg-white p-5 grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">Textos</h3><button className={botonSec} disabled={!!ocupado} onClick={generar}><Sparkles size={13} />Proponer textos con IA ({usd(d.estimacion.tipico_usd)})</button></div>
        {propuesta && (
          <div className="rounded-lg border border-accent/40 bg-accent/5 p-3 text-sm">
            <p className="font-medium">Propuesta de la IA</p>
            <p className="mt-1 text-xs text-text-muted">Titulares: {[propuesta.hero_titulo, ...(propuesta.hero_titulos || [])].filter(Boolean).join(' | ')}</p>
            <p className="text-xs text-text-muted">{propuesta.hero_subtitulo}</p>
            <p className="mt-1 text-xs text-text-muted">{(propuesta.beneficios || []).length} beneficios · {(propuesta.faq || []).length} preguntas · {(propuesta.proceso || []).length} pasos</p>
            <div className="mt-2 flex gap-2"><button className={boton} onClick={() => { setT({ ...t, ...Object.fromEntries(Object.entries(propuesta).filter(([, v]) => v !== undefined && !(Array.isArray(v) && !v.length))) }); setPropuesta(null); setAviso('Propuesta aplicada: revisa y guarda.') }}>Aceptar propuesta</button><button className={botonSec} onClick={() => setPropuesta(null)}>Descartar</button></div>
          </div>
        )}
        {L('Titular (habla del resultado, 6 a 12 palabras)', <input className={campo} value={t.hero_titulo || ''} onChange={(e) => set('hero_titulo', e.target.value)} />)}
        {L('Titulares alternativos (se prueban solos: cada visitante ve uno)', <Lista items={t.hero_titulos || []} onChange={(x) => set('hero_titulos', x)} ph="Agregar titular alternativo" max={3} />)}
        <div className="grid gap-3 sm:grid-cols-2">{L('Subtítulo', <textarea className={campo} rows={2} value={t.hero_subtitulo || ''} onChange={(e) => set('hero_subtitulo', e.target.value)} />)}{L('Promesa (una frase verificable)', <textarea className={campo} rows={2} value={t.promesa || ''} onChange={(e) => set('promesa', e.target.value)} />)}</div>
        {L('Beneficios (qué gana la persona)', <Pares items={t.beneficios || []} onChange={(x) => set('beneficios', x)} a="Beneficio" b="Explicación" max={6} />)}
        <div className="grid gap-3 sm:grid-cols-3">{L('Es para ti si…', <Lista items={t.para_quien || []} onChange={(x) => set('para_quien', x)} ph="Agregar" max={5} />)}{L('No es para ti si…', <Lista items={t.no_es_para || []} onChange={(x) => set('no_es_para', x)} ph="Agregar" max={3} />)}{L('Incluye', <Lista items={t.incluye || []} onChange={(x) => set('incluye', x)} ph="Agregar" max={6} />)}</div>
        {L('Cómo avanzamos (3 pasos)', <Pares items={t.proceso || []} onChange={(x) => set('proceso', x)} a="Paso" b="Qué pasa" max={4} />)}
        {L('Preguntas frecuentes', <div className="grid gap-2">{(t.faq || []).map((q, i) => <div key={i} className="grid gap-1 rounded-lg border border-border p-2"><div className="flex gap-1.5"><input className={campo} placeholder="Pregunta" value={q.q} onChange={(e) => set('faq', (t.faq || []).map((y, j) => (j === i ? { ...y, q: e.target.value } : y)))} /><button className="text-text-muted hover:text-red-600" onClick={() => set('faq', (t.faq || []).filter((_, j) => j !== i))}><Trash2 size={13} /></button></div><textarea className={campo} rows={2} placeholder="Respuesta" value={q.a} onChange={(e) => set('faq', (t.faq || []).map((y, j) => (j === i ? { ...y, a: e.target.value } : y)))} /></div>)}{(t.faq || []).length < 8 && <button className="text-left text-xs text-accent" onClick={() => set('faq', [...(t.faq || []), { q: '', a: '' }])}>+ Agregar pregunta</button>}</div>)}
        <div className="grid gap-3 sm:grid-cols-2">{L('Texto del botón (máx. 4 palabras)', <input className={campo} value={t.cta_texto || ''} onChange={(e) => set('cta_texto', e.target.value)} />)}{L('Garantía o promesa de servicio (solo si es real)', <input className={campo} value={t.garantia || ''} onChange={(e) => set('garantia', e.target.value)} />)}</div>
      </div>

      <DatosAngulo angulo={meta.angulo} t={t} set={set} />

      <div className="rounded-xl border border-border bg-white p-5 grid gap-3">
        <h3 className="text-sm font-semibold">Solo con datos reales</h3>
        <p className="text-xs text-text-muted">Estos bloques los escribes tú: la IA nunca los inventa. Una opinión o una cifra falsa daña tu credibilidad y puede costarte la cuenta de anuncios.</p>
        {L('Testimonios de clientes reales', <div className="grid gap-2">{(t.testimonios || []).map((x, i) => <div key={i} className="grid gap-1 rounded-lg border border-border p-2"><div className="flex gap-1.5"><input className={campo} placeholder="Nombre" value={x.nombre} onChange={(e) => set('testimonios', (t.testimonios || []).map((y, j) => (j === i ? { ...y, nombre: e.target.value } : y)))} /><input className={campo} placeholder="Cargo o lugar (opcional)" value={x.cargo || ''} onChange={(e) => set('testimonios', (t.testimonios || []).map((y, j) => (j === i ? { ...y, cargo: e.target.value } : y)))} /><button className="text-text-muted hover:text-red-600" onClick={() => set('testimonios', (t.testimonios || []).filter((_, j) => j !== i))}><Trash2 size={13} /></button></div><textarea className={campo} rows={2} placeholder="Lo que dijo" value={x.texto} onChange={(e) => set('testimonios', (t.testimonios || []).map((y, j) => (j === i ? { ...y, texto: e.target.value } : y)))} /></div>)}{(t.testimonios || []).length < 6 && <button className="text-left text-xs text-accent" onClick={() => set('testimonios', [...(t.testimonios || []), { nombre: '', texto: '' }])}>+ Agregar testimonio</button>}</div>)}
        {L('Cifras de tu empresa (ej. 120 proyectos entregados)', <div className="grid gap-2">{(t.cifras || []).map((x, i) => <div key={i} className="flex gap-1.5"><input className={campo} placeholder="Valor (ej. 120)" value={x.valor} onChange={(e) => set('cifras', (t.cifras || []).map((y, j) => (j === i ? { ...y, valor: e.target.value } : y)))} /><input className={campo} placeholder="Qué mide" value={x.etiqueta} onChange={(e) => set('cifras', (t.cifras || []).map((y, j) => (j === i ? { ...y, etiqueta: e.target.value } : y)))} /><button className="text-text-muted hover:text-red-600" onClick={() => set('cifras', (t.cifras || []).filter((_, j) => j !== i))}><Trash2 size={13} /></button></div>)}{(t.cifras || []).length < 4 && <button className="text-left text-xs text-accent" onClick={() => set('cifras', [...(t.cifras || []), { valor: '', etiqueta: '' }])}>+ Agregar cifra</button>}</div>)}
        <div className="grid gap-3 sm:grid-cols-2">{L('Urgencia real: qué vence (ej. Precio de lanzamiento hasta…)', <input className={campo} value={t.urgencia?.texto || ''} onChange={(e) => set('urgencia', { texto: e.target.value, hasta: t.urgencia?.hasta || '' })} />)}{L('Fecha y hora en que vence', <input type="datetime-local" className={campo} value={t.urgencia?.hasta ? new Date(new Date(t.urgencia.hasta).getTime() - 5 * 3600000).toISOString().slice(0, 16) : ''} onChange={(e) => set('urgencia', { texto: t.urgencia?.texto || '', hasta: e.target.value ? new Date(e.target.value + ':00-05:00').toISOString() : '' })} />)}</div>
      </div>

      {fotosFicha.length > 0 && (
        <div className="rounded-xl border border-border bg-white p-5 grid gap-3">
          <h3 className="text-sm font-semibold">Fotos</h3>
          <p className="text-xs text-text-muted">Toca una foto para elegirla como portada (marco verde) o como imagen de cierre (marco azul con Mayús). Las demás van a la galería. Ninguna lleva texto encima.</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">{fotosFicha.map((u) => <button key={u} onClick={(e) => set('fotos', { ...t.fotos, ...(e.shiftKey ? { cierre: u } : { hero: u }) })} className={`overflow-hidden rounded-lg border-2 ${t.fotos?.hero === u ? 'border-emerald-500' : t.fotos?.cierre === u ? 'border-sky-500' : 'border-transparent'}`}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={u} alt="" className="aspect-square w-full object-cover" /></button>)}</div>
        </div>
      )}

      <div className="rounded-xl border border-border bg-white p-5 grid gap-3">
        <h3 className="text-sm font-semibold">Enlace para tus anuncios</h3>
        <div className="flex gap-2"><input readOnly className={campo} value={enlaceUtm} /><button className={botonSec} onClick={() => navigator.clipboard.writeText(enlaceUtm)}>Copiar</button></div>
        <p className="text-xs text-text-muted">Cada contacto queda en el CRM con su campaña. Para Click-to-WhatsApp usa este enlace en el anuncio y el mensaje prellenado de Publicidad.</p>
      </div>

      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <button className={boton} disabled={!!ocupado} onClick={guardar}>Guardar cambios</button>
        {l.estado !== 'publicado' ? <button className={botonSec} disabled={!!ocupado || !d.es_admin} onClick={() => confirm('Publicar la landing: será visible para cualquier persona. ¿Seguir?') && estado('publicado')}>Publicar</button> : <button className={botonSec} disabled={!!ocupado || !d.es_admin} onClick={() => confirm('La landing dejará de verse. ¿Volver a borrador?') && estado('borrador')}>Volver a borrador</button>}
        {l.estado !== 'archivado' && <button className={botonSec} disabled={!!ocupado || !d.es_admin} onClick={() => estado('archivado')}>Archivar</button>}
      </div>
    </div>
  )
}
