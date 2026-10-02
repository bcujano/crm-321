'use client'

// Biblioteca multimedia de Academy: flyers, anuncios, fotos del speaker, videos, referencias de diseño.
// Sube directo al almacenamiento (soporta videos grandes) y sirve de FUENTE para la landing: hero, galería, speaker y estilo.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Copy, FileText, Link2, Loader2, Trash2, Upload, Video } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { acaFetch } from '@/lib/academy/cliente'
import { supabase } from '@/lib/supabase'
import { USOS_MEDIO, type Medio } from '@/lib/academy/tipos'
import { toast } from '@/lib/toast'

const entrada = 'px-3 py-2 text-sm border border-border rounded-lg bg-white'
const peso = (b: number | null) => (b == null ? '' : b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1000))} KB`)

interface Props {
  /** null = todos los cursos (con selector); 'general' = biblioteca general; un id = solo ese curso. */
  cursoId: string | null
  cursos?: { id: string; titulo: string }[]
  /** Si se pasa, cada archivo tiene un botón «Elegir» (modo selector para la landing). */
  onElegir?: (m: Medio) => void
  soloTipos?: Medio['tipo'][]
  admin: boolean
}

export default function BibliotecaMedios({ cursoId, cursos = [], onElegir, soloTipos, admin }: Props) {
  const [medios, setMedios] = useState<Medio[] | null>(null)
  const [filtroCurso, setFiltroCurso] = useState<string>(cursoId ?? 'todos')
  const [filtroUso, setFiltroUso] = useState('')
  const [usoNuevo, setUsoNuevo] = useState('galeria')
  const [cursoNuevo, setCursoNuevo] = useState<string>(cursoId ?? 'general')
  const [subiendo, setSubiendo] = useState<string[]>([])
  const [enlace, setEnlace] = useState({ nombre: '', url: '' })
  const entradaArchivo = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    const qs = new URLSearchParams()
    const c = cursoId ?? filtroCurso
    if (c && c !== 'todos') qs.set('curso_id', c)
    if (filtroUso) qs.set('uso', filtroUso)
    try { const r = await acaFetch<{ medios: Medio[]; error?: string }>(`/api/academy/medios?${qs}`); setMedios(r.medios); if (r.error) setError(r.error) } catch (e) { setError(e instanceof Error ? e.message : 'Error') }
  }, [cursoId, filtroCurso, filtroUso])
  useEffect(() => { cargar() }, [cargar])

  const subir = async (archivos: FileList | null) => {
    if (!archivos?.length) return
    for (const f of Array.from(archivos)) {
      setSubiendo((s) => [...s, f.name])
      try {
        const destino = cursoId ?? cursoNuevo
        const firma = await acaFetch<{ path: string; token: string; bucket: string }>('/api/academy/medios', { body: { accion: 'firmar', curso_id: destino, nombre: f.name, mime: f.type, bytes: f.size } })
        const { error: e } = await supabase.storage.from(firma.bucket).uploadToSignedUrl(firma.path, firma.token, f, { contentType: f.type })
        if (e) throw new Error(e.message)
        await acaFetch('/api/academy/medios', { body: { accion: 'registrar', curso_id: destino, uso: usoNuevo, nombre: f.name.replace(/\.[^.]+$/, ''), path: firma.path, mime: f.type, bytes: f.size } })
        toast.success(`Subido: ${f.name}`)
      } catch (e) { toast.error(`${f.name}: ${e instanceof Error ? e.message : 'no se pudo subir'}`) }
      setSubiendo((s) => s.filter((x) => x !== f.name))
    }
    if (entradaArchivo.current) entradaArchivo.current.value = ''
    cargar()
  }

  const agregarEnlace = async () => {
    try { await acaFetch('/api/academy/medios', { body: { accion: 'registrar', curso_id: cursoId ?? cursoNuevo, uso: usoNuevo, nombre: enlace.nombre || 'Video', url: enlace.url } }); setEnlace({ nombre: '', url: '' }); cargar() }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Error') }
  }
  const cambiar = async (m: Medio, c: Partial<Medio>) => { try { await acaFetch('/api/academy/medios', { method: 'PATCH', body: { id: m.id, ...c } }); cargar() } catch (e) { toast.error(e instanceof Error ? e.message : 'Error') } }
  const borrar = async (m: Medio) => { if (!confirm(`¿Borrar «${m.nombre}»? Si una landing lo usa, dejará de verse.`)) return; try { await acaFetch(`/api/academy/medios?id=${m.id}`, { method: 'DELETE' }); cargar() } catch (e) { toast.error(e instanceof Error ? e.message : 'Error') } }
  const nombreCurso = (id: string | null) => (id ? cursos.find((c) => c.id === id)?.titulo || 'Curso' : 'General')

  const lista = (medios || []).filter((m) => !soloTipos || soloTipos.includes(m.tipo))
  return (
    <div className="grid gap-4">
      {admin && (
        <div className="bg-white rounded-xl border border-border p-4 grid gap-3">
          <div className="flex flex-wrap gap-2 items-end">
            {cursoId === null && (
              <label className="text-xs text-text-muted">Para el curso<select className={`${entrada} block mt-1`} value={cursoNuevo} onChange={(e) => setCursoNuevo(e.target.value)}><option value="general">Biblioteca general</option>{cursos.map((c) => <option key={c.id} value={c.id}>{c.titulo}</option>)}</select></label>
            )}
            <label className="text-xs text-text-muted">Es para<select className={`${entrada} block mt-1`} value={usoNuevo} onChange={(e) => setUsoNuevo(e.target.value)}>{USOS_MEDIO.map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}</select></label>
            <input ref={entradaArchivo} type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime,application/pdf,audio/mpeg" className="hidden" onChange={(e) => subir(e.target.files)} />
            <button type="button" onClick={() => entradaArchivo.current?.click()} className="px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium inline-flex items-center gap-2"><Upload size={15} /> Subir archivos</button>
            <span className="text-xs text-text-muted">PNG, JPG, WEBP, GIF, MP4, WEBM, MOV, PDF o MP3 · hasta 50 MB cada uno <Ayuda termino="biblioteca" /></span>
          </div>
          <p className="text-xs text-text-muted">{USOS_MEDIO.find((u) => u.id === usoNuevo)?.ayuda}</p>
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
        {cursoId === null && <select className={entrada} value={filtroCurso} onChange={(e) => setFiltroCurso(e.target.value)}><option value="todos">Todos los cursos</option><option value="general">Biblioteca general</option>{cursos.map((c) => <option key={c.id} value={c.id}>{c.titulo}</option>)}</select>}
        <select className={entrada} value={filtroUso} onChange={(e) => setFiltroUso(e.target.value)}><option value="">Todos los usos</option>{USOS_MEDIO.map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}</select>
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
                <p className="text-[11px] text-text-muted">{nombreCurso(m.curso_id)} · {m.tipo}{m.bytes ? ` · ${peso(m.bytes)}` : ''}</p>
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
          {!lista.length && <p className="text-sm text-text-muted sm:col-span-2 lg:col-span-3">Todavía no hay archivos aquí. Sube el flyer, las fotos del speaker o un video de ediciones anteriores.</p>}
        </div>
      )}
    </div>
  )
}
