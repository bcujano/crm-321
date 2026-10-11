'use client'

// Editor de una landing. Mismo esquema que el editor de cursos de Academy: encabezado con «Guardar», pestañas (Datos · Contenido · Landing · Anuncios · Publicar),
// y en la pestaña Landing: estilo (10 diseños) y colores que se ven AL INSTANTE en la vista previa, copiar el estilo de una pieza, fotos por sección y textos.
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Copy, ExternalLink, Loader2, Save, Sparkles, Upload, X } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { getAuthHeaders } from '@/lib/auth-context'
import { supabase } from '@/lib/supabase'
import { toast } from '@/lib/toast'
import { ANGULOS, OBJETIVOS, TIPOS_LANDING, type AnguloLanding, type Ficha, type Landing, type LandingTextos, type ObjetivoLanding } from '@/lib/landings/tipos'
import DatosAngulo, { PasosRecorrido } from '../DatosAngulo'

interface Detalle {
  landing: Landing; ficha: Ficha; url: string; url_vista_previa: string; estimacion: { tipico_usd: number; maximo_usd: number }
  metricas: { dia: string; titular_idx: number; vistas: number; clics: number; envios: number }[]
  estilos: { id: string; nombre: string; descripcion: string }[]; es_admin: boolean; marca_ok: boolean
  verificacion: { ok: boolean; faltan: string[] }; pixel_id: string | null
}
const TABS = ['Datos', 'Contenido', 'Landing', 'Anuncios', 'Publicar'] as const
type Tab = typeof TABS[number]
const entrada = 'w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent/20'
const lineas = (v: string) => v.split('\n').map((x) => x.trim()).filter(Boolean)
const par = (v: string) => lineas(v).map((x) => { const [a, ...b] = x.split('|'); return { titulo: a.trim(), texto: b.join('|').trim() } }).filter((p) => p.titulo)
const usd = (x: number) => `$${x < 0.01 ? x.toFixed(4) : x.toFixed(2)}`.replace('.', ',')
const ESTADO: Record<string, string> = { borrador: 'Borrador', publicado: 'Publicada', archivado: 'Archivada' }

async function api<T = unknown>(url: string, o: { method?: string; body?: unknown } = {}): Promise<T> {
  const r = await fetch(url, { method: o.method || (o.body !== undefined ? 'POST' : 'GET'), headers: { ...(await getAuthHeaders()), ...(o.body !== undefined ? { 'Content-Type': 'application/json' } : {}) }, body: o.body !== undefined ? JSON.stringify(o.body) : undefined })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) { const e = new Error(j.error || `Error ${r.status}`) as Error & { faltan?: string[] }; e.faltan = j.faltan; throw e }
  return j as T
}
function Campo({ label, children, ayuda }: { label: string; children: React.ReactNode; ayuda?: string }) {
  return <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">{label} {ayuda && <Ayuda termino={ayuda} />}</span>{children}</label>
}

export default function EditorLanding() {
  const { id } = useParams<{ id: string }>()
  const [d, setD] = useState<Detalle | null>(null)
  const [l, setL] = useState<Landing | null>(null)
  const [manual, setManual] = useState({ descripcion: '', categoria: '', ubicacion: '', precio: '', fotos: '', specs: '' })
  const [tab, setTab] = useState<Tab>('Datos')
  const [sucio, setSucio] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [refresco, setRefresco] = useState(0)

  const cargar = useCallback(async () => {
    try {
      const r = await api<Detalle>(`/api/landings/${id}`)
      setD(r); setL(r.landing); setSucio(false)
      const m = r.landing.ficha_manual || {}
      setManual({ descripcion: m.descripcion || '', categoria: m.categoria || '', ubicacion: m.ubicacion || '', precio: m.precio?.valor ? String(m.precio.valor) : '', fotos: (m.fotos || []).join('\n'), specs: (m.specs || []).map((s) => `${s.etiqueta}: ${s.valor}`).join('\n') })
    } catch (e) { setError((e as Error).message) }
  }, [id])
  useEffect(() => { cargar() }, [cargar])

  const cambiar = (p: Partial<Landing>) => { setL((x) => (x ? { ...x, ...p } : x)); setSucio(true) }
  const cambiarTextos = (p: Partial<LandingTextos>) => { if (l) cambiar({ landing: { ...l.landing, ...p } }) }
  const setT = <K extends keyof LandingTextos>(k: K, v: LandingTextos[K]) => cambiarTextos({ [k]: v } as Partial<LandingTextos>)

  const guardar = async () => {
    if (!l) return
    setGuardando(true)
    try {
      const libre = !l.fuente_tabla
      const ficha_manual = libre ? {
        descripcion: manual.descripcion, categoria: manual.categoria, ubicacion: manual.ubicacion, precio: Number(manual.precio) > 0 ? { valor: Number(manual.precio) } : null,
        fotos: lineas(manual.fotos), specs: lineas(manual.specs).map((x) => { const [a, ...b] = x.split(':'); return { etiqueta: (a || '').trim(), valor: b.join(':').trim() } }).filter((s) => s.etiqueta && s.valor),
      } : undefined
      await api(`/api/landings/${id}`, { method: 'PATCH', body: { titulo: l.titulo, estilo: l.estilo, objetivo: l.objetivo, angulo: l.angulo, wa_mensaje: l.wa_mensaje || '', landing: l.landing, ficha_manual } })
      await cargar(); setRefresco((x) => x + 1); toast.success('Guardado')
    } catch (e) { toast.error((e as Error).message) } finally { setGuardando(false) }
  }

  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (!d || !l) return <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>
  const admin = d.es_admin, t = l.landing

  return (
    <div>
      <PageHeader eyebrow={<Link href="/marketing/landings" className="hover:text-accent">← Landings</Link>} title={l.titulo}
        subtitle={<>{TIPOS_LANDING[l.tipo].nombre} · {ANGULOS[l.angulo || 'servicio'].nombre} · Estado: <b>{ESTADO[l.estado]}</b></>}
        actions={<button onClick={guardar} disabled={!sucio || guardando} className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-40">{guardando ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}{sucio ? 'Guardar cambios' : 'Guardado'}</button>} />

      <div className="mb-5 flex flex-wrap gap-1 border-b border-border">
        {TABS.map((x) => <button key={x} onClick={() => setTab(x)} className={`-mb-px border-b-2 px-3.5 py-2 text-sm ${tab === x ? 'border-accent font-medium text-accent' : 'border-transparent text-text-muted hover:text-text'}`}>{x}</button>)}
      </div>

      {tab === 'Datos' && <TabDatos l={l} d={d} cambiar={cambiar} manual={manual} setManual={(m) => { setManual(m); setSucio(true) }} />}
      {tab === 'Contenido' && (
        <div className="grid max-w-4xl gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-border bg-white p-4">
            <p className="max-w-xl text-xs text-text-muted">¿Quieres ver cómo se llena este ángulo? Carga datos de EJEMPLO (solo completa lo que está vacío; llevan «(ejemplo)» y no se puede publicar mientras queden).</p>
            <button type="button" className="rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium" onClick={async () => { try { const r = await api<{ textos: LandingTextos }>(`/api/landings/${id}`, { body: { accion: 'ejemplo' } }); const e = r.textos as Record<string, unknown>, cur = l.landing as Record<string, unknown>; const nuevo: Record<string, unknown> = { ...cur }; for (const k of Object.keys(e)) { const v = cur[k]; if (v == null || v === '' || (Array.isArray(v) && !v.length)) nuevo[k] = e[k]; else if (k === 'fotos') nuevo.fotos = { ...(e.fotos as object), ...(v as object) } }; cambiar({ landing: nuevo as LandingTextos }); toast.success('Datos de ejemplo cargados: revísalos y guarda para verlos en la vista previa') } catch (x) { toast.error((x as Error).message) } }}>Cargar datos de ejemplo</button>
          </div>
          <DatosAngulo angulo={l.angulo || 'servicio'} t={t} set={setT} fotos={[...new Set([...(t.fotos?.hero ? [t.fotos.hero] : []), ...(t.fotos?.galeria || []), ...(t.fotos?.planos || []), ...d.ficha.fotos])]} />
          <SoloReales t={t} set={setT} />
        </div>
      )}
      {tab === 'Landing' && <TabLanding l={l} d={d} id={id} cambiar={cambiar} cambiarTextos={cambiarTextos} sucio={sucio} refresco={refresco} />}
      {tab === 'Anuncios' && <TabAnuncios l={l} d={d} />}
      {tab === 'Publicar' && <TabPublicar l={l} d={d} id={id} sucio={sucio} recargar={async () => { await cargar(); setRefresco((x) => x + 1) }} admin={admin} />}
    </div>
  )
}

function TabDatos({ l, d, cambiar, manual, setManual }: { l: Landing; d: Detalle; cambiar: (p: Partial<Landing>) => void; manual: { descripcion: string; categoria: string; ubicacion: string; precio: string; fotos: string; specs: string }; setManual: (m: { descripcion: string; categoria: string; ubicacion: string; precio: string; fotos: string; specs: string }) => void }) {
  const ang = ANGULOS[l.angulo || 'servicio']
  const libre = !l.fuente_tabla
  return (
    <div className="grid max-w-4xl gap-5">
      <div className="grid gap-4 rounded-xl border border-border bg-white p-5">
        <h2 className="font-semibold">Qué quieres lograr</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo label="Nombre interno"><input className={entrada} value={l.titulo} onChange={(e) => cambiar({ titulo: e.target.value })} /></Campo>
          <Campo label="Ángulo: qué quieres lograr con la página" ayuda="landing_angulo">
            <select className={entrada} value={l.angulo || 'servicio'} onChange={(e) => cambiar({ angulo: e.target.value as AnguloLanding, objetivo: ANGULOS[e.target.value as AnguloLanding].objetivo })}>{(Object.keys(ANGULOS) as AnguloLanding[]).map((a) => <option key={a} value={a}>{ANGULOS[a].nombre}</option>)}</select>
          </Campo>
        </div>
        <p className="rounded-lg bg-surface-alt p-3 text-xs text-text-muted">{ang.descripcion}{ang.requisitos.length ? ` Para publicar necesita: ${ang.requisitos.join('; ')}.` : ''} El ángulo no cambia el diseño: eso se elige en la pestaña Landing.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo label="Acción del botón"><select className={entrada} value={l.objetivo} onChange={(e) => cambiar({ objetivo: e.target.value as ObjetivoLanding })}>{(Object.keys(OBJETIVOS) as ObjetivoLanding[]).map((o) => <option key={o} value={o}>{OBJETIVOS[o].nombre}</option>)}</select></Campo>
          <Campo label="Mensaje con el que se abre el WhatsApp (se le agrega la referencia de la landing)"><input className={entrada} value={l.wa_mensaje || ''} onChange={(e) => cambiar({ wa_mensaje: e.target.value })} placeholder={`Hola, quiero información de ${d.ficha.titulo}`} /></Campo>
        </div>
      </div>

      <div className="grid gap-3 rounded-xl border border-border bg-white p-5">
        <h2 className="font-semibold">Ficha: de dónde salen los datos</h2>
        <div className="rounded-lg bg-surface-alt p-3 text-sm">
          <p><b>{d.ficha.titulo}</b>{d.ficha.categoria ? ` · ${d.ficha.categoria}` : ''}</p>
          <p className="mt-1 text-xs text-text-muted">{d.ficha.precio?.etiqueta || 'Sin precio'} · {d.ficha.fotos.length} fotos · {d.ficha.specs.length} características{d.ficha.ubicacion ? ` · ${d.ficha.ubicacion}` : ''}{!d.ficha.disponible ? ' · NO disponible' : ''}</p>
        </div>
        {libre ? (
          <>
            <p className="text-xs text-text-muted">Esta landing no tiene un producto o propiedad de origen: escribe aquí sus datos.</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <Campo label="Categoría"><input className={entrada} value={manual.categoria} onChange={(e) => setManual({ ...manual, categoria: e.target.value })} /></Campo>
              <Campo label="Ubicación"><input className={entrada} value={manual.ubicacion} onChange={(e) => setManual({ ...manual, ubicacion: e.target.value })} /></Campo>
              <Campo label="Precio en dólares (opcional)"><input className={entrada} inputMode="decimal" value={manual.precio} onChange={(e) => setManual({ ...manual, precio: e.target.value })} /></Campo>
            </div>
            <Campo label="Descripción"><textarea rows={3} className={entrada} value={manual.descripcion} onChange={(e) => setManual({ ...manual, descripcion: e.target.value })} /></Campo>
            <Campo label="Características (una por línea, «Etiqueta: valor»)"><textarea rows={3} className={entrada} value={manual.specs} onChange={(e) => setManual({ ...manual, specs: e.target.value })} /></Campo>
            <Campo label="Fotos (enlaces https, uno por línea; también puedes subirlas en la pestaña Landing)"><textarea rows={3} className={entrada} value={manual.fotos} onChange={(e) => setManual({ ...manual, fotos: e.target.value })} /></Campo>
          </>
        ) : <p className="text-xs text-text-muted">El precio, las fotos y las características se leen del {l.fuente_tabla === 'properties' ? 'módulo de Propiedades' : 'Catálogo 321'} cada vez: si cambian allá, cambian aquí. {l.fuente_tabla === 'properties' ? <Link href={`/properties/${l.fuente_id}`} className="text-accent underline">Editar la propiedad</Link> : <Link href="/catalogo-321" className="text-accent underline">Editar en el Catálogo 321</Link>}</p>}
      </div>
    </div>
  )
}

function SoloReales({ t, set }: { t: LandingTextos; set: <K extends keyof LandingTextos>(k: K, v: LandingTextos[K]) => void }) {
  return (
    <div className="grid gap-4 rounded-xl border border-border bg-white p-5">
      <div><h2 className="font-semibold">Solo con datos reales</h2><p className="mt-1 text-xs text-text-muted">Estos bloques los escribes tú: la IA nunca los inventa. Una opinión, una cifra o una urgencia falsa daña tu credibilidad y puede costarte la cuenta de anuncios.</p></div>
      <Campo label="Testimonios de clientes reales (formato: Nombre | Cargo o lugar | Lo que dijo, una por línea)"><textarea rows={3} className={entrada} value={(t.testimonios || []).map((x) => `${x.nombre} | ${x.cargo || ''} | ${x.texto}`).join('\n')} onChange={(e) => set('testimonios', lineas(e.target.value).map((x) => { const [n, c, ...r] = x.split('|'); return { nombre: (n || '').trim(), cargo: (c || '').trim() || undefined, texto: r.join('|').trim() } }).filter((x) => x.nombre && x.texto))} /></Campo>
      <Campo label="Cifras de tu empresa (formato: 120 | proyectos entregados, una por línea, máximo 4)"><textarea rows={2} className={entrada} value={(t.cifras || []).map((x) => `${x.valor} | ${x.etiqueta}`).join('\n')} onChange={(e) => set('cifras', lineas(e.target.value).slice(0, 4).map((x) => { const [v, ...r] = x.split('|'); return { valor: v.trim(), etiqueta: r.join('|').trim() } }).filter((x) => x.valor && x.etiqueta))} /></Campo>
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo label="Urgencia real: qué vence (ej. Precio de lanzamiento hasta…)"><input className={entrada} value={t.urgencia?.texto || ''} onChange={(e) => set('urgencia', { texto: e.target.value, hasta: t.urgencia?.hasta || '' })} /></Campo>
        <Campo label="Fecha y hora en que vence"><input type="datetime-local" className={entrada} value={t.urgencia?.hasta ? new Date(new Date(t.urgencia.hasta).getTime() - 5 * 3600000).toISOString().slice(0, 16) : ''} onChange={(e) => set('urgencia', { texto: t.urgencia?.texto || '', hasta: e.target.value ? new Date(e.target.value + ':00-05:00').toISOString() : '' })} /></Campo>
      </div>
      <Campo label="Garantía o promesa de servicio (solo si es real)"><input className={entrada} value={t.garantia || ''} onChange={(e) => set('garantia', e.target.value)} /></Campo>
    </div>
  )
}

type Selector = null | 'hero' | 'cierre' | 'galeria' | 'referencia' | 'planos'

function TabLanding({ l, d, id, cambiar, cambiarTextos, sucio, refresco }: { l: Landing; d: Detalle; id: string; cambiar: (p: Partial<Landing>) => void; cambiarTextos: (p: Partial<LandingTextos>) => void; sucio: boolean; refresco: number }) {
  const t = l.landing
  const [selector, setSelector] = useState<Selector>(null)
  const [referencia, setReferencia] = useState('')
  const [sugerencia, setSugerencia] = useState<{ estilo: string; color_acento: string; color_primario: string; razon: string } | null>(null)
  const [propuesta, setPropuesta] = useState<Partial<LandingTextos> | null>(null)
  const [ocupado, setOcupado] = useState('')
  const base = typeof window !== 'undefined' ? '' : ''
  const acento = t.color_acento || '', primario = t.color_primario || ''
  const urlVP = `${base}/l/${l.slug}?vp=${l.token_vista_previa}&estilo=${l.estilo}${acento ? `&acento=${encodeURIComponent(acento)}` : ''}${primario ? `&primario=${encodeURIComponent(primario)}` : ''}`
  const galeria = t.fotos?.galeria || []

  const proponer = async () => {
    if (!confirm(`La IA propondrá los textos a partir de la ficha y del ángulo «${ANGULOS[l.angulo || 'servicio'].nombre}».\nCosto típico ${usd(d.estimacion.tipico_usd)} (máximo ${usd(d.estimacion.maximo_usd)}). No escribe precios ni cifras. ¿Seguir?`)) return
    setOcupado('Generando textos')
    try { const r = await api<{ textos: Partial<LandingTextos>; costo_usd: number }>(`/api/landings/${id}`, { body: { accion: 'generar', max_usd: d.estimacion.maximo_usd } }); setPropuesta(r.textos); toast.success(`Propuesta lista (costó ${usd(r.costo_usd)}). Revísala y acéptala si te sirve.`) } catch (e) { toast.error((e as Error).message) } finally { setOcupado('') }
  }
  const analizar = async () => {
    if (!referencia) return
    if (!confirm('La IA mirará la pieza y sugerirá un diseño y colores. Cuesta unos $0,002. ¿Seguir?')) return
    setOcupado('Analizando la pieza')
    try { const r = await api<{ sugerencia: typeof sugerencia }>(`/api/landings/${id}`, { body: { accion: 'estilo', url: referencia } }); setSugerencia(r.sugerencia) } catch (e) { toast.error((e as Error).message) } finally { setOcupado('') }
  }
  const F = ({ titulo, ayuda, valor, onElegir, onQuitar }: { titulo: string; ayuda: string; valor?: string; onElegir: () => void; onQuitar: () => void }) => (
    <div className="flex items-start gap-3">
      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-alt">{/* eslint-disable-next-line @next/next/no-img-element */}{valor ? <img src={valor} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center p-1 text-center text-[10px] text-text-muted">Automática</span>}</div>
      <div className="min-w-0 flex-1"><p className="text-sm font-medium">{titulo}</p><p className="text-xs text-text-muted">{ayuda}</p>
        <div className="mt-1.5 flex gap-2"><button type="button" onClick={onElegir} className="rounded-lg border border-border px-3 py-1 text-xs">{valor ? 'Cambiar' : 'Elegir'}</button>{valor && <button type="button" onClick={onQuitar} className="px-2 py-1 text-xs text-text-muted">Quitar</button>}</div></div>
    </div>
  )

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_1.1fr]">
      <div className="grid gap-5">
        <div className="rounded-xl border border-border bg-white p-5">
          <h2 className="mb-1 font-semibold">Diseño de la landing</h2>
          <p className="mb-3 text-xs text-text-muted">Al elegir un diseño la vista previa cambia al instante (sin guardar). Recuerda guardar para dejarlo. El diseño no cambia lo que dice la página ni su objetivo: eso lo decide el ángulo.</p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {d.estilos.map((e) => <button key={e.id} type="button" onClick={() => cambiar({ estilo: e.id })} className={`rounded-lg border p-3 text-left ${l.estilo === e.id ? 'border-accent ring-2 ring-accent/20' : 'border-border'}`}><b className="text-sm">{e.nombre}</b><p className="mt-1 text-xs text-text-muted">{e.descripcion}</p></button>)}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Campo label="Color de acento"><input type="color" className="h-10 w-full rounded-lg border border-border" value={acento || '#e8501c'} onChange={(e) => cambiarTextos({ color_acento: e.target.value })} /></Campo>
            <Campo label="Color principal"><input type="color" className="h-10 w-full rounded-lg border border-border" value={primario || '#111827'} onChange={(e) => cambiarTextos({ color_primario: e.target.value })} /></Campo>
          </div>
          <p className="mt-1 text-[11px] text-text-muted">Algunos diseños tienen su paleta propia (Lujo, Aurora, Vibrante, Tecnológico…) y solo usan el acento en botones y detalles.</p>
          <div className="mt-4 grid gap-2 rounded-lg bg-surface-alt p-3">
            <p className="text-sm font-medium">Copiar el estilo de una pieza (flyer, anuncio o render)</p>
            <p className="text-xs text-text-muted">Elige una imagen y la IA mira su estilo y sus colores para sugerirte el diseño. Cuesta centavos y te lo mostramos antes.</p>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setSelector('referencia')} className="rounded-lg border border-border bg-white px-3 py-2 text-sm">{referencia ? 'Referencia elegida ✓' : 'Elegir referencia'}</button>
              {referencia && <button type="button" onClick={analizar} disabled={!!ocupado} className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-sm text-white disabled:opacity-50"><Sparkles size={14} />Analizar esta pieza</button>}
            </div>
            {sugerencia && (
              <div className="grid gap-2 rounded-lg border border-accent/40 bg-white p-3 text-sm">
                <p>Sugerencia: diseño <b>{d.estilos.find((x) => x.id === sugerencia.estilo)?.nombre || sugerencia.estilo}</b>. {sugerencia.razon}</p>
                <div className="flex items-center gap-2"><span className="h-6 w-6 rounded" style={{ background: sugerencia.color_acento }} /><span className="h-6 w-6 rounded" style={{ background: sugerencia.color_primario }} /><span className="text-xs text-text-muted">acento y principal</span></div>
                <div className="flex gap-2"><button type="button" onClick={() => { cambiar({ estilo: sugerencia.estilo, landing: { ...t, color_acento: sugerencia.color_acento, color_primario: sugerencia.color_primario } }); setSugerencia(null) }} className="rounded-lg bg-accent px-3 py-1.5 text-sm text-white">Aplicar</button><button type="button" onClick={() => setSugerencia(null)} className="px-3 py-1.5 text-sm text-text-muted">Descartar</button></div>
              </div>
            )}
          </div>
        </div>

        <div className="grid gap-3 rounded-xl border border-border bg-white p-5">
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-1 h-4 w-4" checked={!!t.viaje} onChange={(e) => cambiarTextos({ viaje: e.target.checked })} />
            <span><span className="text-sm font-semibold">Scroll journey (recorrido a pantalla completa)</span><span className="mt-0.5 block text-xs text-text-muted">Al bajar la página, el visitante «viaja» por el proyecto: una foto a pantalla completa por paso, con zoom lento, título y barra de avance. Funciona en cualquier diseño y ángulo, y solo usa imágenes (sin video). Necesita entre 2 y 8 pasos. Con «reducir movimiento» activado en el dispositivo se muestra como una lista de fotos.</span></span>
          </label>
          {t.viaje && <PasosRecorrido t={t} set={(k, v) => cambiarTextos({ [k]: v } as Partial<LandingTextos>)} fotos={[...new Set([...(t.fotos?.hero ? [t.fotos.hero] : []), ...(t.fotos?.galeria || []), ...(t.fotos?.planos || []), ...d.ficha.fotos])]} />}
          {t.viaje && (t.recorrido || []).length < 2 && <p className="text-xs text-amber-700">Con menos de 2 pasos el viaje no se muestra.</p>}
        </div>

        <div className="grid gap-4 rounded-xl border border-border bg-white p-5">
          <div><h2 className="font-semibold">Fotos de cada sección</h2><p className="mt-1 text-xs text-text-muted">Cada sección usa su propia foto para que no se repita la imagen. Si dejas una vacía, el sistema le asigna otra distinta de las fotos de la ficha. Puedes subir fotos propias: solo imágenes (por ahora no se usan videos).</p></div>
          <F titulo="Portada" ayuda="La foto junto al titular (limpia, sin texto encima)." valor={t.fotos?.hero} onElegir={() => setSelector('hero')} onQuitar={() => cambiarTextos({ fotos: { ...t.fotos, hero: '' } })} />
          <F titulo="Cierre" ayuda="Imagen de la última sección, junto al botón final." valor={t.fotos?.cierre} onElegir={() => setSelector('cierre')} onQuitar={() => cambiarTextos({ fotos: { ...t.fotos, cierre: '' } })} />
          <div>
            <p className="text-sm font-medium">Galería</p><p className="mb-2 text-xs text-text-muted">Fotos extra del lugar, de la obra o de las unidades.</p>
            <div className="flex flex-wrap gap-2">
              {galeria.map((u, i) => <div key={u + i} className="relative">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={u} alt="" className="h-20 w-20 rounded-lg object-cover" /><button type="button" onClick={() => cambiarTextos({ fotos: { ...t.fotos, galeria: galeria.filter((_, j) => j !== i) } })} className="absolute -right-1.5 -top-1.5 h-5 w-5 rounded-full bg-red-600 text-xs leading-none text-white" aria-label="Quitar">×</button></div>)}
              <button type="button" onClick={() => setSelector('galeria')} className="h-20 w-20 rounded-lg border border-dashed border-border text-xs text-text-muted">+ Agregar</button>
            </div>
          </div>
          {['vender_unidades', 'levantar_fondos', 'presentar_proyecto', 'propiedad'].includes(l.angulo) && (
            <div>
              <p className="text-sm font-medium">Planos y renders</p><p className="mb-2 text-xs text-text-muted">Se muestran en su propia sección «Planos y renders».</p>
              <div className="flex flex-wrap gap-2">
                {(t.fotos?.planos || []).map((u, i) => <div key={u + i} className="relative">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={u} alt="" className="h-20 w-20 rounded-lg border border-border object-cover" /><button type="button" onClick={() => cambiarTextos({ fotos: { ...t.fotos, planos: (t.fotos?.planos || []).filter((_, j) => j !== i) } })} className="absolute -right-1.5 -top-1.5 h-5 w-5 rounded-full bg-red-600 text-xs leading-none text-white" aria-label="Quitar">×</button></div>)}
                <button type="button" onClick={() => setSelector('planos')} className="h-20 w-20 rounded-lg border border-dashed border-border text-xs text-text-muted">+ Agregar</button>
              </div>
            </div>
          )}
        </div>

        <div className="grid gap-3 rounded-xl border border-border bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Textos</h2><button type="button" disabled={!!ocupado} onClick={proponer} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-50">{ocupado === 'Generando textos' ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}Proponer textos con IA ({usd(d.estimacion.tipico_usd)})</button></div>
          {propuesta && (
            <div className="rounded-lg border border-accent/40 bg-accent/5 p-3 text-sm">
              <p className="font-medium">Propuesta de la IA</p>
              <p className="mt-1 text-xs text-text-muted">Titulares: {[propuesta.hero_titulo, ...(propuesta.hero_titulos || [])].filter(Boolean).join(' | ')}</p>
              <p className="text-xs text-text-muted">{propuesta.hero_subtitulo}</p>
              <p className="mt-1 text-xs text-text-muted">{(propuesta.beneficios || []).length} beneficios · {(propuesta.faq || []).length} preguntas · {(propuesta.proceso || []).length} pasos{propuesta.inversion?.riesgos?.length ? ` · ${propuesta.inversion.riesgos.length} riesgos (borrador para revisar con tu abogado)` : ''}</p>
              <div className="mt-2 flex gap-2"><button type="button" className="rounded-lg bg-accent px-3 py-1.5 text-xs text-white" onClick={() => { const { inversion, ...resto } = propuesta; cambiarTextos({ ...Object.fromEntries(Object.entries(resto).filter(([, v]) => v !== undefined && !(Array.isArray(v) && !v.length))), ...(inversion?.riesgos?.length ? { inversion: { ...(t.inversion || {}), riesgos: inversion.riesgos } } : {}) }); setPropuesta(null); toast.success('Propuesta aplicada: revisa y guarda') }}>Aceptar propuesta</button><button type="button" className="rounded-lg border border-border px-3 py-1.5 text-xs" onClick={() => setPropuesta(null)}>Descartar</button></div>
            </div>
          )}
          <details className="rounded-lg border border-border bg-surface-alt p-3">
            <summary className="cursor-pointer text-sm font-medium">Brief de venta (mejora mucho lo que escribe la IA) {t.brief && Object.values(t.brief).some(Boolean) ? '· completado' : ''}</summary>
            <p className="mt-2 text-xs text-text-muted">Cinco respuestas cortas, con lo que es cierto. La IA las usa para redactar; no las copia tal cual ni inventa nada más.</p>
            <div className="mt-2 grid gap-2">
              {([['publico', '¿A quién le hablas? (quién es, qué necesita)'], ['oferta', '¿Qué ofreces exactamente?'], ['diferencial', '¿Qué lo hace distinto de la competencia? (solo hechos)'], ['objecion', '¿Qué duda o miedo frena a la gente?'], ['prueba', '¿Qué prueba real tienes? (obras entregadas, años, documentos)']] as const).map(([k, etiqueta]) => (
                <Campo key={k} label={etiqueta}><input className={entrada} value={t.brief?.[k] || ''} onChange={(e) => cambiarTextos({ brief: { ...(t.brief || {}), [k]: e.target.value } })} /></Campo>
              ))}
            </div>
          </details>
          <Campo label="Titular (habla del resultado, 6 a 12 palabras)"><input className={entrada} value={t.hero_titulo || ''} onChange={(e) => cambiarTextos({ hero_titulo: e.target.value })} /></Campo>
          <Campo label="Titulares alternativos para probar (uno por línea, máximo 3; vacío = no se prueba)"><textarea rows={3} className={entrada} value={(t.hero_titulos || []).join('\n')} onChange={(e) => cambiarTextos({ hero_titulos: lineas(e.target.value).slice(0, 3) })} /></Campo>
          <Campo label="Subtítulo"><textarea rows={2} className={entrada} value={t.hero_subtitulo || ''} onChange={(e) => cambiarTextos({ hero_subtitulo: e.target.value })} /></Campo>
          <Campo label="Promesa (una frase concreta)"><input className={entrada} value={t.promesa || ''} onChange={(e) => cambiarTextos({ promesa: e.target.value })} /></Campo>
          <Campo label="Beneficios (formato: Beneficio | Explicación, uno por línea)"><textarea rows={5} className={entrada} value={(t.beneficios || []).map((b) => `${b.titulo} | ${b.texto}`).join('\n')} onChange={(e) => cambiarTextos({ beneficios: par(e.target.value).slice(0, 8) })} /></Campo>
          <Campo label="Es para ti si… (uno por línea)"><textarea rows={3} className={entrada} value={(t.para_quien || []).join('\n')} onChange={(e) => cambiarTextos({ para_quien: lineas(e.target.value) })} /></Campo>
          <Campo label="No es para ti si… (uno por línea)"><textarea rows={2} className={entrada} value={(t.no_es_para || []).join('\n')} onChange={(e) => cambiarTextos({ no_es_para: lineas(e.target.value) })} /></Campo>
          <Campo label="Incluye (uno por línea)"><textarea rows={3} className={entrada} value={(t.incluye || []).join('\n')} onChange={(e) => cambiarTextos({ incluye: lineas(e.target.value) })} /></Campo>
          <Campo label="Cómo avanzamos (formato: Paso | Qué pasa, uno por línea)"><textarea rows={3} className={entrada} value={(t.proceso || []).map((p) => `${p.titulo} | ${p.texto}`).join('\n')} onChange={(e) => cambiarTextos({ proceso: par(e.target.value).slice(0, 5) })} /></Campo>
          <Campo label="Preguntas frecuentes (formato: Pregunta | Respuesta, una por línea)"><textarea rows={5} className={entrada} value={(t.faq || []).map((f) => `${f.q} | ${f.a}`).join('\n')} onChange={(e) => cambiarTextos({ faq: lineas(e.target.value).map((x) => { const [q, ...a] = x.split('|'); return { q: q.trim(), a: a.join('|').trim() } }).filter((f) => f.q && f.a).slice(0, 8) })} /></Campo>
          <Campo label="Texto del botón (máx. 4 palabras)"><input className={entrada} value={t.cta_texto || ''} onChange={(e) => cambiarTextos({ cta_texto: e.target.value })} /></Campo>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-white p-3 lg:sticky lg:top-4">
        <div className="flex items-center justify-between px-2 pb-3"><h2 className="text-sm font-semibold">Vista previa</h2><a href={urlVP} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-sm text-accent">Abrir <ExternalLink size={13} /></a></div>
        {sucio && <p className="px-2 pb-2 text-xs text-amber-700">El diseño y los colores se ven al instante. Los textos, las fotos y los datos se ven después de guardar.</p>}
        <iframe key={`${refresco}-${l.estilo}-${acento}-${primario}`} src={urlVP} className="h-[680px] w-full rounded-lg border border-border bg-white" title="Vista previa de la landing" />
      </div>

      {selector && (
        <SelectorFoto id={id} ficha={d.ficha.fotos} titulo={{ hero: 'Elige la foto de la portada', cierre: 'Elige la imagen del cierre', galeria: 'Agrega fotos a la galería', planos: 'Agrega planos o renders', referencia: 'Elige la pieza de referencia' }[selector]} onCerrar={() => setSelector(null)}
          onElegir={(url) => {
            if (selector === 'galeria') cambiarTextos({ fotos: { ...t.fotos, galeria: [...galeria, url] } })
            else if (selector === 'planos') cambiarTextos({ fotos: { ...t.fotos, planos: [...(t.fotos?.planos || []), url] } })
            else if (selector === 'referencia') setReferencia(url)
            else if (selector === 'cierre') cambiarTextos({ fotos: { ...t.fotos, cierre: url } })
            else cambiarTextos({ fotos: { ...t.fotos, hero: url } })
            if (selector !== 'galeria' && selector !== 'planos') setSelector(null)
          }} />
      )}
    </div>
  )
}

/** Ventana para elegir una imagen: las de la ficha (catálogo o propiedad) y las que se suben a esta landing. */
function SelectorFoto({ id, ficha, titulo, onElegir, onCerrar }: { id: string; ficha: string[]; titulo: string; onElegir: (url: string) => void; onCerrar: () => void }) {
  const [propias, setPropias] = useState<{ path: string; url: string; nombre: string }[]>([])
  const [subiendo, setSubiendo] = useState(false)
  const entradaArchivo = useRef<HTMLInputElement>(null)
  const listar = useCallback(() => api<{ fotos: { path: string; url: string; nombre: string }[] }>(`/api/landings/${id}`, { body: { accion: 'fotos_listar' } }).then((r) => setPropias(r.fotos)).catch(() => undefined), [id])
  useEffect(() => { listar() }, [listar])
  const subir = async (files: FileList | null) => {
    if (!files?.length) return
    setSubiendo(true)
    for (const f of Array.from(files)) {
      try {
        const firma = await api<{ path: string; token: string; bucket: string }>(`/api/landings/${id}`, { body: { accion: 'foto_firmar', nombre: f.name, mime: f.type, bytes: f.size } })
        const { error } = await supabase.storage.from(firma.bucket).uploadToSignedUrl(firma.path, firma.token, f, { contentType: f.type })
        if (error) throw new Error(error.message)
      } catch (e) { toast.error(`${f.name}: ${(e as Error).message}`) }
    }
    if (entradaArchivo.current) entradaArchivo.current.value = ''
    setSubiendo(false); listar()
  }
  const borrar = async (path: string) => { if (!confirm('¿Borrar esta foto? Si la landing la usa, dejará de verse.')) return; await api(`/api/landings/${id}`, { body: { accion: 'foto_borrar', path } }); listar() }
  const Mini = ({ url, extra }: { url: string; extra?: React.ReactNode }) => (
    <div className="relative">
      <button type="button" onClick={() => onElegir(url)} className="block overflow-hidden rounded-lg border border-border hover:border-accent">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={url} alt="" className="aspect-square w-full object-cover" /></button>{extra}
    </div>
  )
  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-black/60 p-4" onClick={onCerrar}>
      <div className="relative my-8 w-full max-w-3xl rounded-2xl bg-surface-alt p-6" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onCerrar} className="absolute right-4 top-4 text-text-muted" aria-label="Cerrar"><X size={18} /></button>
        <h3 className="mb-1 font-semibold">{titulo}</h3>
        <p className="mb-4 text-xs text-text-muted">Elige una foto de la ficha o sube la tuya (PNG, JPG, WEBP o GIF, hasta 12 MB).</p>
        <input ref={entradaArchivo} type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => subir(e.target.files)} />
        <button type="button" onClick={() => entradaArchivo.current?.click()} disabled={subiendo} className="mb-4 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{subiendo ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}Subir fotos</button>
        {propias.length > 0 && <><p className="mb-2 text-xs font-semibold uppercase tracking-wider text-text-muted">Subidas a esta landing</p><div className="mb-5 grid grid-cols-3 gap-2 sm:grid-cols-5">{propias.map((p) => <Mini key={p.path} url={p.url} extra={<button type="button" onClick={() => borrar(p.path)} className="absolute right-1 top-1 h-5 w-5 rounded-full bg-red-600 text-xs leading-none text-white" aria-label="Borrar">×</button>} />)}</div></>}
        {ficha.length > 0 && <><p className="mb-2 text-xs font-semibold uppercase tracking-wider text-text-muted">De la ficha</p><div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{ficha.map((u) => <Mini key={u} url={u} />)}</div></>}
        {!propias.length && !ficha.length && <p className="text-sm text-text-muted">Todavía no hay fotos: sube la primera.</p>}
      </div>
    </div>
  )
}

function TabAnuncios({ l, d }: { l: Landing; d: Detalle }) {
  const canales = [
    { id: 'facebook', nombre: 'Facebook (pauta)', utm: 'utm_source=facebook&utm_medium=paid' },
    { id: 'instagram', nombre: 'Instagram (pauta)', utm: 'utm_source=instagram&utm_medium=paid' },
    { id: 'google', nombre: 'Google Ads', utm: 'utm_source=google&utm_medium=cpc' },
    { id: 'whatsapp', nombre: 'Difusión por WhatsApp', utm: 'utm_source=whatsapp&utm_medium=social' },
    { id: 'correo', nombre: 'Correo', utm: 'utm_source=correo&utm_medium=email' },
    { id: 'organico', nombre: 'Redes (orgánico)', utm: 'utm_source=redes&utm_medium=organico' },
  ]
  const copiar = async (v: string, que: string) => { try { await navigator.clipboard.writeText(v); toast.success(`${que} copiado`) } catch { toast.error('No se pudo copiar') } }
  const url = (u: string) => `${d.url}?${u}&utm_campaign=${l.slug}`
  const msg = `${(l.wa_mensaje || `Hola, quiero información de ${d.ficha.titulo}`).trim()} (Ref: L321-${l.slug})`
  return (
    <div className="grid max-w-4xl gap-5">
      <div className="grid gap-3 rounded-xl border border-border bg-white p-5">
        <h2 className="font-semibold">Enlaces para tus anuncios</h2>
        <p className="text-xs text-text-muted">Cada contacto queda en el CRM con su campaña de origen. Usa el enlace del canal donde vas a anunciar: así Publicidad y esta landing pueden comparar resultados. En el anuncio puedes agregar <code>&amp;utm_content=</code> con el nombre de la pieza.</p>
        {canales.map((c) => <div key={c.id} className="flex items-center gap-2"><span className="w-40 shrink-0 text-xs text-text-muted">{c.nombre}</span><input readOnly className={`${entrada} text-xs`} value={url(c.utm)} /><button type="button" onClick={() => copiar(url(c.utm), 'Enlace')} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-xs"><Copy size={13} />Copiar</button></div>)}
        {l.estado !== 'publicado' && <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">La landing todavía no está publicada: estos enlaces no funcionan hasta publicarla (pestaña Publicar).</p>}
      </div>
      <div className="grid gap-3 rounded-xl border border-border bg-white p-5">
        <h2 className="font-semibold">Mensaje prellenado para anuncios que abren WhatsApp</h2>
        <p className="text-xs text-text-muted">Pégalo como mensaje prellenado del anuncio (Click-to-WhatsApp): con la referencia, el sistema sabe de qué landing viene la conversación. En Publicidad el campo «mensaje prellenado» ya lo sugiere solo.</p>
        <div className="flex gap-2"><input readOnly className={`${entrada} text-xs`} value={msg} /><button type="button" onClick={() => copiar(msg, 'Mensaje')} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-xs"><Copy size={13} />Copiar</button></div>
      </div>
      <div className="grid gap-2 rounded-xl border border-border bg-white p-5">
        <h2 className="inline-flex items-center gap-2 font-semibold">Pixel de Meta <Ayuda termino="landing_pixel" /></h2>
        {d.pixel_id ? <p className="text-sm">Esta landing envía sus eventos al Pixel <b>{d.pixel_id}</b> (el de 321, el mismo para todas las landings). Funciona en la dirección donde se publica la página: <code className="text-xs">{d.url}</code>. Eventos: PageView y ViewContent al abrir, Lead al enviar el formulario, Contact al tocar WhatsApp; cada uno lleva el nombre de esta landing, su tipo y el titular que vio la persona.</p> : <p className="text-sm text-amber-800">Todavía no hay un Pixel configurado para las landings (variable <code>LANDINGS_PIXEL_ID</code> o <code>META_PIXEL_ID</code>): sin él no se miden las conversiones en Meta.</p>}
      </div>
    </div>
  )
}

function TabPublicar({ l, d, id, sucio, recargar, admin }: { l: Landing; d: Detalle; id: string; sucio: boolean; recargar: () => Promise<void>; admin: boolean }) {
  const [ocupado, setOcupado] = useState(false)
  const [faltan, setFaltan] = useState<string[]>([])
  const [error, setError] = useState('')
  const cambiarEstado = async (estado: 'borrador' | 'publicado' | 'archivado') => {
    if (estado === 'publicado' && !confirm('Publicar la landing: será visible para cualquier persona con el enlace. ¿Seguir?')) return
    if (estado === 'borrador' && !confirm('La landing dejará de verse. ¿Volver a borrador?')) return
    setOcupado(true); setError(''); setFaltan([])
    try { await api(`/api/landings/${id}`, { body: { accion: 'estado', estado } }); await recargar(); toast.success(estado === 'publicado' ? 'Landing publicada' : 'Estado actualizado') } catch (e) { setError((e as Error).message); setFaltan((e as Error & { faltan?: string[] }).faltan || []) } finally { setOcupado(false) }
  }
  const m = d.metricas.reduce((a, x) => ({ vistas: a.vistas + x.vistas, clics: a.clics + x.clics, envios: a.envios + x.envios }), { vistas: 0, clics: 0, envios: 0 })
  const porTitular = [0, 1, 2, 3].map((i) => d.metricas.filter((x) => x.titular_idx === i).reduce((a, x) => ({ vistas: a.vistas + x.vistas, envios: a.envios + x.envios }), { vistas: 0, envios: 0 })).filter((x) => x.vistas > 0)
  return (
    <div className="grid max-w-4xl gap-5">
      <div className="grid gap-3 rounded-xl border border-border bg-white p-5">
        <h2 className="font-semibold">¿Está lista para publicar?</h2>
        {d.verificacion.ok ? <p className="text-sm text-emerald-700">Cumple todo lo necesario.</p> : <div><p className="text-sm text-amber-800">Falta:</p><ul className="mt-1 list-disc pl-5 text-sm text-amber-800">{d.verificacion.faltan.map((x) => <li key={x}>{x}</li>)}</ul></div>}
        {sucio && <p className="text-xs text-amber-700">Hay cambios sin guardar: guarda antes de publicar.</p>}
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}{faltan.length > 0 && <ul className="mt-1 list-disc pl-5">{faltan.map((x) => <li key={x}>{x}</li>)}</ul>}</p>}
        <div className="flex flex-wrap gap-2">
          {l.estado !== 'publicado' ? <button disabled={ocupado || !admin || sucio} onClick={() => cambiarEstado('publicado')} className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-40">Publicar</button> : <button disabled={ocupado || !admin} onClick={() => cambiarEstado('borrador')} className="rounded-lg border border-border px-4 py-2 text-sm disabled:opacity-40">Volver a borrador</button>}
          {l.estado !== 'archivado' && <button disabled={ocupado || !admin} onClick={() => cambiarEstado('archivado')} className="rounded-lg border border-border px-4 py-2 text-sm disabled:opacity-40">Archivar</button>}
        </div>
        {!admin && <p className="text-xs text-text-muted">Solo un administrador publica o archiva.</p>}
      </div>
      <div className="grid gap-2 rounded-xl border border-border bg-white p-5">
        <h2 className="font-semibold">Enlaces</h2>
        <p className="text-xs text-text-muted">Vista previa privada (funciona aunque no esté publicada y no guarda formularios):</p>
        <div className="flex gap-2"><code className="flex-1 break-all rounded-lg bg-surface-alt px-3 py-2 text-xs">{d.url_vista_previa}</code><a href={d.url_vista_previa} target="_blank" rel="noopener" className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-sm">Abrir <ExternalLink size={13} /></a></div>
        <p className="mt-2 text-xs text-text-muted">Enlace público (cuando esté publicada):</p>
        <code className="break-all rounded-lg bg-surface-alt px-3 py-2 text-xs">{d.url}</code>
      </div>
      <div className="grid gap-3 rounded-xl border border-border bg-white p-5">
        <h2 className="font-semibold">Resultados (histórico)</h2>
        <div className="grid gap-3 sm:grid-cols-4">{[['Vistas', m.vistas], ['Clics en botones', m.clics], ['Formularios', m.envios], ['De cada 100 vistas, formularios', m.vistas ? Math.round((m.envios / m.vistas) * 1000) / 10 : '—']].map(([a, b]) => <div key={String(a)} className="rounded-lg bg-surface-alt p-3"><p className="eyebrow">{a}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{b}</p></div>)}</div>
        {porTitular.length > 1 && <p className="text-xs text-text-muted">Por titular: {porTitular.map((x, i) => `titular ${i + 1}: ${x.vistas} vistas, ${x.envios} formularios`).join(' · ')}. Con pocas visitas no hay conclusión: hacen falta unos cientos.</p>}
      </div>
    </div>
  )
}
