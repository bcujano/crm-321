'use client'

// Landings de 321: páginas públicas de venta para productos, servicios y propiedades (misma idea y reglas que las de Academy).
// Se arman desde el Catálogo 321 o las propiedades: el precio y las fotos se leen de ahí. La IA propone textos (costo visible antes) y tú decides.
import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Plus } from 'lucide-react'
import { PageHeader, Pills } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { getAuthHeaders } from '@/lib/auth-context'
import { ANGULOS, ANGULO_POR_DEFECTO, OBJETIVOS, TIPOS_LANDING, type AnguloLanding, type Ficha, type Landing, type LandingTextos, type MarcaLanding, type ObjetivoLanding, type TipoLanding } from '@/lib/landings/tipos'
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
  const router = useRouter()
  const [error, setError] = useState('')
  const [tab, setTab] = useState<'landings' | 'marca'>('landings')
  const cargar = useCallback(() => api<{ landings?: Fila[]; fuentes?: FuenteListada[]; marca?: MarcaLanding; sin_tabla?: boolean }>('/api/landings').then((r) => { if (r.sin_tabla) setSinTabla(true); else { setFilas(r.landings || []); setFuentes(r.fuentes || []); setMarca(r.marca || null) } }).catch((e) => setError(e.message)), [])
  useEffect(() => { cargar() }, [cargar])

  if (sinTabla) return <div className="max-w-2xl"><PageHeader eyebrow="Marketing" title="Landings" /><div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm">Falta aplicar la migración <b>050</b> en Supabase (el archivo <code>sql/050_landings.sql</code> se pega en el SQL Editor).</div></div>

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
          <Nueva fuentes={fuentes} onCreada={(nid) => router.push(`/marketing/landings/${nid}`)} />
          <div className="grid gap-3">
            {!filas ? <Loader2 className="animate-spin text-accent" /> : filas.length === 0 ? <p className="text-sm text-text-muted">Todavía no hay landings.</p> : filas.map((l) => (
              <button key={l.id} onClick={() => router.push(`/marketing/landings/${l.id}`)} className="rounded-xl border border-border bg-white p-4 text-left hover:border-accent">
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
