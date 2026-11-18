'use client'

// Estilos de carrusel (2026-10-28): como los de los reels, un kit (manual con «Cómo comunica», plantilla y carrusel de ejemplo aprobado)
// creado por la PC de Byron desde un carrusel de referencia: las láminas que él sube o el enlace de una publicación de Instagram.
// Tabla única: estudio_biblioteca, tipo «estilo», contenido.kit = «carrusel».
import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Link2, Loader2, RotateCcw, Upload } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { MiniVistaEstilo } from '@/components/VistaEstilo'
import { acaFetch } from '@/lib/academy/cliente'
import { supabase } from '@/lib/supabase'
import { toast } from '@/lib/toast'

interface FilaEstilo {
  id: string; nombre: string; descripcion?: string | null; tipo: string
  contenido: { kit?: string; id_estilo?: string; estado?: string; ejemplo_urls?: string[]; portada_url?: string; referencia_urls?: string[]; progreso?: string; error?: string; corta?: string; notas?: string }
}
const ESTADOS: Record<string, string> = { por_crear: 'En cola (tu PC lo toma)', creando: 'Creándose en tu PC', por_aprobar: 'Listo para aprobar', aprobado: 'Aprobado', error: 'Falló' }
const campo = 'w-full rounded-lg border border-border bg-white px-3 py-2 text-sm'

export function EstilosCarrusel({ estilo, alCambiar }: { estilo: string; alCambiar: (id: string) => void }) {
  const [filas, setFilas] = useState<FilaEstilo[]>([])
  const [archivos, setArchivos] = useState<File[]>([])
  const [enlace, setEnlace] = useState('')
  const [indicaciones, setIndicaciones] = useState('')
  const [ocupado, setOcupado] = useState('')
  const elegido = useRef(false)

  const cargar = useCallback(async () => {
    try {
      const r = await acaFetch<{ items: FilaEstilo[] }>('/api/marketing/estudio')
      setFilas((r.items || []).filter((i) => i.tipo === 'estilo' && i.contenido?.kit === 'carrusel'))
    } catch { /* sin lista, se pide sin estilo */ }
  }, [])
  useEffect(() => { cargar() }, [cargar])
  const aprobados = filas.filter((f) => f.contenido.estado === 'aprobado').sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  const otros = filas.filter((f) => f.contenido.estado !== 'aprobado')
  useEffect(() => { if (!elegido.current && aprobados.length && !estilo) { elegido.current = true; alCambiar(aprobados[0].contenido.id_estilo || '') } }, [aprobados, estilo, alCambiar])
  const enCurso = filas.some((f) => ['por_crear', 'creando'].includes(f.contenido.estado || ''))
  useEffect(() => { if (!enCurso) return; const t = setInterval(cargar, 30000); return () => clearInterval(t) }, [enCurso, cargar])

  async function crear() {
    setOcupado('crear')
    try {
      let urls: string[] = []
      if (enlace.trim()) {
        const r = await acaFetch<{ item: { contenido: { urls?: string[] } } }>('/api/marketing/estudio', { body: { accion: 'referencia', enlace: enlace.trim() } })
        urls = r.item.contenido.urls || []
        if (urls.length < 2) throw new Error('Ese enlace no es de un carrusel (no trae varias láminas)')
      } else {
        for (const f of archivos.slice(0, 20)) {
          const firma = await acaFetch<{ path: string; token: string; bucket: string; url_publica: string }>('/api/marketing/estudio', { body: { accion: 'firmar', nombre: f.name, mime: f.type || 'image/jpeg', bytes: f.size } })
          const { error } = await supabase.storage.from(firma.bucket).uploadToSignedUrl(firma.path, firma.token, f, { contentType: f.type || 'image/jpeg' })
          if (error) throw new Error(error.message)
          urls.push(firma.url_publica)
        }
      }
      await acaFetch('/api/marketing/estudio', { body: { accion: 'crear_estilo', kit: 'carrusel', referencia_urls: urls, indicaciones } })
      toast.success('Referencia lista: tu PC crea el estilo y un carrusel de ejemplo (alrededor de una hora)')
      setArchivos([]); setEnlace(''); setIndicaciones(''); cargar()
    } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }
  async function accion(f: FilaEstilo, a: 'aprobar_estilo' | 'reintentar_estilo') {
    setOcupado(f.id)
    try { await acaFetch('/api/marketing/estudio', { body: { accion: a, id: f.id } }); toast.success(a === 'aprobar_estilo' ? `«${f.nombre}» ya está en la lista de estilos` : 'Vuelve a la cola'); cargar() }
    catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }

  return (
    <div className="grid gap-2 sm:col-span-2">
      <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Estilo del carrusel <Ayuda termino="estilo_carrusel" /></span>
        <select className={campo} value={estilo} onChange={(e) => alCambiar(e.target.value)}>
          <option value="">Sin estilo: el agente diseña con el gusto de la marca</option>
          {aprobados.map((f) => <option key={f.id} value={f.contenido.id_estilo}>{f.nombre}{f.contenido.corta ? ` — ${f.contenido.corta}` : ''}</option>)}
        </select></label>
      {(() => { const e = aprobados.find((f) => f.contenido.id_estilo === estilo)?.contenido; return e ? <MiniVistaEstilo medios={{ referencia: e.referencia_urls?.[0], ejemplo: e.ejemplo_urls?.[0] }} /> : null })()}
      <details className="rounded-lg border border-border bg-surface/40 p-3">
        <summary className="cursor-pointer text-xs font-medium">Crear un estilo desde un carrusel que te guste · {otros.length ? `${otros.length} en proceso o por aprobar` : 'sube sus láminas o pega su enlace'} <Ayuda termino="crear_estilo_carrusel" /></summary>
        <div className="mt-3 grid gap-2">
          <p className="text-[11px] text-text-muted">Tu PC mira cada lámina, escribe el manual del estilo (cómo se ve y cómo comunica, nunca qué dice), hace un carrusel de ejemplo de la marca y lo revisa. Tú lo apruebas y aparece en la lista.</p>
          <div className="flex items-center gap-2"><Link2 size={14} className="text-text-muted" /><input className={campo} value={enlace} onChange={(e) => setEnlace(e.target.value)} placeholder="Enlace de un carrusel de Instagram (cuenta de empresa o creador)" /></div>
          <p className="text-center text-[10px] text-text-muted">o</p>
          <input type="file" multiple accept="image/png,image/jpeg,image/webp" onChange={(e) => setArchivos(Array.from(e.target.files || []))} className="text-xs" />
          {archivos.length > 0 && <p className="text-[11px] text-text-muted">{archivos.length} láminas elegidas (en el orden en que las elegiste)</p>}
          <textarea className={campo} rows={2} value={indicaciones} onChange={(e) => setIndicaciones(e.target.value)} placeholder="Opcional: qué te gusta de este carrusel (la portada, la letra, cómo cuenta, el humor…)" />
          <button type="button" onClick={crear} disabled={ocupado === 'crear' || (!enlace.trim() && archivos.length < 2)} className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50">
            {ocupado === 'crear' ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />} Crear estilo desde este carrusel</button>
          {otros.map((f) => (
            <div key={f.id} className="grid gap-2 rounded-lg border border-border bg-white p-2">
              <div className="min-w-0 text-xs">
                <p className="font-medium">{f.nombre}</p>
                <p className="text-text-muted">{ESTADOS[f.contenido.estado || ''] || f.contenido.estado}{f.contenido.progreso && f.contenido.estado === 'creando' ? ` · ${f.contenido.progreso}` : ''}</p>
                {f.descripcion && <p className="mt-1 text-text-muted">{f.descripcion}</p>}
                {f.contenido.error && <p className="mt-1 line-clamp-3 text-red-600">{f.contenido.error}</p>}
              </div>
              {!!f.contenido.ejemplo_urls?.length && <div className="flex gap-1 overflow-x-auto">{f.contenido.ejemplo_urls.map((u) => <img key={u} src={u} alt="" className="h-40 flex-none rounded" />)}</div>}
              {!f.contenido.ejemplo_urls?.length && !!f.contenido.referencia_urls?.length && <div className="flex gap-1 overflow-x-auto opacity-70">{f.contenido.referencia_urls.map((u) => <img key={u} src={u} alt="" className="h-24 flex-none rounded" />)}</div>}
              <div className="flex flex-wrap gap-1.5">
                {f.contenido.estado === 'por_aprobar' && <button type="button" onClick={() => accion(f, 'aprobar_estilo')} disabled={ocupado === f.id} className="inline-flex items-center gap-1 rounded-lg bg-accent px-2.5 py-1 text-[11px] font-medium text-white"><Check size={12} /> Aprobar estilo</button>}
                {['error', 'por_aprobar'].includes(f.contenido.estado || '') && <button type="button" onClick={() => accion(f, 'reintentar_estilo')} disabled={ocupado === f.id} className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-[11px]"><RotateCcw size={12} /> Rehacer</button>}
              </div>
            </div>
          ))}
        </div>
      </details>
    </div>
  )
}
