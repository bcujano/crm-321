'use client'

// Biblioteca multimedia de Academy. NO hay biblioteca general: cada archivo pertenece a un dueño (un curso, un facilitador o una
// organización) y se administra donde se usa. Sube directo al almacenamiento (soporta videos grandes) y sirve de FUENTE para la landing.
import { useCallback, useEffect, useRef, useState } from 'react'
import { FileText, Link2, Loader2, Trash2, Upload, Video, Copy } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { acaFetch } from '@/lib/academy/cliente'
import { supabase } from '@/lib/supabase'
import { USOS_MEDIO, type Medio } from '@/lib/academy/tipos'
import { toast } from '@/lib/toast'

const entrada = 'px-3 py-2 text-sm border border-border rounded-lg bg-white'
const peso = (b: number | null) => (b == null ? '' : b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1000))} KB`)

export interface Dueno { tipo: 'curso' | 'facilitador' | 'organizacion'; id: string; etiqueta: string }
const clave = (d: Dueno) => `${d.tipo}_id`

interface Props {
  /** De quién son los archivos. El primero es donde se sube por defecto; con varios se puede elegir (selector de la landing). */
  duenos: Dueno[]
  /** Si se pasa, cada archivo tiene un botón «Elegir» (modo selector). */
  onElegir?: (m: Medio) => void
  soloTipos?: Medio['tipo'][]
  /** Usos que se ofrecen al subir (por ejemplo, un facilitador solo sube fotos suyas). */
  usos?: string[]
  admin: boolean
}

export default function BibliotecaMedios({ duenos, onElegir, soloTipos, usos, admin }: Props) {
  const opcionesUso = USOS_MEDIO.filter((u) => !usos || usos.includes(u.id))
  const [medios, setMedios] = useState<(Medio & { _dueno: string })[] | null>(null)
  const [filtroUso, setFiltroUso] = useState('')
  const [usoNuevo, setUsoNuevo] = useState(opcionesUso[0]?.id || 'galeria')
  const [destino, setDestino] = useState(duenos[0])
  const [subiendo, setSubiendo] = useState<string[]>([])
  const [enlace, setEnlace] = useState({ nombre: '', url: '' })
  const entradaArchivo = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const llave = duenos.map((d) => `${d.tipo}:${d.id}`).join('|')

  const cargar = useCallback(async () => {
    try {
      const partes = await Promise.all(duenos.map(async (d) => {
        const qs = new URLSearchParams({ [clave(d)]: d.id })
        if (filtroUso) qs.set('uso', filtroUso)
        const r = await acaFetch<{ medios: Medio[]; error?: string }>(`/api/academy/medios?${qs}`)
        if (r.error) setError(r.error)
        return r.medios.map((m) => ({ ...m, _dueno: d.etiqueta }))
      }))
      setMedios(partes.flat())
    } catch (e) { setError(e instanceof Error ? e.message : 'Error') }
  }, [llave, filtroUso]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { cargar() }, [cargar])

  const subir = async (archivos: FileList | null) => {
    if (!archivos?.length) return
    for (const f of Array.from(archivos)) {
      setSubiendo((s) => [...s, f.name])
      try {
        const dueno = { [clave(destino)]: destino.id }
        const firma = await acaFetch<{ path: string; token: string; bucket: string }>('/api/academy/medios', { body: { accion: 'firmar', ...dueno, nombre: f.name, mime: f.type, bytes: f.size } })
        const { error: e } = await supabase.storage.from(firma.bucket).uploadToSignedUrl(firma.path, firma.token, f, { contentType: f.type })
        if (e) throw new Error(e.message)
        await acaFetch('/api/academy/medios', { body: { accion: 'registrar', ...dueno, uso: usoNuevo, nombre: f.name.replace(/\.[^.]+$/, ''), path: firma.path, mime: f.type, bytes: f.size } })
        toast.success(`Subido: ${f.name}`)
      } catch (e) { toast.error(`${f.name}: ${e instanceof Error ? e.message : 'no se pudo subir'}`) }
      setSubiendo((s) => s.filter((x) => x !== f.name))
    }
    if (entradaArchivo.current) entradaArchivo.current.value = ''
    cargar()
  }

  const agregarEnlace = async () => {
    try { await acaFetch('/api/academy/medios', { body: { accion: 'registrar', [clave(destino)]: destino.id, uso: usoNuevo, nombre: enlace.nombre || 'Video', url: enlace.url } }); setEnlace({ nombre: '', url: '' }); cargar() }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Error') }
  }
  const cambiar = async (m: Medio, c: Partial<Medio>) => { try { await acaFetch('/api/academy/medios', { method: 'PATCH', body: { id: m.id, ...c } }); cargar() } catch (e) { toast.error(e instanceof Error ? e.message : 'Error') } }
  const borrar = async (m: Medio) => { if (!confirm(`¿Borrar «${m.nombre}»? Si una landing lo usa, dejará de verse.`)) return; try { await acaFetch(`/api/academy/medios?id=${m.id}`, { method: 'DELETE' }); cargar() } catch (e) { toast.error(e instanceof Error ? e.message : 'Error') } }

  const lista = (medios || []).filter((m) => !soloTipos || soloTipos.includes(m.tipo))
  return (
    <div className="grid gap-4">
      {admin && (
        <div className="bg-white rounded-xl border border-border p-4 grid gap-3">
          <div className="flex flex-wrap gap-3 items-end">
            {duenos.length > 1 && (
              <label className="text-xs text-text-muted">Subir a<select className={`${entrada} block mt-1`} value={`${destino.tipo}:${destino.id}`} onChange={(e) => setDestino(duenos.find((d) => `${d.tipo}:${d.id}` === e.target.value) || duenos[0])}>{duenos.map((d) => <option key={`${d.tipo}:${d.id}`} value={`${d.tipo}:${d.id}`}>{d.etiqueta}</option>)}</select></label>
            )}
            <label className="text-xs text-text-muted">Es para<select className={`${entrada} block mt-1`} value={usoNuevo} onChange={(e) => setUsoNuevo(e.target.value)}>{opcionesUso.map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}</select></label>
            <input ref={entradaArchivo} type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime,application/pdf,audio/mpeg" className="hidden" onChange={(e) => subir(e.target.files)} />
            <button type="button" onClick={() => entradaArchivo.current?.click()} className="px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium inline-flex items-center gap-2"><Upload size={15} /> Subir archivos</button>
            <span className="text-xs text-text-muted">PNG, JPG, WEBP, GIF, MP4, WEBM, MOV, PDF o MP3 · hasta 50 MB cada uno <Ayuda termino="biblioteca" /></span>
          </div>
          <p className="text-xs text-text-muted">{opcionesUso.find((u) => u.id === usoNuevo)?.ayuda}</p>
          <div className="flex flex-wrap gap-2 items-center">
            <Link2 size={15} className="text-text-muted" />
            <input className={`${entrada} w-48`} placeholder="Nombre del video" value={enlace.nombre} onChange={(e) => setEnlace({ ...enlace, nombre: e.target.value })} />
            <input className={`${entrada} flex-1 min-w-48`} placeholder="…o pega un enlace https:// (YouTube, Vimeo)" value={enlace.url} onChange={(e) => setEnlace({ ...enlace, url: e.target.value })} />
            <button type="button" disabled={!enlace.url} onClick={agregarEnlace} className="px-3 py-2 border border-border rounded-lg text-sm disabled:opacity-40">Agregar enlace</button>
          </div>
          {subiendo.map((n) => <p key={n} className="text-sm text-text-muted inline-flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Subiendo {n}…</p>)}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <select className={entrada} value={filtroUso} onChange={(e) => setFiltroUso(e.target.value)} aria-label="Filtrar por uso"><option value="">Todos los usos</option>{opcionesUso.map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}</select>
      </div>
      {error && <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">{error}</p>}

      {!medios ? <div className="flex h-24 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lista.map((m) => (
            <div key={m.id} className="bg-white rounded-xl border border-border overflow-hidden flex flex-col">
              <div className="aspect-video bg-surface-alt flex items-center justify-center">
                {m.tipo === 'imagen' && /* eslint-disable-next-line @next/next/no-img-element */ <img src={m.url} alt={m.nombre} loading="lazy" className="w-full h-full object-cover" />}
                {m.tipo === 'video' && (m.storage_path ? <video src={m.url} controls preload="metadata" className="w-full h-full object-cover" /> : <a href={m.url} target="_blank" rel="noopener" className="text-accent inline-flex items-center gap-2 text-sm"><Video size={20} /> Abrir enlace</a>)}
                {m.tipo === 'documento' && <a href={m.url} target="_blank" rel="noopener" className="text-accent inline-flex items-center gap-2 text-sm"><FileText size={22} /> Abrir PDF</a>}
                {m.tipo === 'audio' && <audio src={m.url} controls className="w-full px-3" />}
              </div>
              <div className="p-3 grid gap-2 flex-1">
                <p className="text-sm font-medium truncate" title={m.nombre}>{m.nombre}</p>
                <p className="text-[11px] text-text-muted">{duenos.length > 1 ? `${m._dueno} · ` : ''}{m.tipo}{m.bytes ? ` · ${peso(m.bytes)}` : ''}</p>
                {admin ? (
                  <select className={`${entrada} text-xs`} value={m.uso} onChange={(e) => cambiar(m, { uso: e.target.value })}>{USOS_MEDIO.map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}</select>
                ) : <span className="text-xs text-text-muted">{USOS_MEDIO.find((u) => u.id === m.uso)?.nombre}</span>}
                <div className="flex gap-1.5 mt-auto pt-1">
                  {onElegir && <button type="button" onClick={() => onElegir(m)} className="px-3 py-1.5 bg-accent text-white rounded-lg text-xs font-medium">Elegir</button>}
                  <button type="button" onClick={() => { navigator.clipboard.writeText(m.url); toast.success('Enlace copiado') }} className="p-1.5 border border-border rounded-lg" title="Copiar enlace" aria-label="Copiar enlace"><Copy size={14} /></button>
                  {admin && <button type="button" onClick={() => borrar(m)} className="p-1.5 text-red-500 ml-auto" aria-label="Borrar"><Trash2 size={15} /></button>}
                </div>
              </div>
            </div>
          ))}
          {!lista.length && <p className="text-sm text-text-muted sm:col-span-2 lg:col-span-3">Todavía no hay archivos aquí. Sube fotos, videos o piezas de diseño.</p>}
        </div>
      )}
    </div>
  )
}
