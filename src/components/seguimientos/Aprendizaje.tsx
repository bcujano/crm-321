'use client'

// Seguimientos → Aprendizaje: el ciclo de mejora diaria. Cada mañana el sistema mide lo que pasó, la IA lo analiza y deja propuestas;
// las reglas de conducta de riesgo bajo para el agente se aplican solas (se pueden apagar), lo demás lo apruebas con un clic.
import { useCallback, useEffect, useState } from 'react'
import { Check, Loader2, Sparkles, X } from 'lucide-react'
import ListaPro from '@/components/ListaPro'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'

interface Propuesta { id: string; tipo: string; propuesta: string; evidencia: string; riesgo: string; estado: string }
interface Informe { id: string; fecha: string; metricas: Record<string, any>; informe: string; hallazgos: string[]; propuestas: Propuesta[] }
interface Regla { id: string; texto: string; activa: boolean; origen: string; created_at: string; evidencia: string | null }
const campo = 'w-full rounded-lg border border-border px-3 py-2 text-sm bg-white'
const ORIGEN: Record<string, string> = { manual: 'Tuya', ia_auto: 'IA (automática)', ia_aprobada: 'IA (aprobada)' }

export default function Aprendizaje({ esAdmin }: { esAdmin: boolean }) {
  const [informes, setInformes] = useState<Informe[]>([])
  const [reglas, setReglas] = useState<Regla[]>([])
  const [sinTabla, setSinTabla] = useState(false)
  const [abierto, setAbierto] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState('')
  const [nueva, setNueva] = useState('')

  const cargar = useCallback(async () => {
    try { const d = await acaFetch<{ sin_tabla: boolean; informes: Informe[]; reglas: Regla[] }>('/api/aprendizaje'); setInformes(d.informes); setReglas(d.reglas); setSinTabla(d.sin_tabla); if (d.informes[0]) setAbierto((a) => a || d.informes[0].id) } catch (e) { toast.error((e as Error).message) }
  }, [])
  useEffect(() => { cargar() }, [cargar])
  const llamar = async (cuerpo: Record<string, unknown>, k: string, ok?: string) => { setOcupado(k); try { await acaFetch('/api/aprendizaje', { body: cuerpo }); if (ok) toast.success(ok); cargar() } catch (e) { toast.error((e as Error).message) } finally { setOcupado('') } }
  const inf = informes.find((i) => i.id === abierto)

  return (
    <div className="grid gap-4">
      <div className="rounded-xl border border-border bg-white p-4 text-xs text-text-muted">
        <b className="text-text">Cómo mejora el sistema solo, cada día.</b> A las 8:00 mide lo de ayer (envíos, entregas, respuestas, fallas, conversaciones con frustración), la IA lo analiza y propone mejoras concretas. Las reglas de conducta para el agente de riesgo bajo se <b className="text-text">aplican solas</b> y quedan visibles abajo (puedes apagarlas); lo demás (plantillas, horarios, flujos) lo apruebas tú. Además, cada 10 minutos vigila que ningún lead que respondió espere sin respuesta y recuerda cada cita 30 minutos antes con su enlace.
        {sinTabla && <p className="mt-2 text-amber-700">Falta activar las tablas (migración 059).</p>}
      </div>

      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <div className="rounded-xl border border-border bg-white p-3">
          <div className="mb-2 flex items-center justify-between"><p className="text-xs font-semibold">Informes</p>
            {esAdmin && <button onClick={() => llamar({ accion: 'analizar' }, 'a', 'Informe de hoy listo')} disabled={!!ocupado} className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-[11px] hover:border-accent">{ocupado === 'a' ? <Loader2 size={11} className="animate-spin" /> : <Sparkles size={11} />} Analizar ahora</button>}</div>
          <ul className="grid gap-1">{informes.map((i) => <li key={i.id}><button onClick={() => setAbierto(i.id)} className={`w-full rounded-lg px-3 py-2 text-left text-xs ${abierto === i.id ? 'bg-primary text-white' : 'hover:bg-surface-alt'}`}>{new Date(i.fecha + 'T12:00:00').toLocaleDateString('es-EC', { weekday: 'short', day: 'numeric', month: 'short' })} · {i.metricas?.enviados ?? 0} env. · {i.propuestas.filter((p) => p.estado === 'pendiente').length} pend.</button></li>)}
            {!informes.length && <li className="px-2 py-3 text-xs text-text-muted">Aún no hay informes. El primero sale mañana a las 8:00 o pulsa «Analizar ahora».</li>}</ul>
        </div>

        {inf && (
          <div className="grid gap-3">
            <div className="rounded-xl border border-border bg-white p-4">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 text-center">
                {([['Enviados', inf.metricas.enviados], ['Entregados', inf.metricas.entregados], ['Leídos', inf.metricas.leidos], ['Respondieron', inf.metricas.respondieron], ['Fallidos', inf.metricas.fallidos]] as [string, number][]).map(([k, v]) => <div key={k} className="rounded-lg bg-surface/60 p-2"><p className="text-lg font-semibold tabular-nums">{v ?? 0}</p><p className="text-[11px] text-text-muted">{k}</p></div>)}
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm">{inf.informe}</p>
              {!!inf.hallazgos?.length && <ul className="mt-2 list-disc pl-4 text-xs text-text-muted">{inf.hallazgos.map((h, i) => <li key={i}>{String(h)}</li>)}</ul>}
            </div>
            {inf.propuestas.map((p) => (
              <div key={p.id} className="rounded-xl border border-border bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">{p.tipo.replace('_', ' ')} · riesgo {p.riesgo}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${p.estado === 'aplicada' ? 'bg-emerald-100 text-emerald-800' : p.estado === 'rechazada' || p.estado === 'archivada' ? 'bg-slate-100 text-slate-500' : 'bg-amber-100 text-amber-800'}`}>{p.estado === 'aplicada' ? 'Aplicada' : p.estado === 'rechazada' ? 'Rechazada' : p.estado === 'archivada' ? 'Archivada (7 días sin revisar)' : 'Espera tu aprobación'}</span>
                </div>
                <p className="mt-1 text-sm">{p.propuesta}</p>
                <p className="mt-1 text-xs text-text-muted">Evidencia: {p.evidencia}</p>
                {esAdmin && p.estado === 'pendiente' && <div className="mt-2 flex gap-2">
                  <button onClick={() => llamar({ accion: 'propuesta', informe_id: inf.id, id: p.id, estado: 'aprobar' }, p.id, p.tipo === 'regla_agente' ? 'Regla activada' : 'Aprobada: aplícala o dímelo y la hago')} className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white"><Check size={12} /> Aprobar</button>
                  <button onClick={() => llamar({ accion: 'propuesta', informe_id: inf.id, id: p.id, estado: 'rechazar' }, p.id)} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs"><X size={12} /> Rechazar</button>
                </div>}
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold">Reglas que sigue el agente ({reglas.filter((r) => r.activa).length} activas)</p>
        {esAdmin && <form className="mb-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (nueva.trim()) { llamar({ accion: 'regla_nueva', texto: nueva }, 'rn', 'Regla agregada'); setNueva('') } }}><input className={campo} value={nueva} onChange={(e) => setNueva(e.target.value)} placeholder="Escribe una regla para el agente (ej.: «Si el lead pide precio, ofrece primero la llamada de 15 min»)" maxLength={600} /><button className="shrink-0 rounded-lg bg-primary px-4 text-sm font-medium text-white">Agregar</button></form>}
        <ListaPro<Regla> id="agente-reglas" items={reglas} clave={(r) => r.id} nombrePlural="reglas" buscar={(r) => r.texto} placeholderBuscar="Buscar regla…"
          filtros={[{ id: 'activa', titulo: 'Estado', botones: true, valor: (r) => (r.activa ? 'si' : 'no'), etiqueta: (v) => (v === 'si' ? 'Activas' : 'Apagadas') }, { id: 'origen', titulo: 'Origen', valor: (r) => r.origen, etiqueta: (v) => ORIGEN[v] || v }]}
          columnas={[
            { id: 'texto', titulo: 'Regla', render: (r) => <div><p className="max-w-2xl text-sm">{r.texto}</p>{r.evidencia && <p className="text-[11px] text-text-muted">Evidencia: {r.evidencia}</p>}</div> },
            { id: 'origen', titulo: 'Origen', render: (r) => <span className="text-xs text-text-muted">{ORIGEN[r.origen] || r.origen}</span>, orden: (r) => r.origen },
            { id: 'fecha', titulo: 'Desde', render: (r) => <span className="text-xs text-text-muted">{new Date(r.created_at).toLocaleDateString('es-EC')}</span>, orden: (r) => r.created_at },
          ]}
          acciones={esAdmin ? (r) => <button onClick={() => llamar({ accion: 'regla_activa', id: r.id, activa: !r.activa }, r.id)} className={`text-xs underline ${r.activa ? 'text-red-600' : 'text-accent'}`}>{r.activa ? 'Apagar' : 'Activar'}</button> : undefined}
          vacio="Todavía no hay reglas."
        />
      </div>
    </div>
  )
}
