'use client'

// Campo para elegir una imagen de marca (logo o foto): sube el archivo y devuelve su enlace. Solo lo ve el superadmin.
import { useRef, useState } from 'react'
import { ImagePlus, Loader2, X } from 'lucide-react'
import { acaFetch } from '@/lib/academy/cliente'
import { supabase } from '@/lib/supabase'
import { toast } from '@/lib/toast'

export default function SubirImagen({ etiqueta, valor, onChange, fondo = 'claro', bloqueado = false }: { etiqueta: string; valor?: string; onChange: (url: string | undefined) => void; fondo?: 'claro' | 'oscuro'; bloqueado?: boolean }) {
  const ref = useRef<HTMLInputElement>(null)
  const [subiendo, setSubiendo] = useState(false)
  const subir = async (f: File | undefined) => {
    if (!f) return
    setSubiendo(true)
    try {
      const firma = await acaFetch<{ path: string; token: string; bucket: string; url_publica: string }>('/api/academy/logo', { body: { nombre: f.name, mime: f.type, bytes: f.size } })
      const { error } = await supabase.storage.from(firma.bucket).uploadToSignedUrl(firma.path, firma.token, f, { contentType: f.type })
      if (error) throw new Error(error.message)
      onChange(firma.url_publica)
      toast.success('Imagen subida')
    } catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo subir') }
    setSubiendo(false)
    if (ref.current) ref.current.value = ''
  }
  return (
    <div>
      <p className="mb-1 text-xs text-text-muted">{etiqueta}</p>
      <div className="flex items-center gap-3">
        <span className="flex h-14 w-28 items-center justify-center overflow-hidden rounded-lg border border-border" style={{ background: fondo === 'oscuro' ? '#0f172a' : '#f8fafc' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {valor ? <img src={valor} alt="" className="max-h-12 max-w-[104px] object-contain" /> : <span className="text-[10px] text-text-muted">sin imagen</span>}
        </span>
        {!bloqueado && <button type="button" disabled={subiendo} onClick={() => ref.current?.click()} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent disabled:opacity-50">
          {subiendo ? <Loader2 size={13} className="animate-spin" /> : <ImagePlus size={13} />} {valor ? 'Cambiar' : 'Subir'}
        </button>}
        {!bloqueado && valor && <button type="button" onClick={() => onChange(undefined)} className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-red-600"><X size={12} /> Quitar</button>}
        <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => subir(e.target.files?.[0])} />
      </div>
    </div>
  )
}
