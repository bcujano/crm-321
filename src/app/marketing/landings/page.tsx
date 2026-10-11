'use client'

// Landings: páginas públicas de venta para productos, servicios, propiedades y proyectos (misma idea y reglas que las de Academy).
// Se arman desde el Catálogo 321 o las propiedades: el precio y las fotos se leen de ahí. La IA propone textos (costo visible antes) y tú decides.
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ExternalLink, Loader2, Plus, Upload } from 'lucide-react'
import { PageHeader, Pills } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import ListaPro from '@/components/ListaPro'
import { getAuthHeaders } from '@/lib/auth-context'
import { supabase } from '@/lib/supabase'
import { toast } from '@/lib/toast'
import { directaDeDrive } from '@/lib/landings/url'
import { DISENOS } from '@/lib/landings/disenos'
import { ANGULOS, ANGULO_POR_DEFECTO, TIPOS_LANDING, type AnguloLanding, type MarcaLanding, type TipoLanding } from '@/lib/landings/tipos'
import type { FuenteListada } from '@/lib/landings/fuentes'
import type { Lectura } from '@/lib/hoy-lectura'

interface Fila { id: string; slug: string; titulo: string; tipo: TipoLanding; angulo?: AnguloLanding; estado: string; estilo: string; objetivo: string; url: string; updated_at: string; fuente_tabla: string | null; metricas_30d: { vistas: number; clics: number; envios: number } }

async function api<T = unknown>(url: string, o: { method?: string; body?: unknown } = {}): Promise<T> {
  const r = await fetch(url, { method: o.method || (o.body !== undefined ? 'POST' : 'GET'), headers: { ...(await getAuthHeaders()), ...(o.body !== undefined ? { 'Content-Type': 'application/json' } : {}) }, body: o.body !== undefined ? JSON.stringify(o.body) : undefined })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || `Error ${r.status}`)
  return j as T
}
const campo = 'w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm'
const boton = 'inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50'
const botonSec = 'inline-flex items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-50'
const ESTADO: Record<string, string> = { borrador: 'Borrador', publicado: 'Publicada', archivado: 'Archivada' }
const COLOR_ESTADO: Record<string, string> = { borrador: 'bg-gray-100 text-gray-700', publicado: 'bg-emerald-100 text-emerald-800', archivado: 'bg-slate-100 text-slate-500' }
const nombreDiseno = (id: string) => DISENOS.find((d) => d.id === id)?.nombre || id

export default function Landings() {
  const [filas, setFilas] = useState<Fila[] | null>(null)
  const [fuentes, setFuentes] = useState<FuenteListada[]>([])
  const [marca, setMarca] = useState<MarcaLanding | null>(null)
  const [sinTabla, setSinTabla] = useState(false)
  const router = useRouter()
  const [error, setError] = useState('')
  const [tab, setTab] = useState<'landings' | 'marca'>('landings')
  const cargar = useCallback(() => api<{ landings?: Fila[]; fuentes?: FuenteListada[]; marca?: MarcaLanding; sin_tabla?: boolean }>('/api/landings').then((r) => { if (r.sin_tabla) setSinTabla(true); else { setFilas(r.landings || []); setFuentes(r.fuentes || []); setMarca(r.marca || null) } }).catch((e) => setError(e.message)), [])
  useEffect(() => { cargar() }, [cargar])

  if (sinTabla) return <div className="max-w-2xl"><PageHeader eyebrow="Marketing" title="Landings" /><div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm">Falta aplicar la migración <b>050</b> en Supabase (el archivo <code>sql/PEGAR-048-049-050.sql</code> se pega en el SQL Editor).</div></div>

  const lecturas: Lectura[] = []
  if (marca && (!marca.nombre || !(marca.logo_url || marca.logo_blanco_url))) lecturas.push({ titulo: !marca.nombre ? 'Falta configurar la marca' : 'Las landings todavía no muestran tu logo', texto: 'Sube el logo (y la versión blanca para fondos oscuros) en la pestaña Marca: aparece en la cabecera de todas las landings.', fuente: 'Configuración de marca de landings.', tono: 'alerta', para: 'Administrador' })
  const pub = (filas || []).filter((f) => f.estado === 'publicado')
  const sinEnvios = pub.filter((f) => f.metricas_30d.vistas >= 50 && f.metricas_30d.envios === 0)
  if (sinEnvios.length) lecturas.push({ titulo: `${sinEnvios.length === 1 ? 'Una landing recibe' : `${sinEnvios.length} landings reciben`} visitas pero ningún formulario`, texto: 'Con más de 50 visitas y cero envíos en 30 días, el problema suele ser el titular, la oferta o el formulario, no el tráfico. Prueba otro titular o el diseño «Alta conversión», que pone el formulario en la primera pantalla.', fuente: 'Vistas y formularios de los últimos 30 días.', tono: 'alerta', para: 'Marketing', cruzar: { texto: 'Mira de qué anuncio llegan tus leads', href: '/marketing/publicidad' } })
  if (pub.length) lecturas.push({ titulo: 'Para medir cada landing, ponle un anuncio con su propio enlace', texto: 'Cada landing guarda de qué campaña llegó cada persona y cuántas la vieron, hicieron clic y dejaron sus datos. Usa el enlace con las marcas de campaña (utm) de la pestaña Anuncios de cada landing.', fuente: 'Contadores diarios y datos de campaña de cada contacto.', tono: 'dato', para: 'Marketing' })

  return (
    <div className="grid max-w-6xl gap-5">
      <PageHeader eyebrow="Marketing" title="Landings" subtitle="Páginas de venta para tus productos, servicios, propiedades y proyectos. Eliges qué quieres lograr (ángulo) y cómo se ve (diseño); los datos salen del Catálogo 321 y de Propiedades, y cada contacto llega al CRM con su campaña de origen." />
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <Lecturas items={lecturas} />
      <Pills value={tab} onChange={setTab} items={[{ id: 'landings', label: 'Landings' }, { id: 'marca', label: 'Marca' }]} />
      {tab === 'marca' && marca && <MarcaForm m={marca} guardar={async (m) => { await api('/api/landings', { body: { accion: 'marca', marca: m } }); await cargar() }} />}
      {tab === 'landings' && (
        <>
          <Nueva fuentes={fuentes} onCreada={(nid) => router.push(`/marketing/landings/${nid}`)} />
          {!filas ? <Loader2 className="animate-spin text-accent" /> : (
            <ListaPro<Fila>
              id="landings" items={filas} clave={(l) => l.id} nombrePlural="landings" placeholderBuscar="Buscar landing, producto, enlace…"
              buscar={(l) => `${l.titulo} ${l.slug} ${TIPOS_LANDING[l.tipo]?.nombre} ${ANGULOS[l.angulo || 'servicio']?.nombre} ${nombreDiseno(l.estilo)}`}
              href={(l) => `/marketing/landings/${l.id}`} agruparInicial="estado" ordenInicial={{ columna: 'actualizada', desc: true }}
              filtros={[
                { id: 'estado', titulo: 'Estado', botones: true, valor: (l) => l.estado, etiqueta: (v) => ESTADO[v] || v, orden: ['publicado', 'borrador', 'archivado'] },
                { id: 'tipo', titulo: 'Tipo', valor: (l) => l.tipo, etiqueta: (v) => TIPOS_LANDING[v as TipoLanding]?.nombre || v },
                { id: 'angulo', titulo: 'Ángulo', valor: (l) => l.angulo || 'servicio', etiqueta: (v) => ANGULOS[v as AnguloLanding]?.nombre || v },
                { id: 'diseno', titulo: 'Diseño', valor: (l) => l.estilo, etiqueta: nombreDiseno },
                { id: 'origen', titulo: 'Origen', valor: (l) => (l.fuente_tabla === 'catalogo_321' ? 'catalogo' : l.fuente_tabla === 'properties' ? 'propiedad' : 'libre'), etiqueta: (v) => ({ catalogo: 'Catálogo 321', propiedad: 'Propiedades', libre: 'Libre' } as Record<string, string>)[v] || v },
              ]}
              agrupar={[
                { id: 'estado', titulo: 'Estado', valor: (l) => l.estado, etiqueta: (v) => ESTADO[v] || v, orden: ['publicado', 'borrador', 'archivado'] },
                { id: 'tipo', titulo: 'Tipo', valor: (l) => l.tipo, etiqueta: (v) => TIPOS_LANDING[v as TipoLanding]?.nombre || v },
                { id: 'angulo', titulo: 'Ángulo', valor: (l) => l.angulo || 'servicio', etiqueta: (v) => ANGULOS[v as AnguloLanding]?.nombre || v },
                { id: 'diseno', titulo: 'Diseño', valor: (l) => l.estilo, etiqueta: nombreDiseno },
              ]}
              resumen={(v) => {
                const t = v.reduce((a, l) => ({ vistas: a.vistas + l.metricas_30d.vistas, clics: a.clics + l.metricas_30d.clics, envios: a.envios + l.metricas_30d.envios }), { vistas: 0, clics: 0, envios: 0 })
                return (
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {[['Landings en la vista', v.length, `${v.filter((l) => l.estado === 'publicado').length} publicadas`], ['Vistas (30 días)', t.vistas, 'de las landings mostradas'], ['Formularios (30 días)', t.envios, `${t.clics} clics en botones`], ['Conversión', t.vistas ? `${Math.round((t.envios / t.vistas) * 1000) / 10} %` : '—', 'formularios por cada 100 vistas']].map(([a, b, c]) => (
                      <div key={String(a)} className="rounded-xl border border-border bg-white p-4"><p className="eyebrow">{a}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{b}</p><p className="mt-0.5 text-[11px] text-text-muted">{c}</p></div>
                    ))}
                  </div>
                )
              }}
              columnas={[
                { id: 'nombre', titulo: 'Landing', orden: (l) => l.titulo.toLowerCase(), render: (l) => <div className="min-w-[220px]"><p className="font-medium leading-snug">{l.titulo}</p><p className="mt-0.5 text-xs text-text-muted">/l/{l.slug}</p></div> },
                { id: 'estado', titulo: 'Estado', orden: (l) => l.estado, render: (l) => <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${COLOR_ESTADO[l.estado] || ''}`}>{ESTADO[l.estado] || l.estado}</span> },
                { id: 'angulo', titulo: 'Ángulo', ocultarMovil: true, orden: (l) => l.angulo || '', render: (l) => <span className="text-xs">{ANGULOS[l.angulo || 'servicio']?.nombre}</span> },
                { id: 'diseno', titulo: 'Diseño', ocultarMovil: true, orden: (l) => nombreDiseno(l.estilo), render: (l) => <span className="text-xs">{nombreDiseno(l.estilo)}</span> },
                { id: 'tipo', titulo: 'Tipo', ocultarMovil: true, orden: (l) => l.tipo, render: (l) => <span className="text-xs text-text-muted">{TIPOS_LANDING[l.tipo]?.nombre}</span> },
                { id: 'vistas', titulo: 'Vistas', alinear: 'der', orden: (l) => l.metricas_30d.vistas, render: (l) => <span className="tabular-nums text-xs">{l.metricas_30d.vistas}</span> },
                { id: 'envios', titulo: 'Formularios', alinear: 'der', orden: (l) => l.metricas_30d.envios, render: (l) => <span className="tabular-nums text-xs">{l.metricas_30d.envios}</span> },
                { id: 'conv', titulo: 'Conv.', alinear: 'der', ocultarMovil: true, orden: (l) => (l.metricas_30d.vistas ? l.metricas_30d.envios / l.metricas_30d.vistas : null), render: (l) => <span className="tabular-nums text-xs">{l.metricas_30d.vistas ? `${Math.round((l.metricas_30d.envios / l.metricas_30d.vistas) * 1000) / 10} %` : '—'}</span> },
                { id: 'actualizada', titulo: 'Actualizada', ocultarMovil: true, orden: (l) => l.updated_at, render: (l) => <span className="whitespace-nowrap text-xs text-text-muted">{new Date(l.updated_at).toLocaleDateString('es-EC', { day: 'numeric', month: 'short', timeZone: 'America/Guayaquil' })}</span> },
                { id: 'ver', titulo: '', ocultarMovil: true, render: (l) => (l.estado === 'publicado' ? <a href={l.url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="text-accent" aria-label="Ver pública"><ExternalLink size={13} /></a> : null) },
              ]}
            />
          )}
        </>
      )}
    </div>
  )
}

function MarcaForm({ m, guardar }: { m: MarcaLanding; guardar: (m: MarcaLanding) => Promise<void> }) {
  const [f, setF] = useState(m)
  const [msg, setMsg] = useState('')
  const [subiendo, setSubiendo] = useState('')
  const claro = useRef<HTMLInputElement>(null), oscuro = useRef<HTMLInputElement>(null)
  const set = (k: keyof MarcaLanding, v: string) => setF({ ...f, [k]: v })
  const L = (t: string, k: keyof MarcaLanding, ph = '') => <label className="grid gap-1 text-xs text-text-muted">{t}<input className={campo} value={f[k]} placeholder={ph} onChange={(e) => set(k, e.target.value)} /></label>
  const subir = async (archivo: File | undefined, campoLogo: 'logo_url' | 'logo_blanco_url') => {
    if (!archivo) return
    setSubiendo(campoLogo); setMsg('')
    try {
      const firma = await api<{ path: string; token: string; bucket: string; url: string }>('/api/landings', { body: { accion: 'logo_firmar', nombre: archivo.name, mime: archivo.type } })
      const { error } = await supabase.storage.from(firma.bucket).uploadToSignedUrl(firma.path, firma.token, archivo, { contentType: archivo.type })
      if (error) throw new Error(error.message)
      set(campoLogo, firma.url); toast.success('Logo subido: guarda la marca para aplicarlo')
    } catch (e) { setMsg((e as Error).message) } finally { setSubiendo('') }
  }
  const Logo = ({ titulo, campoLogo, fondo, refInput }: { titulo: string; campoLogo: 'logo_url' | 'logo_blanco_url'; fondo: string; refInput: React.RefObject<HTMLInputElement | null> }) => {
    const url = directaDeDrive(f[campoLogo])
    return (
      <div className="grid gap-2">
        <p className="text-xs font-medium text-text-muted">{titulo}</p>
        <div className="flex h-20 items-center justify-center rounded-lg border border-border" style={{ background: fondo }}>{/* eslint-disable-next-line @next/next/no-img-element */}{url ? <img src={url} alt="" referrerPolicy="no-referrer" className="max-h-14 max-w-[80%] object-contain" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none' }} /> : <span className="text-xs text-text-muted">Sin logo</span>}</div>
        <input ref={refInput} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" onChange={(e) => subir(e.target.files?.[0], campoLogo)} />
        <button type="button" disabled={!!subiendo} onClick={() => refInput.current?.click()} className={botonSec}>{subiendo === campoLogo ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}Subir logo</button>
        <input className={campo} value={f[campoLogo]} placeholder="…o pega un enlace https:// (los de Google Drive se convierten solos)" onChange={(e) => set(campoLogo, e.target.value)} />
      </div>
    )
  }
  return (
    <div className="grid max-w-3xl gap-4 rounded-xl border border-border bg-white p-5">
      <p className="text-xs text-text-muted">Estos datos se usan en todas las landings: el nombre, el WhatsApp al que escribe la gente, los colores y el logo de la cabecera. Sube el logo normal (para fondos claros) y la versión blanca (para los diseños oscuros).</p>
      <div className="grid gap-4 sm:grid-cols-2"><Logo titulo="Logo para fondos claros" campoLogo="logo_url" fondo="#ffffff" refInput={claro} /><Logo titulo="Logo blanco para fondos oscuros" campoLogo="logo_blanco_url" fondo="#111827" refInput={oscuro} /></div>
      <div className="grid gap-3 sm:grid-cols-2">{L('Nombre de la empresa', 'nombre')}{L('WhatsApp (con código de país, ej. 593…)', 'whatsapp')}{L('Color principal', 'color_primario', '#111827')}{L('Color del botón', 'color_acento', '#e8501c')}{L('Política de privacidad (enlace)', 'privacidad_url')}{L('Términos (enlace)', 'terminos_url')}</div>
      {msg && <p className="text-sm text-red-600">{msg}</p>}
      <div><button className={boton} onClick={async () => { try { await guardar(f); toast.success('Marca guardada') } catch (e) { setMsg((e as Error).message) } }}>Guardar marca</button></div>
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
  const ejemplo = async (a: AnguloLanding) => { setCargando(true); try { const r = await api<{ id: string }>('/api/landings', { body: { accion: 'crear_ejemplo', angulo: a } }); onCreada(r.id) } catch (e) { setError((e as Error).message); setCargando(false) } }
  if (!abierto) return <div className="flex flex-wrap items-center gap-2"><button className={boton} onClick={() => setAbierto(true)}><Plus size={13} />Nueva landing</button><Link href="#ejemplos" onClick={(e) => { e.preventDefault(); setAbierto(true) }} className="text-xs text-text-muted underline">o empieza desde un ejemplo</Link></div>
  const f = fuentes.find((x) => `${x.tabla}:${x.id}` === sel)
  return (
    <div className="grid gap-4 rounded-xl border border-border bg-white p-5">
      <h3 className="text-sm font-semibold">¿De qué es la landing?</h3>
      <select className={campo} value={sel} onChange={(e) => { setSel(e.target.value); const x = fuentes.find((y) => `${y.tabla}:${y.id}` === e.target.value); if (x) { setTitulo(x.titulo); setTipo(x.tipo); setAngulo(ANGULO_POR_DEFECTO[x.tipo]) } }}>
        <option value="libre">Libre (sin producto de origen: escribo los datos a mano; ideal para un proyecto)</option>
        <optgroup label="Catálogo 321">{fuentes.filter((x) => x.tabla === 'catalogo_321').map((x) => <option key={x.id} value={`${x.tabla}:${x.id}`}>{x.titulo} · {x.categoria}</option>)}</optgroup>
        <optgroup label="Propiedades">{fuentes.filter((x) => x.tabla === 'properties').map((x) => <option key={x.id} value={`${x.tabla}:${x.id}`}>{x.titulo}</option>)}</optgroup>
      </select>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-xs text-text-muted">Nombre interno<input className={campo} value={titulo} onChange={(e) => setTitulo(e.target.value)} /></label>
        <label className="grid gap-1 text-xs text-text-muted">Tipo<select className={campo} value={tipo} onChange={(e) => { setTipo(e.target.value as TipoLanding); setAngulo(ANGULO_POR_DEFECTO[e.target.value as TipoLanding]) }} disabled={!!f}>{(Object.keys(TIPOS_LANDING) as TipoLanding[]).map((t) => <option key={t} value={t}>{TIPOS_LANDING[t].nombre}</option>)}</select></label>
      </div>
      <div className="grid gap-2">
        <p className="inline-flex items-center gap-1 text-xs font-medium text-text-muted">¿Qué quieres lograr? (el ángulo; el diseño se elige después) <Ayuda termino="landing_angulo" /></p>
        <div className="grid gap-2 sm:grid-cols-2">
          {(Object.keys(ANGULOS) as AnguloLanding[]).filter((a) => ANGULOS[a].tipos.includes(tipo) || a === angulo).map((a) => (
            <button key={a} type="button" onClick={() => setAngulo(a)} className={`rounded-lg border p-3 text-left ${angulo === a ? 'border-accent ring-2 ring-accent/20' : 'border-border'}`}><b className="text-sm">{ANGULOS[a].nombre}</b><p className="mt-1 text-xs text-text-muted">{ANGULOS[a].descripcion}</p></button>
          ))}
        </div>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2"><button className={boton} disabled={cargando || titulo.trim().length < 3} onClick={async () => { setCargando(true); setError(''); try { const r = await api<{ id: string }>('/api/landings', { body: { titulo, tipo, angulo, fuente_tabla: f?.tabla, fuente_id: f?.id } }); onCreada(r.id) } catch (e) { setError((e as Error).message); setCargando(false) } }}>Crear y editar</button><button className={botonSec} onClick={() => setAbierto(false)}>Cancelar</button></div>
      <div id="ejemplos" className="rounded-lg bg-surface-alt p-3">
        <p className="text-sm font-medium">¿Quieres ver cómo queda antes de escribir nada?</p>
        <p className="mt-1 text-xs text-text-muted">Crea una landing de EJEMPLO con datos de relleno marcados «(ejemplo)» y mira cómo cambia la página con cada ángulo y con cada uno de los 10 diseños. No se puede publicar mientras tenga datos de ejemplo.</p>
        <div className="mt-2 flex flex-wrap gap-2">{(Object.keys(ANGULOS) as AnguloLanding[]).map((a) => <button key={a} disabled={cargando} onClick={() => ejemplo(a)} className={botonSec}>{ANGULOS[a].nombre}</button>)}</div>
      </div>
    </div>
  )
}
