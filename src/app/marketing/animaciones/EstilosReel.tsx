'use client'

// Estilos de reel (Byron, 2026-10-26): la lista de estilos aprobados, crear uno nuevo subiendo un reel de referencia y aprobar los que
// se crearon. Un estilo = manual + reel de ejemplo con 0 segundos quietos + portada propia. La tabla única es estudio_biblioteca (tipo «estilo»).
// También trae las fotos de Byron desde Drive para las portadas.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Image as ImageIcon, Loader2, RotateCcw, Upload } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { MiniVistaEstilo } from '@/components/VistaEstilo'
import { acaFetch } from '@/lib/academy/cliente'
import { supabase } from '@/lib/supabase'
import { toast } from '@/lib/toast'

interface FilaEstilo {
  id: string; nombre: string; descripcion?: string | null; preview_url?: string | null; tags?: string[]; tipo: string
  contenido: { kit?: string; id_estilo?: string; estado?: string; ejemplo_url?: string; portada_url?: string; referencia_url?: string; progreso?: string; error?: string; notas?: string
    personajes?: { id: string; nombre: string; rol: string }[]; corta?: string }
}
const ESTADOS: Record<string, string> = { por_crear: 'En cola (tu PC lo toma)', creando: 'Creándose en tu PC', por_aprobar: 'Listo para aprobar', aprobado: 'Aprobado', error: 'Falló' }
const campo = 'w-full rounded-lg border border-border bg-white px-3 py-2 text-sm'

export function EstilosReel({ estilo, alCambiar, personajes, alCambiarPersonajes }: {
  estilo: string; alCambiar: (id: string) => void; personajes: string[]; alCambiarPersonajes: (ids: string[]) => void
}) {
  const [filas, setFilas] = useState<FilaEstilo[]>([])
  const [fotos, setFotos] = useState(0)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [indicaciones, setIndicaciones] = useState('')
  const [drive, setDrive] = useState('')
  const [ocupado, setOcupado] = useState('')
  const elegido = useRef(false)

  const cargar = useCallback(async () => {
    try {
      const r = await acaFetch<{ items: FilaEstilo[] }>('/api/marketing/estudio')
      const items = r.items || []
      setFilas(items.filter((i) => i.tipo === 'estilo' && i.contenido?.kit === 'reel'))
      setFotos(items.filter((i) => i.tipo === 'archivo' && (i.tags || []).includes('foto-byron')).length)
    } catch { /* el panel sigue sin la lista */ }
  }, [])
  useEffect(() => { cargar() }, [cargar])
  // Ordenados por nombre (Byron, 2026-10-27), cada uno con su descripción corta
  const aprobados = filas.filter((f) => f.contenido.estado === 'aprobado').sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  useEffect(() => {   // por defecto, el de siempre (favorito o el más nuevo), no el primero del abecedario
    if (!elegido.current && aprobados.length && !estilo) { elegido.current = true; alCambiar(filas.find((f) => f.contenido.estado === 'aprobado')?.contenido.id_estilo || '') }
  }, [aprobados, estilo, alCambiar])
  const enCurso = filas.some((f) => ['por_crear', 'creando'].includes(f.contenido.estado || ''))
  useEffect(() => { if (!enCurso) return; const t = setInterval(cargar, 30000); return () => clearInterval(t) }, [enCurso, cargar])

  async function crear() {
    if (!archivo) return toast.error('Elige el reel de referencia (MP4)')
    setOcupado('crear')
    try {
      const firma = await acaFetch<{ path: string; token: string; bucket: string; url_publica: string }>('/api/marketing/estudio', { body: { accion: 'firmar', nombre: archivo.name, mime: archivo.type || 'video/mp4', bytes: archivo.size } })
      const { error } = await supabase.storage.from(firma.bucket).uploadToSignedUrl(firma.path, firma.token, archivo, { contentType: archivo.type || 'video/mp4' })
      if (error) throw new Error(error.message)
      await acaFetch('/api/marketing/estudio', { body: { accion: 'crear_estilo', referencia_url: firma.url_publica, indicaciones } })
      toast.success('Referencia subida: tu PC empieza a crear el estilo (tarda alrededor de una hora)')
      setArchivo(null); setIndicaciones(''); cargar()
    } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }
  async function accion(f: FilaEstilo, a: 'aprobar_estilo' | 'reintentar_estilo') {
    setOcupado(f.id)
    try { await acaFetch('/api/marketing/estudio', { body: { accion: a, id: f.id } }); toast.success(a === 'aprobar_estilo' ? `«${f.nombre}» ya está en la lista de estilos` : 'Vuelve a la cola'); cargar() }
    catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }
  async function traerFotos() {
    setOcupado('drive')
    try {
      const r = await acaFetch<{ en_drive: number; nuevas: number; faltan: number }>('/api/marketing/estudio', { body: { accion: 'fotos_drive', carpeta: drive } })
      toast.success(r.en_drive ? `${r.nuevas} fotos nuevas traídas de Drive${r.faltan ? ` (faltan ${r.faltan}: pulsa otra vez)` : ''}` : 'La carpeta de Drive no tiene fotos todavía')
      cargar()
    } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }

  const otros = filas.filter((f) => !['aprobado', 'retirado'].includes(f.contenido.estado || ''))
  // Personajes del estilo elegido (el elenco vive en la fila del estilo): el primero que marcas presenta, hasta 3
  const elenco = aprobados.find((f) => f.contenido.id_estilo === estilo)?.contenido.personajes || []
  const idsElenco = elenco.map((p) => p.id).join(',')
  useEffect(() => {   // al cambiar de estilo se sueltan los que ese estilo no tiene
    const validos = idsElenco.split(',')
    if (personajes.some((p) => !validos.includes(p))) alCambiarPersonajes(personajes.filter((p) => validos.includes(p)))
  }, [idsElenco, personajes, alCambiarPersonajes])
  const marcar = (id: string) => alCambiarPersonajes(personajes.includes(id) ? personajes.filter((p) => p !== id) : personajes.length < 3 ? [...personajes, id] : personajes)
  return (
    <div className="grid gap-2 sm:col-span-2">
      <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Estilo del reel <Ayuda termino="estilo_reel" /></span>
        <select className={campo} value={estilo} onChange={(e) => alCambiar(e.target.value)}>
          {aprobados.map((s) => <option key={s.id} value={s.contenido.id_estilo}>{s.nombre}{s.contenido.corta ? ` — ${s.contenido.corta}` : ''}</option>)}
          <option value="">Sin estilo — el agente decide según «Cómo lo dirige»</option>
        </select></label>
      {(() => { const e = aprobados.find((f) => f.contenido.id_estilo === estilo)?.contenido; return e ? <MiniVistaEstilo medios={{ referencia: e.referencia_url, ejemplo: e.ejemplo_url }} /> : null })()}
      {elenco.length > 0 && (
        <div>
          <span className="mb-1 block text-xs font-medium text-text-muted">Personajes del reel <Ayuda termino="personajes_reel" /></span>
          <div className="flex flex-wrap gap-1.5">
            {elenco.map((p) => {
              const n = personajes.indexOf(p.id)
              return (
                <button key={p.id} type="button" onClick={() => marcar(p.id)} aria-pressed={n >= 0}
                  className={`rounded-full border px-2.5 py-1 text-[11px] ${n >= 0 ? 'border-accent bg-accent text-white' : 'border-border bg-white'}`}>
                  {p.nombre}<span className={n >= 0 ? 'text-white/80' : 'text-text-muted'}> · {n === 0 ? 'presenta' : n > 0 ? 'invitado' : p.rol}</span>
                </button>
              )
            })}
          </div>
          <p className="mt-1 text-[11px] text-text-muted">{personajes.length ? `Presenta ${elenco.find((p) => p.id === personajes[0])?.nombre}.` : 'Sin marcar: presenta Maestro José.'} Hasta 3; el primero que marcas presenta.</p>
        </div>
      )}
      <details className="rounded-lg border border-border bg-surface/40 p-3">
        <summary className="cursor-pointer text-xs font-medium">Crear un estilo nuevo desde un reel · {otros.length ? `${otros.length} en proceso o por aprobar` : 'sube un reel que te guste'} <Ayuda termino="crear_estilo" /></summary>
        <div className="mt-3 grid gap-2">
          <p className="text-[11px] text-text-muted">Tu PC analiza el reel cuadro por cuadro, escribe su manual, hace un reel de ejemplo de 321 en ese estilo (con 0 segundos quietos) y su portada. Tú lo apruebas y aparece en la lista.</p>
          <input type="file" accept="video/mp4,video/quicktime,video/webm" onChange={(e) => setArchivo(e.target.files?.[0] || null)} className="text-xs" />
          <textarea className={campo} rows={2} value={indicaciones} onChange={(e) => setIndicaciones(e.target.value)} placeholder="Opcional: qué te gusta de este reel (el ritmo, la tipografía, el personaje, la cámara…)" />
          <button type="button" onClick={crear} disabled={ocupado === 'crear' || !archivo} className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50">
            {ocupado === 'crear' ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />} Crear estilo desde este reel</button>
          {otros.map((f) => (
            <div key={f.id} className="grid gap-2 rounded-lg border border-border bg-white p-2 sm:grid-cols-[120px_120px_1fr]">
              {f.contenido.ejemplo_url ? <video src={f.contenido.ejemplo_url} controls muted playsInline className="aspect-[9/16] w-full rounded bg-black object-contain" /> : <div className="flex aspect-[9/16] items-center justify-center rounded bg-surface text-[10px] text-text-muted">sin ejemplo aún</div>}
              {f.contenido.portada_url ? <img src={f.contenido.portada_url} alt="" className="aspect-[9/16] w-full rounded object-cover" /> : <div className="flex aspect-[9/16] items-center justify-center rounded bg-surface text-[10px] text-text-muted">sin portada aún</div>}
              <div className="min-w-0 text-xs">
                <p className="font-medium">{f.nombre}</p>
                <p className="text-text-muted">{ESTADOS[f.contenido.estado || ''] || f.contenido.estado}{f.contenido.progreso && f.contenido.estado === 'creando' ? ` · ${f.contenido.progreso}` : ''}</p>
                {f.descripcion && <p className="mt-1 line-clamp-3 text-text-muted">{f.descripcion}</p>}
                {f.contenido.error && <p className="mt-1 line-clamp-3 text-red-600">{f.contenido.error}</p>}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {f.contenido.estado === 'por_aprobar' && <button type="button" onClick={() => accion(f, 'aprobar_estilo')} disabled={ocupado === f.id} className="inline-flex items-center gap-1 rounded-lg bg-accent px-2.5 py-1 text-[11px] font-medium text-white"><Check size={12} /> Aprobar estilo</button>}
                  {['error', 'por_aprobar'].includes(f.contenido.estado || '') && <button type="button" onClick={() => accion(f, 'reintentar_estilo')} disabled={ocupado === f.id} className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-[11px]"><RotateCcw size={12} /> Rehacer</button>}
                  {f.contenido.referencia_url && <a href={f.contenido.referencia_url} target="_blank" rel="noreferrer" className="rounded-lg border border-border px-2.5 py-1 text-[11px]">Ver referencia</a>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </details>
      <details className="rounded-lg border border-border bg-surface/40 p-3">
        <summary className="cursor-pointer text-xs font-medium"><ImageIcon size={12} className="mr-1 inline" />Fotos tuyas para las portadas · {fotos} en la Biblioteca <Ayuda termino="fotos_portada" /></summary>
        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]">
          <input className={campo} value={drive} onChange={(e) => setDrive(e.target.value)} placeholder="Enlace de tu carpeta de Drive (déjalo vacío para usar la última)" />
          <button type="button" onClick={traerFotos} disabled={ocupado === 'drive'} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1.5 text-xs">
            {ocupado === 'drive' ? <Loader2 size={13} className="animate-spin" /> : <ImageIcon size={13} />} Traer fotos de Drive</button>
        </div>
      </details>
    </div>
  )
}
