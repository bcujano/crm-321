'use client'

// Inteligencia de mercado: Estudio de mercado · Avalúos · Index 321.
// Los cálculos del avalúo se hacen en el servidor con fórmulas; aquí se configuran, se leen y se exportan.
import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { BarChart3, Download, FileSignature, FileText, Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { accionMercado, emitirAvaluo, fetchAvaluo, fetchAvaluos, fetchMercado, firmarAvaluo } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'
import { Kpi, PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import IndexPanel from '@/components/mercado/IndexPanel'
import AsistenteAvaluo from '@/components/mercado/AsistenteAvaluo'

const TABS = ['Estudio de mercado', 'Avalúos', 'Index 321'] as const
const ESTADOS: Record<number, string> = { 1: 'Nuevo', 2: 'Muy bueno', 3: 'Bueno', 4: 'Regular', 5: 'Malo' }
const usd = (n: number) => '$' + Number(n || 0).toLocaleString('es-EC', { maximumFractionDigits: 0 })
const compVacio = { fuente: 'Portal', url: '', ubicacion: '', metros: '', precio: '', edad: '', estado: 3, es_oferta: true, factor_ubicacion: 1, factor_otros: 1 }

const POR_URL: Record<string, (typeof TABS)[number]> = { estudio: 'Estudio de mercado', avaluos: 'Avalúos', index: 'Index 321' }

export default function InteligenciaPage() {
  const { isAdmin, agent } = useAuth()
  const params = useSearchParams()
  const [tab, setTab] = useState<(typeof TABS)[number]>(POR_URL[params.get('h') || ''] || 'Avalúos')
  useEffect(() => { const t = POR_URL[params.get('h') || '']; if (t) setTab(t) }, [params])

  // Avalúo
  const [sujeto, setSujeto] = useState<any>({ direccion: '', sector: '', tipologia: 'departamento', metros_construccion: '', metros_terreno: '', edad: '', estado: 3 })
  const [cfg, setCfg] = useState<any>({
    comparativo: { peso: 55, alpha_area: 0.1, factor_negociacion: 0.95, usar_mediana: true, tope_factor: 0.25 },
    costo: { peso: 30, metodo_depreciacion: 'ross_heidecke', vida_util: 60, valor_residual_pct: 20 },
    renta: { peso: 15, vacancia_pct: 8, gastos_pct: 12 },
    residual: { peso: 0, utilidad_promotor_pct: 18, gastos_indirectos_pct: 12 },
    realizacion: { castigo_pct: 15 },
  })
  const [costo, setCosto] = useState<any>({ vrn_m2: '', precio_m2_terreno: '', factores_terreno: { frente: 1, topografia: 1, forma: 1 }, avance_obra_pct: 100, mantenimiento_pct: '', alicuota_pct: '', areas_comunales_valor: '', instalaciones_especiales: [], obras_exteriores: [] })
  // Lo que trae el asistente: normativa del Municipio, capacidad edificatoria y ficha de inspección.
  const [normativa, setNormativa] = useState<any>(null)
  const [capacidad, setCapacidad] = useState<any>(null)
  const [punto, setPunto] = useState<{ lat: number; lon: number } | null>(null)
  const [inspeccion, setInspeccion] = useState<any>(null)
  const [renta, setRenta] = useState<any>({ renta_mensual: '', tasa_capitalizacion_pct: 7, gastos_mensuales: '' })
  const [residual, setResidual] = useState<any>({ ventas_proyectadas: '', costo_construccion: '' })
  const [comparables, setComparables] = useState<any[]>([{ ...compVacio }, { ...compVacio }, { ...compVacio }])
  const [avaluo, setAvaluo] = useState<any>(null)
  const [lista, setLista] = useState<any[]>([])

  // Mercado e Index
  const [zona, setZona] = useState(''), [segmento, setSegmento] = useState('')
  const [operacion, setOperacion] = useState('venta')
  const [producto, setProducto] = useState('')
  const [estudio, setEstudio] = useState<any>(null)
  const [mercado, setMercado] = useState<any>({ index: [], estudios: [] })
  const [ocupado, setOcupado] = useState('')

  const cargar = useCallback(async () => {
    try {
      const [a, m] = await Promise.all([fetchAvaluos(), fetchMercado()])
      setLista(a.avaluos || []); setMercado(m)
    } catch (e: any) { toast.error(e.message) }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  async function calcular() {
    setOcupado('avaluo'); setAvaluo(null)
    try {
      const r = await emitirAvaluo({
        sujeto, config: cfg, comparables: comparables.filter((c) => c.metros && c.precio),
        costo: {
          ...costo, vrn_m2: Number(costo.vrn_m2) || 0, precio_m2_terreno: Number(costo.precio_m2_terreno) || 0,
          avance_obra_pct: costo.avance_obra_pct === '' ? 100 : Number(costo.avance_obra_pct),
          mantenimiento_pct: costo.mantenimiento_pct === '' ? undefined : Number(costo.mantenimiento_pct),
          alicuota_pct: costo.alicuota_pct === '' ? undefined : Number(costo.alicuota_pct),
          areas_comunales_valor: Number(costo.areas_comunales_valor) || 0,
        },
        normativa, lat: punto?.lat, lon: punto?.lon, descripcion_tecnica: inspeccion?.descripcion_tecnica || null,
        renta: { ...renta, renta_mensual: Number(renta.renta_mensual) || 0, tasa_capitalizacion_pct: Number(renta.tasa_capitalizacion_pct) || 0, gastos_mensuales: Number(renta.gastos_mensuales) || 0 },
        residual: { ventas_proyectadas: Number(residual.ventas_proyectadas) || 0, costo_construccion: Number(residual.costo_construccion) || 0 },
      })
      setAvaluo(r); cargar(); toast.success('Avalúo calculado')
    } catch (e: any) { toast.error(e.message) }
    setOcupado('')
  }

  async function abrir(id: string) {
    try {
      const r = await fetchAvaluo(id)
      setAvaluo({ avaluo: r.avaluo, resultados: r.avaluo?.resultados, total: r.avaluo?.resultados?.conciliacion, control: r.avaluo?.verificacion })
      if (r.avaluo?.datos?.normativa) { setNormativa(r.avaluo.datos.normativa); setCapacidad(r.avaluo.datos.capacidad || null); setPunto(r.avaluo.datos.punto || null) }
      setTab('Avalúos')
    } catch (e: any) { toast.error(e.message) }
  }

  // ── Estudio de mercado: PDF y Word con formato corporativo.
  async function exportarEstudioPDF(e: any) {
    const { jsPDF } = await import('jspdf')
    const doc = new jsPDF()
    const ancho = doc.internal.pageSize.getWidth()
    doc.setFillColor(17, 24, 39); doc.rect(0, 0, ancho, 26, 'F')
    doc.setTextColor(255, 255, 255); doc.setFontSize(14); doc.text('321 SOLUCIONES INMOBILIARIAS', 14, 12)
    doc.setFontSize(9); doc.text('Inteligencia de mercado · Quito, Ecuador', 14, 19)
    doc.setTextColor(17, 24, 39)
    doc.setFontSize(16); doc.text(doc.splitTextToSize(`Estudio de mercado · ${zona}`, 180), 14, 38)
    doc.setFontSize(9); doc.setTextColor(110, 110, 110)
    doc.text(`${new Date().toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' })}  ·  operación: ${operacion}${producto ? `  ·  producto: ${producto}` : ''}`, 14, 46)
    let y = 58
    doc.setTextColor(17, 24, 39); doc.setFontSize(10)
    for (const linea of String(e.informe || '').split('\n')) {
      const limpio = linea.replace(/[*`]/g, '')
      if (!limpio.trim()) { y += 3; continue }
      const titulo = limpio.startsWith('#')
      doc.setFont('helvetica', titulo ? 'bold' : 'normal')
      doc.setFontSize(titulo ? 12 : 10)
      for (const l of doc.splitTextToSize(limpio.replace(/^#+\s*/, ''), 180)) {
        if (y > 275) { doc.addPage(); y = 20 }
        doc.text(l, 14, y); y += titulo ? 7 : 5
      }
      if (titulo) y += 1
    }
    doc.save(`estudio-mercado-${zona.replace(/\s+/g, '-').toLowerCase()}.pdf`)
  }

  async function exportarEstudioWord(e: any) {
    const { Document, Packer, Paragraph, HeadingLevel, AlignmentType } = await import('docx')
    const hijos: any[] = [
      new Paragraph({ text: '321 SOLUCIONES INMOBILIARIAS', alignment: AlignmentType.CENTER }),
      new Paragraph({ text: `Estudio de mercado · ${zona}`, heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER }),
      new Paragraph({ text: `${new Date().toLocaleDateString('es-EC')} · operación: ${operacion}${producto ? ` · ${producto}` : ''}`, alignment: AlignmentType.CENTER }),
      new Paragraph({ text: '' }),
    ]
    for (const linea of String(e.informe || '').split('\n')) {
      const limpio = linea.replace(/[*`]/g, '').trim()
      if (!limpio) continue
      if (limpio.startsWith('##')) hijos.push(new Paragraph({ text: limpio.replace(/^#+\s*/, ''), heading: HeadingLevel.HEADING_2 }))
      else if (limpio.startsWith('#')) hijos.push(new Paragraph({ text: limpio.replace(/^#+\s*/, ''), heading: HeadingLevel.HEADING_1 }))
      else hijos.push(new Paragraph({ text: limpio, spacing: { after: 120 } }))
    }
    const blob = await Packer.toBlob(new Document({ sections: [{ children: hijos }] }))
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `estudio-mercado-${zona.replace(/\s+/g, '-').toLowerCase()}.docx`
    a.click()
  }

  async function exportarPDF() {
    const a = avaluo?.avaluo
    if (!a) return
    const { jsPDF } = await import('jspdf')
    const autoTable = (await import('jspdf-autotable')).default
    const doc = new jsPDF()
    const texto = (a.informe_md || '').replace(/[#*`]/g, '')
    doc.setFontSize(15); doc.text('Avalúo · 321 Soluciones Inmobiliarias', 14, 18)
    doc.setFontSize(10)
    doc.text(`${a.datos?.sujeto?.direccion || a.datos?.sujeto?.sector || ''}`, 14, 26)
    doc.text(`Valor comercial: ${usd(a.valor_sugerido)}   Rango: ${usd(a.valor_min)} – ${usd(a.valor_max)}   Confianza: ${a.confianza}/100`, 14, 33)
    const real = a.resultados?.realizacion
    if (real) doc.text(`Valor de realización (castigo ${real.castigo_pct} %): ${usd(real.valor)}`, 14, 39)
    autoTable(doc, {
      startY: real ? 45 : 40, head: [['Método', 'Valor', 'Peso']],
      body: (a.resultados?.conciliacion?.ponderacion || []).map((p: any) => [p.metodo, usd(p.valor), `${p.peso} %`]),
      styles: { fontSize: 9 },
    })
    const comps = a.resultados?.comparativo?.comparables || []
    if (comps.length) {
      autoTable(doc, {
        startY: (doc as any).lastAutoTable.finalY + 6,
        head: [['Comparable', 'm²', 'Precio', '$/m²', 'Factor', '$/m² homologado']],
        body: comps.map((c: any) => [c.ubicacion || c.fuente || '', c.metros, usd(c.precio), usd(c.precio_m2), c.factores?.total, usd(c.precio_m2_homologado)]),
        styles: { fontSize: 8 },
      })
    }
    const lineas = doc.splitTextToSize(texto, 180)
    let y = (doc as any).lastAutoTable.finalY + 8
    doc.setFontSize(9)
    for (const l of lineas) {
      if (y > 280) { doc.addPage(); y = 18 }
      doc.text(l, 14, y); y += 4.4
    }
    doc.save(`avaluo-${(a.datos?.sujeto?.direccion || 'inmueble').slice(0, 30).replace(/\s+/g, '-')}.pdf`)
  }

  async function exportarAvaluoWord() {
    const a = avaluo?.avaluo
    if (!a) return
    const { Document, Packer, Paragraph, HeadingLevel, AlignmentType } = await import('docx')
    const real = a.resultados?.realizacion
    const hijos: any[] = [
      new Paragraph({ text: '321 SOLUCIONES INMOBILIARIAS', alignment: AlignmentType.CENTER }),
      new Paragraph({ text: `Avalúo comercial · ${a.datos?.sujeto?.direccion || a.datos?.sujeto?.sector || 'Inmueble'}`, heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER }),
      new Paragraph({ text: `Valor comercial ${usd(a.valor_sugerido)} · rango ${usd(a.valor_min)} – ${usd(a.valor_max)} · confianza ${a.confianza}/100`, alignment: AlignmentType.CENTER }),
      ...(real ? [new Paragraph({ text: `Valor de realización (castigo ${real.castigo_pct} %): ${usd(real.valor)}`, alignment: AlignmentType.CENTER })] : []),
      new Paragraph({ text: '' }),
    ]
    for (const linea of String(a.informe_md || '').split('\n')) {
      const limpio = linea.replace(/[*`]/g, '').trim()
      if (!limpio) continue
      if (limpio.startsWith('###')) hijos.push(new Paragraph({ text: limpio.replace(/^#+\s*/, ''), heading: HeadingLevel.HEADING_3 }))
      else if (limpio.startsWith('##')) hijos.push(new Paragraph({ text: limpio.replace(/^#+\s*/, ''), heading: HeadingLevel.HEADING_2 }))
      else if (limpio.startsWith('#')) hijos.push(new Paragraph({ text: limpio.replace(/^#+\s*/, ''), heading: HeadingLevel.HEADING_1 }))
      else hijos.push(new Paragraph({ text: limpio, spacing: { after: 120 } }))
    }
    const blob = await Packer.toBlob(new Document({ sections: [{ children: hijos }] }))
    const el = document.createElement('a')
    el.href = URL.createObjectURL(blob)
    el.download = `avaluo-${(a.datos?.sujeto?.direccion || 'inmueble').slice(0, 30).replace(/\s+/g, '-')}.docx`
    el.click()
  }

  async function exportarExcel() {
    const a = avaluo?.avaluo
    if (!a) return
    const XLSX = await import('xlsx')
    const libro = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet([{
      Dirección: a.datos?.sujeto?.direccion, Sector: a.datos?.sujeto?.sector,
      'm² construcción': a.datos?.sujeto?.metros_construccion, 'm² terreno': a.datos?.sujeto?.metros_terreno,
      Edad: a.datos?.sujeto?.edad, Estado: ESTADOS[a.datos?.sujeto?.estado],
      'Valor mínimo': a.valor_min, 'Valor de mercado': a.valor_sugerido, 'Valor máximo': a.valor_max, Confianza: a.confianza,
    }]), 'Resumen')
    XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet((a.resultados?.conciliacion?.ponderacion || []).map((p: any) => ({ Método: p.metodo, Valor: p.valor, 'Peso %': p.peso }))), 'Conciliación')
    const comps = a.resultados?.comparativo?.comparables || []
    if (comps.length) {
      XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet(comps.map((c: any) => ({
        Fuente: c.fuente, Ubicación: c.ubicacion, 'm²': c.metros, Precio: c.precio, '$/m²': c.precio_m2,
        'F. negociación': c.factores?.negociacion, 'F. área': c.factores?.area, 'F. edad y estado': c.factores?.edad_estado,
        'F. ubicación': c.factores?.ubicacion, 'F. otros': c.factores?.otros, 'Factor total': c.factores?.total,
        '$/m² homologado': c.precio_m2_homologado, Enlace: c.url,
      }))), 'Comparables')
    }
    if (a.resultados?.costo?.aplicable) XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet([a.resultados.costo]), 'Costo')
    if (a.resultados?.renta?.aplicable) XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet([a.resultados.renta]), 'Renta')
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet((a.informe_md || '').split('\n').map((l: string) => [l])), 'Memoria')
    XLSX.writeFile(libro, `avaluo-${(a.datos?.sujeto?.direccion || 'inmueble').slice(0, 30).replace(/\s+/g, '-')}.xlsx`)
  }

  const num = (obj: any, set: any, k: string, label: string, paso = 'any', ayuda?: string) => (
    <label className="block"><span className="text-xs text-text-muted inline-flex items-center gap-1">{label}{ayuda && <Ayuda termino={ayuda} />}</span>
      <input type="number" step={paso} value={obj[k]} onChange={(e) => set({ ...obj, [k]: e.target.value })}
        className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none" /></label>
  )

  return (
    <div>
      <PageHeader eyebrow="Inteligencia de mercado" title="Estudio, avalúos e Index"
        subtitle="Cálculo con fórmulas configurables, memoria técnica y descarga en PDF o Excel." />

      <div className="flex gap-6 border-b border-border mb-5 overflow-x-auto">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`pb-2.5 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition ${tab === t ? 'border-accent text-text' : 'border-transparent text-text-muted hover:text-text'}`}>{t}</button>
        ))}
      </div>

      {tab === 'Avalúos' && (
        <div className="grid xl:grid-cols-[1.1fr_1fr] gap-6">
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-3">Inmueble a valorar</p>
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="block sm:col-span-2"><span className="text-xs text-text-muted">Dirección</span>
                  <input value={sujeto.direccion} onChange={(e) => setSujeto({ ...sujeto, direccion: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
                <label className="block"><span className="text-xs text-text-muted">Sector</span>
                  <input value={sujeto.sector} onChange={(e) => setSujeto({ ...sujeto, sector: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
                <label className="block"><span className="text-xs text-text-muted">Tipología</span>
                  <select value={sujeto.tipologia} onChange={(e) => setSujeto({ ...sujeto, tipologia: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm">
                    {['departamento', 'casa', 'terreno', 'local', 'oficina', 'galpón', 'módulo habitable'].map((t) => <option key={t}>{t}</option>)}
                  </select></label>
                {num(sujeto, setSujeto, 'metros_construccion', 'm² de construcción')}
                {num(sujeto, setSujeto, 'metros_terreno', 'm² de terreno')}
                {num(sujeto, setSujeto, 'edad', 'Edad (años)')}
                <label className="block"><span className="text-xs text-text-muted inline-flex items-center gap-1">Estado de conservación <Ayuda termino="estado_conservacion" /></span>
                  <select value={sujeto.estado} onChange={(e) => setSujeto({ ...sujeto, estado: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm">
                    {Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k}>{k} · {v}</option>)}
                  </select></label>
              </div>
            </div>

            <AsistenteAvaluo
              sujeto={sujeto} setSujeto={setSujeto} costo={costo} setCosto={setCosto}
              comparables={comparables} setComparables={setComparables}
              normativa={normativa} setNormativa={setNormativa}
              capacidad={capacidad} setCapacidad={setCapacidad}
              punto={punto} setPunto={setPunto}
              inspeccion={inspeccion} setInspeccion={setInspeccion} />

            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-1">Métodos y pesos</p>
              <p className="text-xs text-text-muted mb-3">Pon 0 en el peso para no usar un método. Los pesos se normalizan solos.</p>
              <div className="space-y-3">
                <details open className="rounded-lg border border-border p-3">
                  <summary className="text-sm font-medium cursor-pointer">Comparativo de mercado · peso {cfg.comparativo.peso} <Ayuda termino="comparativo" /></summary>
                  <div className="grid sm:grid-cols-4 gap-3 mt-3">
                    {num(cfg.comparativo, (v: any) => setCfg({ ...cfg, comparativo: v }), 'peso', 'Peso', 'any', 'peso')}
                    {num(cfg.comparativo, (v: any) => setCfg({ ...cfg, comparativo: v }), 'factor_negociacion', 'Factor negociación', '0.01', 'factor_negociacion')}
                    {num(cfg.comparativo, (v: any) => setCfg({ ...cfg, comparativo: v }), 'alpha_area', 'Elasticidad área', '0.01', 'alpha_area')}
                    {num(cfg.comparativo, (v: any) => setCfg({ ...cfg, comparativo: v }), 'tope_factor', 'Tope por factor', '0.05', 'tope_factor')}
                  </div>
                  <label className="flex items-center gap-2 text-xs mt-2">
                    <input type="checkbox" checked={cfg.comparativo.usar_mediana} onChange={(e) => setCfg({ ...cfg, comparativo: { ...cfg.comparativo, usar_mediana: e.target.checked } })} />
                    Usar mediana en vez de promedio
                  </label>
                </details>
                <details className="rounded-lg border border-border p-3">
                  <summary className="text-sm font-medium cursor-pointer">Costo o reposición · peso {cfg.costo.peso} <Ayuda termino="costo" /></summary>
                  <div className="grid sm:grid-cols-4 gap-3 mt-3">
                    {num(cfg.costo, (v: any) => setCfg({ ...cfg, costo: v }), 'peso', 'Peso', 'any', 'peso')}
                    <label className="block"><span className="text-xs text-text-muted inline-flex items-center gap-1">Depreciación <Ayuda termino="ross_heidecke" /></span>
                      <select value={cfg.costo.metodo_depreciacion} onChange={(e) => setCfg({ ...cfg, costo: { ...cfg.costo, metodo_depreciacion: e.target.value } })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm">
                        <option value="ross_heidecke">Ross-Heidecke</option><option value="ross">Ross</option><option value="lineal">Lineal</option>
                        <option value="edad_mantenimiento">Edad y mantenimiento (avalúo particular)</option>
                      </select></label>
                    {num(cfg.costo, (v: any) => setCfg({ ...cfg, costo: v }), 'vida_util', 'Vida útil (años)', 'any', 'vida_util')}
                    {num(cfg.costo, (v: any) => setCfg({ ...cfg, costo: v }), 'valor_residual_pct', 'Valor residual %', 'any', 'valor_residual_pct')}
                    {num(costo, setCosto, 'vrn_m2', 'Reposición a nuevo $/m²', 'any', 'vrn_m2')}
                    {num(costo, setCosto, 'precio_m2_terreno', 'Terreno $/m²')}
                    {num(costo.factores_terreno, (v: any) => setCosto({ ...costo, factores_terreno: v }), 'frente', 'Factor frente', '0.01', 'factor_frente')}
                    {num(costo.factores_terreno, (v: any) => setCosto({ ...costo, factores_terreno: v }), 'topografia', 'Factor topografía', '0.01', 'factor_topografia')}
                    {num(costo, setCosto, 'avance_obra_pct', 'Avance de obra %', 'any', 'avance_obra_pct')}
                    {num(costo, setCosto, 'mantenimiento_pct', 'Mantenimiento %', 'any', 'edad_mantenimiento')}
                    {num(costo, setCosto, 'alicuota_pct', 'Alícuota %', '0.01', 'alicuota_pct')}
                    {num(costo, setCosto, 'areas_comunales_valor', 'Áreas comunales $')}
                  </div>
                  <p className="text-[11px] text-text-muted mt-2">El avance y el mantenimiento solo se muestran por separado en el informe si eliges la depreciación «Edad y mantenimiento». La alícuota se aplica al terreno y a las áreas comunales.</p>
                </details>
                <details className="rounded-lg border border-border p-3">
                  <summary className="text-sm font-medium cursor-pointer">Renta o capitalización · peso {cfg.renta.peso} <Ayuda termino="renta" /></summary>
                  <div className="grid sm:grid-cols-4 gap-3 mt-3">
                    {num(cfg.renta, (v: any) => setCfg({ ...cfg, renta: v }), 'peso', 'Peso', 'any', 'peso')}
                    {num(renta, setRenta, 'renta_mensual', 'Renta mensual $')}
                    {num(renta, setRenta, 'tasa_capitalizacion_pct', 'Tasa cap. %', '0.1', 'tasa_capitalizacion_pct')}
                    {num(cfg.renta, (v: any) => setCfg({ ...cfg, renta: v }), 'vacancia_pct', 'Vacancia %', 'any', 'vacancia_pct')}
                  </div>
                </details>
                <details className="rounded-lg border border-border p-3">
                  <summary className="text-sm font-medium cursor-pointer">Residual (suelo con proyecto) · peso {cfg.residual.peso} <Ayuda termino="residual" /></summary>
                  <div className="grid sm:grid-cols-4 gap-3 mt-3">
                    {num(cfg.residual, (v: any) => setCfg({ ...cfg, residual: v }), 'peso', 'Peso', 'any', 'peso')}
                    {num(residual, setResidual, 'ventas_proyectadas', 'Ventas proyectadas $')}
                    {num(residual, setResidual, 'costo_construccion', 'Costo construcción $')}
                    {num(cfg.residual, (v: any) => setCfg({ ...cfg, residual: v }), 'utilidad_promotor_pct', 'Utilidad promotor %')}
                  </div>
                </details>
                <details className="rounded-lg border border-border p-3">
                  <summary className="text-sm font-medium cursor-pointer">Valor de realización · castigo {cfg.realizacion.castigo_pct} % <Ayuda termino="valor_realizacion" /></summary>
                  <div className="grid sm:grid-cols-4 gap-3 mt-3">
                    {num(cfg.realizacion, (v: any) => setCfg({ ...cfg, realizacion: v }), 'castigo_pct', 'Castigo de liquidez %', 'any', 'valor_realizacion')}
                  </div>
                  <p className="text-[11px] text-text-muted mt-2">Pon 0 para no incluirlo. Es el número que mira un banco al evaluar la garantía.</p>
                </details>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-border p-5">
              <div className="flex items-center justify-between mb-3">
                <div><p className="eyebrow inline-flex items-center gap-1">Comparables <Ayuda termino="homologacion" /></p><p className="text-xs text-text-muted mt-1">Factor 1,00 = igual que el inmueble. 1,10 = el comparable es mejor.</p></div>
                <button onClick={() => setComparables([...comparables, { ...compVacio }])} className="inline-flex items-center gap-1 text-xs text-accent"><Plus size={13} /> Agregar</button>
              </div>
              <div className="space-y-2 overflow-x-auto">
                {comparables.map((c, i) => (
                  <div key={i} className="grid grid-cols-8 gap-1.5 items-end min-w-[720px]">
                    {([['ubicacion', 'Sector'], ['metros', 'm²'], ['precio', 'Precio'], ['edad', 'Edad']] as const).map(([k, l]) => (
                      <label key={k} className="block"><span className="text-[11px] text-text-muted">{l}</span>
                        <input value={c[k]} onChange={(e) => setComparables(comparables.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))} className="mt-1 w-full rounded-lg border border-border px-2 py-1.5 text-sm" /></label>
                    ))}
                    <label className="block"><span className="text-[11px] text-text-muted">Estado</span>
                      <select value={c.estado} onChange={(e) => setComparables(comparables.map((x, j) => (j === i ? { ...x, estado: Number(e.target.value) } : x)))} className="mt-1 w-full rounded-lg border border-border px-1 py-1.5 text-sm">
                        {Object.keys(ESTADOS).map((k) => <option key={k} value={k}>{k}</option>)}
                      </select></label>
                    {([['factor_ubicacion', 'F. ubic.'], ['factor_otros', 'F. otros']] as const).map(([k, l]) => (
                      <label key={k} className="block"><span className="text-[11px] text-text-muted">{l}</span>
                        <input type="number" step="0.01" value={c[k]} onChange={(e) => setComparables(comparables.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))} className="mt-1 w-full rounded-lg border border-border px-2 py-1.5 text-sm" /></label>
                    ))}
                    <div className="flex items-center gap-1 pb-1">
                      <label className="flex items-center gap-1 text-[11px] text-text-muted"><input type="checkbox" checked={c.es_oferta} onChange={(e) => setComparables(comparables.map((x, j) => (j === i ? { ...x, es_oferta: e.target.checked } : x)))} /> oferta</label>
                      <button onClick={() => setComparables(comparables.filter((_, j) => j !== i))} className="text-text-muted hover:text-red-600"><Trash2 size={13} /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button onClick={calcular} disabled={!!ocupado} className="w-full rounded-lg bg-primary text-white py-2.5 text-sm font-medium disabled:opacity-50 inline-flex items-center justify-center gap-2">
              {ocupado === 'avaluo' ? <Loader2 size={15} className="animate-spin" /> : <FileText size={15} />} Calcular avalúo
            </button>
          </div>

          <div className="space-y-4">
            {avaluo?.avaluo && (
              <>
                <div className={`grid gap-3 ${avaluo.avaluo.resultados?.realizacion ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
                  <Kpi label="Mínimo" value={usd(avaluo.avaluo.valor_min)} />
                  <Kpi label="Valor comercial" value={usd(avaluo.avaluo.valor_sugerido)} tone="text-accent" />
                  <Kpi label="Máximo" value={usd(avaluo.avaluo.valor_max)} />
                  {avaluo.avaluo.resultados?.realizacion && (
                    <Kpi label={`Realización (−${avaluo.avaluo.resultados.realizacion.castigo_pct} %)`} value={usd(avaluo.avaluo.resultados.realizacion.valor)} />
                  )}
                </div>
                <div className="bg-white rounded-xl border border-border p-5">
                  <div className="flex flex-wrap gap-2 mb-4">
                    <button onClick={exportarPDF} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent"><Download size={13} /> PDF</button>
                    <button onClick={exportarAvaluoWord} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent"><Download size={13} /> Word</button>
                    <button onClick={exportarExcel} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent"><Download size={13} /> Excel</button>
                    {isAdmin && avaluo.avaluo.estado !== 'firmado' && (
                      <button onClick={async () => { await firmarAvaluo(avaluo.avaluo.id).catch((e) => toast.error(e.message)); abrir(avaluo.avaluo.id); cargar() }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent"><FileSignature size={13} /> Firmar</button>
                    )}
                    {avaluo.avaluo.estado === 'firmado' && <span className="text-xs text-emerald-700 self-center">Firmado por {agent?.nombre}</span>}
                  </div>
                  <p className="text-xs text-text-muted mb-3 inline-flex items-center gap-1">Confianza {avaluo.avaluo.confianza}/100 <Ayuda termino="confianza" /> · métodos: {(avaluo.avaluo.metodos || []).join(', ')}</p>
                  {(avaluo.control?.avisos || []).length > 0 && (
                    <div className="mb-4 rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                      <p className="font-medium mb-1">Control de calidad</p>
                      <ul className="list-disc pl-4 space-y-0.5">{avaluo.control.avisos.map((a: string, i: number) => <li key={i}>{a}</li>)}</ul>
                    </div>
                  )}
                  {avaluo.resultados?.comparativo?.aplicable && (
                    <div className="overflow-x-auto mb-4">
                      <table className="w-full text-xs">
                        <thead><tr className="text-left text-text-muted"><th className="pb-1">Comparable</th><th>m²</th><th>$/m²</th><th>Factor</th><th className="text-right">$/m² homolog.</th></tr></thead>
                        <tbody>
                          {avaluo.resultados.comparativo.comparables.map((c: any, i: number) => (
                            <tr key={i} className="border-t border-border"><td className="py-1.5">{c.ubicacion || c.fuente}</td><td>{c.metros}</td><td>{usd(c.precio_m2)}</td><td>{c.factores.total}</td><td className="text-right">{usd(c.precio_m2_homologado)}</td></tr>
                          ))}
                        </tbody>
                      </table>
                      <p className="text-[11px] text-text-muted mt-1 inline-flex items-center gap-1">Coeficiente de variación: {avaluo.resultados.comparativo.coef_variacion} % <Ayuda termino="coef_variacion" /></p>
                    </div>
                  )}
                  <div className="text-sm whitespace-pre-line">{avaluo.avaluo.informe_md}</div>
                </div>
              </>
            )}
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-3">Avalúos anteriores</p>
              {lista.filter((a) => a.tipo !== 'estudio_mercado').length === 0 && <p className="text-sm text-text-muted">Todavía ninguno.</p>}
              {lista.filter((a) => a.tipo !== 'estudio_mercado').map((a) => (
                <button key={a.id} onClick={() => abrir(a.id)} className="w-full text-left flex justify-between gap-3 py-2 border-b border-border last:border-0 hover:bg-surface/60">
                  <span className="text-sm truncate">{a.datos?.sujeto?.direccion || a.datos?.sujeto?.sector || 'Sin dirección'}</span>
                  <span className="text-xs text-text-muted shrink-0 tabular-nums">{usd(a.valor_sugerido)} · {a.estado}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'Estudio de mercado' && (
        <div className="grid lg:grid-cols-[1fr_1.2fr] gap-6">
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-3">Nueva investigación</p>
              <div className="space-y-3">
                <label className="block"><span className="text-xs text-text-muted">Zona o sector</span>
                  <input value={zona} onChange={(e) => setZona(e.target.value)} placeholder="Cumbayá, Conocoto, Puembo…" className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
                <label className="block"><span className="text-xs text-text-muted">Operación</span>
                  <select value={operacion} onChange={(e) => setOperacion(e.target.value)} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm">
                    <option value="venta">Venta</option>
                    <option value="renta">Arriendo mensual</option>
                    <option value="renta_corta">Alquiler corto (Airbnb)</option>
                    <option value="desarrollo">Desarrollo de proyecto</option>
                    <option value="todas">Todas</option>
                  </select></label>
                <label className="block"><span className="text-xs text-text-muted">Producto (opcional)</span>
                  <input value={producto} onChange={(e) => setProducto(e.target.value)} placeholder="departamento de 2 dormitorios, casa, terreno, módulo habitable…" className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
                <label className="block"><span className="text-xs text-text-muted">Perfil de cliente (opcional)</span>
                  <input value={segmento} onChange={(e) => setSegmento(e.target.value)} placeholder="familias jóvenes, inversionistas, migrantes que compran desde el exterior…" className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
                <button onClick={async () => {
                  setOcupado('estudio')
                  try { const r = await accionMercado({ accion: 'estudio', zona, segmento, operacion, producto }); setEstudio(r); cargar(); toast.success('Estudio listo') } catch (e: any) { toast.error(e.message) }
                  setOcupado('')
                }} disabled={!zona || !!ocupado} className="w-full rounded-lg bg-primary text-white py-2.5 text-sm font-medium disabled:opacity-50 inline-flex items-center justify-center gap-2">
                  {ocupado === 'estudio' ? <Loader2 size={15} className="animate-spin" /> : <BarChart3 size={15} />} Investigar la zona
                </button>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-3">Estudios anteriores</p>
              {(mercado.estudios || []).length === 0 && <p className="text-sm text-text-muted">Todavía ninguno.</p>}
              {(mercado.estudios || []).map((e: any) => (
                <button key={e.id} onClick={() => setEstudio({ informe: e.informe_md, estadistica: e.datos?.estadistica })} className="w-full text-left py-2 border-b border-border last:border-0 hover:bg-surface/60">
                  <span className="text-sm">{e.datos?.zona} {e.datos?.segmento ? `· ${e.datos.segmento}` : ''}</span>
                  <span className="block text-xs text-text-muted">{new Date(e.created_at).toLocaleDateString('es-EC')}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-border p-5">
            {!estudio && <p className="text-sm text-text-muted">Elige una zona y el analista arma el estudio con tus fichas, tus comparables, el Index y las noticias.</p>}
            {estudio && (
              <>
                <div className="flex flex-wrap gap-2 mb-4">
                  <button onClick={() => exportarEstudioPDF(estudio)} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent"><Download size={13} /> PDF</button>
                  <button onClick={() => exportarEstudioWord(estudio)} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent"><Download size={13} /> Word</button>
                  <button onClick={() => { navigator.clipboard.writeText(estudio.informe || ''); toast.success('Copiado') }} className="rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent">Copiar</button>
                  <a href={`https://wa.me/?text=${encodeURIComponent((estudio.informe || '').slice(0, 1200))}`} target="_blank" rel="noreferrer" className="rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent">WhatsApp</a>
                  <a href={`mailto:?subject=${encodeURIComponent('Estudio de mercado · ' + zona)}&body=${encodeURIComponent((estudio.informe || '').slice(0, 1800))}`} className="rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent">Correo</a>
                </div>
                {estudio.estadistica && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                    <Kpi label="Fichas en la zona" value={estudio.estadistica.fichas_crm} />
                    <Kpi label="$/m² mediano" value={estudio.estadistica.precio_m2_mediano_crm ? usd(estudio.estadistica.precio_m2_mediano_crm) : '—'} />
                    <Kpi label="Leads de la zona" value={estudio.estadistica.demanda_leads} hint={`${estudio.estadistica.leads_calientes} calientes`} />
                    <Kpi label="Presupuesto mediano" value={estudio.estadistica.presupuesto_mediano_leads ? usd(estudio.estadistica.presupuesto_mediano_leads) : '—'} />
                  </div>
                )}
                <div className="text-sm whitespace-pre-line">{estudio.informe}</div>
              </>
            )}
          </div>
        </div>
      )}

      {tab === 'Index 321' && <IndexPanel />}

    </div>
  )
}
