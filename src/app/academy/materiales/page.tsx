'use client'

// Materiales de cada curso: presentación para proyectar, manual del instructor, manual del alumno y tarjetas del speaker.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Loader2, Lock } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { lecturasMateriales } from '@/lib/lecturas-academy'
import { acaFetch, fechaCorta } from '@/lib/academy/cliente'
import { NOMBRE_MATERIAL, type TipoMaterial } from '@/lib/academy/tipos'

interface CursoFila { id: string; titulo: string; estado: string }
interface Mat { tipo: TipoMaterial; generado_con_ia: boolean; updated_at: string }
const TIPOS: TipoMaterial[] = ['presentacion', 'manual_instructor', 'manual_alumno', 'tarjetas']
const DESC: Record<TipoMaterial, string> = {
  presentacion: 'Diapositivas para el proyector, con notas del orador. Editable y descargable en PowerPoint.',
  manual_instructor: 'Guía paso a paso para quien dicta: tiempos, preguntas, errores comunes y cierre. Descargable en Word.',
  manual_alumno: 'Material para los asistentes, con ejercicios y espacio para notas. Descargable en Word.',
  tarjetas: 'Tarjetas de presentador para llevar la conferencia en orden. Solo las ven el speaker y la dirección.',
}

export default function Materiales() {
  const [cursos, setCursos] = useState<CursoFila[] | null>(null)
  const [mats, setMats] = useState<Record<string, Mat[]>>({})
  useEffect(() => {
    acaFetch<{ cursos: CursoFila[] }>('/api/academy/cursos').then(async (r) => {
      setCursos(r.cursos)
      const pares = await Promise.all(r.cursos.map((c) => acaFetch<{ materiales: Mat[] }>(`/api/academy/cursos/${c.id}/materiales`).then((m) => [c.id, m.materiales] as const).catch(() => [c.id, []] as const)))
      setMats(Object.fromEntries(pares))
    }).catch(() => setCursos([]))
  }, [])
  const activos = (cursos || []).filter((c) => c.estado === 'publicado' || (mats[c.id] || []).length > 0), resto = (cursos || []).filter((c) => !activos.includes(c))
  if (!cursos) return <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>
  return (
    <div className="max-w-5xl grid gap-6">
      <PageHeader eyebrow="Academy" title="Materiales" subtitle="Todo lo que se necesita para dictar cada curso. Se genera con IA a partir de la malla (te mostramos el costo antes) y lo puedes editar." />
      <Lecturas items={lecturasMateriales(cursos.map((c) => ({ titulo: c.titulo, estado: c.estado, tiene: (mats[c.id] || []).map((m) => m.tipo) })))} />
      {activos.map((c) => (
        <div key={c.id} className="bg-white rounded-xl border border-border p-5">
          <h2 className="font-semibold mb-4">{c.titulo}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {TIPOS.map((t) => {
              const m = (mats[c.id] || []).find((x) => x.tipo === t)
              return (
                <Link key={t} href={`/academy/cursos/${c.id}/materiales/${t}`} className="rounded-lg border border-border p-4 hover:border-accent/50 transition block">
                  <div className="flex items-center justify-between gap-2"><b className="text-sm inline-flex items-center gap-1.5">{NOMBRE_MATERIAL[t]} {t === 'tarjetas' && <><Lock size={12} className="text-text-muted" /><Ayuda termino="tarjetas_speaker" /></>}</b>
                    <span className={`text-xs rounded-full px-2 py-0.5 ${m ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'}`}>{m ? `Listo · ${fechaCorta(m.updated_at)}` : 'Sin generar'}</span></div>
                  <p className="text-xs text-text-muted mt-1.5">{DESC[t]}</p>
                </Link>
              )
            })}
          </div>
        </div>
      ))}
      {resto.length > 0 && (
        <details className="bg-white rounded-xl border border-border p-5">
          <summary className="cursor-pointer text-sm font-semibold">Cursos en borrador sin materiales ({resto.length})</summary>
          <p className="text-xs text-text-muted mt-2">Se muestran aquí hasta que se publiquen o se genere su primer material.</p>
          <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
            {resto.map((c) => <li key={c.id}><Link href={`/academy/cursos/${c.id}/materiales/presentacion`} className="block rounded-lg border border-border px-3 py-2 text-sm hover:border-accent/50 truncate" title={c.titulo}>{c.titulo}</Link></li>)}
          </ul>
        </details>
      )}
      {!cursos.length && <p className="text-sm text-text-muted">No hay cursos todavía.</p>}
    </div>
  )
}
