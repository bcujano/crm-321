'use client'

import { useCallback, useEffect, useState } from 'react'
import { format } from 'date-fns'
import { AlertTriangle, CalendarDays, CheckCircle2, Clock, Loader2, Megaphone, Palette, Plus, Repeat, Sparkles, Trash2, Zap } from 'lucide-react'
import { accionContenidoIA, fetchContenidoIA, fetchPostProData } from '@/lib/api'
import { toast } from '@/lib/toast'
import type { PiezaContenido, ReglaContenido } from '@/types'
import { CalendarioMes, rangoDelMes } from './CalendarioMes'
import { DetallePieza } from './DetallePieza'
import { FormContenido, type FuenteCRM } from './FormContenido'
import { PostProPanel, type PestanaPostPro } from './PostProPanel'
import { DIAS, ESTADOS, LINEAS, ORIGENES, TIPOS, esVideo, horaEcuador } from './constantes'

type Pestana = 'calendario' | 'aprobar' | 'programaciones' | 'estudio' | 'historial' | 'alertas' | 'ads'
const PESTANAS_ESTUDIO: Partial<Record<Pestana, PestanaPostPro>> = { estudio: 'generar', historial: 'historial', alertas: 'alertas', ads: 'ads' }

export default function MarketingIAPage() {
  const [mes, setMes] = useState(new Date())
  const [pestana, setPestana] = useState<Pestana>('calendario')
  const [piezas, setPiezas] = useState<PiezaContenido[]>([])
  const [porAprobar, setPorAprobar] = useState<PiezaContenido[]>([])
  const [reglas, setReglas] = useState<ReglaContenido[]>([])
  const [fuentes, setFuentes] = useState<FuenteCRM[]>([])
  const [creditos, setCreditos] = useState<number | null>(null)
  const [cargando, setCargando] = useState(true)
  const [generando, setGenerando] = useState(false)
  const [detalle, setDetalle] = useState<PiezaContenido | null>(null)
  const [form, setForm] = useState<{ modo: 'pieza' | 'regla'; fecha?: string } | null>(null)

  const cargar = useCallback(async () => {
    const { inicio, fin } = rangoDelMes(mes)
    try {
      const datos = await fetchContenidoIA(
        new Date(`${format(inicio, 'yyyy-MM-dd')}T00:00:00-05:00`).toISOString(),
        new Date(`${format(fin, 'yyyy-MM-dd')}T23:59:59-05:00`).toISOString()
      )
      setPiezas(datos.piezas || [])
      setPorAprobar(datos.por_aprobar || [])
      setReglas(datos.reglas || [])
    } catch (e: any) {
      toast.error(e.message)
    }
    setCargando(false)
  }, [mes])

  useEffect(() => { cargar() }, [cargar])

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('tab') as Pestana | null
    if (t) setPestana(t)
  }, [])

  useEffect(() => {
    fetchPostProData().then((d) => {
      setFuentes([
        ...(d.properties || []).map((p: any) => ({ source: 'properties', id: p.id, nombre: p.titulo || p.ref || 'Propiedad', grupo: 'Propiedad' })),
        ...(d.airbnb_properties || []).map((p: any) => ({ source: 'admin_airbnb', id: p.id, nombre: p.nombre || 'Unidad', grupo: 'Airbnb' })),
        ...(d.catalogo_products || []).map((p: any) => ({ source: 'catalogo_321', id: p.id, nombre: p.nombre || 'Producto', grupo: 'Catálogo' })),
      ])
    }).catch(() => {})
    accionContenidoIA<{ creditos?: number }>('estado_motor').then((r) => setCreditos(r.creditos ?? null)).catch(() => {})
  }, [])

  // Mientras haya piezas en producción, refresca cada 20 s
  useEffect(() => {
    if (!piezas.some((p) => p.estado === 'generando' || p.estado === 'por_generar')) return
    const t = setInterval(cargar, 20000)
    return () => clearInterval(t)
  }, [piezas, cargar])

  async function generarAhora() {
    setGenerando(true)
    try {
      const r = await accionContenidoIA<{ iniciado?: boolean; ocupado?: boolean }>('generar_ahora')
      toast.success(r.ocupado ? 'El motor ya está trabajando; el calendario se actualizará solo'
        : 'Motor iniciado: las piezas aparecerán en unos minutos')
    } catch (e: any) {
      toast.error(e.message)
    }
    setGenerando(false)
    cargar()
  }

  async function accionRegla(action: string, datos: Record<string, unknown>, mensaje: string) {
    try {
      await accionContenidoIA(action, datos)
      toast.success(mensaje)
      cargar()
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const semana = piezas.filter((p) => {
    const d = new Date(p.fecha_programada).getTime()
    return d >= Date.now() && d < Date.now() + 7 * 86400000 && ['pendiente', 'por_aprobar', 'por_generar', 'generando'].includes(p.estado)
  }).length

  const pestanas: { id: Pestana; label: string; icono: typeof CalendarDays; badge?: number }[] = [
    { id: 'calendario', label: 'Calendario', icono: CalendarDays },
    { id: 'aprobar', label: 'Por aprobar', icono: CheckCircle2, badge: porAprobar.length },
    { id: 'programaciones', label: 'Programaciones', icono: Repeat, badge: reglas.filter((r) => r.activa).length },
    { id: 'estudio', label: 'Estudio manual', icono: Palette },
    { id: 'historial', label: 'Historial', icono: Clock },
    { id: 'alertas', label: 'Alertas', icono: AlertTriangle },
    { id: 'ads', label: 'Ads', icono: Megaphone },
  ]

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Sparkles className="text-accent" size={24} /> Marketing iA</h1>
          <p className="text-sm text-text-muted">Tu departamento de marketing: la IA produce, tú apruebas y se publica solo.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={generarAhora} disabled={generando}
            className="flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm hover:bg-surface-alt disabled:opacity-50">
            {generando ? <Loader2 size={16} className="animate-spin" /> : <Zap size={16} />} Generar ahora
          </button>
          <button onClick={() => setForm({ modo: 'regla' })}
            className="flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm hover:bg-surface-alt">
            <Repeat size={16} /> Programación recurrente
          </button>
          <button onClick={() => setForm({ modo: 'pieza' })}
            className="flex items-center gap-2 rounded-lg bg-accent text-white px-4 py-2 text-sm font-medium hover:opacity-90">
            <Plus size={16} /> Nueva pieza
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Por aprobar', valor: porAprobar.filter((p) => p.estado === 'por_aprobar').length, color: 'text-amber-600' },
          { label: 'Próximos 7 días', valor: semana, color: 'text-indigo-600' },
          { label: 'Programaciones activas', valor: reglas.filter((r) => r.activa).length, color: 'text-text' },
          { label: 'Créditos Higgsfield', valor: creditos === null ? '—' : Math.floor(creditos), color: 'text-emerald-600' },
        ].map((k) => (
          <div key={k.label} className="bg-white rounded-xl border border-border p-4">
            <p className="text-xs text-text-muted">{k.label}</p>
            <p className={`text-2xl font-bold ${k.color}`}>{k.valor}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-1 border-b border-border overflow-x-auto">
        {pestanas.map((p) => (
          <button key={p.id} onClick={() => setPestana(p.id)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm whitespace-nowrap border-b-2 -mb-px ${
              pestana === p.id ? 'border-accent text-accent font-medium' : 'border-transparent text-text-muted hover:text-text'}`}>
            <p.icono size={16} /> {p.label}
            {!!p.badge && <span className="rounded-full bg-accent/10 text-accent text-[11px] px-1.5">{p.badge}</span>}
          </button>
        ))}
      </div>

      {PESTANAS_ESTUDIO[pestana] ? (
        <PostProPanel tab={PESTANAS_ESTUDIO[pestana]!} />
      ) : cargando ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-text-muted" /></div>
      ) : pestana === 'calendario' ? (
        <>
          <CalendarioMes mes={mes} piezas={piezas} onCambiarMes={setMes} onAbrir={setDetalle}
            onNuevaEnDia={(dia) => setForm({ modo: 'pieza', fecha: format(dia, 'yyyy-MM-dd') })} />
          <div className="flex flex-wrap gap-3 text-xs text-text-muted">
            {(['por_generar', 'generando', 'por_aprobar', 'pendiente', 'publicado', 'error_generacion'] as const).map((e) => (
              <span key={e} className="flex items-center gap-1.5"><span className={`w-2 h-2 rounded-full ${ESTADOS[e].punto}`} />{ESTADOS[e].label}</span>
            ))}
          </div>
        </>
      ) : pestana === 'aprobar' ? (
        porAprobar.length === 0 ? (
          <div className="bg-white rounded-xl border border-border p-12 text-center text-sm text-text-muted">
            No hay piezas esperando tu aprobación.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {porAprobar.map((p) => (
              <button key={p.id} onClick={() => setDetalle(p)} className="text-left bg-white rounded-xl border border-border overflow-hidden hover:shadow-md transition">
                <div className="aspect-square bg-gray-100">
                  {p.media_urls?.[0] && (esVideo(p.media_urls[0])
                    ? <video src={p.media_urls[0]} muted className="w-full h-full object-cover" />
                    // eslint-disable-next-line @next/next/no-img-element
                    : <img src={p.media_urls[0]} alt="" className="w-full h-full object-cover" />)}
                </div>
                <div className="p-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className={`text-[11px] border rounded-full px-2 py-0.5 ${ESTADOS[p.estado].chip}`}>{ESTADOS[p.estado].label}</span>
                    <span className="text-xs text-text-muted">
                      {new Date(p.fecha_programada).toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil', weekday: 'short', day: 'numeric', month: 'short' })} · {horaEcuador(p.fecha_programada)}
                    </span>
                  </div>
                  <p className="text-sm font-medium truncate">{p.propiedad_nombre}</p>
                  <p className="text-xs text-text-muted line-clamp-2">{p.error_mensaje || p.caption}</p>
                </div>
              </button>
            ))}
          </div>
        )
      ) : reglas.length === 0 ? (
        <div className="bg-white rounded-xl border border-border p-12 text-center text-sm text-text-muted">
          Sin programaciones. Crea una para que la IA produzca contenido cada semana sin que lo pidas.
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-border divide-y divide-border">
          {reglas.map((r) => {
            const origen = ORIGENES.find((o) => o.id === r.parametros?.origen)
            return (
              <div key={r.id} className="p-4 flex flex-col md:flex-row md:items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className={`font-medium ${r.activa ? '' : 'text-text-muted line-through'}`}>{r.nombre}</p>
                  <p className="text-xs text-text-muted">
                    {r.dias_semana.map((d) => DIAS[d]).join(', ')} · {r.hora.slice(0, 5)} · {TIPOS[r.tipo]}
                    {r.tipo === 'reel' ? ` ${r.parametros?.duracion || 5}s` : ''} · {LINEAS[r.linea]}
                    {origen ? ` · ${origen.titulo}` : ''}{r.fuente_nombre ? ` · ${r.fuente_nombre}` : ''}
                  </p>
                </div>
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={r.requiere_aprobacion}
                    onChange={(e) => accionRegla('actualizar_regla', { id: r.id, requiere_aprobacion: e.target.checked },
                      e.target.checked ? 'Ahora requiere tu aprobación' : 'Publicará sin pedir aprobación')} />
                  Requiere aprobación
                </label>
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={r.activa}
                    onChange={(e) => accionRegla('actualizar_regla', { id: r.id, activa: e.target.checked },
                      e.target.checked ? 'Programación activada' : 'Programación pausada')} />
                  Activa
                </label>
                <button onClick={() => confirm(`¿Eliminar "${r.nombre}"? Se cancelan sus piezas futuras sin generar.`)
                  && accionRegla('eliminar_regla', { id: r.id }, 'Programación eliminada')}
                  className="p-2 rounded-lg text-red-600 hover:bg-red-50" aria-label="Eliminar"><Trash2 size={16} /></button>
              </div>
            )
          })}
        </div>
      )}

      {detalle && <DetallePieza pieza={detalle} onClose={() => setDetalle(null)} onCambio={cargar} />}
      {form && <FormContenido modo={form.modo} fuentes={fuentes} fechaInicial={form.fecha} onClose={() => setForm(null)} onCreado={cargar}
        onAbrirEstudio={() => { setForm(null); setPestana('estudio') }} />}
    </div>
  )
}
