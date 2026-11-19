'use client'

// Selector del recurso de una pieza (catálogo, SQL 114): la fábrica no inventa la palabra, pide la del recurso elegido. Sin elegir, la
// fábrica usa una de las palabras aprobadas de la marca (la del destino que toque). Solo muestra recursos aprobados de esa marca.
import { useEffect, useState } from 'react'
import Ayuda from '@/components/Ayuda'
import { acaFetch } from '@/lib/academy/cliente'
import { NOMBRE_TIPO, type Recurso } from '@/lib/marketing/recursos'

export default function SelectorRecurso({ marcaId, valor, cambiar }: { marcaId: string; valor: string; cambiar: (id: string) => void }) {
  const [lista, setLista] = useState<Recurso[] | null>(null)
  useEffect(() => { acaFetch<{ recursos?: Recurso[] }>('/api/marketing/recursos?aprobados=1').then((r) => setLista(r.recursos || []), () => setLista([])) }, [])
  const deMarca = (lista || []).filter((r) => !marcaId || r.marcas.includes(marcaId))
  useEffect(() => { if (valor && lista && !deMarca.some((r) => r.id === valor)) cambiar('') }, [marcaId, lista])   // eslint-disable-line react-hooks/exhaustive-deps
  if (!lista?.length) return null
  return (
    <label className="grid gap-1 text-xs text-text-muted">
      <span className="inline-flex items-center gap-1">Recurso y palabra clave <Ayuda termino="recurso_palabra" /></span>
      <select className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm" value={valor} onChange={(e) => cambiar(e.target.value)}>
        <option value="">La que toque del destino ({deMarca.map((r) => r.palabra).join(', ') || 'esta marca no tiene recursos aprobados'})</option>
        {deMarca.map((r) => <option key={r.id} value={r.id}>{r.palabra} → {r.nombre} ({NOMBRE_TIPO[r.tipo]})</option>)}
      </select>
    </label>
  )
}
