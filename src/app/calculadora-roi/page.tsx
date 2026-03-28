'use client'

import { useState, useMemo } from 'react'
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

/* ───── constants ───── */

const UNIT_TYPES = [
  { id: 'studio', label: 'Studio Container', price: 15000, nightRate: 45 },
  { id: '1br', label: '1 Dormitorio', price: 25000, nightRate: 65 },
  { id: '2br', label: '2 Dormitorios', price: 40000, nightRate: 95 },
  { id: 'premium', label: 'Premium Suite', price: 55000, nightRate: 130 },
  { id: 'custom', label: 'Personalizado', price: 0, nightRate: 0 },
] as const

type UnitId = (typeof UNIT_TYPES)[number]['id']

interface LocationOption {
  id: string
  label: string
  cities: string
  occupancy: number
}

const LOCATIONS: LocationOption[] = [
  { id: 'playa', label: 'Playa', cities: 'Montanita, Canoa, Atacames', occupancy: 65 },
  { id: 'sierra', label: 'Sierra', cities: 'Mindo, Banos, Otavalo', occupancy: 55 },
  { id: 'oriente', label: 'Oriente', cities: 'Tena, Puyo, Misahualli', occupancy: 50 },
]

const APPRECIATION_RATE = 0.03 // 3% annual property appreciation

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

/* ───── main page ───── */

export default function CalculadoraROIPage() {
  // Inputs
  const [unitType, setUnitType] = useState<UnitId>('1br')
  const [customPrice, setCustomPrice] = useState(30000)
  const [customRate, setCustomRate] = useState(80)
  const [locationId, setLocationId] = useState('playa')
  const [nightRate, setNightRate] = useState(65)
  const [occupancy, setOccupancy] = useState(65)
  const [opex, setOpex] = useState(200)
  const [adminFee, setAdminFee] = useState(15)
  const [financing, setFinancing] = useState<'contado' | 'financiado'>('contado')
  const [downPaymentPct, setDownPaymentPct] = useState(30)
  const [interestRate, setInterestRate] = useState(12)
  const [termMonths, setTermMonths] = useState(36)

  // derived unit config
  const unitConfig = UNIT_TYPES.find((u) => u.id === unitType)!
  const location = LOCATIONS.find((l) => l.id === locationId)!

  // When unit type changes, update related defaults
  const handleUnitChange = (id: UnitId) => {
    setUnitType(id)
    const cfg = UNIT_TYPES.find((u) => u.id === id)!
    if (id !== 'custom') {
      setNightRate(cfg.nightRate)
    }
  }

  const handleLocationChange = (id: string) => {
    setLocationId(id)
    const loc = LOCATIONS.find((l) => l.id === id)!
    setOccupancy(loc.occupancy)
  }

  // calculations
  const investmentTotal = unitType === 'custom' ? customPrice : unitConfig.price
  const effectiveNightRate = unitType === 'custom' ? customRate : nightRate

  const calc = useMemo(() => {
    const grossMonthly = effectiveNightRate * (occupancy / 100) * 30
    const adminAmount = grossMonthly * (adminFee / 100)
    const netMonthly = grossMonthly - opex - adminAmount
    const netAnnual = netMonthly * 12
    const roiAnnual = investmentTotal > 0 ? (netAnnual / investmentTotal) * 100 : 0
    const paybackMonths = netMonthly > 0 ? investmentTotal / netMonthly : Infinity

    // Financing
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

    // 5 year projection
    let cumulativeNet = 0
    const propertyValue5yr = investmentTotal * Math.pow(1 + APPRECIATION_RATE, 5)
    const projectionData: { month: number; ingresoAcum: number; inversion: number }[] = []

    for (let m = 1; m <= 60; m++) {
      cumulativeNet += cashFlow
      projectionData.push({
        month: m,
        ingresoAcum: Math.round(cumulativeNet),
        inversion: Math.round(investmentTotal),
      })
    }

    const value5yr = cumulativeNet + propertyValue5yr

    // Monthly breakdown for bar chart
    const barData = [
      { name: 'Ingreso Bruto', monto: Math.round(grossMonthly), fill: '#22c55e' },
      { name: 'Gastos Op.', monto: Math.round(opex), fill: '#ef4444' },
      { name: 'Admin 321', monto: Math.round(adminAmount), fill: '#f59e0b' },
      ...(financing === 'financiado' ? [{ name: 'Cuota Credito', monto: Math.round(monthlyPayment), fill: '#8b5cf6' }] : []),
      { name: 'Ingreso Neto', monto: Math.round(cashFlow), fill: '#0ea5e9' },
    ]

    return {
      grossMonthly,
      adminAmount,
      netMonthly,
      netAnnual,
      roiAnnual,
      paybackMonths,
      monthlyPayment,
      totalFinancingCost,
      cashFlow,
      projectionData,
      barData,
      value5yr,
      propertyValue5yr,
    }
  }, [effectiveNightRate, occupancy, opex, adminFee, investmentTotal, financing, downPaymentPct, interestRate, termMonths])

  // comparison table data
  const comparisonData = useMemo(() => {
    return UNIT_TYPES.filter((u) => u.id !== 'custom').map((u) => {
      const gross = u.nightRate * (occupancy / 100) * 30
      const admin = gross * (adminFee / 100)
      const net = gross - opex - admin
      const roi = u.price > 0 ? ((net * 12) / u.price) * 100 : 0
      const payback = net > 0 ? u.price / net : Infinity
      return { ...u, gross, net, roi, payback }
    })
  }, [occupancy, opex, adminFee])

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
              <h1 className="text-2xl sm:text-3xl font-bold">Calculadora de Retorno de Inversion</h1>
              <p className="text-white/60 text-sm sm:text-base mt-1">
                Descubre cuanto puedes ganar con una unidad container para Airbnb
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-4 mt-6 text-sm text-white/70">
            <span className="flex items-center gap-1.5"><Building2 size={14} /> Cargotectura Premium</span>
            <span className="flex items-center gap-1.5"><TrendingUp size={14} /> ROI desde 10%+</span>
            <span className="flex items-center gap-1.5"><Clock size={14} /> Entrega en 45-90 dias</span>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8">
        {/* ── INPUT SECTION ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          {/* Unit Type */}
          <InputCard title="Tipo de Unidad" icon={Home}>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-4">
              {UNIT_TYPES.map((u) => (
                <button
                  key={u.id}
                  onClick={() => handleUnitChange(u.id)}
                  className={`p-3 rounded-lg border text-left text-sm transition-all ${
                    unitType === u.id
                      ? 'border-accent bg-accent/5 ring-1 ring-accent'
                      : 'border-border hover:border-accent/40'
                  }`}
                >
                  <p className="font-medium text-xs sm:text-sm">{u.label}</p>
                  {u.id !== 'custom' && (
                    <p className="text-accent font-bold mt-1">${fmt(u.price)}</p>
                  )}
                  {u.id === 'custom' && (
                    <p className="text-text-muted text-xs mt-1">Tu precio</p>
                  )}
                </button>
              ))}
            </div>

            {unitType === 'custom' && (
              <div className="space-y-3 pt-2 border-t border-border">
                <div>
                  <label className="text-xs text-text-muted block mb-1">Inversion total ($)</label>
                  <input
                    type="number"
                    value={customPrice}
                    onChange={(e) => setCustomPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
                  />
                </div>
                <div>
                  <label className="text-xs text-text-muted block mb-1">Tarifa por noche ($)</label>
                  <input
                    type="number"
                    value={customRate}
                    onChange={(e) => setCustomRate(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
                  />
                </div>
              </div>
            )}
          </InputCard>

          {/* Location */}
          <InputCard title="Ubicacion" icon={MapPin}>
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
                    <span className="text-xs font-medium text-accent">{loc.occupancy}% ocup.</span>
                  </div>
                </button>
              ))}
            </div>
          </InputCard>

          {/* Tarifa y Ocupacion */}
          <InputCard title="Ingresos Estimados" icon={DollarSign}>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-text-muted">Tarifa por noche</label>
                  <span className="text-sm font-bold text-accent">${unitType === 'custom' ? customRate : nightRate}</span>
                </div>
                {unitType !== 'custom' && (
                  <input
                    type="range"
                    min={20}
                    max={250}
                    value={nightRate}
                    onChange={(e) => setNightRate(Number(e.target.value))}
                    className="w-full accent-accent"
                  />
                )}
                <div className="flex justify-between text-[10px] text-text-muted">
                  <span>$20</span>
                  <span>$250</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-text-muted">Tasa de ocupacion</label>
                  <span className="text-sm font-bold text-accent">{occupancy}%</span>
                </div>
                <input
                  type="range"
                  min={30}
                  max={90}
                  value={occupancy}
                  onChange={(e) => setOccupancy(Number(e.target.value))}
                  className="w-full accent-accent"
                />
                <div className="flex justify-between text-[10px] text-text-muted">
                  <span>30%</span>
                  <span>90%</span>
                </div>
              </div>
            </div>
          </InputCard>

          {/* Gastos */}
          <InputCard title="Gastos y Administracion" icon={Percent}>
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
                <p className="text-[10px] text-text-muted mt-1">Limpieza, servicios basicos, suministros</p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-text-muted">Fee administracion 321</label>
                  <span className="text-sm font-bold">{adminFee}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={30}
                  value={adminFee}
                  onChange={(e) => setAdminFee(Number(e.target.value))}
                  className="w-full accent-accent"
                />
                <p className="text-[10px] text-text-muted mt-1">321 gestiona tu propiedad: reservas, huespedes, mantenimiento</p>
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
                  Financiado
                </button>
              </div>

              {financing === 'financiado' && (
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
                      Entrada: ${fmt(investmentTotal * downPaymentPct / 100)} | Credito: ${fmt(investmentTotal * (1 - downPaymentPct / 100))}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs text-text-muted block mb-1">Tasa de interes anual (%)</label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      step={0.5}
                      value={interestRate}
                      onChange={(e) => setInterestRate(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-text-muted block mb-1">Plazo (meses)</label>
                    <input
                      type="number"
                      min={6}
                      max={120}
                      value={termMonths}
                      onChange={(e) => setTermMonths(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
                    />
                  </div>
                </div>
              )}
            </InputCard>
          </div>
        </div>

        {/* ── RESULTS SECTION ── */}
        <div className="mb-6">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <BarChart3 size={20} className="text-accent" />
            Resultados de tu Inversion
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
                label="Periodo de Recuperacion"
                value={
                  calc.paybackMonths === Infinity
                    ? 'N/A'
                    : calc.paybackMonths > 120
                    ? '+10 anos'
                    : `${Math.round(calc.paybackMonths)} meses`
                }
                sub={
                  calc.paybackMonths !== Infinity && calc.paybackMonths <= 120
                    ? `${fmtDec(calc.paybackMonths / 12)} anos`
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
                <span className="text-sm text-text-muted">Ingreso bruto ({effectiveNightRate} x {occupancy}% x 30 noches)</span>
                <span className="text-sm font-medium text-green-600">+${fmt(Math.round(calc.grossMonthly))}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-border/50">
                <span className="text-sm text-text-muted">Gastos operativos</span>
                <span className="text-sm font-medium text-red-500">-${fmt(opex)}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-border/50">
                <span className="text-sm text-text-muted">Administracion 321 ({adminFee}%)</span>
                <span className="text-sm font-medium text-yellow-600">-${fmt(Math.round(calc.adminAmount))}</span>
              </div>
              {financing === 'financiado' && (
                <div className="flex items-center justify-between py-1.5 border-b border-border/50">
                  <span className="text-sm text-text-muted">Cuota credito ({termMonths} meses al {interestRate}%)</span>
                  <span className="text-sm font-medium text-purple-600">-${fmt(Math.round(calc.monthlyPayment))}</span>
                </div>
              )}
              <div className="flex items-center justify-between py-2 bg-surface-alt rounded-lg px-3 -mx-1">
                <span className="text-sm font-semibold">Flujo neto mensual</span>
                <span className={`text-lg font-bold ${calc.cashFlow >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                  ${fmt(Math.round(calc.cashFlow))}
                </span>
              </div>
            </div>
          </div>

          {/* 5 Year Value */}
          <div className="bg-gradient-to-r from-primary to-primary-light rounded-xl p-5 text-white mb-4">
            <h3 className="font-semibold mb-3 text-white/80">Proyeccion a 5 Anos</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-white/50">Inversion inicial</p>
                <p className="text-lg font-bold">${fmt(investmentTotal)}</p>
              </div>
              <div>
                <p className="text-xs text-white/50">Ingreso neto acumulado</p>
                <p className="text-lg font-bold">${fmt(Math.round(calc.cashFlow * 60))}</p>
              </div>
              <div>
                <p className="text-xs text-white/50">Valor propiedad (+3%/ano)</p>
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
          {/* Line chart - 5 year projection */}
          <div className="bg-white rounded-xl p-5 border border-border">
            <h3 className="font-semibold mb-4">Ingreso Acumulado vs Inversion (60 meses)</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={calc.projectionData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11 }}
                    label={{ value: 'Mes', position: 'insideBottomRight', offset: -5, fontSize: 11 }}
                  />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    formatter={(value, name) => [
                      `$${fmt(Number(value))}`,
                      name === 'ingresoAcum' ? 'Ingreso acumulado' : 'Inversion',
                    ]}
                    labelFormatter={(label) => `Mes ${label}`}
                  />
                  <Legend
                    formatter={(value: string) =>
                      value === 'ingresoAcum' ? 'Ingreso acumulado' : 'Inversion'
                    }
                  />
                  <Line
                    type="monotone"
                    dataKey="ingresoAcum"
                    stroke="#22c55e"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="inversion"
                    stroke="#e94560"
                    strokeWidth={2}
                    strokeDasharray="8 4"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            {calc.cashFlow > 0 && (
              <p className="text-xs text-text-muted text-center mt-2">
                Punto de equilibrio: mes {Math.ceil(investmentTotal / calc.cashFlow)} aprox.
              </p>
            )}
          </div>

          {/* Bar chart - monthly breakdown */}
          <div className="bg-white rounded-xl p-5 border border-border">
            <h3 className="font-semibold mb-4">Desglose Mensual</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={calc.barData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v: number) => `$${v}`}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tick={{ fontSize: 11 }}
                    width={90}
                  />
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

        {/* ── COMPARISON TABLE ── */}
        <div className="bg-white rounded-xl p-5 border border-border mb-6 overflow-x-auto">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Star size={16} className="text-accent" />
            Comparacion de Unidades (con tu configuracion actual)
          </h3>
          <table className="w-full text-sm min-w-[600px]">
            <thead>
              <tr className="border-b border-border text-text-muted text-left">
                <th className="py-2 pr-4 font-medium">Tipo</th>
                <th className="py-2 pr-4 font-medium">Inversion</th>
                <th className="py-2 pr-4 font-medium">Tarifa/Noche</th>
                <th className="py-2 pr-4 font-medium">Ingreso Neto/Mes</th>
                <th className="py-2 pr-4 font-medium">ROI Anual</th>
                <th className="py-2 font-medium">Recuperacion</th>
              </tr>
            </thead>
            <tbody>
              {comparisonData.map((row) => (
                <tr
                  key={row.id}
                  className={`border-b border-border/50 ${
                    row.id === unitType ? 'bg-accent/5' : ''
                  }`}
                >
                  <td className="py-3 pr-4 font-medium">
                    {row.label}
                    {row.id === unitType && (
                      <span className="ml-2 text-[10px] bg-accent text-white px-1.5 py-0.5 rounded">
                        Seleccionado
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-4">${fmt(row.price)}</td>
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

        {/* ── CTA SECTION ── */}
        <div className="bg-gradient-to-r from-accent to-accent-light rounded-xl p-6 sm:p-8 text-white text-center mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold mb-2">Listo para invertir?</h2>
          <p className="text-white/80 mb-6 max-w-lg mx-auto text-sm sm:text-base">
            Nuestro equipo te guia en todo el proceso: desde elegir tu unidad hasta tenerla produciendo ingresos en Airbnb.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href="https://wa.me/593996929624?text=Hola,%20me%20interesa%20invertir%20en%20una%20unidad%20container%20para%20Airbnb"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-white text-accent font-semibold px-6 py-3 rounded-lg hover:bg-white/90 transition-colors"
            >
              <MessageCircle size={18} />
              Escribenos por WhatsApp
            </a>
            <a
              href="https://wa.me/593996929624?text=Hola,%20quiero%20agendar%20una%20videollamada%20para%20conocer%20las%20unidades%20container"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-white/20 text-white font-semibold px-6 py-3 rounded-lg hover:bg-white/30 transition-colors border border-white/30"
            >
              <Video size={18} />
              Agenda una Videollamada
            </a>
          </div>
          <p className="text-white/50 text-xs mt-4">
            321 Soluciones Inmobiliarias - Cargotectura Premium en Ecuador
          </p>
        </div>
      </div>
    </div>
  )
}
