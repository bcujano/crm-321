'use client'

// Uso de IA de Academy: cuánto se gastó, en qué acciones, en qué cursos y quién lo pidió. Para saber de dónde sale cada dólar.
import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { PageHeader, Kpi } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { lecturasUsoIA } from '@/lib/lecturas-academy'
import { acaFetch, fechaHora } from '@/lib/academy/cliente'
import { NOMBRE_ACCION, type AccionIA } from '@/lib/academy/ia-tipos'

interface Grupo { clave: string; nombre: string; n: number; costo: number; tokens: number }
interface Uso { total_academy: number; total_empresa: number; tope: number; llamadas: number; por_accion: Grupo[]; por_curso: Grupo[]; por_usuario: Grupo[]; recientes: { fecha: string; accion: string; curso: string | null; costo: number }[] }
const usd = (n: number) => '$' + n.toFixed(n < 1 ? 3 : 2).replace('.', ',')

function Barras({ titulo, filas, total }: { titulo: string; filas: Grupo[]; total: number }) {
  return (
    <div className="bg-white rounded-xl border border-border p-5">
      <h2 className="font-semibold mb-3">{titulo}</h2>
      <div className="grid gap-2.5">
        {filas.map((f) => (
          <div key={f.clave} className="text-sm">
            <div className="flex justify-between gap-3"><span className="truncate">{f.nombre}</span><span className="tabular-nums text-text-muted shrink-0">{usd(f.costo)} · {f.n} {f.n === 1 ? 'vez' : 'veces'}</span></div>
            <div className="h-1.5 rounded bg-surface-alt mt-1"><div className="h-1.5 rounded bg-accent" style={{ width: `${total ? Math.max(2, (f.costo / total) * 100) : 0}%` }} /></div>
          </div>
        ))}
        {!filas.length && <p className="text-sm text-text-muted">Sin gasto este mes.</p>}
      </div>
    </div>
  )
}

export default function UsoIA() {
  const [u, setU] = useState<Uso | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { acaFetch<Uso>('/api/academy/uso-ia').then(setU).catch((e) => setError(e.message)) }, [])
  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (!u) return <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>
  return (
    <div className="max-w-5xl grid gap-5">
      <PageHeader eyebrow="Academy" title={<>Uso de IA <Ayuda termino="costo_ia" /></>} subtitle="De dónde sale el gasto en inteligencia artificial de Academy este mes. Antes de cada generación el sistema te muestra cuánto costará." />
      <Lecturas items={lecturasUsoIA({ total_academy: u.total_academy, total_empresa: u.total_empresa, tope: u.tope, llamadas: u.llamadas, por_accion: u.por_accion })} />
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Kpi label="Gasto de Academy" value={usd(u.total_academy)} hint="Este mes" />
        <Kpi label="Gasto total de la empresa" value={usd(u.total_empresa)} hint={`Tope mensual ${usd(u.tope)}`} />
        <Kpi label="Llamadas a la IA" value={u.llamadas} hint="Este mes, en Academy" />
        <Kpi label="Costo promedio" value={u.llamadas ? usd(u.total_academy / u.llamadas) : '—'} hint="Por llamada" />
      </div>
      <div className="h-2.5 rounded-full bg-surface-alt overflow-hidden"><div className={`h-full ${u.total_empresa / u.tope > 0.8 ? 'bg-red-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(100, (u.total_empresa / u.tope) * 100)}%` }} /></div>
      <p className="text-xs text-text-muted -mt-3">{Math.round((u.total_empresa / u.tope) * 100)}% del tope mensual de toda la empresa. Si se llega, las generaciones se frenan.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <Barras titulo="En qué se gasta" filas={u.por_accion.map((f) => ({ ...f, nombre: f.clave === 'agente' ? 'Agente de WhatsApp (respuestas)' : NOMBRE_ACCION[f.clave as AccionIA] || f.nombre }))} total={u.total_academy} />
        <Barras titulo="En qué curso" filas={u.por_curso} total={u.total_academy} />
        <Barras titulo="Quién lo pidió" filas={u.por_usuario} total={u.total_academy} />
        <div className="bg-white rounded-xl border border-border p-5 text-sm grid gap-2 content-start">
          <h2 className="font-semibold">Lo que NO cuesta</h2>
          <p className="text-text-muted">Mostrar y publicar landings, guardar y editar materiales, descargarlos, usar el modo presentación y subir archivos a la biblioteca no gastan IA. Cada visita a una landing tampoco.</p>
          <h2 className="font-semibold mt-2">Otros costos fuera de la IA</h2>
          <p className="text-text-muted">Los mensajes de WhatsApp (Meta) y la comisión del medio de pago tienen su propio costo y no aparecen aquí; la comisión sí entra en la economía de cada curso.</p>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-border p-5">
        <h2 className="font-semibold mb-3">Últimas generaciones</h2>
        <div className="grid gap-1.5 text-sm">
          {u.recientes.map((r, i) => <div key={i} className="flex justify-between gap-3 border-b border-border/60 last:border-0 py-1.5"><span className="truncate">{r.accion === 'agente' ? 'Respuesta del agente' : NOMBRE_ACCION[r.accion as AccionIA] || r.accion}{r.curso ? ` · ${r.curso}` : ''}</span><span className="text-text-muted tabular-nums shrink-0">{fechaHora(r.fecha)} · {usd(r.costo)}</span></div>)}
          {!u.recientes.length && <p className="text-text-muted">Todavía no se ha usado IA este mes.</p>}
        </div>
      </div>
    </div>
  )
}
