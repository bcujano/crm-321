'use client'

// Panel de Academy: cómo va la línea educativa. Misma estructura que «Hoy» de 321 INMO: saludo, lecturas, cifras, embudo y cursos.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, CalendarDays, Loader2 } from 'lucide-react'
import { PageHeader, Kpi } from '@/components/ui'
import { Lecturas } from '@/components/Lecturas'
import Ayuda from '@/components/Ayuda'
import { acaFetch, fechaCorta } from '@/lib/academy/cliente'
import { ETAPAS } from '@/lib/academy/tipos'
import { dinero } from '@/lib/academy/precios'
import { lecturasPanelAcademy, type ResumenAcademy } from '@/lib/lecturas-academy'
import { useAuth } from '@/lib/auth-context'
import AbandonoDiagnostico from '@/components/academy/AbandonoDiagnostico'

interface Resumen extends ResumenAcademy {
  gratis?: number; nuevos_7d: number; calientes: number; consultoria: number; sistema_ia: number
  por_etapa: Record<string, number>
  cursos: { id: string; titulo: string; estado: string; cupo: number | null; pagados: number; gratis: number; inscritos: number; proxima_fecha: string | null }[]
}

const ESTADO: Record<string, string> = { borrador: 'bg-gray-100 text-gray-700', revision: 'bg-amber-100 text-amber-800', publicado: 'bg-emerald-100 text-emerald-800', cerrado: 'bg-slate-200 text-slate-700', archivado: 'bg-slate-100 text-slate-500' }
const diasHasta = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000)

export default function PanelAcademy() {
  const { agent } = useAuth()
  const [r, setR] = useState<Resumen | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { acaFetch<Resumen>('/api/academy/resumen').then(setR).catch((e) => setError(e.message)) }, [])
  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (!r) return <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>
  const etapas = ETAPAS.filter((e) => e.id !== 'perdido' && e.id !== 'otro_nivel')
  const max = Math.max(1, ...etapas.map((e) => r.por_etapa[e.id] || 0))
  const proximo = [...r.cursos].filter((c) => c.proxima_fecha && c.estado === 'publicado').sort((a, b) => new Date(a.proxima_fecha!).getTime() - new Date(b.proxima_fecha!).getTime())[0]
  return (
    <div className="max-w-[1400px]">
      <PageHeader eyebrow="Academy" title={`Hola, ${agent?.nombre.split(' ')[0] || ''}`} subtitle="Cómo va la línea educativa: inscritos, pagos y el camino hacia la consultoría." />

      {proximo && (
        <Link href={`/academy/cursos/${proximo.id}`} className="group mb-6 flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-border bg-white p-6 transition hover:border-accent/40 hover:shadow-md">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent/10 text-accent"><CalendarDays size={24} /></span>
            <div><p className="eyebrow">Próximo curso</p><p className="text-lg font-semibold leading-snug">{proximo.titulo}</p><p className="text-sm text-text-muted">{fechaCorta(proximo.proxima_fecha)} · {diasHasta(proximo.proxima_fecha!) <= 0 ? 'es hoy' : `faltan ${diasHasta(proximo.proxima_fecha!)} días`}</p></div>
          </div>
          <div className="min-w-[220px] flex-1 sm:max-w-sm">
            <div className="mb-1.5 flex justify-between text-sm"><span className="text-text-muted">Lugares confirmados</span><b className="tabular-nums">{proximo.pagados + (proximo.gratis || 0)}{proximo.cupo ? ` / ${proximo.cupo}` : ''}</b></div>
            <div className="h-2 rounded-full bg-surface-alt"><div className="h-2 rounded-full bg-accent transition-all" style={{ width: `${proximo.cupo ? Math.min(100, (proximo.pagados / proximo.cupo) * 100) : 0}%` }} /></div>
            <p className="mt-1.5 text-xs text-text-muted">{proximo.inscritos} inscritos en total</p>
          </div>
          <ArrowRight size={18} className="text-text-muted transition group-hover:translate-x-1 group-hover:text-accent" aria-hidden />
        </Link>
      )}

      <Lecturas items={lecturasPanelAcademy(r)} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Personas" value={r.leads} hint={`${r.nuevos_7d} nuevas en 7 días`} />
        <Kpi label="Pagaron" value={r.pagados} hint={`${r.conversion != null ? `${r.conversion}% de las personas` : 'sin datos aún'}${r.gratis ? ` · ${r.gratis} en cursos gratis (no cuentan)` : ''}`} />
        <Kpi label="Ingresos" value={dinero(r.ingresos)} hint="Pagos confirmados" />
        <Kpi label="Alto encaje" value={r.calientes} hint={<>Candidatos a consultoría <Ayuda termino="encaje_consultoria" lado="izquierda" /></>} />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-white p-6">
          <div className="mb-5 flex items-center justify-between"><h2 className="flex items-center gap-1.5 text-base font-semibold">Embudo <Ayuda termino="pipeline_academy" /></h2><Link href="/academy/pipeline" className="text-sm text-accent">Abrir pipeline →</Link></div>
          <div className="grid gap-3.5">
            {etapas.map((e) => {
              const n = r.por_etapa[e.id] || 0
              return (
                <div key={e.id} className="grid items-center gap-3 text-sm" style={{ gridTemplateColumns: '96px minmax(0,1fr) 36px' }}>
                  <span className="truncate text-text-muted">{e.nombre}</span>
                  <div className="h-2.5 rounded-full bg-surface-alt"><div className="h-2.5 rounded-full transition-all" style={{ width: `${(n / max) * 100}%`, background: e.color }} /></div>
                  <b className="text-right tabular-nums">{n}</b>
                </div>
              )
            })}
          </div>
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-1 border-t border-border pt-4 text-xs text-text-muted">
            <span>{r.por_etapa.perdido || 0} perdidas o fuera de perfil</span>
            {r.lista_espera > 0 && <span>{r.lista_espera} en lista de espera <Ayuda termino="lista_espera" /></span>}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-white p-6">
          <div className="mb-5 flex items-center justify-between"><h2 className="text-base font-semibold">Cursos</h2><Link href="/academy/cursos" className="text-sm text-accent">Ver todos →</Link></div>
          <div className="grid gap-3">
            {[...r.cursos].sort((a, b) => Number(b.estado === 'publicado') - Number(a.estado === 'publicado') || (a.proxima_fecha || '9').localeCompare(b.proxima_fecha || '9')).map((c) => (
              <Link key={c.id} href={`/academy/cursos/${c.id}`} className="grid gap-2.5 rounded-xl border border-border p-4 transition hover:border-accent/40 hover:bg-surface-alt/50">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 text-sm font-medium leading-snug">{c.titulo}</p>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${ESTADO[c.estado] || ESTADO.borrador}`}>{c.estado}</span>
                </div>
                <div className="h-1.5 rounded-full bg-surface-alt"><div className="h-1.5 rounded-full bg-accent" style={{ width: `${c.cupo ? Math.min(100, ((c.gratis || c.pagados) / c.cupo) * 100) : 0}%` }} /></div>
                <p className="text-xs text-text-muted"><b className="tabular-nums text-text">{c.gratis > 0 ? c.gratis : c.pagados}{c.cupo ? ` / ${c.cupo}` : ''}</b> {c.gratis > 0 ? 'lugares gratis' : 'pagados'} · {c.inscritos} inscritos</p>
              </Link>
            ))}
            {!r.cursos.length && <p className="text-sm text-text-muted">Todavía no hay cursos. Crea el primero desde «Cursos».</p>}
          </div>
        </section>
      </div>
      <div className="mt-6"><AbandonoDiagnostico /></div>
    </div>
  )
}
