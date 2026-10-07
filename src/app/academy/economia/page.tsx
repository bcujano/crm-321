'use client'

// Economía de todos los cursos juntos: lo vendido, la ganancia, la proyección y lo que vale el objetivo de negocio. Solo dirección.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { PageHeader, Kpi } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { acaFetch } from '@/lib/academy/cliente'
import { dinero } from '@/lib/academy/precios'
import { escenario, hayEconomia, mezclaPorDefecto, puntoEquilibrio, valorObjetivo, type Economia } from '@/lib/academy/economia'
import { objetivoDe, type MetaNegocio } from '@/lib/academy/objetivos'
import { lecturasEconomia, type FilaEconomia } from '@/lib/lecturas-academy'
import type { Curso, Precio } from '@/lib/academy/tipos'

interface Detalle { curso: Curso; precios: Precio[]; porEtapa: Record<string, number> }

function calcular(d: Detalle): FilaEconomia {
  const c = d.curso
  const eco = (c.contenido as { economia?: Economia })?.economia
  const etapas = d.precios.filter((p) => p.activo).map((p) => ({ id: p.id, nombre: p.nombre, precio: Number(p.precio), orden: p.orden }))
  const ctx = { sesiones: c.sesiones || 1, horas: Number(c.duracion_horas) || 0, recargo_pct: Number(c.recargo_tarjeta_pct) || 0 }
  const cupo = c.cupo || 0
  const mezcla = eco?.mezcla && Object.values(eco.mezcla).some((v) => v > 0) ? eco.mezcla : mezclaPorDefecto(etapas, cupo)
  const real = escenario(eco, ctx, etapas, d.porEtapa)
  const esperado = escenario(eco, ctx, etapas, mezcla)
  const ultima = [...etapas].sort((a, b) => a.orden - b.orden).pop()
  const lleno = ultima && cupo ? escenario(eco, ctx, etapas, { [ultima.id]: cupo }) : null
  const meta = (c.meta_negocio || {}) as MetaNegocio
  const vObj = valorObjetivo(esperado.alumnos, meta.conversion_pct || 0, meta.ticket_usd || 0)
  return {
    id: c.id, titulo: c.titulo, estado: c.estado, objetivo: objetivoDe(c.objetivo_negocio).nombre, cupo,
    conCostos: hayEconomia(eco), vendidos: real.alumnos, ingresos: real.ingresos, utilidadReal: real.utilidad,
    utilidadEsperada: esperado.utilidad, utilidadLleno: lleno?.utilidad ?? null, valorObjetivo: vObj.valor,
    equilibrio: puntoEquilibrio(eco, ctx, esperado.alumnos ? esperado.ventas / esperado.alumnos : ultima?.precio || 0),
  }
}

export default function EconomiaGeneral() {
  const [filas, setFilas] = useState<FilaEconomia[] | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    acaFetch<{ cursos: { id: string; estado: string; contenido?: { economia?: Economia } }[] }>('/api/academy/cursos').then(async (r) => {
      // Solo cursos publicados o con costos cargados: 26 cursos en borrador sin economía no aportan y cada uno es una consulta a la base (regla H).
      const con = r.cursos.filter((c) => c.estado === 'publicado' || hayEconomia(c.contenido?.economia))
      const det = await Promise.all(con.map((c) => acaFetch<Detalle>(`/api/academy/cursos/${c.id}`)))
      setFilas(det.map(calcular))
    }).catch((e) => setError(e.message))
  }, [])
  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (!filas) return <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>
  const suma = (f: (x: FilaEconomia) => number) => filas.filter((x) => x.estado === 'publicado').reduce((t, x) => t + f(x), 0) // solo cursos publicados: un borrador con costos cargados todavía no es plata del negocio
  const r2 = (n: number) => Math.round(n * 100) / 100
  return (
    <div className="max-w-6xl grid gap-5">
      <PageHeader eyebrow="Academy" title="Economía" subtitle="Cuánto deja cada curso y cuánto vale lo que viene después. Se calcula con los costos de cada curso (pestaña Economía del curso) y los pagos confirmados." />
      <Lecturas items={lecturasEconomia(filas)} />
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Kpi label="Ingresos hoy" value={dinero(r2(suma((x) => x.ingresos)))} hint="Pagos confirmados, tal como se cobraron" />
        <Kpi label="Ganancia hoy" value={dinero(r2(suma((x) => x.utilidadReal)))} hint="Después de costos y comisión" />
        <Kpi label="Ganancia proyectada" value={dinero(r2(suma((x) => x.utilidadEsperada)))} hint="Con tus alumnos esperados · solo cursos publicados" />
        <Kpi label="Valor del objetivo" value={dinero(r2(suma((x) => x.valorObjetivo)))} hint={<>Consultorías, aportes, ventas… <Ayuda termino="objetivo_negocio" lado="izquierda" /></>} />
      </div>
      <div className="bg-white rounded-xl border border-border overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs text-text-muted border-b border-border"><th className="p-3">Curso</th><th className="p-3">Objetivo</th><th className="p-3 text-right">Vendidos</th><th className="p-3 text-right">Ingresos</th><th className="p-3 text-right">Ganancia hoy</th><th className="p-3 text-right">Proyectada</th><th className="p-3 text-right">Sala llena (precio normal)</th><th className="p-3 text-right">Equilibrio <Ayuda termino="punto_equilibrio" lado="izquierda" /></th></tr></thead>
          <tbody>
            {filas.map((x) => (
              <tr key={x.id} className="border-b border-border last:border-0 hover:bg-surface-alt">
                <td className="p-3"><Link href={`/academy/cursos/${x.id}`} className="font-medium hover:text-accent">{x.titulo}</Link>{!x.conCostos && <span className="block text-xs text-amber-700">Sin costos cargados</span>}</td>
                <td className="p-3 text-text-muted">{x.objetivo}</td>
                <td className="p-3 text-right tabular-nums">{x.vendidos}{x.cupo ? ` / ${x.cupo}` : ''}</td>
                <td className="p-3 text-right tabular-nums">{dinero(r2(x.ingresos))}</td>
                <td className={`p-3 text-right tabular-nums ${x.utilidadReal < 0 ? 'text-red-600' : ''}`}>{dinero(r2(x.utilidadReal))}</td>
                <td className="p-3 text-right tabular-nums">{dinero(r2(x.utilidadEsperada))}</td>
                <td className="p-3 text-right tabular-nums">{x.utilidadLleno != null ? dinero(r2(x.utilidadLleno)) : '—'}</td>
                <td className="p-3 text-right tabular-nums">{x.equilibrio == null ? '—' : `${x.equilibrio} ${x.equilibrio === 1 ? 'lugar' : 'lugares'}`}</td>
              </tr>
            ))}
            {!filas.length && <tr><td colSpan={8} className="p-6 text-center text-text-muted">Todavía no hay cursos.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
