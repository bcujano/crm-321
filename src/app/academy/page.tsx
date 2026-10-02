'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { PageHeader, Kpi } from '@/components/ui'
import { Lecturas } from '@/components/Lecturas'
import Ayuda from '@/components/Ayuda'
import { acaFetch } from '@/lib/academy/cliente'
import { ETAPAS } from '@/lib/academy/tipos'
import { dinero } from '@/lib/academy/precios'
import { lecturasPanelAcademy, type ResumenAcademy } from '@/lib/lecturas-academy'
import { useAuth } from '@/lib/auth-context'

interface Resumen extends ResumenAcademy {
  nuevos_7d: number; calientes: number; consultoria: number; sistema_ia: number
  por_etapa: Record<string, number>
  cursos: { id: string; titulo: string; estado: string; cupo: number | null; pagados: number; inscritos: number }[]
}

export default function PanelAcademy() {
  const { agent } = useAuth()
  const [r, setR] = useState<Resumen | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { acaFetch<Resumen>('/api/academy/resumen').then(setR).catch((e) => setError(e.message)) }, [])
  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (!r) return <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>
  const max = Math.max(1, ...ETAPAS.map((e) => r.por_etapa[e.id] || 0))
  return (
    <div>
      <PageHeader eyebrow="Academy" title={`Hola, ${agent?.nombre.split(' ')[0] || ''}`} subtitle="Cómo va la línea educativa: inscritos, pagos y el camino hacia la consultoría." />
      <Lecturas items={lecturasPanelAcademy(r)} />
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4 mb-6">
        <Kpi label="Personas" value={r.leads} hint={`${r.nuevos_7d} nuevas en 7 días`} />
        <Kpi label="Pagaron" value={r.pagados} hint={r.conversion != null ? `${r.conversion}% de los inscritos` : 'sin datos aún'} />
        <Kpi label="Ingresos" value={dinero(r.ingresos)} hint="Pagos confirmados" />
        <Kpi label="Alto encaje" value={r.calientes} hint={<>Candidatos a consultoría <Ayuda termino="encaje_consultoria" lado="izquierda" /></>} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="bg-white rounded-xl border border-border p-5">
          <h2 className="font-semibold mb-4 flex items-center gap-1.5">Embudo <Ayuda termino="pipeline_academy" /></h2>
          <div className="grid gap-2.5">
            {ETAPAS.map((e) => (
              <div key={e.id} className="flex items-center gap-3 text-sm">
                <span className="w-24 text-text-muted">{e.nombre}</span>
                <div className="flex-1 h-5 bg-surface-alt rounded"><div className="h-5 rounded" style={{ width: `${((r.por_etapa[e.id] || 0) / max) * 100}%`, background: e.color }} /></div>
                <b className="w-8 text-right tabular-nums">{r.por_etapa[e.id] || 0}</b>
              </div>
            ))}
          </div>
          {r.lista_espera > 0 && <p className="text-xs text-text-muted mt-4">{r.lista_espera} en lista de espera <Ayuda termino="lista_espera" /></p>}
        </div>

        <div className="bg-white rounded-xl border border-border p-5">
          <div className="flex items-center justify-between mb-4"><h2 className="font-semibold">Cursos</h2><Link href="/academy/cursos" className="text-sm text-accent">Ver todos</Link></div>
          <div className="grid gap-2">
            {r.cursos.map((c) => (
              <Link key={c.id} href={`/academy/cursos/${c.id}`} className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5 hover:bg-surface-alt">
                <div className="min-w-0"><p className="text-sm font-medium truncate">{c.titulo}</p><p className="text-xs text-text-muted">{c.estado}</p></div>
                <p className="text-sm tabular-nums shrink-0">{c.pagados}{c.cupo ? ` / ${c.cupo}` : ''} <span className="text-xs text-text-muted">pagados</span></p>
              </Link>
            ))}
            {!r.cursos.length && <p className="text-sm text-text-muted">Todavía no hay cursos. Crea el primero desde «Cursos».</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
