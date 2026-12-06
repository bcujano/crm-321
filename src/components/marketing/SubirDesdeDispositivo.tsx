'use client'

// Botón «Subir desde este dispositivo» (celular, PC o tableta): elige el archivo, muestra el avance y devuelve su dirección. Usa lib/marketing/subir-archivo.ts.
import { useRef, useState } from 'react'
import { Loader2, Upload } from 'lucide-react'
import { toast } from '@/lib/toast'
import { ErrorSubida, pesoLegible, subirArchivo, type ArchivoSubido } from '@/lib/marketing/subir-archivo'

export function SubirDesdeDispositivo({ accept = 'video/*', texto = 'Subir desde este dispositivo', alSubir, deshabilitado, temporal = true }: {
  accept?: string; texto?: string; alSubir: (a: ArchivoSubido) => void; deshabilitado?: boolean; temporal?: boolean
}) {
  const ref = useRef<HTMLInputElement>(null)
  const [pct, setPct] = useState<number | null>(null)
  async function elegir(f: File | undefined) {
    if (!f) return
    setPct(0)
    try { alSubir(await subirArchivo(f, setPct, temporal)); toast.success(`Subido: ${f.name} (${pesoLegible(f.size)})`) }
    catch (e) { if (e instanceof ErrorSubida) toast.errorTal(e.message); else toast.error((e as Error).message) }
    setPct(null)
    if (ref.current) ref.current.value = ''
  }
  return (
    <>
      <button type="button" disabled={deshabilitado || pct !== null} onClick={() => ref.current?.click()}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-2 text-xs font-medium hover:border-accent disabled:opacity-60 sm:min-h-0">
        {pct !== null ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
        {pct !== null ? `Subiendo… ${pct} %` : texto}
      </button>
      <input ref={ref} type="file" accept={accept} className="hidden" onChange={(e) => void elegir(e.target.files?.[0])} />
    </>
  )
}
