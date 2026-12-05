'use client'

// Botón «Descargar» de cualquier pieza generada: un archivo tal cual, o varios (un carrusel) en un ZIP. Ver lib/descarga.ts.
import { useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import { descargarMedios, esVideoUrl, type ArchivoDescarga } from '@/lib/descarga'
import { toast } from '@/lib/toast'

export function BotonDescargar({ urls, nombre, className, etiqueta }: { urls: (ArchivoDescarga | null | undefined)[]; nombre: string; className?: string; etiqueta?: string }) {
  const [bajando, setBajando] = useState(false)
  const lista = urls.filter((u): u is ArchivoDescarga => !!u)
  const hayVideo = lista.some((a) => esVideoUrl(typeof a === 'string' ? a : a.url))
  if (!lista.length) return null
  async function bajar() {
    setBajando(true)
    try { await descargarMedios(lista, nombre) } catch (e) { toast.error((e as Error).message) }
    setBajando(false)
  }
  return (
    <button type="button" onClick={bajar} disabled={bajando} aria-label={lista.length > 1 ? `Descargar los ${lista.length} archivos en un ZIP` : 'Descargar'}
      className={className || 'inline-flex w-fit items-center gap-1 rounded border border-border px-2 py-1 text-[11px] text-text-muted hover:border-accent hover:text-text disabled:opacity-60'}>
      {bajando ? <Loader2 size={className ? 15 : 12} className="animate-spin" /> : <Download size={className ? 15 : 12} />} {etiqueta || (lista.length > 1 ? (hayVideo ? `Descargar reel y portadas (${lista.length} · ZIP)` : `Descargar (${lista.length} · ZIP)`) : 'Descargar')}
    </button>
  )
}
