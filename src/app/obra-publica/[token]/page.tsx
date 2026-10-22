'use client'

import { use, useState, useEffect } from 'react'
import {
  HardHat,
  MapPin,
  Calendar,
  Loader2,
  CheckCircle,
  Clock,
  TrendingUp,
  Ban,
  Camera,
  FileText,
  AlertOctagon,
  Package,
  DollarSign,
  X,
  Ruler,
} from 'lucide-react'
import { EMPRESA } from '@/lib/empresa'

interface Fase {
  id: string
  nombre: string
  orden: number
  avance: number
  estado: string
  fecha_inicio: string | null
  fecha_fin_real: string | null
}

interface Registro {
  id: string
  tipo: string
  descripcion: string
  foto_url: string | null
  fecha: string
  autor: string | null
  created_at: string
}

interface Obra {
  id: string
  nombre: string
  descripcion: string | null
  ubicacion: string | null
  metros_cuadrados: number | null
  fecha_inicio: string | null
  fecha_fin_estimada: string | null
  estado: string
  avance_global: number
  obra_fases: Fase[]
  obra_registros: Registro[]
}

const ESTADO_LABELS: Record<string, string> = {
  planificacion: 'En Planificacion',
  en_curso: 'En Construccion',
  pausada: 'Pausada',
  completada: 'Completada',
  cancelada: 'Cancelada',
}

const FASE_ICONS: Record<string, React.ElementType> = {
  pendiente: Clock,
  en_curso: TrendingUp,
  completada: CheckCircle,
  bloqueada: Ban,
}

const FASE_COLORS: Record<string, string> = {
  pendiente: '#9ca3af',
  en_curso: '#06b6d4',
  completada: '#22c55e',
  bloqueada: '#ef4444',
}

const TIPO_ICONS: Record<string, React.ElementType> = {
  nota: FileText,
  foto: Camera,
  avance: TrendingUp,
  problema: AlertOctagon,
  material: Package,
  gasto: DollarSign,
}

export default function ObraPublicaPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)
  const [obra, setObra] = useState<Obra | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null)

  useEffect(() => {
    fetch(`/api/obra-publica/${token}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.obra) {
          setObra(data.obra)
        } else {
          setError(true)
        }
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [token])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="animate-spin text-cyan-600" size={40} />
      </div>
    )
  }

  if (error || !obra) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <HardHat className="mx-auto mb-4 text-gray-300" size={56} />
          <h1 className="text-xl font-bold text-gray-700 mb-2">Obra no encontrada</h1>
          <p className="text-sm text-gray-500">El enlace puede ser invalido o la obra fue eliminada.</p>
        </div>
      </div>
    )
  }

  const fases = [...(obra.obra_fases || [])].sort((a, b) => a.orden - b.orden)
  const registros = obra.obra_registros || []
  const fotos = registros.filter((r) => r.foto_url)

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-slate-900 to-slate-800 text-white">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center gap-3 mb-1">
            <HardHat size={24} className="text-cyan-400" />
            <span className="text-sm font-semibold tracking-wider text-cyan-400">321 SOLUCIONES INMOBILIARIAS</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold mt-3">{obra.nombre}</h1>
          {obra.descripcion && <p className="text-sm text-white/70 mt-2">{obra.descripcion}</p>}
          <div className="flex flex-wrap items-center gap-4 mt-4 text-sm text-white/60">
            {obra.ubicacion && (
              <span className="flex items-center gap-1">
                <MapPin size={14} /> {obra.ubicacion}
              </span>
            )}
            {obra.metros_cuadrados && (
              <span className="flex items-center gap-1">
                <Ruler size={14} /> {obra.metros_cuadrados} m²
              </span>
            )}
            {obra.fecha_inicio && (
              <span className="flex items-center gap-1">
                <Calendar size={14} /> Inicio: {obra.fecha_inicio}
              </span>
            )}
            {obra.fecha_fin_estimada && (
              <span className="flex items-center gap-1">
                <Calendar size={14} /> Entrega est.: {obra.fecha_fin_estimada}
              </span>
            )}
          </div>
          <div className="mt-4 flex items-center gap-3">
            <span className="text-xs bg-white/10 px-3 py-1 rounded-full">{ESTADO_LABELS[obra.estado] || obra.estado}</span>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
        {/* Overall Progress */}
        <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold">Avance Global</h2>
            <span className="text-2xl font-bold text-cyan-600">{Math.round(Number(obra.avance_global))}%</span>
          </div>
          <div className="w-full h-4 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-cyan-600 rounded-full transition-all"
              style={{ width: `${Math.min(Number(obra.avance_global), 100)}%` }}
            />
          </div>
        </section>

        {/* Phases */}
        <section>
          <h2 className="text-lg font-bold mb-4">Fases del Proyecto</h2>
          <div className="space-y-2">
            {fases.map((fase) => {
              const FaseIcon = FASE_ICONS[fase.estado] || Clock
              const faseColor = FASE_COLORS[fase.estado] || '#9ca3af'
              return (
                <div key={fase.id} className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-cyan-50 text-cyan-700 text-xs font-bold flex items-center justify-center flex-shrink-0">
                      {fase.orden}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-medium">{fase.nombre}</h3>
                          <FaseIcon size={14} style={{ color: faseColor }} />
                        </div>
                        <span className="text-xs font-medium text-cyan-700">{Math.round(fase.avance)}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden mt-2">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${Math.min(fase.avance, 100)}%`, backgroundColor: faseColor }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* Photo Gallery */}
        {fotos.length > 0 && (
          <section>
            <h2 className="text-lg font-bold mb-4">Galeria de Fotos</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {fotos.map((r) => (
                <div key={r.id} className="group relative">
                  <img
                    src={r.foto_url!}
                    alt={r.descripcion}
                    className="w-full h-48 object-cover rounded-xl cursor-pointer hover:opacity-90 transition-opacity shadow-sm"
                    onClick={() => setLightboxUrl(r.foto_url)}
                  />
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent rounded-b-xl p-3">
                    <p className="text-xs text-white truncate">{r.descripcion}</p>
                    <p className="text-xs text-white/70">{r.fecha}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Timeline */}
        {registros.length > 0 && (
          <section>
            <h2 className="text-lg font-bold mb-4">Actualizaciones</h2>
            <div className="space-y-3">
              {registros.slice(0, 20).map((reg) => {
                const TipoIcon = TIPO_ICONS[reg.tipo] || FileText
                return (
                  <div key={reg.id} className="bg-white rounded-xl border border-gray-200 p-4 flex gap-3 shadow-sm">
                    <div className="w-8 h-8 rounded-full bg-cyan-50 text-cyan-600 flex items-center justify-center flex-shrink-0">
                      <TipoIcon size={14} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                        <span>{reg.fecha}</span>
                        {reg.autor && <span>- {reg.autor}</span>}
                      </div>
                      <p className="text-sm text-gray-800">{reg.descripcion}</p>
                      {reg.foto_url && (
                        <img
                          src={reg.foto_url}
                          alt="Foto"
                          className="mt-2 rounded-lg max-h-32 object-cover cursor-pointer hover:opacity-90"
                          onClick={() => setLightboxUrl(reg.foto_url)}
                        />
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {/* Footer */}
        <footer className="text-center py-8 border-t border-gray-200">
          <div className="flex items-center justify-center gap-2 text-sm text-gray-400">
            <HardHat size={16} />
            <span>{EMPRESA.nombre}</span>
          </div>
          <p className="text-xs text-gray-400 mt-1">Portal de seguimiento de obra</p>
        </footer>
      </div>

      {/* Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button className="absolute top-4 right-4 text-white p-2 hover:bg-white/10 rounded-lg">
            <X size={24} />
          </button>
          <img src={lightboxUrl} alt="Foto" className="max-h-[90vh] max-w-[90vw] object-contain rounded-lg" />
        </div>
      )}
    </div>
  )
}
