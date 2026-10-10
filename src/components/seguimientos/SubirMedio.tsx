'use client'

// Imagen o video de un paso de seguimiento. Sube el archivo y devuelve su enlace y su tipo. Límites de WhatsApp: imagen JPG/PNG ≤ 5 MB, video MP4 ≤ 16 MB.
import { useRef, useState } from 'react'
import { ImagePlus, Loader2, Video, X } from 'lucide-react'
import { getAuthHeaders } from '@/lib/auth-context'
import { supabase } from '@/lib/supabase'
import { toast } from '@/lib/toast'

export default function SubirMedio({ url, tipo, onChange }: { url?: string; tipo?: 'imagen' | 'video'; onChange: (v: { media_url?: string; media_tipo?: 'imagen' | 'video' }) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const [subiendo, setSubiendo] = useState(false)
  const subir = async (f: File | undefined) => {
    if (!f) return
    setSubiendo(true)
    try {
      const r = await fetch('/api/secuencias/media', { method: 'POST', headers: { ...(await getAuthHeaders()), 'Content-Type': 'application/json' }, body: JSON.stringify({ nombre: f.name, mime: f.type, bytes: f.size }) })
      const firma = await r.json()
      if (!r.ok) throw new Error(firma.error || 'No se pudo preparar la subida')
      const { error } = await supabase.storage.from(firma.bucket).uploadToSignedUrl(firma.path, firma.token, f, { contentType: f.type })
      if (error) throw new Error(error.message)
      onChange({ media_url: firma.url_publica, media_tipo: firma.tipo })
      toast.success('Archivo listo: se enviará con este mensaje')
    } catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo subir') }
    setSubiendo(false)
    if (ref.current) ref.current.value = ''
  }
  return (
    <div className="flex items-center gap-2">
      <span className="flex h-12 w-16 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface-alt text-text-muted">
        {url ? (tipo === 'video' ? <Video size={18} /> : /* eslint-disable-next-line @next/next/no-img-element */ <img src={url} alt="" className="h-full w-full object-cover" />) : <ImagePlus size={16} />}
      </span>
      <button type="button" disabled={subiendo} onClick={() => ref.current?.click()} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs hover:border-accent disabled:opacity-50">
        {subiendo ? <Loader2 size={12} className="animate-spin" /> : null} {url ? 'Cambiar imagen o video' : 'Agregar imagen o video'}
      </button>
      {url && <button type="button" onClick={() => onChange({ media_url: undefined, media_tipo: undefined })} className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-red-600"><X size={12} /> Quitar</button>}
      <input ref={ref} type="file" accept="image/jpeg,image/png,video/mp4" className="hidden" onChange={(e) => subir(e.target.files?.[0])} />
    </div>
  )
}
