'use client'

// Recrear desde una referencia (Byron, 2026-10-27: «necesito una forma para recrear reels desde una referencia… debe ser útil y funcional»).
// Pegas el enlace de un reel de Instagram (cuenta de empresa o de creador) o subes el MP4; el video queda en la Biblioteca y va adjunto
// como «la referencia a recrear». El agente la mira cuadro a cuadro y la rehace en el estilo elegido (postpro-321/motor/agente.py).
import { useState } from 'react'
import { Link2, Loader2, Upload, X } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { acaFetch } from '@/lib/academy/cliente'
import { supabase } from '@/lib/supabase'
import { toast } from '@/lib/toast'
import type { Adjunto } from './Biblioteca'

const campo = 'w-full rounded-lg border border-border bg-white px-3 py-2 text-sm'
interface Item { id: string; nombre: string; contenido: { url?: string; texto?: string; cuenta?: string } }

const aAdjunto = (it: Item): Adjunto => ({ clave: it.id, tipo: 'referencia', nombre: it.nombre, url: it.contenido.url,
  texto: ['REFERENCIA A RECREAR: el reel que hay que rehacer en nuestro estilo.', it.contenido.texto ? `Texto del original: ${it.contenido.texto}` : ''].filter(Boolean).join('\n') })

export function RecrearReferencia({ referencia, cambiar }: { referencia: Adjunto | null; cambiar: (a: Adjunto | null) => void }) {
  const [enlace, setEnlace] = useState('')
  const [cuenta, setCuenta] = useState('')
  const [pideCuenta, setPideCuenta] = useState(false)
  const [ocupado, setOcupado] = useState('')

  async function traer() {
    if (!/instagram\.com\//i.test(enlace)) return toast.error('Pega el enlace de un reel de Instagram')
    setOcupado('enlace')
    try {
      const r = await acaFetch<{ item: Item }>('/api/marketing/estudio', { body: { accion: 'referencia', enlace, cuenta: cuenta || undefined } })
      cambiar(aAdjunto(r.item)); setEnlace(''); setCuenta(''); setPideCuenta(false)
      toast.success('Referencia lista: elige el estilo y toca «Crear reel»')
    } catch (e) {
      const m = (e as Error).message
      if (/@cuenta/.test(m)) setPideCuenta(true)
      toast.error(m)
    }
    setOcupado('')
  }
  async function subir(f: File | undefined) {
    if (!f) return
    setOcupado('archivo')
    try {
      const firma = await acaFetch<{ path: string; token: string; bucket: string; url_publica: string; clase: string }>('/api/marketing/estudio', { body: { accion: 'firmar', nombre: f.name, mime: f.type || 'video/mp4', bytes: f.size } })
      const { error } = await supabase.storage.from(firma.bucket).uploadToSignedUrl(firma.path, firma.token, f, { contentType: f.type || 'video/mp4' })
      if (error) throw new Error(error.message)
      const r = await acaFetch<{ item: Item }>('/api/marketing/estudio', { body: { accion: 'guardar', tipo: 'archivo', nombre: `Referencia · ${f.name}`, tags: ['referencia'], contenido: { url: firma.url_publica, clase: firma.clase } } })
      cambiar(aAdjunto(r.item))
      toast.success('Referencia lista: elige el estilo y toca «Crear reel»')
    } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }

  return (
    <div className="grid gap-2 rounded-lg border border-border bg-surface/40 p-3">
      <span className="text-xs font-medium text-text-muted">Recrear desde una referencia (opcional) <Ayuda termino="recrear_referencia" /></span>
      {referencia ? (
        <div className="grid gap-2 sm:grid-cols-[120px_1fr]">
          {referencia.url && <video src={referencia.url} controls muted playsInline className="aspect-[9/16] w-full rounded bg-black object-contain" />}
          <div className="text-xs">
            <p className="font-medium">{referencia.nombre}</p>
            <p className="mt-1 text-text-muted">El reel se hace sobre esta referencia: misma idea, problema y solución, en el estilo que elijas y en español, sin nombrar la cuenta original.</p>
            <button type="button" onClick={() => cambiar(null)} className="mt-2 inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-[11px]"><X size={12} /> Quitar referencia</button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
            <input className={campo} value={enlace} onChange={(e) => setEnlace(e.target.value)} placeholder="Enlace del reel de Instagram (https://www.instagram.com/reel/…)" />
            <button type="button" onClick={traer} disabled={!!ocupado || !enlace} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-xs font-medium text-white disabled:opacity-50">
              {ocupado === 'enlace' ? <Loader2 size={13} className="animate-spin" /> : <Link2 size={13} />} Traer reel</button>
          </div>
          {pideCuenta && <input className={campo} value={cuenta} onChange={(e) => setCuenta(e.target.value)} placeholder="@cuenta dueña del reel (por ejemplo @arq.weber)" />}
          <label className="inline-flex w-fit cursor-pointer items-center gap-1.5 text-[11px] text-text-muted">
            {ocupado === 'archivo' ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />} o sube el video (MP4)
            <input type="file" accept="video/mp4,video/quicktime,video/webm" className="hidden" disabled={!!ocupado} onChange={(e) => subir(e.target.files?.[0])} />
          </label>
        </>
      )}
    </div>
  )
}
