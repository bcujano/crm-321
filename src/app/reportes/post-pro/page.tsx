'use client'

import { useState, useEffect, useRef } from 'react'
import {
  BarChart3, TrendingUp, Instagram, FileText, Calendar, Download,
  Send, MessageCircle, Loader2, Building2, AlertTriangle, Sparkles,
  Clock, Image, Video, ArrowLeft,
} from 'lucide-react'
import { fetchPostProReport } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import Link from 'next/link'
import { toast } from '@/lib/toast'
import { EMPRESA } from '@/lib/empresa'

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('es-EC', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'America/Guayaquil' })
}

const TIPO_COLORS: Record<string, string> = {
  post: 'bg-pink-500', carrusel: 'bg-blue-500', carousel: 'bg-blue-500',
  reel: 'bg-red-500', story: 'bg-purple-500', video: 'bg-red-500', pdf: 'bg-green-500',
}

export default function ReportesPostPro() {
  const { agent } = useAuth()
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState('month')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [report, setReport] = useState<any>(null)
  const [exporting, setExporting] = useState(false)
  const [selectedProp, setSelectedProp] = useState<any>(null)
  const reportRef = useRef<HTMLDivElement>(null)

  const loadReport = async () => {
    setLoading(true)
    try {
      const data = await fetchPostProReport(period, customFrom, customTo)
      setReport(data)
    } catch (e) {
      console.error('Error loading report:', e)
    }
    setLoading(false)
  }

  useEffect(() => { loadReport() }, [period])

  const handleExportPDF = async () => {
    setExporting(true)
    try {
      const { default: html2canvas } = await import('html2canvas')
      const { jsPDF } = await import('jspdf')
      const el = reportRef.current
      if (!el) return
      const canvas = await html2canvas(el, { scale: 2, useCORS: true, logging: false })
      const imgData = canvas.toDataURL('image/jpeg', 0.8)
      const pdf = new jsPDF('p', 'mm', 'a4')
      const pdfWidth = pdf.internal.pageSize.getWidth()
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width
      let heightLeft = pdfHeight
      let position = 0
      pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, pdfHeight)
      heightLeft -= pdf.internal.pageSize.getHeight()
      while (heightLeft > 0) {
        position = heightLeft - pdfHeight
        pdf.addPage()
        pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, pdfHeight)
        heightLeft -= pdf.internal.pageSize.getHeight()
      }
      pdf.save(`reporte-post-pro-${period}-${new Date().toISOString().split('T')[0]}.pdf`)
    } catch (e) {
      console.error('PDF export error:', e)
      toast.error('Error al exportar PDF')
    }
    setExporting(false)
  }

  const handleShareWhatsApp = () => {
    if (!report) return
    const { kpis, by_type, top_property, campaigns } = report
    const periodLabel = period === 'week' ? 'Semanal' : 'Mensual'
    const typeBreakdown = Object.entries(by_type).map(([t, c]) => `  • ${t}: ${c}`).join('\n')
    const topProp = top_property ? `\n🏆 *Top propiedad:* ${top_property.nombre} (${top_property.total} publicaciones)` : ''
    const campaignLine = campaigns.total > 0 ? `\n📣 *Campañas:* ${campaigns.active} activas | $${campaigns.total_spend.toFixed(2)} invertido | ${campaigns.total_reach.toLocaleString()} alcance` : ''

    const text = `📊 *Reporte Post PRO - ${periodLabel}*
${EMPRESA.nombre}

📝 *Total publicaciones:* ${kpis.total_publicaciones}
📸 *En Instagram:* ${kpis.publicadas_instagram}
📅 *Programadas:* ${kpis.programadas}
⚠️ *Sin contenido:* ${kpis.propiedades_sin_contenido} propiedades

📂 *Por tipo:*
${typeBreakdown}${topProp}${campaignLine}

_Generado por 321 Post PRO_`

    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank')
  }

  const handlePropWhatsApp = (prop: any, phone?: string) => {
    const periodLabel = period === 'week' ? 'Semanal' : 'Mensual'
    const typeLines = Object.entries(prop.tipos || {}).map(([t, c]) => `  • ${t}: ${c}`).join('\n')
    const text = `📊 *Reporte ${periodLabel} — ${prop.nombre}*
${EMPRESA.nombre}

📝 *Total publicaciones:* ${prop.total}
📸 *En Instagram:* ${prop.instagram}

📂 *Por tipo:*
${typeLines}

📅 *Período:* ${prop.first_date ? fmtDate(prop.first_date) : '-'} — ${prop.last_date ? fmtDate(prop.last_date) : '-'}

_Generado por 321 Post PRO_`
    const target = phone ? phone.replace(/\D/g, '') : ''
    window.open(`https://wa.me/${target}?text=${encodeURIComponent(text)}`, '_blank')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 size={32} className="animate-spin text-fuchsia-500" />
      </div>
    )
  }

  if (!report) return <div className="p-8 text-center text-text-muted">Error cargando reporte</div>

  const { kpis, by_type, daily_breakdown, by_property, without_content, top_property, campaigns, scheduled } = report
  const maxDaily = Math.max(...daily_breakdown.map((d: any) => d.count), 1)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href="/post-pro" className="p-1 hover:bg-gray-100 rounded-lg"><ArrowLeft size={18} /></Link>
            <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
              <BarChart3 size={28} className="text-fuchsia-500" />
              Reportes Post PRO
            </h1>
          </div>
          <p className="text-sm text-text-muted">
            {period === 'week' ? 'Última semana' : period === 'month' ? 'Último mes' : `${customFrom} — ${customTo}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {['week', 'month'].map((p) => (
            <button key={p} onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                period === p ? 'bg-fuchsia-500 text-white' : 'bg-gray-100 text-text-muted hover:bg-gray-200'
              }`}>
              {p === 'week' ? 'Semanal' : 'Mensual'}
            </button>
          ))}
          <button onClick={handleExportPDF} disabled={exporting}
            className="px-3 py-1.5 text-xs font-medium bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 inline-flex items-center gap-1">
            {exporting ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
            PDF
          </button>
          <button onClick={handleShareWhatsApp}
            className="px-3 py-1.5 text-xs font-medium bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 inline-flex items-center gap-1">
            <MessageCircle size={12} />
            WhatsApp
          </button>
        </div>
      </div>

      {/* Report content - ref for PDF export */}
      <div ref={reportRef} className="space-y-6 bg-white p-1">

        {/* Report Header for PDF */}
        <div className="bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">{EMPRESA.nombre}</h2>
              <p className="text-fuchsia-100 mt-1">Reporte Post PRO — {period === 'week' ? 'Semanal' : 'Mensual'}</p>
              <p className="text-xs text-fuchsia-200 mt-1">
                {fmtDate(report.period.from)} — {fmtDate(report.period.to)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-5xl font-black">{kpis.total_publicaciones}</p>
              <p className="text-xs text-fuchsia-200">publicaciones</p>
            </div>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Publicaciones', value: kpis.total_publicaciones, icon: FileText, color: 'text-fuchsia-600' },
            { label: 'Publicadas en IG', value: kpis.publicadas_instagram, icon: Instagram, color: 'text-purple-600' },
            { label: 'Programadas', value: kpis.programadas, icon: Clock, color: 'text-blue-600' },
            { label: 'Sin Contenido', value: kpis.propiedades_sin_contenido, icon: AlertTriangle, color: 'text-amber-600' },
          ].map((kpi) => (
            <div key={kpi.label} className="bg-white rounded-xl border border-border p-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-text-muted">{kpi.label}</p>
                <kpi.icon size={16} className={kpi.color} />
              </div>
              <p className={`text-3xl font-bold ${kpi.color}`}>{kpi.value}</p>
            </div>
          ))}
        </div>

        {/* Daily Activity Chart */}
        <div className="bg-white rounded-xl border border-border p-6">
          <h3 className="font-bold text-sm mb-4 flex items-center gap-2">
            <TrendingUp size={16} className="text-fuchsia-500" /> Actividad Diaria
          </h3>
          {daily_breakdown.length === 0 ? (
            <p className="text-sm text-text-muted text-center py-8">Sin datos en este período</p>
          ) : (
            <div className="flex items-end gap-1 h-32">
              {daily_breakdown.map((d: any, i: number) => (
                <div key={i} className="flex-1 flex flex-col items-center justify-end">
                  <p className="text-[8px] text-text-muted mb-1">{d.count}</p>
                  <div
                    className="w-full bg-gradient-to-t from-fuchsia-500 to-fuchsia-300 rounded-t"
                    style={{ height: `${Math.max((d.count / maxDaily) * 100, 4)}%` }}
                  />
                  <p className="text-[7px] text-text-muted mt-1 -rotate-45 origin-left">{d.date.substring(5)}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Two columns: By Type + Top Property */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* By Type */}
          <div className="bg-white rounded-xl border border-border p-6">
            <h3 className="font-bold text-sm mb-4">Distribución por Tipo</h3>
            <div className="space-y-3">
              {Object.entries(by_type).map(([tipo, count]) => {
                const pct = Math.round(((count as number) / kpis.total_publicaciones) * 100)
                return (
                  <div key={tipo} className="flex items-center gap-3">
                    <span className="text-xs font-medium w-16 capitalize">{tipo}</span>
                    <div className="flex-1 bg-gray-100 rounded-full h-4 overflow-hidden">
                      <div className={`h-full rounded-full ${TIPO_COLORS[tipo] || 'bg-gray-400'}`} style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-xs font-bold w-12 text-right">{count as number} ({pct}%)</span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Top Property */}
          <div className="bg-white rounded-xl border border-border p-6">
            <h3 className="font-bold text-sm mb-4">Top Propiedad</h3>
            {top_property ? (
              <div>
                <p className="text-lg font-bold text-fuchsia-600">{top_property.nombre}</p>
                <p className="text-xs text-text-muted mt-1">
                  {top_property.source === 'admin_airbnb' ? 'Airbnb' : 'Venta/Arriendo'}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div className="bg-fuchsia-50 rounded-lg p-2 text-center">
                    <p className="text-xl font-bold text-fuchsia-600">{top_property.total}</p>
                    <p className="text-[10px] text-text-muted">Publicaciones</p>
                  </div>
                  <div className="bg-purple-50 rounded-lg p-2 text-center">
                    <p className="text-xl font-bold text-purple-600">{top_property.instagram}</p>
                    <p className="text-[10px] text-text-muted">En Instagram</p>
                  </div>
                </div>
                {top_property.first_date && (
                  <p className="text-[10px] text-text-muted mt-2">
                    Desde {fmtDate(top_property.first_date)} hasta {fmtDate(top_property.last_date)}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-text-muted">Sin datos</p>
            )}
          </div>
        </div>

        {/* By Property Table */}
        <div className="bg-white rounded-xl border border-border overflow-hidden">
          <div className="p-4 border-b border-border">
            <h3 className="font-bold text-sm flex items-center gap-2">
              <Building2 size={16} /> Rendimiento por Propiedad
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-fuchsia-50 border-b border-border">
                  <th className="text-left p-3 font-medium text-text-muted">Propiedad</th>
                  <th className="text-center p-3 font-medium text-text-muted">Total</th>
                  <th className="text-center p-3 font-medium text-text-muted">IG</th>
                  <th className="text-center p-3 font-medium text-text-muted">Posts</th>
                  <th className="text-center p-3 font-medium text-text-muted">Carruseles</th>
                  <th className="text-center p-3 font-medium text-text-muted">Reels</th>
                  <th className="text-left p-3 font-medium text-text-muted">Último</th>
                </tr>
              </thead>
              <tbody>
                {by_property.map((p: any) => (
                  <tr key={`${p.source}-${p.id}`} className="border-b border-border last:border-0 hover:bg-fuchsia-50/50 cursor-pointer transition-colors"
                    onClick={() => setSelectedProp(p)}>
                    <td className="p-3">
                      <p className="font-medium">{p.nombre}</p>
                      <p className="text-[10px] text-text-muted">{p.source === 'admin_airbnb' ? 'Airbnb' : 'Venta'}</p>
                    </td>
                    <td className="p-3 text-center font-bold">{p.total}</td>
                    <td className="p-3 text-center text-purple-600 font-medium">{p.instagram}</td>
                    <td className="p-3 text-center">{p.tipos?.post || 0}</td>
                    <td className="p-3 text-center">{p.tipos?.carrusel || 0}</td>
                    <td className="p-3 text-center">{p.tipos?.reel || 0}</td>
                    <td className="p-3 text-xs text-text-muted">{p.last_date ? fmtDate(p.last_date) : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Properties without content */}
        {without_content.length > 0 && (
          <div className="bg-white rounded-xl border border-amber-200 overflow-hidden">
            <div className="p-4 border-b border-amber-200 bg-amber-50">
              <h3 className="font-bold text-sm flex items-center gap-2 text-amber-800">
                <AlertTriangle size={16} /> Propiedades sin Contenido ({without_content.length})
              </h3>
            </div>
            <div className="divide-y divide-border">
              {without_content.map((p: any) => (
                <div key={`${p.source}-${p.id}`} className="p-3 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm">{p.nombre}</p>
                    <p className="text-[10px] text-text-muted">{p.source === 'admin_airbnb' ? 'Airbnb' : 'Venta'} · {p.ciudad || 'Quito'}</p>
                  </div>
                  <span className="text-xs text-amber-600 font-medium">Sin contenido</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Campaigns Section (if data exists) */}
        {campaigns.total > 0 && (
          <div className="bg-white rounded-xl border border-border overflow-hidden">
            <div className="p-4 border-b border-border">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Sparkles size={16} className="text-fuchsia-500" /> Campañas Publicitarias
              </h3>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 p-4">
              <div className="text-center">
                <p className="text-xl font-bold text-fuchsia-600">{campaigns.active}</p>
                <p className="text-[10px] text-text-muted">Activas</p>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-green-600">${campaigns.total_spend.toFixed(2)}</p>
                <p className="text-[10px] text-text-muted">Gasto Total</p>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-blue-600">{campaigns.total_reach.toLocaleString()}</p>
                <p className="text-[10px] text-text-muted">Alcance Total</p>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-purple-600">{campaigns.total}</p>
                <p className="text-[10px] text-text-muted">Total Campañas</p>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="text-center py-4 border-t border-border">
          <p className="text-[10px] text-text-muted">
            Generado por 321 Post PRO — {new Date().toLocaleDateString('es-EC', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'America/Guayaquil' })}
          </p>
        </div>
      </div>

      {/* Property Detail Modal */}
      {selectedProp && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSelectedProp(null)}>
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white p-6 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold">{selectedProp.nombre}</h3>
                  <p className="text-fuchsia-200 text-xs mt-1">
                    {selectedProp.source === 'admin_airbnb' ? 'Airbnb' : 'Venta/Arriendo'}
                    {selectedProp.first_date && ` · ${fmtDate(selectedProp.first_date)} — ${fmtDate(selectedProp.last_date)}`}
                  </p>
                </div>
                <button onClick={() => setSelectedProp(null)} className="text-white/70 hover:text-white text-2xl">&times;</button>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-fuchsia-50 rounded-xl p-4 text-center">
                  <p className="text-3xl font-bold text-fuchsia-600">{selectedProp.total}</p>
                  <p className="text-xs text-text-muted">Total Publicaciones</p>
                </div>
                <div className="bg-purple-50 rounded-xl p-4 text-center">
                  <p className="text-3xl font-bold text-purple-600">{selectedProp.instagram}</p>
                  <p className="text-xs text-text-muted">En Instagram</p>
                </div>
              </div>
              <div>
                <h4 className="font-bold text-sm mb-2">Desglose por Tipo</h4>
                <div className="space-y-2">
                  {Object.entries(selectedProp.tipos || {}).map(([tipo, count]) => {
                    const pct = Math.round(((count as number) / selectedProp.total) * 100)
                    return (
                      <div key={tipo} className="flex items-center gap-3">
                        <span className="text-xs font-medium w-20 capitalize">{tipo}</span>
                        <div className="flex-1 bg-gray-100 rounded-full h-3 overflow-hidden">
                          <div className={`h-full rounded-full ${TIPO_COLORS[tipo] || 'bg-gray-400'}`} style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs font-bold w-16 text-right">{count as number} ({pct}%)</span>
                      </div>
                    )
                  })}
                </div>
              </div>
              <div className="border-t border-border pt-4">
                <h4 className="font-bold text-sm mb-3">Enviar Reporte por WhatsApp</h4>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Número WhatsApp (ej: 593991234567)"
                    id="prop-wa-phone"
                    className="flex-1 border border-border rounded-lg px-3 py-2 text-sm"
                  />
                  <button
                    onClick={() => {
                      const input = document.getElementById('prop-wa-phone') as HTMLInputElement
                      handlePropWhatsApp(selectedProp, input?.value || '')
                    }}
                    className="px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 inline-flex items-center gap-1 text-sm font-medium">
                    <Send size={14} /> Enviar
                  </button>
                </div>
                <button
                  onClick={() => handlePropWhatsApp(selectedProp)}
                  className="mt-2 w-full px-4 py-2 bg-gray-100 text-text-muted rounded-lg hover:bg-gray-200 text-xs">
                  Enviar sin número (elegir contacto)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
