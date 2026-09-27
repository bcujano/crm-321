'use client'

import { useState, useEffect } from 'react'
import { CalendarDays, Video, MapPin, Phone, Clock, CheckCircle, XCircle, Loader2, Plus, ExternalLink, UserX, Pencil, Trash2, X } from 'lucide-react'
import Link from 'next/link'
import { format, isToday, isTomorrow, isPast, addDays, startOfDay } from 'date-fns'
import { es } from 'date-fns/locale'
import { fetchCitas, patchCita, removeCita, createCitaManual } from '@/lib/api'
import { Lecturas } from '@/components/Lecturas'
import { lecturaAgenda } from '@/lib/lecturas'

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

/* ─── CitaFormModal ─── */
function CitaFormModal({
  cita,
  onClose,
  onSaved,
}: {
  cita?: Cita | null
  onClose: () => void
  onSaved: () => void
}) {
  const [tipo, setTipo] = useState(cita?.tipo || 'presencial')
  const [fechaHora, setFechaHora] = useState(
    cita?.fecha_hora ? (() => {
      // Mostrar la cita en hora Ecuador para edición
      const d = new Date(cita.fecha_hora)
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Guayaquil', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hour12: false,
      }).formatToParts(d)
      const get = (t: string) => parts.find(p => p.type === t)?.value || '00'
      return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`
    })() : ''
  )
  const [duracion, setDuracion] = useState(cita?.duracion_minutos ?? 30)
  const [notas, setNotas] = useState(cita?.notas || '')
  const [ubicacion, setUbicacion] = useState(cita?.ubicacion || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const isEdit = !!cita

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!fechaHora) {
      setError('La fecha y hora son requeridas')
      return
    }
    setSaving(true)
    setError('')
    try {
      const payload: Record<string, unknown> = {
        tipo,
        fecha_hora: new Date(fechaHora).toISOString(),
        duracion_minutos: duracion,
        notas: notas || null,
        ubicacion: tipo === 'presencial' ? ubicacion || null : null,
      }
      if (isEdit) {
        await patchCita(cita.id, payload)
      } else {
        await createCitaManual(payload)
      }
      onSaved()
      onClose()
    } catch (err: any) {
      setError(err.message || 'Error al guardar')
    }
    setSaving(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      {/* Card */}
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">
            {isEdit ? 'Editar Cita' : 'Nueva Cita'}
          </h2>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        {error && (
          <div className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Tipo */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="presencial">Presencial</option>
              <option value="videollamada">Videollamada</option>
              <option value="telefono">Teléfono</option>
            </select>
          </div>

          {/* Fecha y hora */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Fecha y hora</label>
            <input
              type="datetime-local"
              value={fechaHora}
              onChange={(e) => setFechaHora(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              required
            />
          </div>

          {/* Duración */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Duración (minutos)</label>
            <input
              type="number"
              value={duracion}
              onChange={(e) => setDuracion(Number(e.target.value))}
              min={5}
              max={480}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Ubicación (solo presencial) */}
          {tipo === 'presencial' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ubicación</label>
              <input
                type="text"
                value={ubicacion}
                onChange={(e) => setUbicacion(e.target.value)}
                placeholder="Dirección o lugar de la reunión"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          )}

          {/* Notas */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notas</label>
            <textarea
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              rows={3}
              placeholder="Notas adicionales..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
            />
          </div>

          {/* Botones */}
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {saving && <Loader2 size={14} className="animate-spin" />}
              {isEdit ? 'Guardar cambios' : 'Crear cita'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

/* ─── CitaCard ─── */
function CitaCard({ cita, onUpdate, onEdit }: { cita: Cita; onUpdate: () => void; onEdit?: (cita: Cita) => void }) {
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
    if (!confirm('¿Eliminar esta cita? Esta acción no se puede deshacer.')) return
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
              {fecha.toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Guayaquil' })} - {fecha.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Guayaquil' })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: estadoConf.bg, color: estadoConf.color }}>
            {estadoConf.label}
          </span>
          {/* Edit & Delete buttons */}
          <button
            onClick={() => onEdit?.(cita)}
            className="p-1 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
            title="Editar cita"
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={handleDelete}
            disabled={loading}
            className="p-1 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
            title="Eliminar cita"
          >
            <Trash2 size={14} />
          </button>
        </div>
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
        <div className="flex items-center gap-2 pt-1 flex-wrap">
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
          <button onClick={() => updateEstado('cancelada')} disabled={loading} className="text-xs px-2.5 py-1 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 transition-colors ml-auto">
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

/* ─── CitasPage ─── */
export default function CitasPage() {
  const [citas, setCitas] = useState<Cita[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'upcoming' | 'all' | 'completadas'>('upcoming')
  const [showForm, setShowForm] = useState(false)
  const [editingCita, setEditingCita] = useState<Cita | null>(null)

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

  const handleEdit = (cita: Cita) => {
    setEditingCita(cita)
    setShowForm(true)
  }

  const handleCloseForm = () => {
    setShowForm(false)
    setEditingCita(null)
  }

  const handleSaved = () => {
    load()
  }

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
          <button
            onClick={() => { setEditingCita(null); setShowForm(true) }}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
          >
            <Plus size={16} />
            Nueva Cita
          </button>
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

      {/* Form Modal */}
      {showForm && (
        <CitaFormModal
          cita={editingCita}
          onClose={handleCloseForm}
          onSaved={handleSaved}
        />
      )}

      {/* R1: la agenda es el indicador mas temprano de las ventas del mes que viene. */}
      {!loading && <Lecturas items={lecturaAgenda(citas)} titulo="¿Qué anticipa esta agenda?" />}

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
                {overdueCitas.map((c) => <CitaCard key={c.id} cita={c} onUpdate={load} onEdit={handleEdit} />)}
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
                {todayCitas.map((c) => <CitaCard key={c.id} cita={c} onUpdate={load} onEdit={handleEdit} />)}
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
                {tomorrowCitas.map((c) => <CitaCard key={c.id} cita={c} onUpdate={load} onEdit={handleEdit} />)}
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
                {weekCitas.map((c) => <CitaCard key={c.id} cita={c} onUpdate={load} onEdit={handleEdit} />)}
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
                {laterCitas.map((c) => <CitaCard key={c.id} cita={c} onUpdate={load} onEdit={handleEdit} />)}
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
            citas.map((c) => <CitaCard key={c.id} cita={c} onUpdate={load} onEdit={handleEdit} />)
          )}
        </div>
      )}
    </div>
  )
}
