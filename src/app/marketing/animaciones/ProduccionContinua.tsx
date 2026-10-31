'use client'

// Producción continua (2026-10-31): cada cuenta con sus turnos (hora · reel o carrusel · estilos que rotan) y la semana a la vista.
// Activa = las fábricas encargan solas lo que falte para tener 7 días llenos (cron de las 6:00 o «Llenar ahora»). Todo llega a «por aprobar».
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Loader2, Zap } from 'lucide-react'
import { accionContenidoIA } from '@/lib/api'
import { toast } from '@/lib/toast'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { lecturasProduccion, type EstiloProd, type MarcaProd } from '@/lib/lecturas-produccion'

interface Datos { marcas: MarcaProd[]; agenda: { fecha_programada: string; tipo: string; estado: string; cuenta: string }[]; estilos: EstiloProd[] }
const QUITO = 'America/Guayaquil'
const diaDe = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: QUITO })
const horaDe = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { timeZone: QUITO, hour: '2-digit', minute: '2-digit' })

export function ProduccionContinua() {
  const [d, setD] = useState<Datos | null>(null)
  const [ocupado, setOcupado] = useState('')
  const cargar = useCallback(() => accionContenidoIA<Datos>('produccion_continua').then(setD).catch((e) => toast.error((e as Error).message)), [])
  useEffect(() => { void cargar() }, [cargar])
  const dias = useMemo(() => Array.from({ length: 7 }, (_, i) => new Date(Date.now() + (i + 1) * 86400e3).toLocaleDateString('en-CA', { timeZone: QUITO })), [])
  // Turno cubierto = hay una pieza de ese tipo en esa cuenta ese día, a esa hora (±45 min)
  const cubierto = useCallback((m: MarcaProd, dia: string, hora: string, tipo: string) => (d?.agenda || []).some((a) => a.cuenta === m.ig && a.tipo === tipo && diaDe(a.fecha_programada) === dia
    && Math.abs(Number(horaDe(a.fecha_programada).slice(0, 2)) * 60 + Number(horaDe(a.fecha_programada).slice(3)) - (Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3)))) <= 45), [d])
  const conteo = useMemo(() => {
    const cub: Record<string, number> = {}, pos: Record<string, number> = {}
    for (const m of d?.marcas || []) for (const t of m.produccion?.turnos || []) for (const dia of dias) { pos[m.id] = (pos[m.id] || 0) + 1; if (cubierto(m, dia, t.hora, t.tipo)) cub[m.id] = (cub[m.id] || 0) + 1 }
    return { cub, pos }
  }, [d, dias, cubierto])
  if (!d) return <p className="py-3 text-xs text-text-muted"><Loader2 className="mr-1 inline animate-spin" size={12} />Cargando la producción continua…</p>
  const nombreEstilo = (id: string) => d.estilos.find((e) => e.id === id)?.nombre || id
  const aprobado = (id: string) => d.estilos.find((e) => e.id === id)?.estado === 'aprobado'
  const marcas = d.marcas.filter((m) => m.produccion)

  async function accion(clave: string, a: string, datos: Record<string, unknown>, ok: (r: { creadas?: unknown[]; omitidos?: unknown[] }) => string) {
    setOcupado(clave)
    try { const r = await accionContenidoIA(a, datos); toast.success(ok(r)); await cargar() } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }

  return (
    <section className="mb-4 rounded-xl border border-border bg-white p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold"><Zap size={15} className="text-accent" /> Producción continua <Ayuda termino="produccion_continua" /></h2>
        <button type="button" disabled={!!ocupado} onClick={() => accion('todas', 'rellenar_agenda', {}, (r) => `${r.creadas?.length || 0} piezas encargadas${r.omitidos?.length ? ` · ${r.omitidos.length} turnos no se pudieron` : ''}`)}
          className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50">{ocupado === 'todas' ? <Loader2 size={12} className="animate-spin" /> : <Zap size={12} />} Llenar ahora</button>
      </div>
      <Lecturas items={lecturasProduccion(marcas, d.estilos, conteo.cub, conteo.pos)} titulo="¿Qué falta?" className="mb-3 rounded-xl border border-border bg-white" />
      <div className="grid gap-3 lg:grid-cols-3">
        {marcas.map((m) => (
          <div key={m.id} className="rounded-lg border border-border p-3 text-xs">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="font-semibold">{m.nombre} <span className="font-normal text-text-muted">{m.cuenta}</span></p>
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={!!m.produccion?.activa} disabled={!!ocupado} onChange={(e) => accion(m.id, 'produccion_guardar', { marca_id: m.id, activa: e.target.checked }, () => (e.target.checked ? 'Producción activada' : 'Producción apagada'))} />
                {m.produccion?.activa ? 'Activa' : 'Apagada'}
              </label>
            </div>
            <p className="mb-1 text-[11px] text-text-muted">{conteo.cub[m.id] || 0} de {conteo.pos[m.id] || 0} turnos de los próximos 7 días con pieza</p>
            <ul className="space-y-1.5">
              {(m.produccion?.turnos || []).map((t) => (
                <li key={t.hora + t.tipo} className="rounded border border-border/70 p-1.5">
                  <p className="font-medium">{t.hora} · {t.tipo === 'carrusel' ? 'Carrusel' : 'Reel'}</p>
                  <p className="text-[10px] text-text-muted">{t.estilos.map((e) => `${nombreEstilo(e)}${aprobado(e) ? '' : ' (por aprobar)'}`).join(' · ')}</p>
                  <div className="mt-1 flex gap-0.5">{dias.map((dia) => <span key={dia} title={dia} className={`h-2 flex-1 rounded-sm ${cubierto(m, dia, t.hora, t.tipo) ? 'bg-emerald-500' : 'bg-gray-200'}`} />)}</div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
