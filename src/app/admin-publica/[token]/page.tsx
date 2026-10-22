'use client'

import { use, useState, useEffect } from 'react'
import {
  Loader2,
  Building2,
  DollarSign,
  TrendingUp,
  TrendingDown,
  CalendarDays,
  Percent,
  Wrench,
  FileText,
  Bell,
  CreditCard,
  Download,
  ExternalLink,
  AlertCircle,
  CheckCircle,
  Clock,
  XCircle,
} from 'lucide-react'
import { EMPRESA } from '@/lib/empresa'

interface ResumenFinanciero {
  total_ingresos: number
  total_gastos: number
  comision_321: number
  utilidad_neta: number
}

interface Ocupacion {
  porcentaje: number
  reservas_mes: number
  dias_ocupados: number
  dias_mes: number
}

interface Reserva {
  id: string
  check_in: string
  check_out: string
  noches: number
  monto_total: number
  estado: string
  plataforma: string
}

interface Gasto {
  id: string
  fecha: string
  concepto: string
  monto: number
  categoria: string
}

interface PagoServicio {
  id: string
  servicio: string
  periodo: string
  monto: number
  estado: string
  estado_calculado: string
  fecha_pago: string | null
  fecha_vencimiento: string | null
}

interface Mantenimiento {
  id: string
  descripcion: string
  categoria: string
  tipo: string
  estado: string
  costo: number | null
  fecha_programada: string
  fecha_completado: string | null
  proveedor: string | null
}

interface Documento {
  id: string
  nombre: string
  tipo: string
  url: string | null
  fecha_vencimiento: string | null
  estado: string
  created_at: string
}

interface Novedad {
  id: string
  titulo: string
  contenido: string
  tipo: string
  created_at: string
}

interface Propiedad {
  id: string
  nombre: string
  direccion: string
  tipo_admin: string
  estado: string
  agente_nombre: string | null
  ciudad: string | null
  comision_porcentaje: number
}

interface PortalData {
  propiedad: Propiedad
  resumen_financiero: ResumenFinanciero
  ocupacion: Ocupacion
  reservas: Reserva[]
  gastos: Gasto[]
  pagos_servicios: PagoServicio[]
  mantenimientos: Mantenimiento[]
  documentos: Documento[]
  novedades: Novedad[]
  fecha_reporte: string
}

function formatMoney(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(amount)
}

function formatDate(dateStr: string): string {
  if (!dateStr) return '-'
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('es-EC', { day: '2-digit', month: 'short', year: 'numeric' })
}

function EstadoBadge({ estado }: { estado: string }) {
  const config: Record<string, { bg: string; text: string; label: string }> = {
    pagado: { bg: 'bg-green-100', text: 'text-green-700', label: 'Pagado' },
    pendiente: { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'Pendiente' },
    vencido: { bg: 'bg-red-100', text: 'text-red-700', label: 'Vencido' },
    completado: { bg: 'bg-green-100', text: 'text-green-700', label: 'Completado' },
    en_proceso: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'En Proceso' },
    programado: { bg: 'bg-purple-100', text: 'text-purple-700', label: 'Programado' },
    cancelado: { bg: 'bg-gray-100', text: 'text-gray-500', label: 'Cancelado' },
    confirmada: { bg: 'bg-green-100', text: 'text-green-700', label: 'Confirmada' },
    cancelada: { bg: 'bg-red-100', text: 'text-red-700', label: 'Cancelada' },
    vigente: { bg: 'bg-green-100', text: 'text-green-700', label: 'Vigente' },
    por_vencer: { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'Por Vencer' },
  }
  const c = config[estado] || { bg: 'bg-gray-100', text: 'text-gray-600', label: estado }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${c.bg} ${c.text}`}>
      {c.label}
    </span>
  )
}

function TipoBadge({ tipo }: { tipo: string }) {
  const config: Record<string, { bg: string; text: string }> = {
    contrato: { bg: 'bg-blue-100', text: 'text-blue-700' },
    factura: { bg: 'bg-green-100', text: 'text-green-700' },
    foto: { bg: 'bg-purple-100', text: 'text-purple-700' },
    legal: { bg: 'bg-red-100', text: 'text-red-700' },
    seguro: { bg: 'bg-amber-100', text: 'text-amber-700' },
    otro: { bg: 'bg-gray-100', text: 'text-gray-600' },
    info: { bg: 'bg-blue-100', text: 'text-blue-700' },
    alerta: { bg: 'bg-red-100', text: 'text-red-700' },
    mejora: { bg: 'bg-green-100', text: 'text-green-700' },
    incidente: { bg: 'bg-orange-100', text: 'text-orange-700' },
  }
  const c = config[tipo] || { bg: 'bg-gray-100', text: 'text-gray-600' }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${c.bg} ${c.text}`}>
      {tipo}
    </span>
  )
}

function SectionCard({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
          <Icon size={16} />
        </div>
        <h2 className="text-lg font-bold text-gray-900">{title}</h2>
      </div>
      <div className="px-6 py-5">{children}</div>
    </section>
  )
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="text-center py-6">
      <p className="text-sm text-gray-400">{message}</p>
    </div>
  )
}

export default function AdminPublicaPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)
  const [data, setData] = useState<PortalData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    fetch(`/api/admin-publica?token=${encodeURIComponent(token)}`)
      .then((res) => {
        if (!res.ok) throw new Error('Not found')
        return res.json()
      })
      .then((json) => {
        if (json.success) {
          setData(json)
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
        <div className="text-center">
          <Loader2 className="animate-spin text-amber-500 mx-auto" size={40} />
          <p className="text-sm text-gray-400 mt-4">Cargando reporte...</p>
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md px-6">
          <AlertCircle className="mx-auto mb-4 text-gray-300" size={56} />
          <h1 className="text-xl font-bold text-gray-700 mb-2">Enlace no disponible</h1>
          <p className="text-sm text-gray-500">
            Este enlace no es válido o ha sido desactivado. Contacte a su administrador de propiedad para obtener un enlace actualizado.
          </p>
        </div>
      </div>
    )
  }

  const { propiedad, resumen_financiero, ocupacion, reservas, gastos, pagos_servicios, mantenimientos, documentos, novedades, fecha_reporte } = data
  const isAirbnb = propiedad.tipo_admin === 'airbnb' || propiedad.tipo_admin === 'mixto'

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-slate-900 to-slate-800 text-white">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center gap-3 mb-1">
            <Building2 size={22} className="text-amber-400" />
            <span className="text-sm font-semibold tracking-wider text-amber-400">321 SOLUCIONES INMOBILIARIAS</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold mt-3">{propiedad.nombre}</h1>
          {propiedad.direccion && (
            <p className="text-sm text-white/70 mt-1">{propiedad.direccion}{propiedad.ciudad ? `, ${propiedad.ciudad}` : ''}</p>
          )}
          <div className="flex flex-wrap items-center gap-4 mt-4 text-sm text-white/60">
            {propiedad.agente_nombre && (
              <span className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center text-xs font-bold">
                  {propiedad.agente_nombre.charAt(0)}
                </span>
                Administrado por: {propiedad.agente_nombre}
              </span>
            )}
            <span className="flex items-center gap-1">
              <CalendarDays size={14} />
              Reporte actualizado al {formatDate(fecha_reporte)}
            </span>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {/* 1. Resumen Financiero */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp size={16} className="text-green-500" />
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Ingresos</span>
            </div>
            <p className="text-xl font-bold text-green-600">{formatMoney(resumen_financiero.total_ingresos)}</p>
            <p className="text-xs text-gray-400 mt-1">Últimos 3 meses</p>
          </div>
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-2">
              <TrendingDown size={16} className="text-red-500" />
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Gastos</span>
            </div>
            <p className="text-xl font-bold text-red-600">{formatMoney(resumen_financiero.total_gastos)}</p>
            <p className="text-xs text-gray-400 mt-1">Últimos 3 meses</p>
          </div>
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign size={16} className="text-amber-500" />
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Comisión 321</span>
            </div>
            <p className="text-xl font-bold text-amber-600">{formatMoney(resumen_financiero.comision_321)}</p>
            <p className="text-xs text-gray-400 mt-1">{propiedad.comision_porcentaje}% del neto</p>
          </div>
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 border-l-4 border-l-blue-500">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign size={16} className="text-blue-500" />
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Utilidad Neta</span>
            </div>
            <p className={`text-xl font-bold ${resumen_financiero.utilidad_neta >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
              {formatMoney(resumen_financiero.utilidad_neta)}
            </p>
            <p className="text-xs text-gray-400 mt-1">Ingresos - Gastos - Comisión</p>
          </div>
        </section>

        {/* 2. Ocupacion (only for Airbnb/mixto) */}
        {isAirbnb && (
          <SectionCard title="Ocupación del Mes" icon={Percent}>
            <div className="flex items-center gap-6">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-600">Tasa de ocupación</span>
                  <span className="text-2xl font-bold text-amber-600">{ocupacion.porcentaje}%</span>
                </div>
                <div className="w-full h-4 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-amber-500 rounded-full transition-all"
                    style={{ width: `${Math.min(ocupacion.porcentaje, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between mt-2 text-xs text-gray-400">
                  <span>{ocupacion.dias_ocupados} de {ocupacion.dias_mes} días ocupados</span>
                  <span>{ocupacion.reservas_mes} reserva{ocupacion.reservas_mes !== 1 ? 's' : ''} este mes</span>
                </div>
              </div>
            </div>
          </SectionCard>
        )}

        {/* 3. Reservas Recientes */}
        <SectionCard title="Reservas Recientes" icon={CalendarDays}>
          {reservas.length === 0 ? (
            <EmptyState message="No hay reservas en los últimos 3 meses." />
          ) : (
            <div className="overflow-x-auto -mx-6">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-500 uppercase tracking-wider border-b border-gray-100">
                    <th className="px-6 py-3 font-medium">Fechas</th>
                    <th className="px-6 py-3 font-medium">Noches</th>
                    <th className="px-6 py-3 font-medium">Monto</th>
                    <th className="px-6 py-3 font-medium">Plataforma</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {reservas.map((r) => (
                    <tr key={r.id} className="hover:bg-gray-50/50">
                      <td className="px-6 py-3 whitespace-nowrap">
                        <span className="text-gray-900">{formatDate(r.check_in)}</span>
                        <span className="text-gray-400 mx-1">&rarr;</span>
                        <span className="text-gray-900">{formatDate(r.check_out)}</span>
                      </td>
                      <td className="px-6 py-3 text-gray-700">{r.noches || '-'}</td>
                      <td className="px-6 py-3 font-medium text-gray-900">{formatMoney(parseFloat(String(r.monto_total)) || 0)}</td>
                      <td className="px-6 py-3">
                        {r.plataforma && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                            {r.plataforma}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>

        {/* 4. Gastos */}
        <SectionCard title="Gastos" icon={TrendingDown}>
          {gastos.length === 0 ? (
            <EmptyState message="No hay gastos registrados en los últimos 3 meses." />
          ) : (
            <div className="overflow-x-auto -mx-6">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-500 uppercase tracking-wider border-b border-gray-100">
                    <th className="px-6 py-3 font-medium">Fecha</th>
                    <th className="px-6 py-3 font-medium">Concepto</th>
                    <th className="px-6 py-3 font-medium text-right">Monto</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {gastos.map((g) => (
                    <tr key={g.id} className="hover:bg-gray-50/50">
                      <td className="px-6 py-3 text-gray-700 whitespace-nowrap">{formatDate(g.fecha)}</td>
                      <td className="px-6 py-3 text-gray-900">{g.concepto}</td>
                      <td className="px-6 py-3 font-medium text-red-600 text-right">{formatMoney(parseFloat(String(g.monto)) || 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>

        {/* 5. Pagos de Servicios */}
        <SectionCard title="Pagos de Servicios" icon={CreditCard}>
          {pagos_servicios.length === 0 ? (
            <EmptyState message="No hay pagos de servicios registrados." />
          ) : (
            <div className="overflow-x-auto -mx-6">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-500 uppercase tracking-wider border-b border-gray-100">
                    <th className="px-6 py-3 font-medium">Servicio</th>
                    <th className="px-6 py-3 font-medium">Periodo</th>
                    <th className="px-6 py-3 font-medium text-right">Monto</th>
                    <th className="px-6 py-3 font-medium">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {pagos_servicios.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50/50">
                      <td className="px-6 py-3 text-gray-900 font-medium capitalize">{p.servicio}</td>
                      <td className="px-6 py-3 text-gray-700">{p.periodo || '-'}</td>
                      <td className="px-6 py-3 font-medium text-gray-900 text-right">{formatMoney(parseFloat(String(p.monto)) || 0)}</td>
                      <td className="px-6 py-3"><EstadoBadge estado={p.estado_calculado || p.estado} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>

        {/* 6. Mantenimientos */}
        <SectionCard title="Mantenimientos" icon={Wrench}>
          {mantenimientos.length === 0 ? (
            <EmptyState message="No hay registros de mantenimiento en los últimos 6 meses." />
          ) : (
            <div className="overflow-x-auto -mx-6">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-500 uppercase tracking-wider border-b border-gray-100">
                    <th className="px-6 py-3 font-medium">Fecha</th>
                    <th className="px-6 py-3 font-medium">Descripción</th>
                    <th className="px-6 py-3 font-medium">Categoría</th>
                    <th className="px-6 py-3 font-medium">Estado</th>
                    <th className="px-6 py-3 font-medium text-right">Costo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {mantenimientos.map((m) => (
                    <tr key={m.id} className="hover:bg-gray-50/50">
                      <td className="px-6 py-3 text-gray-700 whitespace-nowrap">{formatDate(m.fecha_programada)}</td>
                      <td className="px-6 py-3 text-gray-900">{m.descripcion}</td>
                      <td className="px-6 py-3"><TipoBadge tipo={m.categoria || m.tipo || '-'} /></td>
                      <td className="px-6 py-3"><EstadoBadge estado={m.estado} /></td>
                      <td className="px-6 py-3 font-medium text-gray-900 text-right">
                        {m.costo ? formatMoney(parseFloat(String(m.costo))) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>

        {/* 7. Documentos */}
        <SectionCard title="Documentos" icon={FileText}>
          {documentos.length === 0 ? (
            <EmptyState message="No hay documentos disponibles." />
          ) : (
            <div className="overflow-x-auto -mx-6">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-500 uppercase tracking-wider border-b border-gray-100">
                    <th className="px-6 py-3 font-medium">Nombre</th>
                    <th className="px-6 py-3 font-medium">Tipo</th>
                    <th className="px-6 py-3 font-medium">Fecha</th>
                    <th className="px-6 py-3 font-medium">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {documentos.map((d) => (
                    <tr key={d.id} className="hover:bg-gray-50/50">
                      <td className="px-6 py-3 text-gray-900 font-medium">{d.nombre}</td>
                      <td className="px-6 py-3"><TipoBadge tipo={d.tipo} /></td>
                      <td className="px-6 py-3 text-gray-700 whitespace-nowrap">{formatDate(d.created_at?.split('T')[0] || '')}</td>
                      <td className="px-6 py-3">
                        {d.url ? (
                          <a
                            href={d.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-amber-600 hover:text-amber-700 font-medium text-xs"
                          >
                            <ExternalLink size={14} />
                            Ver / Descargar
                          </a>
                        ) : (
                          <span className="text-xs text-gray-400">Sin archivo</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>

        {/* 8. Novedades */}
        <SectionCard title="Novedades" icon={Bell}>
          {novedades.length === 0 ? (
            <EmptyState message="No hay novedades para mostrar." />
          ) : (
            <div className="space-y-4">
              {novedades.map((n) => (
                <div key={n.id} className="border border-gray-100 rounded-xl p-4 hover:bg-gray-50/50 transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-gray-900">{n.titulo}</h3>
                      <TipoBadge tipo={n.tipo} />
                    </div>
                    <span className="text-xs text-gray-400 whitespace-nowrap">{formatDate(n.created_at?.split('T')[0] || '')}</span>
                  </div>
                  {n.contenido && (
                    <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">{n.contenido}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        {/* Footer */}
        <footer className="text-center py-8 border-t border-gray-200">
          <div className="flex items-center justify-center gap-2 text-sm text-gray-400">
            <Building2 size={16} />
            <span>{EMPRESA.nombre}</span>
          </div>
          <p className="text-xs text-gray-400 mt-1">Portal de Administración y Transparencia Inmobiliaria</p>
        </footer>
      </div>
    </div>
  )
}
