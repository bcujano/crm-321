'use client'

import { useState, useEffect } from 'react'
import { CalendarDays, Video, MapPin, Phone, Clock, CheckCircle, XCircle, Loader2, Plus, ExternalLink, UserX } from 'lucide-react'
import Link from 'next/link'
import { format, isToday, isTomorrow, isPast, addDays, startOfDay } from 'date-fns'
import { es } from 'date-fns/locale'
import { fetchCitas, patchCita, removeCita, createCitaManual } from '@/lib/api'

const TIPO_CONFIG: Record<string, { label: string; icon: typeof Video; color: string }> = {
  presencial: { label: 'Presencial', icon: MapPin, color: '#10b981' },
  videollamada: { label: 'Videollamada', icon: Video, color: '#6366f1' },
  telefono: { label: 'Teléfono', icon: Phone, color: '#f59e0b' },
}

const ESTADO_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  programada: { label: 'Programada', color: '#3b82f6', bg: '#eff6ff' },
  confirmada: { label: 'Confirmada', color: '#10b981', bg: '#ecfdf5' },
  completada: { label: 'Completada', color: '#6b7280', bg: '#f3f4f6' },
  cancelada: { label: 'Cancelada', color: '#ef4444', bg: '#fef2f2' },
  no_asistio: { label: 'No asistió', color: '#f59e0b', bg: '#fffbeb' },
}

interface Cita {
  id: string
  lead_id: string | null
  fecha_hora: string
  duracion_minutos: number
  tipo: string
  estado: string
  notas: string | null
  ubicacion: string | null
  google_calendar_link: string | null
  leads?: { nombre: string; telefono: string; service_type: string; servicio_detalle: string } | null
}

function CitaCard({ cita, onUpdate }: { cita: Cita; onUpdate: () => void }) {
  const [loading, setLoading] = useState(false)
  const tipoConf = TIPO_CONFIG[cita.tipo] || TIPO_CONFIG.presencial
  const estadoConf = ESTADO_CONFIG[cita.estado] || ESTADO_CONFIG.programada
  const TipoIcon = tipoConf.icon
  const fecha = new Date(cita.fecha_hora)
  const isPastDate = isPast(fecha) && !isToday(fecha)

  const updateEstado = async (estado: string) => {
    setLoading(true)
    try {
      await patchCita(cita.id, { estado })
      onUpdate()
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  const handleDelete = async () => {
    if (!confirm('¿Cancelar esta cita?')) return
    setLoading(true)
    try {
      await removeCita(cita.id)
      onUpdate()
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  return (
    <div className={`bg-white rounded-xl border p-4 space-y-3 ${isPastDate && cita.estado === 'programada' ? 'border-red-200 bg-red-50/30' : 'border-gray-200'}`}>
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg" style={{ background: tipoConf.color + '15', color: tipoConf.color }}>
            <TipoIcon size={16} />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-900">{tipoConf.label}</p>
            <p className="text-xs text-gray-500">
              {format(fecha, "EEEE d 'de' MMMM", { locale: es })} - {format(fecha, 'HH:mm')}
            </p>
          </div>
        </div>
        <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: estadoConf.bg, color: estadoConf.color }}>
          {estadoConf.label}
        </span>
      </div>

      {/* Lead info */}
      {cita.leads && (
        <Link href={`/leads/${cita.lead_id}`} className="block text-sm text-gray-700 hover:text-primary font-medium truncate">
          {cita.leads.nombre}
        </Link>
      )}

      {/* Notes */}
      {cita.notas && <p className="text-xs text-gray-500 line-clamp-2">{cita.notas}</p>}

      {/* Actions */}
      {(cita.estado === 'programada' || cita.estado === 'confirmada') && (
        <div className="flex items-center gap-2 pt-1">
          {cita.estado === 'programada' && (
            <button onClick={() => updateEstado('confirmada')} disabled={loading} className="text-xs px-2.5 py-1 rounded-lg bg-green-50 text-green-700 hover:bg-green-100 transition-colors">
              <CheckCircle size={12} className="inline mr-1" />Confirmar
            </button>
          )}
          <button onClick={() => updateEstado('completada')} disabled={loading} className="text-xs px-2.5 py-1 rounded-lg bg-gray-50 text-gray-700 hover:bg-gray-100 transition-colors">
            <CheckCircle size={12} className="inline mr-1" />Completada
          </button>
          <button onClick={() => updateEstado('no_asistio')} disabled={loading} className="text-xs px-2.5 py-1 rounded-lg bg-yellow-50 text-yellow-700 hover:bg-yellow-100 transition-colors">
            <UserX size={12} className="inline mr-1" />No asistió
          </button>
          <button onClick={handleDelete} disabled={loading} className="text-xs px-2.5 py-1 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 transition-colors ml-auto">
            <XCircle size={12} className="inline mr-1" />Cancelar
          </button>
          {cita.google_calendar_link && (
            <a href={cita.google_calendar_link} target="_blank" rel="noopener noreferrer" className="text-xs px-2 py-1 text-blue-600 hover:text-blue-800">
              <ExternalLink size={12} className="inline mr-1" />Calendar
            </a>
          )}
        </div>
      )}
    </div>
  )
}

export default function CitasPage() {
  const [citas, setCitas] = useState<Cita[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'upcoming' | 'all' | 'completadas'>('upcoming')
  const [showNew, setShowNew] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      let data: Cita[]
      if (filter === 'upcoming') {
        data = await fetchCitas({ upcoming: true })
      } else if (filter === 'completadas') {
        data = await fetchCitas({ estado: 'completada' })
      } else {
        data = await fetchCitas()
      }
      setCitas(data)
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  useEffect(() => { load() }, [filter])

  // Group upcoming citas
  const today = startOfDay(new Date())
  const todayCitas = citas.filter((c) => isToday(new Date(c.fecha_hora)))
  const tomorrowCitas = citas.filter((c) => isTomorrow(new Date(c.fecha_hora)))
  const weekCitas = citas.filter((c) => {
    const d = new Date(c.fecha_hora)
    return d > addDays(today, 1) && d <= addDays(today, 7) && !isToday(d) && !isTomorrow(d)
  })
  const laterCitas = citas.filter((c) => new Date(c.fecha_hora) > addDays(today, 7))
  const overdueCitas = citas.filter((c) => isPast(new Date(c.fecha_hora)) && !isToday(new Date(c.fecha_hora)) && (c.estado === 'programada' || c.estado === 'confirmada'))

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Citas</h1>
          <p className="text-sm text-gray-500 mt-1">Reuniones y llamadas agendadas</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-gray-100 rounded-lg p-0.5">
            {(['upcoming', 'all', 'completadas'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${filter === f ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                {f === 'upcoming' ? 'Próximas' : f === 'all' ? 'Todas' : 'Completadas'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="animate-spin text-gray-400" size={32} />
        </div>
      ) : filter === 'upcoming' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {/* Overdue */}
          {overdueCitas.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-red-600 mb-3 flex items-center gap-2">
                <Clock size={14} /> Vencidas ({overdueCitas.length})
              </h2>
              <div className="space-y-3">
                {overdueCitas.map((c) => <CitaCard key={c.id} cita={c} onUpdate={load} />)}
              </div>
            </div>
          )}

          {/* Today */}
          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <CalendarDays size={14} /> Hoy ({todayCitas.length})
            </h2>
            {todayCitas.length === 0 ? (
              <p className="text-sm text-gray-400 bg-white rounded-xl border border-dashed p-6 text-center">Sin citas para hoy</p>
            ) : (
              <div className="space-y-3">
                {todayCitas.map((c) => <CitaCard key={c.id} cita={c} onUpdate={load} />)}
              </div>
            )}
          </div>

          {/* Tomorrow */}
          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <CalendarDays size={14} /> Mañana ({tomorrowCitas.length})
            </h2>
            {tomorrowCitas.length === 0 ? (
              <p className="text-sm text-gray-400 bg-white rounded-xl border border-dashed p-6 text-center">Sin citas para mañana</p>
            ) : (
              <div className="space-y-3">
                {tomorrowCitas.map((c) => <CitaCard key={c.id} cita={c} onUpdate={load} />)}
              </div>
            )}
          </div>

          {/* This week */}
          {weekCitas.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <CalendarDays size={14} /> Esta semana ({weekCitas.length})
              </h2>
              <div className="space-y-3">
                {weekCitas.map((c) => <CitaCard key={c.id} cita={c} onUpdate={load} />)}
              </div>
            </div>
          )}

          {/* Later */}
          {laterCitas.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <CalendarDays size={14} /> Próximamente ({laterCitas.length})
              </h2>
              <div className="space-y-3">
                {laterCitas.map((c) => <CitaCard key={c.id} cita={c} onUpdate={load} />)}
              </div>
            </div>
          )}

          {citas.length === 0 && (
            <div className="col-span-full text-center py-20 text-gray-400">
              <CalendarDays size={48} className="mx-auto mb-4 opacity-30" />
              <p className="text-lg font-medium">No hay citas próximas</p>
              <p className="text-sm mt-1">Las citas agendadas por la IA o manualmente aparecerán aquí</p>
            </div>
          )}
        </div>
      ) : (
        /* All / Completadas view */
        <div className="space-y-3 max-w-2xl">
          {citas.length === 0 ? (
            <div className="text-center py-20 text-gray-400">
              <CalendarDays size={48} className="mx-auto mb-4 opacity-30" />
              <p>No hay citas {filter === 'completadas' ? 'completadas' : ''}</p>
            </div>
          ) : (
            citas.map((c) => <CitaCard key={c.id} cita={c} onUpdate={load} />)
          )}
        </div>
      )}
    </div>
  )
}
