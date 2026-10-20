'use client'

// Tres botones para cualquier predio, donde se vea uno: guardar en «Mis predios marcados» (estrella), «Ya lo revisé» (ojo) y «Descartar» (X).
// Revisado y descartado no ensucian la lista de marcados: solo dejan la marca visible para no volver a mirar lo mismo.
import { useCallback, useEffect, useState } from 'react'
import { Check, Eye, Star, X } from 'lucide-react'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'

/** Mapa clave → 'revisado' | 'descartado' + recarga. */
export function useRevision() {
  const [revision, setRevision] = useState<Record<string, string>>({})
  const [sinTabla, setSinTabla] = useState(false)
  const recargar = useCallback(async () => { try { const d = await acaFetch<{ revision: Record<string, string>; sin_tabla?: boolean }>('/api/municipio/revision'); setRevision(d.revision || {}); setSinTabla(!!d.sin_tabla) } catch { /* se puede trabajar igual */ } }, [])
  useEffect(() => { recargar() }, [recargar])
  const poner = useCallback(async (claves: string[], accion: 'revisado' | 'descartado' | 'deshacer') => {
    const ant = revision
    setRevision((r) => { const n = { ...r }; for (const c of claves) { if (accion === 'deshacer') delete n[c]; else n[c] = accion } return n })
    try { await acaFetch('/api/municipio/revision', { body: { accion, claves } }) } catch (e) { setRevision(ant); toast.error((e as Error).message) }
  }, [revision])
  return { revision, sinTabla, poner }
}

export default function AccionesPredio({ clave, marcado, revision, alMarcar, alRevisar }: {
  clave: string; marcado: boolean; revision?: string; alMarcar: () => void; alRevisar: (accion: 'revisado' | 'descartado' | 'deshacer') => void
}) {
  const c = clave.replace(/\D/g, '')
  const b = 'rounded p-1 transition hover:bg-surface-alt'
  return (
    <span className="inline-flex items-center gap-0.5" data-clave={c}>
      {marcado ? <span title="Ya está en tus predios marcados" className={b}><Star size={15} className="fill-amber-400 text-amber-500" /></span>
        : <button title="Guardar en mis predios marcados" onClick={alMarcar} className={`${b} text-text-muted hover:text-amber-500`}><Star size={15} /></button>}
      <button title={revision === 'revisado' ? 'Revisado (clic para deshacer)' : 'Ya lo revisé'} onClick={() => alRevisar(revision === 'revisado' ? 'deshacer' : 'revisado')} className={`${b} ${revision === 'revisado' ? 'text-emerald-600' : 'text-text-muted hover:text-emerald-600'}`}>{revision === 'revisado' ? <Check size={15} /> : <Eye size={15} />}</button>
      <button title={revision === 'descartado' ? 'Descartado (clic para deshacer)' : 'Descartar'} onClick={() => alRevisar(revision === 'descartado' ? 'deshacer' : 'descartado')} className={`${b} ${revision === 'descartado' ? 'text-red-600' : 'text-text-muted hover:text-red-600'}`}><X size={15} /></button>
    </span>
  )
}

export const etiquetaRevision = (r?: string) => (r === 'revisado' ? 'Revisado' : r === 'descartado' ? 'Descartado' : 'Sin revisar')
