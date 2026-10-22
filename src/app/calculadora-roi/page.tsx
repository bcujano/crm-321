'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import {
  Calculator,
  DollarSign,
  TrendingUp,
  Clock,
  MapPin,
  Home,
  Percent,
  CreditCard,
  MessageCircle,
  Video,
  BarChart3,
  Building2,
  Star,
  Download,
  Shield,
  X,
  CalendarDays,
  User,
  Phone,
  Mail,
  FileText,
  Landmark,
  ChevronRight,
  ChevronLeft,
  Images,
} from 'lucide-react'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { EMPRESA, appHost } from '@/lib/empresa'

/* ───── types ───── */

interface RoiUnit {
  id: string
  nombre: string
  precio: number
  metros_cuadrados: number | null
  tarifa_noche_sugerida: number | null
  orden: number
  activo: boolean
  imagenes: string[]
}

interface LocationOption {
  id: string
  label: string
  cities: string
  occupancy: number
}

/**
 * Elegir la ciudad, no conformarse con la zona.
 *
 * El mercado de Montañita no es el de Salinas aunque las dos sean "playa": cambian la ocupación,
 * la tarifa y la estacionalidad. Con la ciudad elegida el cálculo es del mercado de verdad; sin
 * ella, el simulador usa un valor de arranque y **lo dice**.
 *
 * Las ciudades que ya tienen medición van primero y marcadas. Las otras aparecen igual, para que
 * se vea qué falta por medir, pero avisan de que todavía no tienen dato propio.
 */
function CiudadSelector({ ciudades, valor, onCambio, zona }: {
  ciudades: any[]; valor: string; onCambio: (id: string) => void; zona: string
}) {
  if (!ciudades.length) return null
  const medidas = ciudades.filter((c) => c.medida).length
  return (
    <div className="mb-4">
      <label className="text-xs text-text-muted">Ciudad — el cálculo usa sus números reales</label>
      <select value={valor} onChange={(e) => onCambio(e.target.value)}
        className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none">
        <option value="">Toda la zona ({zona}) — sin dato propio</option>
        {ciudades.map((c) => (
          <option key={c.id} value={c.id}>{c.label}{c.medida ? '' : ' — sin medir todavía'}</option>
        ))}
      </select>
      <p className="text-[10px] text-text-muted mt-1 leading-snug">
        {medidas > 0
          ? <>{medidas} de {ciudades.length} ciudades de esta zona tienen ocupación y tarifa medidas. Elige la tuya y los números se ajustan solos.</>
          : <>Ninguna ciudad de esta zona tiene medición todavía. Actualiza las fuentes desde el simulador del CRM.</>}
      </p>
    </div>
  )
}

/* ───── constants ───── */

const FALLBACK_UNITS: RoiUnit[] = [
  { id: 'studio', nombre: 'Studio Container', precio: 15000, metros_cuadrados: 18, tarifa_noche_sugerida: 45, orden: 1, activo: true, imagenes: [] },
  { id: '1br', nombre: '1 Dormitorio', precio: 25000, metros_cuadrados: 35, tarifa_noche_sugerida: 65, orden: 2, activo: true, imagenes: [] },
  { id: '2br', nombre: '2 Dormitorios', precio: 40000, metros_cuadrados: 55, tarifa_noche_sugerida: 95, orden: 3, activo: true, imagenes: [] },
  { id: 'premium', nombre: 'Premium Suite', precio: 55000, metros_cuadrados: 75, tarifa_noche_sugerida: 130, orden: 4, activo: true, imagenes: [] },
]

// Los ids y el orden coinciden con ZONAS de /api/simulador, que es donde se investigan la
// ocupación y la tarifa reales de cada zona.
//
// El `occupancy` de aquí es solo el valor de arranque **mientras no haya dato investigado**, y por
// eso los tres que había (65, 55, 50 %) se bajan a un 25 % parejo: eran números inventados que
// además fingían precisión por zona, y el mercado real medido está entre 13 % y 23 %. Prometer de
// menos y corregir hacia arriba con un dato con fuente es sano; al revés, no.
const LOCATIONS: LocationOption[] = [
  { id: 'playa', label: 'Playa', cities: 'Montañita, Canoa, Atacames', occupancy: 25 },
  { id: 'sierra', label: 'Sierra', cities: 'Baños, Otavalo, Cotacachi', occupancy: 25 },
  { id: 'nublado', label: 'Bosque nublado', cities: 'Mindo, Nanegalito, San Miguel de los Bancos', occupancy: 25 },
  { id: 'oriente', label: 'Oriente', cities: 'Tena, Puyo, Misahuallí', occupancy: 25 },
  { id: 'galapagos', label: 'Galápagos', cities: 'Puerto Ayora, Puerto Baquerizo Moreno', occupancy: 25 },
]

const ADMIN_PLANS = [
  {
    id: 'ninguno',
    label: 'Ninguno',
    pct: 0,
    desc: 'Administración por cuenta propia — sin servicios de 321',
  },
  {
    id: 'basico',
    label: 'Básico',
    pct: 15,
    desc: 'Check-in/out, comunicación con huéspedes, gestión Airbnb, cobros',
  },
  {
    id: 'estandar',
    label: 'Estándar',
    pct: 25,
    desc: 'Básico + limpieza coordinada + reportes mensuales',
  },
  {
    id: 'premium',
    label: 'Premium',
    pct: 30,
    desc: 'Estándar + reposición suministros, mantenimiento, decoración, fotografía profesional, optimización de precios, marketing en redes, gestión de reseñas',
  },
] as const

const APPRECIATION_RATE = 0.03
const DEFAULT_BANK_RATE = 10.5

/* ───── helpers ───── */

function fmt(n: number): string {
  return n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
}

function fmtDec(n: number, decimals = 1): string {
  return n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

function roiColor(roi: number): string {
  if (roi >= 12) return '#22c55e'
  if (roi >= 8) return '#f59e0b'
  return '#ef4444'
}

function roiLabel(roi: number): string {
  if (roi >= 12) return 'Excelente'
  if (roi >= 8) return 'Bueno'
  return 'Bajo'
}

/* ───── sub-components ───── */

function Lightbox({
  images,
  index,
  onClose,
  onPrev,
  onNext,
}: {
  images: string[]
  index: number
  onClose: () => void
  onPrev: () => void
  onNext: () => void
}) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') onPrev()
      if (e.key === 'ArrowRight') onNext()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose, onPrev, onNext])

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/80" />
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-10 w-10 h-10 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center transition-colors"
      >
        <X size={20} />
      </button>
      <div className="relative max-w-4xl max-h-[85vh] mx-4" onClick={(e) => e.stopPropagation()}>
        <img
          src={images[index]}
          alt={`Imagen ${index + 1}`}
          className="max-w-full max-h-[85vh] object-contain rounded-lg"
        />
        {images.length > 1 && (
          <>
            <button
              onClick={onPrev}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/50 hover:bg-black/70 text-white rounded-full flex items-center justify-center transition-colors"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={onNext}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/50 hover:bg-black/70 text-white rounded-full flex items-center justify-center transition-colors"
            >
              <ChevronRight size={20} />
            </button>
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/60 text-white text-xs px-3 py-1 rounded-full">
              {index + 1} / {images.length}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function InputCard({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl p-5 border border-border">
      <h3 className="font-semibold flex items-center gap-2 mb-4">
        <div className="p-1.5 rounded-lg bg-accent/10">
          <Icon size={16} className="text-accent" />
        </div>
        {title}
      </h3>
      {children}
    </div>
  )
}

function MetricOutput({
  label,
  value,
  sub,
  color,
  large,
}: {
  label: string
  value: string
  sub?: string
  color?: string
  large?: boolean
}) {
  return (
    <div className={large ? 'text-center' : ''}>
      <p className="text-xs text-text-muted mb-0.5">{label}</p>
      <p className={`font-bold ${large ? 'text-2xl sm:text-3xl' : 'text-lg'}`} style={color ? { color } : undefined}>
        {value}
      </p>
      {sub && <p className="text-[11px] text-text-muted mt-0.5">{sub}</p>}
    </div>
  )
}

/* ───── scheduling modal ───── */

function ScheduleModal({
  open,
  onClose,
  unitName,
  investmentTotal,
  roiAnnual,
  locationLabel,
  simulacion,
}: {
  open: boolean
  onClose: () => void
  unitName: string
  investmentTotal: number
  roiAnnual: number
  locationLabel: string
  /** El cálculo completo con el que llegó este lead, para dejarlo registrado. */
  simulacion?: unknown
}) {
  const [form, setForm] = useState({
    nombre: '',
    telefono: '',
    email: '',
    fecha: '',
    hora: '10:00',
    notas: '',
  })
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  const handleSubmit = async () => {
    if (!form.nombre || !form.telefono || !form.fecha) return
    setSending(true)
    try {
      // Lead + cita + Google Calendar en el servidor (sin secretos en el navegador)
      await fetch('/api/publico/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipo: 'videollamada', nombre: form.nombre, telefono: form.telefono, email: form.email,
          fecha: form.fecha, hora: form.hora,
          servicio_detalle: `Inversión Container Airbnb - ${unitName}`,
          presupuesto_estimado: investmentTotal,
          notas: `Interesado en ${unitName} ($${fmt(investmentTotal)}) en ${locationLabel}. ROI proyectado: ${fmtDec(roiAnnual)}%. Videollamada: ${form.fecha} ${form.hora}. ${form.notas}`,
          simulacion,
        }),
      })
      setSent(true)
    } catch {
      // Still show success — the main action is the calendar event
      setSent(true)
    } finally {
      setSending(false)
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <CalendarDays size={20} className="text-accent" />
              Agendar Videollamada
            </h3>
            <button onClick={onClose} className="p-1 rounded-lg hover:bg-surface-alt">
              <X size={20} />
            </button>
          </div>

          {sent ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CalendarDays size={28} className="text-green-600" />
              </div>
              <h4 className="text-lg font-bold mb-2">¡Videollamada agendada!</h4>
              <p className="text-sm text-text-muted mb-4">
                Te contactaremos para confirmar los detalles. Revisa tu WhatsApp y correo.
              </p>
              <button
                onClick={onClose}
                className="bg-accent text-white px-6 py-2.5 rounded-lg font-medium hover:bg-accent/90 transition-colors"
              >
                Cerrar
              </button>
            </div>
          ) : (
            <>
              <div className="bg-accent/5 rounded-lg p-3 mb-4 text-xs text-text-muted">
                <p className="font-medium text-accent mb-1">Tu simulación:</p>
                <p>{unitName} · ${fmt(investmentTotal)} · {locationLabel} · ROI {fmtDec(roiAnnual)}%</p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs text-text-muted mb-1 block">Nombre completo *</label>
                  <div className="relative">
                    <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                    <input
                      type="text"
                      value={form.nombre}
                      onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                      placeholder="Juan Pérez"
                      className="w-full pl-9 pr-3 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-text-muted mb-1 block">Teléfono / WhatsApp *</label>
                  <div className="relative">
                    <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                    <input
                      type="tel"
                      value={form.telefono}
                      onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                      placeholder="+593 9XX XXX XXXX"
                      className="w-full pl-9 pr-3 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-text-muted mb-1 block">Email</label>
                  <div className="relative">
                    <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="correo@ejemplo.com"
                      className="w-full pl-9 pr-3 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-text-muted mb-1 block">Fecha preferida *</label>
                    <input
                      type="date"
                      value={form.fecha}
                      onChange={(e) => setForm({ ...form, fecha: e.target.value })}
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full px-3 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-text-muted mb-1 block">Hora</label>
                    <select
                      value={form.hora}
                      onChange={(e) => setForm({ ...form, hora: e.target.value })}
                      className="w-full px-3 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
                    >
                      {['09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00', '18:00'].map((h) => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-xs text-text-muted mb-1 block">Notas o preguntas</label>
                  <textarea
                    value={form.notas}
                    onChange={(e) => setForm({ ...form, notas: e.target.value })}
                    rows={2}
                    placeholder="¿Alguna pregunta o detalle adicional?"
                    className="w-full px-3 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 resize-none"
                  />
                </div>
              </div>

              <button
                onClick={handleSubmit}
                disabled={sending || !form.nombre || !form.telefono || !form.fecha}
                className="w-full mt-4 bg-accent text-white py-3 rounded-lg font-semibold hover:bg-accent/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {sending ? 'Agendando...' : (
                  <>
                    <CalendarDays size={16} />
                    Confirmar Videollamada
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/* ───── main page ───── */

export default function CalculadoraROIPage() {
  // Load units from API
  // Ocupación y tarifa investigadas con fuente. Mientras no existan, el simulador usa los valores
  // por defecto escritos en LOCATIONS, que NO tienen fuente: la pantalla lo dice con todas las letras
  // para que nadie los presente como cifra firme en una reunión.
  const [fuentesTurismo, setFuentesTurismo] = useState<any[]>([])
  const [ciudades, setCiudades] = useState<any[]>([])
  // La ciudad manda sobre la zona: el mercado de Montañita no es el de Salinas aunque las dos
  // sean "playa". Si no hay ciudad elegida se usa el valor de arranque de la zona, avisando.
  const [ciudadId, setCiudadId] = useState('')
  useEffect(() => {
    fetch('/api/simulador').then((r) => (r.ok ? r.json() : null)).then((d) => {
      setFuentesTurismo(d?.fuentes || [])
      setCiudades(d?.ciudades || [])
    }).catch(() => {})
  }, [])

  const [units, setUnits] = useState<RoiUnit[]>(FALLBACK_UNITS)
  useEffect(() => {
    fetch('/api/roi-units')
      .then((r) => r.json())
      .then((data) => {
        if (data.units && data.units.length > 0) setUnits(data.units)
      })
      .catch(() => {}) // Use fallback
  }, [])

  // Inputs
  const [selectedUnitId, setSelectedUnitId] = useState<string>('')
  const [customMode, setCustomMode] = useState(false)
  const [galleryIdx, setGalleryIdx] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [customPrice, setCustomPrice] = useState(30000)
  const [customM2, setCustomM2] = useState(40)
  const [locationId, setLocationId] = useState('playa')
  const [nightRate, setNightRate] = useState(65)
  const [occupancy, setOccupancy] = useState(25)
  const [opex, setOpex] = useState(200)
  const [adminPlan, setAdminPlan] = useState<'ninguno' | 'basico' | 'estandar' | 'premium'>('estandar')
  const [financing, setFinancing] = useState<'contado' | 'financiado'>('contado')
  const [downPaymentPct, setDownPaymentPct] = useState(30)
  const [interestRate, setInterestRate] = useState(DEFAULT_BANK_RATE)
  const [termMonths, setTermMonths] = useState(48)

  // Lead capture
  const [leadName, setLeadName] = useState('')
  const [leadPhone, setLeadPhone] = useState('')
  const [leadCaptured, setLeadCaptured] = useState(false)

  // Schedule modal
  const [showSchedule, setShowSchedule] = useState(false)

  // Set default selected unit when units load
  useEffect(() => {
    if (units.length > 0 && !selectedUnitId) {
      setSelectedUnitId(units[0].id)
      if (units[0].tarifa_noche_sugerida) setNightRate(units[0].tarifa_noche_sugerida)
    }
  }, [units, selectedUnitId])

  const selectedUnit = units.find((u) => u.id === selectedUnitId)
  const location = LOCATIONS.find((l) => l.id === locationId)!
  // Una sola medición de una búsqueda web se mueve entre corridas. Lo que se usa y se muestra es la
  // **mediana de todas las mediciones** de esa zona, con su rango: eso sí aguanta una pregunta.
  const resumirFuente = (clave: string) => {
    const xs = fuentesTurismo.filter((f: any) => f.clave === clave).sort((a: any, b: any) => String(a.periodo).localeCompare(String(b.periodo)))
    if (!xs.length) return null
    const vals = xs.map((f: any) => Number(f.valor)).filter((v) => v > 0).sort((a, b) => a - b)
    if (!vals.length) return null
    const m = Math.floor(vals.length / 2)
    return {
      valor: Number((vals.length % 2 ? vals[m] : (vals[m - 1] + vals[m]) / 2).toFixed(1)),
      min: vals[0], max: vals[vals.length - 1], mediciones: vals.length,
      nota: xs[xs.length - 1].nota, periodo: xs[xs.length - 1].periodo,
    }
  }
  const fuenteOcupacion = ciudadId ? resumirFuente(`turismo_ocupacion_${ciudadId}`) : null
  const fuenteTarifa = ciudadId ? resumirFuente(`turismo_tarifa_${ciudadId}`) : null
  const ciudadSel = ciudades.find((c: any) => c.id === ciudadId)
  // Solo se ofrecen las ciudades de la zona elegida, y primero las que ya tienen medición.
  const ciudadesZona = ciudades
    .filter((c: any) => c.zona === location.label)
    .map((c: any) => ({ ...c, medida: !!resumirFuente(`turismo_ocupacion_${c.id}`) }))
    .sort((a: any, b: any) => Number(b.medida) - Number(a.medida) || String(a.label).localeCompare(String(b.label)))
  const adminPlanConfig = ADMIN_PLANS.find((p) => p.id === adminPlan)!

  const handleUnitChange = (id: string) => {
    setSelectedUnitId(id)
    setCustomMode(false)
    setGalleryIdx(0)
    const unit = units.find((u) => u.id === id)
    if (unit?.tarifa_noche_sugerida) setNightRate(unit.tarifa_noche_sugerida)
  }

  // Al cambiar de zona manda el dato INVESTIGADO, no el que trae escrito el código.
  // Los valores de LOCATIONS (65 / 55 / 50 %) no tenían fuente y estaban muy por encima del
  // mercado real: AirDNA y AirROI dan 22,9 % en Montañita y 27 % en Otavalo. Con los viejos, el
  // simulador prometia un ROI entre dos y tres veces mayor del que da la zona.
  const handleLocationChange = (id: string) => {
    setLocationId(id)
    setCiudadId('')
    const loc = LOCATIONS.find((l) => l.id === id)!
    const inv = resumirFuente(`turismo_ocupacion_${id}`)
    const tar = resumirFuente(`turismo_tarifa_${id}`)
    setOccupancy(Number(inv?.valor) || loc.occupancy)
    if (Number(tar?.valor) > 0) setNightRate(Number(tar!.valor))
  }

  const handleCiudadChange = (id: string) => {
    setCiudadId(id)
    if (!id) return
    const oc = resumirFuente(`turismo_ocupacion_${id}`)
    const ta = resumirFuente(`turismo_tarifa_${id}`)
    if (Number(oc?.valor) > 0) setOccupancy(Number(oc!.valor))
    if (Number(ta?.valor) > 0) setNightRate(Number(ta!.valor))
  }

  // Y al cargar la página, en cuanto llegan las fuentes, se corrige la zona que ya está elegida.
  useEffect(() => {
    if (!fuentesTurismo.length || !ciudadId) return
    const inv = resumirFuente(`turismo_ocupacion_${ciudadId}`)
    if (Number(inv?.valor) > 0) setOccupancy(Number(inv!.valor))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fuentesTurismo, ciudadId])

  // Calculations
  const investmentTotal = customMode ? customPrice : (selectedUnit?.precio ?? 0)
  const unitLabel = customMode ? 'Personalizado' : (selectedUnit?.nombre ?? '')

  const calc = useMemo(() => {
    const grossMonthly = nightRate * (occupancy / 100) * 30
    const adminAmount = grossMonthly * (adminPlanConfig.pct / 100)
    const netMonthly = grossMonthly - opex - adminAmount
    const netAnnual = netMonthly * 12
    const roiAnnual = investmentTotal > 0 ? (netAnnual / investmentTotal) * 100 : 0
    const paybackMonths = netMonthly > 0 ? investmentTotal / netMonthly : Infinity

    let monthlyPayment = 0
    let totalFinancingCost = 0
    if (financing === 'financiado') {
      const loanAmount = investmentTotal * (1 - downPaymentPct / 100)
      const monthlyRate = interestRate / 100 / 12
      if (monthlyRate > 0 && termMonths > 0) {
        monthlyPayment = loanAmount * (monthlyRate * Math.pow(1 + monthlyRate, termMonths)) / (Math.pow(1 + monthlyRate, termMonths) - 1)
        totalFinancingCost = monthlyPayment * termMonths
      }
    }

    const cashFlow = financing === 'financiado' ? netMonthly - monthlyPayment : netMonthly

    const propertyValue5yr = investmentTotal * Math.pow(1 + APPRECIATION_RATE, 5)
    const projectionData: { month: number; ingresoAcum: number; inversion: number }[] = []
    let cumulativeNet = 0
    for (let m = 1; m <= 60; m++) {
      cumulativeNet += cashFlow
      projectionData.push({
        month: m,
        ingresoAcum: Math.round(cumulativeNet),
        inversion: Math.round(investmentTotal),
      })
    }

    const value5yr = cumulativeNet + propertyValue5yr

    const barData = [
      { name: 'Ingreso Bruto', monto: Math.round(grossMonthly), fill: '#22c55e' },
      { name: 'Gastos Op.', monto: Math.round(opex), fill: '#ef4444' },
      { name: `Admin ${adminPlanConfig.label}`, monto: Math.round(adminAmount), fill: '#f59e0b' },
      ...(financing === 'financiado' ? [{ name: 'Cuota Crédito', monto: Math.round(monthlyPayment), fill: '#8b5cf6' }] : []),
      { name: 'Ingreso Neto', monto: Math.round(cashFlow), fill: '#0ea5e9' },
    ]

    return {
      grossMonthly, adminAmount, netMonthly, netAnnual, roiAnnual,
      paybackMonths, monthlyPayment, totalFinancingCost, cashFlow,
      projectionData, barData, value5yr, propertyValue5yr,
    }
  }, [nightRate, occupancy, opex, adminPlanConfig, investmentTotal, financing, downPaymentPct, interestRate, termMonths])

  // Comparison table
  const comparisonData = useMemo(() => {
    return units.map((u) => {
      const rate = u.tarifa_noche_sugerida ?? nightRate
      const gross = rate * (occupancy / 100) * 30
      const admin = gross * (adminPlanConfig.pct / 100)
      const net = gross - opex - admin
      const roi = u.precio > 0 ? ((net * 12) / u.precio) * 100 : 0
      const payback = net > 0 ? u.precio / net : Infinity
      return { ...u, nightRate: rate, gross, net, roi, payback }
    })
  }, [units, occupancy, opex, adminPlanConfig, nightRate])

  // Traditional investment comparison
  const bankReturn5yr = investmentTotal * Math.pow(1.055, 5) - investmentTotal
  const containerReturn5yr = calc.cashFlow * 60

  // Lead capture
  const handleCaptureLead = async () => {
    if (!leadName || !leadPhone) return
    try {
      await fetch('/api/publico/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipo: 'captura', nombre: leadName, telefono: leadPhone,
          servicio_detalle: `Inversión Container Airbnb - ${unitLabel}`,
          presupuesto_estimado: investmentTotal,
          notas: `Simuló ${unitLabel} ($${fmt(investmentTotal)}) en ${location.label}. ROI: ${fmtDec(calc.roiAnnual)}%. Plan admin: ${adminPlanConfig.label}.`,
        }),
      })
    } catch {}
    setLeadCaptured(true)
  }

  // PDF download
  const handleDownloadPDF = async () => {
    const jsPDF = (await import('jspdf')).default
    const doc = new jsPDF()

    doc.setFontSize(20)
    doc.setTextColor(40, 40, 40)
    doc.text(`Simulación de Inversión - ${EMPRESA.nombre}`, 14, 20)

    doc.setFontSize(11)
    doc.setTextColor(100, 100, 100)
    doc.text(`Fecha: ${new Date().toLocaleDateString('es-EC')}`, 14, 30)

    doc.setFontSize(13)
    doc.setTextColor(40, 40, 40)
    doc.text('Datos de la Inversión', 14, 42)

    doc.setFontSize(10)
    const datos = [
      `Unidad: ${unitLabel}`,
      `Inversión: $${fmt(investmentTotal)}`,
      `Ubicación: ${location.label} (${location.cities})`,
      `Tarifa por noche: $${nightRate}`,
      `Ocupación: ${occupancy}%`,
      `Gastos operativos: $${fmt(opex)}/mes`,
      `Plan administración: ${adminPlanConfig.label} (${adminPlanConfig.pct}%)`,
      `Financiamiento: ${financing === 'contado' ? 'Contado' : `Crédito bancario - Entrada ${downPaymentPct}%, Tasa ${interestRate}%, ${termMonths} meses`}`,
    ]
    datos.forEach((d, i) => doc.text(d, 14, 50 + i * 6))

    doc.setFontSize(13)
    doc.text('Resultados', 14, 102)

    doc.setFontSize(10)
    const resultados = [
      `Ingreso bruto mensual: $${fmt(Math.round(calc.grossMonthly))}`,
      `Gastos operativos: -$${fmt(opex)}`,
      `Administración 321 (${adminPlanConfig.pct}%): -$${fmt(Math.round(calc.adminAmount))}`,
      ...(financing === 'financiado' ? [`Cuota crédito: -$${fmt(Math.round(calc.monthlyPayment))}`] : []),
      `Flujo neto mensual: $${fmt(Math.round(calc.cashFlow))}`,
      `Ingreso neto anual: $${fmt(Math.round(calc.cashFlow * 12))}`,
      `ROI anual: ${fmtDec(calc.roiAnnual)}%`,
      `Recuperación: ${calc.paybackMonths === Infinity ? 'N/A' : `${Math.round(calc.paybackMonths)} meses`}`,
      '',
      `Proyección a 5 años:`,
      `  Ingreso acumulado: $${fmt(Math.round(calc.cashFlow * 60))}`,
      `  Valor propiedad (+3%/año): $${fmt(Math.round(calc.propertyValue5yr))}`,
      `  Valor total: $${fmt(Math.round(calc.value5yr))}`,
    ]
    resultados.forEach((r, i) => doc.text(r, 14, 110 + i * 6))

    doc.setFontSize(8)
    doc.setTextColor(150, 150, 150)
    doc.text('Los cálculos son estimados y no constituyen garantía de rendimiento. Las tasas de ocupación varían según temporada y gestión.', 14, 200)
    doc.text(`${EMPRESA.nombre} | ${EMPRESA.telefonoVisible} | ${appHost()}/calculadora-roi`, 14, 206)

    doc.save(`simulacion-roi-321-${unitLabel.toLowerCase().replace(/\s+/g, '-')}.pdf`)
  }

  return (
    <div className="min-h-screen bg-surface-alt">
      {/* Header */}
      <div className="bg-primary text-white">
        <div className="max-w-6xl mx-auto px-4 py-8 sm:py-12">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 rounded-lg bg-accent">
              <Calculator size={24} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold">Calculadora de Retorno de Inversión</h1>
              <p className="text-white/60 text-sm sm:text-base mt-1">
                Descubre cuánto puedes ganar con una unidad container para Airbnb
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-4 mt-6 text-sm text-white/70">
            <span className="flex items-center gap-1.5"><Building2 size={14} /> Cargotectura Premium</span>
            <span className="flex items-center gap-1.5"><TrendingUp size={14} /> ROI desde 10%+</span>
            <span className="flex items-center gap-1.5"><Clock size={14} /> Entrega en 45-90 días</span>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8">
        {/* ── INPUT SECTION ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          {/* Unit Type */}
          <InputCard title="Tipo de Unidad" icon={Home}>
            <div className="grid grid-cols-2 sm:grid-cols-2 gap-2 mb-3">
              {units.map((u) => (
                <button
                  key={u.id}
                  onClick={() => handleUnitChange(u.id)}
                  className={`rounded-lg border text-left text-sm transition-all overflow-hidden ${
                    !customMode && selectedUnitId === u.id
                      ? 'border-accent bg-accent/5 ring-1 ring-accent'
                      : 'border-border hover:border-accent/40'
                  }`}
                >
                  {u.imagenes && u.imagenes.length > 0 ? (
                    <div className="w-full h-20 bg-gray-100 relative">
                      <img src={u.imagenes[0]} alt={u.nombre} className="w-full h-full object-cover" />
                      {u.imagenes.length > 1 && (
                        <span className="absolute bottom-1 right-1 bg-black/60 text-white text-[9px] px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                          <Images size={8} /> {u.imagenes.length}
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="w-full h-20 bg-gray-50 flex items-center justify-center">
                      <Home size={24} className="text-gray-300" />
                    </div>
                  )}
                  <div className="p-2.5">
                    <p className="font-medium text-xs sm:text-sm">{u.nombre}</p>
                    {u.metros_cuadrados && (
                      <p className="text-[10px] text-text-muted mt-0.5">{u.metros_cuadrados} m²</p>
                    )}
                    <p className="text-accent font-bold mt-1">${fmt(u.precio)}</p>
                  </div>
                </button>
              ))}
              <button
                onClick={() => setCustomMode(true)}
                className={`rounded-lg border text-left text-sm transition-all overflow-hidden ${
                  customMode
                    ? 'border-accent bg-accent/5 ring-1 ring-accent'
                    : 'border-border hover:border-accent/40'
                }`}
              >
                <div className="w-full h-20 bg-gray-50 flex items-center justify-center">
                  <Home size={24} className="text-gray-300" />
                </div>
                <div className="p-2.5">
                  <p className="font-medium text-xs sm:text-sm">Personalizado</p>
                  <p className="text-[10px] text-text-muted mt-0.5">Define tu unidad</p>
                  <p className="text-accent font-bold mt-1">Tu precio</p>
                </div>
              </button>
            </div>

            {/* Image gallery — appears when selected unit has images */}
            {!customMode && (() => {
              const sel = units.find((u) => u.id === selectedUnitId)
              if (!sel || !sel.imagenes || sel.imagenes.length === 0) return null
              return (
                <div className="mb-3 border border-border rounded-lg overflow-hidden">
                  <div className="relative">
                    <img
                      src={sel.imagenes[galleryIdx % sel.imagenes.length]}
                      alt={`${sel.nombre} - imagen ${(galleryIdx % sel.imagenes.length) + 1}`}
                      className="w-full h-40 sm:h-52 object-cover cursor-zoom-in"
                      onClick={() => setLightboxOpen(true)}
                    />
                    {sel.imagenes.length > 1 && (
                      <>
                        <button
                          onClick={() => setGalleryIdx((i) => (i - 1 + sel.imagenes.length) % sel.imagenes.length)}
                          className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-black/50 hover:bg-black/70 text-white rounded-full flex items-center justify-center transition-colors"
                        >
                          <ChevronLeft size={16} />
                        </button>
                        <button
                          onClick={() => setGalleryIdx((i) => (i + 1) % sel.imagenes.length)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-black/50 hover:bg-black/70 text-white rounded-full flex items-center justify-center transition-colors"
                        >
                          <ChevronRight size={16} />
                        </button>
                        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black/50 text-white text-[10px] px-2 py-0.5 rounded-full">
                          {(galleryIdx % sel.imagenes.length) + 1} / {sel.imagenes.length}
                        </div>
                      </>
                    )}
                  </div>
                  {sel.imagenes.length > 1 && (
                    <div className="flex gap-1 p-2 overflow-x-auto bg-gray-50">
                      {sel.imagenes.map((url, idx) => (
                        <button
                          key={idx}
                          onClick={() => { setGalleryIdx(idx); setLightboxOpen(true) }}
                          className={`w-12 h-12 rounded flex-shrink-0 overflow-hidden border-2 transition-all cursor-zoom-in ${
                            idx === galleryIdx % sel.imagenes.length
                              ? 'border-accent ring-1 ring-accent'
                              : 'border-transparent opacity-60 hover:opacity-100'
                          }`}
                        >
                          <img src={url} alt="" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            })()}

            {customMode && (
              <div className="space-y-3 pt-3 border-t border-border">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-text-muted block mb-1">Inversión total ($)</label>
                    <input
                      type="number"
                      value={customPrice}
                      onChange={(e) => setCustomPrice(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-text-muted block mb-1">Metros cuadrados</label>
                    <input
                      type="number"
                      value={customM2}
                      onChange={(e) => setCustomM2(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
                    />
                  </div>
                </div>
              </div>
            )}
          </InputCard>

          {/* Location */}
          <InputCard title="Ubicación" icon={MapPin}>
            <CiudadSelector
              ciudades={ciudadesZona}
              valor={ciudadId}
              onCambio={handleCiudadChange}
              zona={location.label}
            />

            <div className="space-y-2 mb-4">
              {LOCATIONS.map((loc) => (
                <button
                  key={loc.id}
                  onClick={() => handleLocationChange(loc.id)}
                  className={`w-full p-3 rounded-lg border text-left transition-all ${
                    locationId === loc.id
                      ? 'border-accent bg-accent/5 ring-1 ring-accent'
                      : 'border-border hover:border-accent/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">{loc.label}</p>
                      <p className="text-xs text-text-muted">{loc.cities}</p>
                    </div>
                    {/* La ocupación del botón es la INVESTIGADA. Si no hay dato con fuente se dice,
                        en vez de mostrar el valor de arranque como si fuera una medición. */}
                    {(() => {
                      const f = resumirFuente(`turismo_ocupacion_${loc.id}`)
                      return f
                        ? <span className="text-xs font-medium text-accent">{f.valor}% ocup.</span>
                        : <span className="text-xs text-text-muted">sin dato</span>
                    })()}
                  </div>
                </button>
              ))}
            </div>
          </InputCard>

          {/* Tarifa y Ocupación */}
          <InputCard title="Ingresos Estimados" icon={DollarSign}>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-text-muted">Tarifa por noche</label>
                  <span className="text-sm font-bold text-accent">${nightRate}</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={300}
                  value={nightRate}
                  onChange={(e) => setNightRate(Number(e.target.value))}
                  className="w-full accent-accent"
                />
                <div className="flex justify-between text-[10px] text-text-muted">
                  <span>$20</span>
                  <span>$300</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-text-muted">Tasa de ocupación</label>
                  <span className="text-sm font-bold text-accent">{occupancy}%</span>
                </div>
                {/* El mínimo era 30 %, y el mercado real de Puerto Misahuallí está en 13,4 %: el
                    deslizador no llegaba al dato verdadero. Ahora arranca en 5 %. */}
                <input
                  type="range"
                  min={5}
                  max={90}
                  value={occupancy}
                  onChange={(e) => setOccupancy(Number(e.target.value))}
                  className="w-full accent-accent"
                />
                <div className="flex justify-between text-[10px] text-text-muted">
                  <span>5%</span>
                  <span>90%</span>
                </div>
                {/* De dónde sale este número. Es el que más mueve el resultado, así que decirlo
                    importa: con él se sostiene o se cae toda la proyección en una reunión. */}
                {fuenteOcupacion ? (
                  <p className="text-[10px] text-text-muted mt-2 leading-snug">
                    Referencia investigada: <b className="text-text">{fuenteOcupacion.valor} %</b>
                    {fuenteTarifa ? <> y tarifa <b className="text-text">${fuenteTarifa.valor}/noche</b></> : null}
                    {fuenteOcupacion.mediciones > 1
                      ? <> · mediana de {fuenteOcupacion.mediciones} mediciones, entre {fuenteOcupacion.min} % y {fuenteOcupacion.max} %</>
                      : <> · una sola medición: vuelve a actualizar las fuentes otro día para tener un rango</>}
                    {' '}· datos de alquiler corto de <b className="text-text">{ciudadSel?.label || 'la zona'}</b>, investigados con fuente.
                  </p>
                ) : (
                  <p className="text-[10px] text-amber-700 mt-2 leading-snug">
                    Este porcentaje es un <b>valor por defecto del sistema, sin fuente verificada</b>. Sirve para
                    hacerse una idea; no lo presentes como cifra firme sin contrastarlo con datos de la zona.
                  </p>
                )}
              </div>
            </div>
          </InputCard>

          {/* Gastos y Administración */}
          <InputCard title="Gastos y Administración" icon={Percent}>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-text-muted">Gastos operativos mensuales</label>
                  <span className="text-sm font-bold">${opex}</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={800}
                  step={10}
                  value={opex}
                  onChange={(e) => setOpex(Number(e.target.value))}
                  className="w-full accent-accent"
                />
                <p className="text-[10px] text-text-muted mt-1">Limpieza entre huéspedes, servicios básicos (agua, luz, internet), suministros, seguro</p>
              </div>

              <div>
                <label className="text-xs text-text-muted block mb-2">Plan de Administración 321</label>
                <div className="space-y-2">
                  {ADMIN_PLANS.map((plan) => (
                    <button
                      key={plan.id}
                      onClick={() => setAdminPlan(plan.id as typeof adminPlan)}
                      className={`w-full p-3 rounded-lg border text-left transition-all ${
                        adminPlan === plan.id
                          ? 'border-accent bg-accent/5 ring-1 ring-accent'
                          : 'border-border hover:border-accent/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-sm">{plan.label}</span>
                        <span className="text-accent font-bold text-sm">{plan.pct}%</span>
                      </div>
                      <p className="text-[10px] text-text-muted mt-1">{plan.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </InputCard>

          {/* Financing */}
          <div className="lg:col-span-2">
            <InputCard title="Financiamiento" icon={CreditCard}>
              <div className="flex gap-2 mb-4">
                <button
                  onClick={() => setFinancing('contado')}
                  className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all ${
                    financing === 'contado'
                      ? 'bg-accent text-white'
                      : 'border border-border text-text-muted hover:border-accent/40'
                  }`}
                >
                  Contado
                </button>
                <button
                  onClick={() => setFinancing('financiado')}
                  className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all ${
                    financing === 'financiado'
                      ? 'bg-accent text-white'
                      : 'border border-border text-text-muted hover:border-accent/40'
                  }`}
                >
                  Crédito Bancario
                </button>
              </div>

              {financing === 'financiado' && (
                <>
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
                  <div className="flex items-start gap-2">
                    <Landmark size={14} className="text-amber-600 mt-0.5 shrink-0" />
                    <p className="text-xs text-amber-800">
                      <strong>{EMPRESA.nombre} no ofrece financiamiento directo.</strong> Si deseas financiar tu inversión, puedes acceder a un crédito en la institución bancaria de tu preferencia. Tasas referenciales según el Banco Central del Ecuador (crédito productivo/inmobiliario): <strong>9.33% - 10.73%</strong> anual.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs text-text-muted block mb-1">Entrada (%)</label>
                    <input
                      type="number"
                      min={10}
                      max={90}
                      value={downPaymentPct}
                      onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
                    />
                    <p className="text-[10px] text-text-muted mt-1">
                      Entrada: ${fmt(investmentTotal * downPaymentPct / 100)} · Crédito: ${fmt(investmentTotal * (1 - downPaymentPct / 100))}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs text-text-muted block mb-1">Tasa de interés anual (%)</label>
                    <input
                      type="number"
                      min={4}
                      max={20}
                      step={0.1}
                      value={interestRate}
                      onChange={(e) => setInterestRate(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
                    />
                    <p className="text-[10px] text-text-muted mt-1">Ref. BCE: 9.33% - 10.73%</p>
                  </div>
                  <div>
                    <label className="text-xs text-text-muted block mb-1">Plazo (meses)</label>
                    <select
                      value={termMonths}
                      onChange={(e) => setTermMonths(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
                    >
                      <option value={24}>24 meses (2 años)</option>
                      <option value={36}>36 meses (3 años)</option>
                      <option value={48}>48 meses (4 años)</option>
                      <option value={60}>60 meses (5 años)</option>
                    </select>
                  </div>
                </div>
                </>
              )}
            </InputCard>
          </div>
        </div>

        {/* ── RESULTS SECTION ── */}
        <div className="mb-6">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <BarChart3 size={20} className="text-accent" />
            Resultados de tu Inversión
          </h2>

          {/* Hero metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            <div className="bg-white rounded-xl p-5 border border-border">
              <MetricOutput
                label="Ingreso Neto Mensual"
                value={`$${fmt(Math.round(calc.cashFlow))}`}
                sub={financing === 'financiado' ? `Antes de cuota: $${fmt(Math.round(calc.netMonthly))}` : undefined}
                color={calc.cashFlow > 0 ? '#22c55e' : '#ef4444'}
              />
            </div>
            <div className="bg-white rounded-xl p-5 border border-border">
              <MetricOutput
                label="Ingreso Neto Anual"
                value={`$${fmt(Math.round(calc.cashFlow * 12))}`}
              />
            </div>
            <div className="bg-white rounded-xl p-5 border border-border">
              <MetricOutput
                label="ROI Anual"
                value={`${fmtDec(calc.roiAnnual)}%`}
                sub={roiLabel(calc.roiAnnual)}
                color={roiColor(calc.roiAnnual)}
              />
            </div>
            <div className="bg-white rounded-xl p-5 border border-border">
              <MetricOutput
                label="Período de Recuperación"
                value={
                  calc.paybackMonths === Infinity
                    ? 'N/A'
                    : calc.paybackMonths > 120
                    ? '+10 años'
                    : `${Math.round(calc.paybackMonths)} meses`
                }
                sub={
                  calc.paybackMonths !== Infinity && calc.paybackMonths <= 120
                    ? `${fmtDec(calc.paybackMonths / 12)} años`
                    : undefined
                }
                color="#0ea5e9"
              />
            </div>
          </div>

          {/* Detailed breakdown */}
          <div className="bg-white rounded-xl p-5 border border-border mb-4">
            <h3 className="font-semibold mb-3">Desglose Mensual</h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between py-1.5 border-b border-border/50">
                <span className="text-sm text-text-muted">Ingreso bruto (${nightRate} × {occupancy}% × 30 noches)</span>
                <span className="text-sm font-medium text-green-600">+${fmt(Math.round(calc.grossMonthly))}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-border/50">
                <span className="text-sm text-text-muted">Gastos operativos (limpieza, servicios, suministros)</span>
                <span className="text-sm font-medium text-red-500">-${fmt(opex)}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-border/50">
                <span className="text-sm text-text-muted">Administración 321 — {adminPlanConfig.label} ({adminPlanConfig.pct}%)</span>
                <span className="text-sm font-medium text-yellow-600">-${fmt(Math.round(calc.adminAmount))}</span>
              </div>
              {financing === 'financiado' && (
                <div className="flex items-center justify-between py-1.5 border-b border-border/50">
                  <span className="text-sm text-text-muted">Cuota crédito bancario ({termMonths} meses al {interestRate}%)</span>
                  <span className="text-sm font-medium text-purple-600">-${fmt(Math.round(calc.monthlyPayment))}</span>
                </div>
              )}
              <div className="flex items-center justify-between py-2 bg-surface-alt rounded-lg px-3 -mx-1">
                <span className="text-sm font-semibold">Lo que llega a tu bolsillo cada mes</span>
                <span className={`text-lg font-bold ${calc.cashFlow >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                  ${fmt(Math.round(calc.cashFlow))}
                </span>
              </div>
            </div>
          </div>

          {/* 5 Year Value */}
          <div className="bg-gradient-to-r from-primary to-primary-light rounded-xl p-5 text-white mb-4">
            <h3 className="font-semibold mb-3 text-white/80">Proyección a 5 Años</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-white/50">Inversión inicial</p>
                <p className="text-lg font-bold">${fmt(investmentTotal)}</p>
              </div>
              <div>
                <p className="text-xs text-white/50">Ingreso neto acumulado</p>
                <p className="text-lg font-bold">${fmt(Math.round(calc.cashFlow * 60))}</p>
              </div>
              <div>
                <p className="text-xs text-white/50">Valor propiedad (+3%/año)</p>
                <p className="text-lg font-bold">${fmt(Math.round(calc.propertyValue5yr))}</p>
              </div>
              <div>
                <p className="text-xs text-white/50">Valor total acumulado</p>
                <p className="text-xl font-bold text-accent-light">${fmt(Math.round(calc.value5yr))}</p>
              </div>
            </div>
          </div>
        </div>

        {/* ── CHARTS ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          <div className="bg-white rounded-xl p-5 border border-border">
            <h3 className="font-semibold mb-4">Ingreso Acumulado vs Inversión (60 meses)</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={calc.projectionData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} label={{ value: 'Mes', position: 'insideBottomRight', offset: -5, fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}k`} />
                  <Tooltip formatter={(value, name) => [`$${fmt(Number(value))}`, name === 'ingresoAcum' ? 'Ingreso acumulado' : 'Inversión']} labelFormatter={(label) => `Mes ${label}`} />
                  <Legend formatter={(value: string) => value === 'ingresoAcum' ? 'Ingreso acumulado' : 'Inversión'} />
                  <Line type="monotone" dataKey="ingresoAcum" stroke="#22c55e" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="inversion" stroke="#e94560" strokeWidth={2} strokeDasharray="8 4" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            {calc.cashFlow > 0 && (
              <p className="text-xs text-text-muted text-center mt-2">
                Punto de equilibrio: mes {Math.ceil(investmentTotal / calc.cashFlow)} aprox.
              </p>
            )}
          </div>

          <div className="bg-white rounded-xl p-5 border border-border">
            <h3 className="font-semibold mb-4">Desglose Mensual</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={calc.barData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v: number) => `$${v}`} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={100} />
                  <Tooltip formatter={(value) => [`$${fmt(Number(value))}`, 'Monto']} />
                  <Bar dataKey="monto" radius={[0, 4, 4, 0]}>
                    {calc.barData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* ── COMPARISON: Container vs Traditional ── */}
        <div className="bg-white rounded-xl p-5 border border-border mb-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <TrendingUp size={16} className="text-accent" />
            Tu dinero trabajando: Container Airbnb vs Inversión Tradicional
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-surface-alt border border-border/50">
              <div className="flex items-center gap-2 mb-3">
                <Landmark size={16} className="text-text-muted" />
                <span className="font-medium text-sm">Depósito a Plazo Fijo</span>
              </div>
              <p className="text-2xl font-bold text-text-muted">${fmt(Math.round(bankReturn5yr))}</p>
              <p className="text-xs text-text-muted mt-1">Ganancia en 5 años al 5.5% anual</p>
              <p className="text-xs text-text-muted">Inversión: ${fmt(investmentTotal)} · Sin renta mensual</p>
            </div>
            <div className="p-4 rounded-lg bg-green-50 border border-green-200">
              <div className="flex items-center gap-2 mb-3">
                <Building2 size={16} className="text-green-600" />
                <span className="font-medium text-sm text-green-800">Container Airbnb 321</span>
              </div>
              <p className="text-2xl font-bold text-green-600">${fmt(Math.round(containerReturn5yr))}</p>
              <p className="text-xs text-green-700 mt-1">Ingreso neto en 5 años + propiedad valorizada</p>
              <p className="text-xs text-green-700">Recibes ${fmt(Math.round(calc.cashFlow))}/mes desde el primer día</p>
            </div>
          </div>
          {containerReturn5yr > bankReturn5yr && (
            <p className="text-center text-sm font-medium text-green-600 mt-4">
              Con Container Airbnb ganas <strong>${fmt(Math.round(containerReturn5yr - bankReturn5yr))}</strong> más que en plazo fijo en 5 años
            </p>
          )}
        </div>

        {/* ── COMPARISON TABLE ── */}
        <div className="bg-white rounded-xl p-5 border border-border mb-6 overflow-x-auto">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Star size={16} className="text-accent" />
            Comparación de Unidades (con tu configuración actual)
          </h3>
          <table className="w-full text-sm min-w-[650px]">
            <thead>
              <tr className="border-b border-border text-text-muted text-left">
                <th className="py-2 pr-4 font-medium">Tipo</th>
                <th className="py-2 pr-4 font-medium">Inversión</th>
                <th className="py-2 pr-4 font-medium">m²</th>
                <th className="py-2 pr-4 font-medium">Tarifa/Noche</th>
                <th className="py-2 pr-4 font-medium">Ingreso Neto/Mes</th>
                <th className="py-2 pr-4 font-medium">ROI Anual</th>
                <th className="py-2 font-medium">Recuperación</th>
              </tr>
            </thead>
            <tbody>
              {comparisonData.map((row) => (
                <tr
                  key={row.id}
                  className={`border-b border-border/50 ${
                    !customMode && row.id === selectedUnitId ? 'bg-accent/5' : ''
                  }`}
                >
                  <td className="py-3 pr-4">
                    <span className="font-medium">{row.nombre}</span>
                    {!customMode && row.id === selectedUnitId && (
                      <span className="ml-2 text-[10px] bg-accent text-white px-1.5 py-0.5 rounded">
                        Seleccionado
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-4">${fmt(row.precio)}</td>
                  <td className="py-3 pr-4 text-text-muted">{row.metros_cuadrados ?? '—'}</td>
                  <td className="py-3 pr-4">${row.nightRate}</td>
                  <td className="py-3 pr-4 font-medium" style={{ color: row.net > 0 ? '#22c55e' : '#ef4444' }}>
                    ${fmt(Math.round(row.net))}
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium text-white"
                      style={{ backgroundColor: roiColor(row.roi) }}
                    >
                      {fmtDec(row.roi)}%
                    </span>
                  </td>
                  <td className="py-3 text-text-muted">
                    {row.payback === Infinity ? 'N/A' : `${Math.round(row.payback)} meses`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* ── PDF DOWNLOAD ── */}
        <div className="bg-white rounded-xl p-5 border border-border mb-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <FileText size={20} className="text-accent" />
              <div>
                <p className="font-semibold text-sm">Descarga tu simulación en PDF</p>
                <p className="text-xs text-text-muted">Llévate los resultados para revisarlos con calma</p>
              </div>
            </div>
            <button
              onClick={handleDownloadPDF}
              className="flex items-center gap-2 bg-accent text-white px-5 py-2.5 rounded-lg font-medium hover:bg-accent/90 transition-colors text-sm"
            >
              <Download size={16} />
              Descargar PDF
            </button>
          </div>
        </div>

        {/* ── LEAD CAPTURE ── */}
        {!leadCaptured && (
          <div className="bg-white rounded-xl p-5 border border-accent/30 mb-6">
            <h3 className="font-semibold mb-2 text-sm">¿Te interesa? Déjanos tus datos</h3>
            <p className="text-xs text-text-muted mb-4">Te enviaremos más información sobre las unidades disponibles</p>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                placeholder="Tu nombre"
                value={leadName}
                onChange={(e) => setLeadName(e.target.value)}
                className="flex-1 px-3 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
              <input
                type="tel"
                placeholder="+593 9XX XXX XXXX"
                value={leadPhone}
                onChange={(e) => setLeadPhone(e.target.value)}
                className="flex-1 px-3 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
              <button
                onClick={handleCaptureLead}
                disabled={!leadName || !leadPhone}
                className="bg-accent text-white px-6 py-2.5 rounded-lg font-medium hover:bg-accent/90 transition-colors text-sm disabled:opacity-50 flex items-center gap-2"
              >
                <ChevronRight size={16} />
                Enviar
              </button>
            </div>
          </div>
        )}
        {leadCaptured && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6 text-center">
            <p className="text-sm font-medium text-green-700">✓ ¡Gracias! Te contactaremos pronto.</p>
          </div>
        )}

        {/* ── CTA SECTION ── */}
        <div className="bg-gradient-to-r from-accent to-accent-light rounded-xl p-6 sm:p-8 text-white text-center mb-6">
          <h2 className="text-2xl sm:text-3xl font-bold mb-2">¿Listo para invertir?</h2>
          <p className="text-white/80 mb-6 max-w-lg mx-auto text-sm sm:text-base">
            Nuestro equipo te guía en todo el proceso: desde elegir tu unidad hasta tenerla produciendo ingresos en Airbnb.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href={`https://wa.me/${EMPRESA.whatsapp}?text=Hola,%20me%20interesa%20invertir%20en%20una%20unidad%20container%20para%20Airbnb`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-white text-accent font-semibold px-6 py-3 rounded-lg hover:bg-white/90 transition-colors"
            >
              <MessageCircle size={18} />
              Escríbenos por WhatsApp
            </a>
            <button
              onClick={() => setShowSchedule(true)}
              className="inline-flex items-center justify-center gap-2 bg-white/20 text-white font-semibold px-6 py-3 rounded-lg hover:bg-white/30 transition-colors border border-white/30"
            >
              <Video size={18} />
              Agenda una Videollamada
            </button>
          </div>
          <p className="text-white/50 text-xs mt-4">
            {EMPRESA.nombre} — Cargotectura Premium en Ecuador
          </p>
        </div>

        {/* ── DISCLAIMER ── */}
        <div className="bg-white rounded-xl p-4 border border-border mb-8">
          <div className="flex items-start gap-2">
            <Shield size={14} className="text-text-muted mt-0.5 shrink-0" />
            <p className="text-[10px] text-text-muted leading-relaxed">
              <strong>Aviso legal:</strong> Los cálculos presentados son estimaciones basadas en los parámetros ingresados y no constituyen garantía de rendimiento. Las tasas de ocupación, tarifas por noche y gastos operativos varían según temporada, ubicación exacta, calidad de la gestión y condiciones del mercado. Los rendimientos pasados no garantizan resultados futuros. Las tasas de interés bancarias son referenciales (Banco Central del Ecuador, enero 2026) y pueden variar según la institución financiera y el perfil crediticio del solicitante. Consulte con un asesor financiero antes de tomar decisiones de inversión. {EMPRESA.nombre} — RUC: XXXXXXXXXX.
            </p>
          </div>
        </div>
      </div>

      {/* Schedule Modal */}
      <ScheduleModal
        open={showSchedule}
        onClose={() => setShowSchedule(false)}
        unitName={unitLabel}
        investmentTotal={investmentTotal}
        roiAnnual={calc.roiAnnual}
        locationLabel={location.label}
        simulacion={{
          entradas: {
            unidad: unitLabel, zona: location.label, ciudad: ciudadSel?.label || null, inversion_total: investmentTotal,
            tarifa_noche: nightRate, ocupacion_pct: occupancy, gastos_mes: opex,
            plan_admin: adminPlan, financiamiento: financing,
            entrada_pct: financing === 'financiado' ? downPaymentPct : null,
            tasa_pct: financing === 'financiado' ? interestRate : null,
            plazo_meses: financing === 'financiado' ? termMonths : null,
            fuente_ocupacion: fuenteOcupacion ? `mediana de ${fuenteOcupacion.mediciones} medición(es), rango ${fuenteOcupacion.min}-${fuenteOcupacion.max} %` : 'valor por defecto del sistema, sin fuente verificada',
          },
          resultados: {
            roi_anual_pct: calc.roiAnnual, neto_mes: calc.netMonthly,
            payback_meses: Number.isFinite(calc.paybackMonths) ? calc.paybackMonths : null,
            flujo_mes: calc.cashFlow,
          },
        }}
      />

      {/* Lightbox */}
      {lightboxOpen && !customMode && (() => {
        const sel = units.find((u) => u.id === selectedUnitId)
        if (!sel || !sel.imagenes || sel.imagenes.length === 0) return null
        const safeIdx = galleryIdx % sel.imagenes.length
        return (
          <Lightbox
            images={sel.imagenes}
            index={safeIdx}
            onClose={() => setLightboxOpen(false)}
            onPrev={() => setGalleryIdx((i) => (i - 1 + sel.imagenes.length) % sel.imagenes.length)}
            onNext={() => setGalleryIdx((i) => (i + 1) % sel.imagenes.length)}
          />
        )
      })()}
    </div>
  )
}
