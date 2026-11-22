'use client'

// Panel de Control → Ejecución: lo que antes redactaba el copiloto de Claude cada mañana, ahora en el sistema (Byron, 2026-11-19).
// Todo es cuenta sobre el CRM; la comparación usa la foto que guarda el cron de cada mañana.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { fetchEjecucion } from '@/lib/api'
import Ayuda from '@/components/Ayuda'
import EmbudoConversaciones from '@/components/panel/EmbudoConversaciones'
import TableroIndicadores from '@/components/panel/TableroIndicadores'
import { Lecturas } from '@/components/Lecturas'
import { lecturasEjecucion } from '@/lib/lecturas-ejecucion'
import type { Tablero, Tarea } from '@/lib/copiloto'
import type { ResultadoApagado } from '@/lib/apagar-campana'

const usd = (n: number) => '$' + Number(n || 0).toLocaleString('es-EC', { maximumFractionDigits: 0 })

function Dif({ hoy, antes }: { hoy: number; antes?: number }) {
  if (typeof antes !== 'number') return null
  const d = hoy - antes
  return <span className="text-xs ml-1.5 text-text-muted">{d > 0 ? `+${d}` : d === 0 ? '=' : d} vs. hace 7 días</span>
}

function Cifra({ label, valor, antes, detalle, termino }: { label: string; valor: number | string; antes?: number; detalle?: string; termino?: string }) {
  return (
    <div className="bg-white rounded-xl border border-border p-4">
      <p className="eyebrow flex items-center gap-1">{label}{termino && <Ayuda termino={termino} />}</p>
      <p className="text-[1.5rem] leading-tight font-semibold tabular-nums mt-1">{valor}</p>
      {typeof valor === 'number' && <Dif hoy={valor} antes={antes} />}
      {detalle && <p className="text-xs text-text-muted mt-1">{detalle}</p>}
    </div>
  )
}

type Datos = { hoy: Tablero; tareas: Tarea[]; semana_pasada: { fecha: string; datos: Partial<Tablero> } | null
  apagado?: { programado: { nombre: string; fin: string } | null; ultimo: { fecha: string; datos: ResultadoApagado } | null } }

/** Apagado programado de la campaña de temporada: antes de la hora, cuándo será; después, qué hizo el sistema y qué queda a mano. */
function Apagado({ a }: { a: NonNullable<Datos['apagado']> }) {
  const r = a.ultimo?.datos
  if (!a.programado && !r) return null
  const fin = a.programado ? new Date(a.programado.fin).toLocaleString('es-EC', { timeZone: 'America/Guayaquil', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : ''
  return (
    <div className="bg-white rounded-xl border border-border p-5">
      <p className="eyebrow mb-2 flex items-center gap-1">Apagado de campaña <Ayuda termino="apagado_campana" /></p>
      {!r?.aplicado && a.programado && <p className="text-sm">{a.programado.nombre}: el sistema la apaga solo el {fin} (hora de Ecuador).</p>}
      {r?.aplicado && <>
        <p className="text-sm font-medium">{r.campana}: apagada el {new Date(r.hora).toLocaleString('es-EC', { timeZone: 'America/Guayaquil' })}.</p>
        <p className="text-xs text-text-muted mt-1">{r.piezas_canceladas} piezas sin publicar canceladas · {r.creativos_vencidos} creativos marcados vencidos · campañas de Meta pausadas: {r.campanas_pausadas.join(', ') || 'ninguna estaba activa'}.</p>
        {(r.campanas_sin_pausar.length > 0 || r.errores.length > 0) && <p className="text-sm text-red-600 mt-2">{[...r.campanas_sin_pausar.map((c) => `No se pudo pausar ${c}: hazlo en el Administrador de anuncios.`), ...r.errores].join(' ')}</p>}
        <p className="text-sm font-medium mt-3">Te toca a mano en Instagram (la API no lo permite):</p>
        <ol className="text-sm list-decimal pl-5 mt-1 space-y-1">
          <li>Archivar {r.manual.posts.length} posts y reels:
            <ul className="text-xs text-text-muted list-disc pl-4">{r.manual.posts.map((x, k) => <li key={k}>{x.dia} · {x.tipo} · {x.nombre}{x.enlace && <> · <a className="text-accent hover:underline" href={x.enlace} target="_blank" rel="noreferrer">abrir</a></>}</li>)}</ul></li>
          <li>Borrar las historias que siguen vivas: {r.manual.historias_vivas.length}{r.manual.historias_vivas.length ? ` (${r.manual.historias_vivas.map((h) => h.dia).join(', ')})` : ''}.</li>
          <li>Quitar la historia destacada de la campaña, si se creó.</li>
          <li>Dejar de fijar los posts o reels de la campaña fijados en el perfil.</li>
        </ol>
      </>}
    </div>
  )
}

export default function TableroEjecucion() {
  const [d, setD] = useState<Datos | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { fetchEjecucion().then(setD).catch((e) => setError(e.message)) }, [])
  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (!d) return <div className="flex items-center gap-2 text-sm text-text-muted p-6"><Loader2 size={16} className="animate-spin" /> Contando…</div>

  const t = d.hoy, p = d.semana_pasada?.datos
  return (
    <div className="space-y-4">
      <EmbudoConversaciones />

      <TableroIndicadores />

      <Lecturas items={lecturasEjecucion(t, d.semana_pasada)} />

      <div className="bg-white rounded-xl border border-border p-5">
        <p className="eyebrow mb-3 flex items-center gap-1">Hoy toca <Ayuda termino="tareas_del_dia" /></p>
        {d.tareas.length === 0 && <p className="text-sm text-text-muted">Nada urgente: no hay leads cerca del dinero sin contacto ni seguimientos vencidos.</p>}
        <ol className="space-y-3">
          {d.tareas.map((x, i) => (
            <li key={i} className="flex gap-3">
              <span className="h-6 w-6 shrink-0 rounded-full bg-accent text-white text-xs font-semibold grid place-items-center">{i + 1}</span>
              <div className="min-w-0">
                <Link href={x.enlace} className="text-sm font-medium hover:underline">{x.texto}</Link>
                {x.detalle && <p className="text-xs text-text-muted mt-0.5">{x.detalle}</p>}
              </div>
            </li>
          ))}
        </ol>
      </div>

      {d.apagado && <Apagado a={d.apagado} />}

      {!d.semana_pasada && <p className="text-xs text-text-muted">La comparación con la semana pasada aparece cuando haya una foto de hace 7 días (el sistema guarda una cada mañana).</p>}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Cifra label="Leads nuevos (7 días)" valor={t.leads.nuevos_7d} detalle={`Los 7 días anteriores: ${t.leads.nuevos_7d_anterior}`} />
        <Cifra label="Nuevos sin contacto" valor={t.leads.nuevos_7d_sin_contacto} antes={p?.leads?.nuevos_7d_sin_contacto} />
        <Cifra label="Cerca del dinero" valor={t.leads.cerca_del_dinero.length} antes={p?.leads?.cerca_del_dinero?.length} termino="cerca_del_dinero" />
        <Cifra label="Seguimientos vencidos" valor={t.leads.vencidos} antes={p?.leads?.vencidos} termino="seguimiento_vencido" />
        <Cifra label="Calientes abiertos" valor={t.leads.calientes_abiertos} antes={p?.leads?.calientes_abiertos} />
        <Cifra label="Con pieza (30 días)" valor={`${t.atribucion.con_pieza_30d} de ${t.atribucion.nuevos_30d}`} termino="lead_con_pieza"
          detalle={`${t.atribucion.con_anuncio_30d} con anuncio${t.atribucion.trazados_suficientes ? '' : ' · menos de 10: sin ranking'}`} />
        <Cifra label="Ventas (30 días)" valor={t.dinero.ventas_30d} detalle={usd(t.dinero.dolares_30d)} />
        <Cifra label="Cobrado (30 días)" valor={usd(t.dinero.cobrado_30d)} detalle={`${t.dinero.cobros_pendientes} enlace(s) por pagar`} />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-border p-5">
          <p className="eyebrow mb-3 flex items-center gap-1">Cerca del dinero <Ayuda termino="cerca_del_dinero" /></p>
          {t.leads.cerca_del_dinero.length === 0 && <p className="text-sm text-text-muted">Ningún lead en cotizado, videollamada o negociación.</p>}
          {t.leads.cerca_del_dinero.map((l) => (
            <Link key={l.id} href={`/leads/${l.id}`} className="flex items-center justify-between gap-3 py-1.5 border-b border-border last:border-0 hover:text-accent">
              <span className="text-sm truncate">{l.nombre} <span className="text-text-muted">· {l.etapa}{l.servicio ? ` · ${l.servicio}` : ''}</span></span>
              <span className={`text-xs tabular-nums shrink-0 ${l.dias_sin_contacto == null || l.dias_sin_contacto >= 5 ? 'text-red-600' : 'text-text-muted'}`}>
                {l.dias_sin_contacto == null ? 'nunca contactado' : `${l.dias_sin_contacto} d sin contacto`}
              </span>
            </Link>
          ))}
        </div>
        <div className="bg-white rounded-xl border border-border p-5">
          <p className="eyebrow mb-3">Contenido de los próximos 7 días por marca</p>
          {t.contenido.marcas.length === 0 && <p className="text-sm text-text-muted">No hay piezas programadas para los próximos 7 días.</p>}
          {t.contenido.marcas.map((m) => (
            <div key={m.marca} className="flex items-center gap-3 py-1">
              <span className="text-sm w-40 sm:w-48 truncate">{m.marca}</span>
              <div className="flex-1 bg-surface rounded-full h-2 overflow-hidden"><div className={`h-full ${m.dias < 7 ? 'bg-amber-500' : 'bg-accent'}`} style={{ width: `${(m.dias / 7) * 100}%` }} /></div>
              <span className="text-xs tabular-nums w-28 text-right">{m.dias} de 7 días · {m.piezas}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
