'use client'

// Sitio web de la empresa (doc 40): todo lo editable del sitio y de las landings de negocio, desde el CRM.
// Los formularios se dibujan con el mismo esquema con que el servidor limpia (lib/sitio/esquema.ts): un solo lugar.
// Se edita el borrador; el público solo ve lo publicado.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Eye, Globe2, Loader2, Plus, RotateCcw, Save, Send, Trash2, Upload } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { PageHeader, Pills } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { getAuthHeaders, useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'
import { lecturasSitio } from '@/lib/lecturas-sitio'
import Mapa from './Mapa'
import { APARTADOS, CAMPOS_CAPITULO, CAPITULOS, type Bloque, type Campo, type Contenido, type Falta, type Lista } from '@/lib/sitio/esquema'

interface Fila { id: string; publicado: boolean; contenido: Contenido; borrador: Contenido; publicado_at: string | null; updated_at: string | null }
interface Datos { sitio?: Fila; falta?: Falta[]; sin_publicar?: boolean; falta_sql?: boolean; falta_fila?: boolean; vista_previa?: string }

async function api<T = unknown>(body?: unknown): Promise<T> {
  const r = await fetch('/api/sitio', { method: body ? 'POST' : 'GET', headers: { ...(await getAuthHeaders()), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || `Error ${r.status}`)
  return j as T
}

const campoCls = 'w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm'
const boton = 'inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50'
const botonSec = 'inline-flex items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-50'
const tarjeta = 'rounded-xl border border-border bg-white p-4'
const fecha = (s: string | null | undefined) => (s ? new Date(s).toLocaleString('es-EC', { dateStyle: 'medium', timeStyle: 'short' }) : '—')

export default function SitioWeb() {
  const { agent } = useAuth()
  const [d, setD] = useState<Datos | null>(null)
  const [error, setError] = useState('')
  const [borrador, setBorrador] = useState<Contenido>({})
  const [sucio, setSucio] = useState(false)
  const [ocupado, setOcupado] = useState('')
  const [pestana, setPestana] = useState('resumen')

  const tomar = (j: Datos) => { setD(j); if (j.sitio) { setBorrador(j.sitio.borrador || {}); setSucio(false) } }
  const cargar = useCallback(async () => { try { tomar(await api<Datos>()) } catch (e) { setError(e instanceof Error ? e.message : 'Error') } }, [])
  useEffect(() => { cargar() }, [cargar])
  // aviso al salir con cambios sin guardar
  useEffect(() => { if (!sucio) return; const f = (e: BeforeUnloadEvent) => { e.preventDefault() }; addEventListener('beforeunload', f); return () => removeEventListener('beforeunload', f) }, [sucio])

  const accion = async (nombre: string, cuerpo: Record<string, unknown>, ok: string) => {
    setOcupado(nombre)
    try { tomar(await api<Datos>(cuerpo)); toast.success(ok) } catch (e) { toast.error(e instanceof Error ? e.message : 'Error') } finally { setOcupado('') }
  }
  const guardar = () => accion('guardar', { accion: 'guardar', borrador }, 'Borrador guardado. El público todavía no lo ve.')
  const publicar = async () => {
    if (sucio) { toast.error('Primero guarda los cambios.'); return }
    if (!confirm('¿Publicar el borrador? Todo lo guardado pasa al sitio que ve el público.')) return
    accion('publicar', { accion: 'publicar' }, 'Publicado')
  }
  const descartar = () => { if (confirm('¿Descartar el borrador y volver a lo publicado?')) accion('descartar', { accion: 'descartar' }, 'Borrador descartado') }

  const subirFoto = async (archivo: File | undefined): Promise<string | null> => {
    if (!archivo) return null
    if (archivo.size > 15 * 1024 * 1024) { toast.error('La foto pesa más de 15 MB.'); return null }
    setOcupado('foto')
    try {
      const f = await api<{ path: string; token: string; bucket: string; url: string }>({ accion: 'foto_firmar', nombre: archivo.name, mime: archivo.type })
      const { error } = await supabase.storage.from(f.bucket).uploadToSignedUrl(f.path, f.token, archivo, { contentType: archivo.type })
      if (error) throw new Error(error.message)
      toast.success('Foto subida. Guarda para conservarla.')
      return f.url
    } catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo subir'); return null } finally { setOcupado('') }
  }

  const ponerBloque = (id: string, b: Bloque) => { setBorrador((x) => ({ ...x, [id]: b })); setSucio(true) }
  const lecturas = useMemo(() => (d?.sitio ? lecturasSitio(borrador, d.falta || [], d.sitio.publicado, !!d.sin_publicar || sucio) : []), [d, borrador, sucio])

  if (agent && agent.role !== 'superadmin' && agent.role !== 'admin') return <p className="text-sm text-text-muted">Esta pantalla es solo para administradores.</p>
  if (error) return <p className="text-sm text-red-700">{error}</p>
  if (!d) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-accent" /></div>
  if (d.falta_sql || d.falta_fila) return (
    <div className="space-y-4">
      <PageHeader eyebrow="Marketing" title="Sitio web" />
      <div className={tarjeta}><p className="text-sm">{d.falta_sql ? 'Falta pegar el SQL 093 (sitio web) en Supabase.' : 'El sitio de esta empresa todavía no tiene su fila. Pega el SQL 093 o pide que la creen.'}</p></div>
    </div>
  )
  const s = d.sitio!
  const pestanas = [{ id: 'resumen', label: 'Resumen' }, ...APARTADOS.map((a) => ({ id: a.id, label: a.titulo })), { id: 'mapa', label: 'Mapa de enlaces' }]
  const apartado = APARTADOS.find((a) => a.id === pestana)

  return (
    <div className="space-y-4 pb-24">
      <PageHeader eyebrow="Marketing" title="Sitio web"
        subtitle="Textos, fotos, negocios, entregables, proyectos y enlaces del sitio de la empresa y de sus landings."
        actions={<div className="flex flex-wrap gap-2">
          {d.vista_previa && <a className={botonSec} href={d.vista_previa} target="_blank" rel="noopener"
            onClick={(e) => { if (sucio) { e.preventDefault(); toast.error('Guarda el borrador para verlo.') } }}><Eye size={14} /> Ver borrador <Ayuda termino="sitio_vista_previa" /></a>}
          {s.publicado && <a className={botonSec} href="/sitio" target="_blank" rel="noopener"><Globe2 size={14} /> Ver sitio</a>}
          <button className={botonSec} onClick={descartar} disabled={!!ocupado || (!d.sin_publicar && !sucio) || !s.publicado}><RotateCcw size={14} /> Descartar cambios</button>
          <button className={botonSec} onClick={guardar} disabled={!!ocupado || !sucio}>{ocupado === 'guardar' ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Guardar borrador</button>
          <button className={boton} onClick={publicar} disabled={!!ocupado}>{ocupado === 'publicar' ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} Publicar</button>
        </div>} />

      <div className="flex flex-wrap items-center gap-3 text-xs text-text-muted">
        <span className={`rounded-full px-2 py-0.5 font-medium ${s.publicado ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>{s.publicado ? 'Publicado' : 'Sin publicar'}</span>
        <span>Publicado: {fecha(s.publicado_at)}</span>
        <span className="inline-flex items-center gap-1">Borrador guardado: {fecha(s.updated_at)} <Ayuda termino="sitio_borrador" /></span>
        {sucio && <span className="font-medium text-amber-700">Tienes cambios sin guardar</span>}
        {!sucio && d.sin_publicar && <span className="inline-flex items-center gap-1 font-medium text-amber-700">El borrador tiene cambios sin publicar <Ayuda termino="sitio_publicar" /></span>}
      </div>

      <Lecturas items={lecturas} />
      <div className="overflow-x-auto pb-1"><Pills items={pestanas} value={pestana} onChange={setPestana} /></div>

      {pestana === 'resumen' && <Resumen falta={d.falta || []} borrador={borrador} irA={setPestana} />}
      {pestana === 'mapa' && <Mapa />}
      {pestana === 'capitulos' && <Capitulos valor={borrador.capitulos || {}} poner={(b) => ponerBloque('capitulos', b)} />}
      {apartado && apartado.id !== 'capitulos' && (
        <div className="space-y-4">
          <p className="text-sm text-text-muted">{apartado.descripcion}{apartado.id === 'negocios' && <> <Ayuda termino="negocio_landing" /></>}</p>
          {apartado.campos.length > 0 && <div className={tarjeta}><Campos campos={apartado.campos} valor={borrador[apartado.id] || {}} poner={(b) => ponerBloque(apartado.id, b)} subir={subirFoto} /></div>}
          {apartado.listas.map((l) => <ListaEditor key={l.id} lista={l} items={((borrador[apartado.id] || {})[l.id] || []) as Bloque[]}
            poner={(items) => ponerBloque(apartado.id, { ...(borrador[apartado.id] || {}), [l.id]: items })} subir={subirFoto} />)}
        </div>
      )}

      {sucio && <div className="fixed bottom-4 right-4 z-30 flex items-center gap-2 rounded-xl border border-border bg-white px-4 py-2 shadow-lg">
        <span className="text-xs text-amber-700">Cambios sin guardar</span>
        <button className={boton} onClick={guardar} disabled={!!ocupado}><Save size={14} /> Guardar borrador</button>
      </div>}
    </div>
  )
}

function Resumen({ falta, borrador, irA }: { falta: Falta[]; borrador: Contenido; irA: (p: string) => void }) {
  const n = (a: string, l: string) => ((borrador[a] || {})[l] as unknown[] | undefined)?.length || 0
  const filas: [string, string, number][] = [['negocios', 'Negocios', n('negocios', 'items')], ['entregables', 'Entregables', n('entregables', 'items')], ['proyectos', 'Proyectos', n('proyectos', 'items')],
    ['equipo', 'Roles del equipo', n('equipo', 'roles')], ['elige', 'Opciones de «¿Qué quieres hacer?»', n('elige', 'opciones')], ['todo', 'Enlaces de «Todo 321»', n('todo', 'enlaces')]]
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className={tarjeta}>
        <h3 className="mb-2 text-sm font-semibold">Lo que tiene el sitio</h3>
        <ul className="divide-y divide-border text-sm">{filas.map(([id, t, c]) => <li key={id} className="flex justify-between py-1.5"><button className="text-left hover:underline" onClick={() => irA(id)}>{t}</button><span className="font-medium">{c}</span></li>)}</ul>
      </div>
      <div className={tarjeta}>
        <h3 className="mb-2 text-sm font-semibold">Lo que falta ({falta.length})</h3>
        {falta.length ? <ul className="space-y-1.5 text-sm">{falta.map((f, i) => <li key={i}><b className="font-medium">{f.donde}:</b> <span className="text-text-muted">{f.que}</span></li>)}</ul>
          : <p className="text-sm text-text-muted">Nada pendiente.</p>}
      </div>
      <div className={`${tarjeta} md:col-span-2 text-sm text-text-muted`}>
        El sitio público muestra lo publicado aquí: hoy en <a className="underline" href="/sitio" target="_blank" rel="noopener">crm.321archlab.com/sitio</a> y
        en 321archlab.com cuando el dominio apunte al sistema. «Ver borrador» abre lo guardado sin publicarlo (el enlace dura 24 horas).
      </div>
    </div>
  )
}

function Capitulos({ valor, poner }: { valor: Bloque; poner: (b: Bloque) => void }) {
  const [abierto, setAbierto] = useState<string>('')
  return (
    <div className="space-y-2">
      <p className="text-sm text-text-muted">Rótulo, titular y bajada de cada capítulo del recorrido, en el orden en que aparecen.</p>
      {CAPITULOS.map((c, i) => {
        const v = (valor[c.id] || {}) as Bloque
        return (
          <div key={c.id} className={tarjeta}>
            <button className="flex w-full items-center justify-between text-left" onClick={() => setAbierto(abierto === c.id ? '' : c.id)}>
              <span className="text-sm font-medium">{String(i + 1).padStart(2, '0')} · {c.nombre} {v.visible === false && <span className="ml-2 text-xs text-text-muted">(oculto)</span>}</span>
              <span className="flex items-center gap-2 text-xs text-text-muted">{String(v.titulo || '')}{abierto === c.id ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</span>
            </button>
            {abierto === c.id && <div className="mt-3"><Campos campos={CAMPOS_CAPITULO} valor={v} poner={(b) => poner({ ...valor, [c.id]: b })} /></div>}
          </div>
        )
      })}
    </div>
  )
}

function Campos({ campos, valor, poner, subir }: { campos: Campo[]; valor: Bloque; poner: (b: Bloque) => void; subir?: (f: File | undefined) => Promise<string | null> }) {
  const set = (id: string, v: unknown) => poner({ ...valor, [id]: v })
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {campos.map((c) => {
        const v = valor[c.id]
        const ancho = c.tipo === 'parrafo' || c.tipo === 'lista_textos' || c.tipo === 'foto' ? 'md:col-span-2' : ''
        return (
          <label key={c.id} className={`block text-xs ${ancho}`}>
            <span className="mb-1 block font-medium text-text">{c.etiqueta}{c.opcional && <span className="font-normal text-text-muted"> · opcional</span>}</span>
            {c.tipo === 'si_no' ? <input type="checkbox" checked={v !== false && v !== undefined ? !!v : c.id === 'visible'} onChange={(e) => set(c.id, e.target.checked)} />
              : c.tipo === 'parrafo' ? <textarea className={campoCls} rows={3} maxLength={c.max} value={String(v ?? '')} placeholder={c.ejemplo} onChange={(e) => set(c.id, e.target.value)} />
              : c.tipo === 'lista_textos' ? <textarea className={campoCls} rows={4} value={Array.isArray(v) ? (v as string[]).join('\n') : String(v ?? '')} placeholder="Una línea por elemento" onChange={(e) => set(c.id, e.target.value.split('\n'))} />
              : c.tipo === 'foto' ? <FotoCampo valor={String(v ?? '')} poner={(u) => set(c.id, u)} subir={subir} />
              : <input className={campoCls} maxLength={c.max} value={String(v ?? '')} placeholder={c.ejemplo} inputMode={c.tipo === 'numero' ? 'decimal' : undefined} onChange={(e) => set(c.id, e.target.value)} />}
            {c.ayuda && <span className="mt-1 block text-text-muted">{c.ayuda}</span>}
          </label>
        )
      })}
    </div>
  )
}

function FotoCampo({ valor, poner, subir }: { valor: string; poner: (u: string) => void; subir?: (f: File | undefined) => Promise<string | null> }) {
  return (
    <div className="flex items-start gap-3">
      {valor ? <img src={valor} alt="" className="h-20 w-28 shrink-0 rounded-lg border border-border object-cover" /> : <div className="flex h-20 w-28 shrink-0 items-center justify-center rounded-lg border border-dashed border-border text-[10px] text-text-muted">Sin foto</div>}
      <div className="flex-1 space-y-1.5">
        <input className={campoCls} value={valor} placeholder="https://… o sube una" onChange={(e) => poner(e.target.value)} />
        {subir && <label className={`${botonSec} cursor-pointer`}><Upload size={14} /> Subir foto<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" onChange={async (e) => { const u = await subir(e.target.files?.[0]); if (u) poner(u); e.target.value = '' }} /></label>}
      </div>
    </div>
  )
}

function ListaEditor({ lista, items, poner, subir }: { lista: Lista; items: Bloque[]; poner: (x: Bloque[]) => void; subir: (f: File | undefined) => Promise<string | null> }) {
  const [abierto, setAbierto] = useState<number>(-1)
  const mover = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= items.length) return; const x = [...items];[x[i], x[j]] = [x[j], x[i]]; poner(x); setAbierto(j) }
  return (
    <div className={tarjeta}>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold">{lista.etiqueta} <span className="font-normal text-text-muted">({items.length} de {lista.max})</span></h3>
        <button className={botonSec} disabled={items.length >= lista.max} onClick={() => { poner([...items, {}]); setAbierto(items.length) }}><Plus size={14} /> Agregar</button>
      </div>
      {lista.ayuda && <p className="mb-2 text-xs text-text-muted">{lista.ayuda}</p>}
      {!items.length && <p className="text-sm text-text-muted">Todavía no hay ninguno.</p>}
      <ul className="divide-y divide-border">
        {items.map((it, i) => (
          <li key={i} className="py-2">
            <div className="flex items-center gap-2">
              <button className="flex flex-1 items-center gap-2 text-left text-sm" onClick={() => setAbierto(abierto === i ? -1 : i)}>
                {abierto === i ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                {typeof it.foto === 'string' && it.foto ? <img src={it.foto} alt="" className="h-8 w-10 rounded object-cover" /> : null}
                <span className="font-medium">{String(it[lista.titulo] || 'Sin nombre')}</span>
                {it.landing_publicada === true && <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] text-green-800">Landing publicada</span>}
              </button>
              <button className={botonSec} onClick={() => mover(i, -1)} disabled={!i} aria-label="Subir"><ArrowUp size={14} /></button>
              <button className={botonSec} onClick={() => mover(i, 1)} disabled={i === items.length - 1} aria-label="Bajar"><ArrowDown size={14} /></button>
              <button className={botonSec} onClick={() => { if (confirm('¿Quitar este elemento?')) { poner(items.filter((_, j) => j !== i)); setAbierto(-1) } }} aria-label="Quitar"><Trash2 size={14} /></button>
            </div>
            {abierto === i && <div className="mt-3 pl-6"><Campos campos={lista.campos} valor={it} poner={(b) => poner(items.map((x, j) => (j === i ? b : x)))} subir={subir} /></div>}
          </li>
        ))}
      </ul>
    </div>
  )
}
