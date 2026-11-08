'use client'

// Avalúos: pantalla propia dentro de Mercado.
// El cálculo se hace en el servidor con fórmulas; aquí se configura, se lee y se exporta.
import { useCallback, useEffect, useState } from 'react'
import { Download, FileSignature, FileText, Loader2, Plus, Trash2 } from 'lucide-react'
import { emitirAvaluo, fetchAvaluo, fetchAvaluos, fetchTasaBCE, firmarAvaluo } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'
import { Kpi } from '@/components/ui'
import { Lecturas } from '@/components/Lecturas'
import { lecturaAvaluo } from '@/lib/lecturas-mercado'
import Ayuda from '@/components/Ayuda'
import AsistenteAvaluo from '@/components/mercado/AsistenteAvaluo'
import { EMPRESA } from '@/lib/empresa'
import { ESCALA_CASTIGO_PRACTICA, FUENTE_CASTIGO_INICIAL, calcularCastigo } from '@/lib/avaluo'
import { ENTIDADES_PERITO, PROPOSITOS, requierePerito } from '@/lib/avaluo-legal'

const ESTADOS: Record<string, string> = { '1': 'Nuevo o como nuevo', '1.5': 'Muy bueno', '2': 'Bueno', '2.5': 'Intermedio', '3': 'Regular (reparaciones simples)', '3.5': 'Deficiente', '4': 'Malo (reparaciones importantes)', '4.5': 'Muy malo', '5': 'Sin valor (demolición)' }
const usd = (n: number) => '$' + Number(n || 0).toLocaleString('es-EC', { maximumFractionDigits: 0 })
const compVacio = { fuente: 'Portal', url: '', fecha_observacion: '', factor_negociacion: '', ubicacion: '', metros: '', precio: '', edad: '', estado: '', superficie_tipo: '', es_oferta: true, factor_ubicacion: 1, factor_otros: 1 }   // estado vacío = sin dato (antes se fijaba en «bueno» sin decirlo)

export default function AvaluoPanel() {
  const { isAdmin, agent } = useAuth()

  const [sujeto, setSujeto] = useState<any>({ direccion: '', sector: '', tipologia: 'departamento', metros_construccion: '', metros_terreno: '', edad: '', estado: 3 })
  // Datos de identificación del informe: quién lo pide, de quién es el bien y para qué sirve.
  // Van en la primera página y no los escribe la IA.
  const [informe, setInforme] = useState<any>({ solicitante: '', propietario: '', documento: '', proposito: 'Referencia comercial para venta', fecha_inspeccion: '', codigo_catastral: '', gravamenes: '', modo_firma: 'corredor', fotos_reales: false, firmante_nombre: '', firmante_entidad: 'SB', firmante_registro: '', firmante_vigencia: '' })
  const [cfg, setCfg] = useState<any>({
    comparativo: { peso: 55, alpha_area: 0.1, factor_negociacion: 0.95, usar_mediana: false, tope_factor: 0.25 },
    costo: { peso: 30, metodo_depreciacion: 'ross_heidecke', vida_util: 60, valor_residual_pct: 20 },
    renta: { peso: 15, vacancia_pct: 8, gastos_pct: 12 },
    residual: { peso: 0, utilidad_promotor_pct: 18, gastos_indirectos_pct: 12 },
    realizacion: { castigo_pct: 5, fuente: FUENTE_CASTIGO_INICIAL },
  })
  const [costo, setCosto] = useState<any>({ vrn_m2: '', precio_m2_terreno: '', factores_terreno: { frente: 1, topografia: 1, forma: 1 }, avance_obra_pct: 100, mantenimiento_pct: '', alicuota_pct: '', areas_comunales_valor: '', instalaciones_especiales: [], obras_exteriores: [] })
  // Lo que trae el asistente: normativa del Municipio, capacidad edificatoria y ficha de inspección.
  const [normativa, setNormativa] = useState<any>(null)
  const [capacidad, setCapacidad] = useState<any>(null)
  const [punto, setPunto] = useState<{ lat: number; lon: number } | null>(null)
  const [inspeccion, setInspeccion] = useState<any>(null)
  const [usarCalc, setUsarCalc] = useState(false)   // castigo calculado con sus tres insumos y fuentes
  const [calc, setCalc] = useState({ meses: '', tasa: '', costos: '', fMeses: '', fTasa: '', fCostos: '' })
  const [datosIA, setDatosIA] = useState<string[]>([])   // datos que sugirió una IA y la persona aplicó
  const [renta, setRenta] = useState<any>({ renta_mensual: '', tasa_capitalizacion_pct: 7, gastos_mensuales: '' })
  const [residual, setResidual] = useState<any>({ ventas_proyectadas: '', costo_construccion: '' })
  const [comparables, setComparables] = useState<any[]>([{ ...compVacio }, { ...compVacio }, { ...compVacio }])
  const [avaluo, setAvaluo] = useState<any>(null)
  const [lista, setLista] = useState<any[]>([])
  const [ocupado, setOcupado] = useState('')

  const cargar = useCallback(async () => {
    try { const a = await fetchAvaluos(); setLista(a.avaluos || []) } catch (e: any) { toast.error(e.message) }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  async function calcular() {
    setOcupado('avaluo'); setAvaluo(null)
    try {
      const r = await emitirAvaluo({
        sujeto, informe, comparables: comparables.filter((c) => c.metros && c.precio),
        config: usarCalc
          ? { ...cfg, realizacion: { castigo_pct: cfg.realizacion.castigo_pct, calculo: { meses_acortados: calc.meses, tasa_anual_pct: calc.tasa, costos_venta_pct: calc.costos, fuente_meses: calc.fMeses, fuente_tasa: calc.fTasa, fuente_costos: calc.fCostos } } }
          : cfg,
        modo_firma: informe.modo_firma, datos_ia: datosIA,
        firmante: informe.modo_firma === 'perito' ? { nombre: informe.firmante_nombre, entidad: informe.firmante_entidad, registro: informe.firmante_registro, vigencia: informe.firmante_vigencia } : null,
        costo: {
          ...costo, vrn_m2: Number(costo.vrn_m2) || 0, precio_m2_terreno: Number(costo.precio_m2_terreno) || 0,
          avance_obra_pct: costo.avance_obra_pct === '' ? 100 : Number(costo.avance_obra_pct),
          mantenimiento_pct: costo.mantenimiento_pct === '' ? undefined : Number(costo.mantenimiento_pct),
          alicuota_pct: costo.alicuota_pct === '' ? undefined : Number(costo.alicuota_pct),
          areas_comunales_valor: Number(costo.areas_comunales_valor) || 0,
        },
        normativa, lat: punto?.lat, lon: punto?.lon, descripcion_tecnica: inspeccion?.descripcion_tecnica || null,
        renta: { ...renta, renta_mensual: Number(renta.renta_mensual) || 0, tasa_capitalizacion_pct: Number(renta.tasa_capitalizacion_pct) || 0, gastos_mensuales: renta.gastos_mensuales === '' || renta.gastos_mensuales == null ? undefined : Number(renta.gastos_mensuales) },
        residual: { ventas_proyectadas: Number(residual.ventas_proyectadas) || 0, costo_construccion: Number(residual.costo_construccion) || 0 },
      })
      setAvaluo(r); cargar(); toast.success('Avalúo calculado')
    } catch (e: any) { toast.error(e.message) }
    setOcupado('')
  }

  async function anular() {
    const motivo = window.prompt('Motivo de la anulación (mínimo 10 caracteres). Queda registrado en el rastro del informe.')
    if (!motivo) return
    try { await firmarAvaluo(avaluo.avaluo.id, true, motivo); toast.success('Informe anulado'); abrir(avaluo.avaluo.id); cargar() } catch (e: any) { toast.error(e.message) }
  }

  async function traerTasaBCE() {
    try { const t = await fetchTasaBCE(); setCalc((c) => ({ ...c, tasa: String(t.tasa_pct), fTasa: t.fuente })); toast.success(`Tasa del Banco Central: ${t.tasa_pct} % (${t.periodo})`) } catch (e: any) { toast.error(e.message) }
  }

  async function abrir(id: string) {
    try {
      const r = await fetchAvaluo(id)
      setAvaluo({ avaluo: r.avaluo, integridad: r.integridad, resultados: r.avaluo?.resultados, total: r.avaluo?.resultados?.conciliacion, control: r.avaluo?.verificacion })
      if (r.avaluo?.datos?.normativa) { setNormativa(r.avaluo.datos.normativa); setCapacidad(r.avaluo.datos.capacidad || null); setPunto(r.avaluo.datos.punto || null) }
    } catch (e: any) { toast.error(e.message) }
  }

  // D1/C5: mismo arreglo que el Estudio ACM. Con Helvetica el guion del rango «$X – $Y» se perdía y los
  // dos números quedaban pegados en el informe que Byron firma. Ahora: fuente Unicode, el informe con su
  // markdown (tablas incluidas) y cabecera y pie numerados en todas las páginas (`lib/pdf-321.ts`).
  async function exportarPDF() {
    const a = avaluo?.avaluo
    if (!a) return
    const { jsPDF } = await import('jspdf')
    const autoTable = (await import('jspdf-autotable')).default as any
    const { prepararFuente, normalizar, pintarMarkdown, cabeceraYPie, FUENTE } = await import('@/lib/pdf-321')
    const doc = new jsPDF()
    const f = await prepararFuente(doc)
    const n = (t: string) => normalizar(t, f === FUENTE)
    const tabla = { font: f, fontSize: 9 }
    const cabeza = { font: f, fontStyle: 'bold', fillColor: [241, 245, 249], textColor: [17, 24, 39] }
    doc.setFont(f, 'bold'); doc.setFontSize(15); doc.text(n(`${a.datos?.modo_firma === 'perito' ? 'Avalúo' : 'Opinión de valor referencial'} · ${EMPRESA.nombre}`), 14, 26)
    doc.setFont(f, 'normal'); doc.setFontSize(10)
    doc.text(n(`${a.datos?.sujeto?.direccion || a.datos?.sujeto?.sector || ''}`), 14, 34)
    doc.text(n(`Valor comercial: ${usd(a.valor_sugerido)}   Rango: ${usd(a.valor_min)} – ${usd(a.valor_max)}   Confianza: ${a.confianza}/100`), 14, 41)
    const real = a.resultados?.realizacion
    if (real) doc.text(n(`Valor de realización (castigo ${real.castigo_pct} %): ${usd(real.valor)}`), 14, 47)
    autoTable(doc, {
      startY: real ? 53 : 48, head: [['Método', 'Valor', 'Peso']], margin: { top: 22, bottom: 20 },
      body: (a.resultados?.conciliacion?.ponderacion || []).map((p: any) => [n(String(p.metodo)), usd(p.valor), `${p.peso} %`]),
      styles: tabla, headStyles: cabeza,
    })
    const comps = a.resultados?.comparativo?.comparables || []
    if (comps.length) {
      autoTable(doc, {
        startY: (doc as any).lastAutoTable.finalY + 6, margin: { top: 22, bottom: 20 },
        head: [['Comparable', 'm²', 'Precio', '$/m²', 'Factor', '$/m² homologado']],
        body: comps.map((c: any) => [n(c.ubicacion || c.fuente || ''), c.metros, usd(c.precio), usd(c.precio_m2), c.factores?.total, usd(c.precio_m2_homologado)]),
        styles: { ...tabla, fontSize: 8 }, headStyles: cabeza,
      })
    }
    pintarMarkdown(doc, a.informe_md || '', (doc as any).lastAutoTable.finalY + 8, f, autoTable)
    cabeceraYPie(doc, f, { titulo: n(`${a.datos?.modo_firma === 'perito' ? 'Avalúo' : 'Opinión de valor referencial'} · ${a.datos?.sujeto?.direccion || a.datos?.sujeto?.sector || 'inmueble'}`).slice(0, 70) })
    doc.save(`avaluo-${(a.datos?.sujeto?.direccion || 'inmueble').slice(0, 30).replace(/\s+/g, '-')}.pdf`)
  }

  async function exportarWord() {
    const a = avaluo?.avaluo
    if (!a) return
    const { Document, Packer, Paragraph, HeadingLevel, AlignmentType } = await import('docx')
    const real = a.resultados?.realizacion
    const hijos: any[] = [
      new Paragraph({ text: '321 SOLUCIONES INMOBILIARIAS', alignment: AlignmentType.CENTER }),
      new Paragraph({ text: `${a.datos?.modo_firma === 'perito' ? 'Avalúo comercial' : 'Opinión de Valor Referencial de Mercado (OVR)'} · ${a.datos?.sujeto?.direccion || a.datos?.sujeto?.sector || 'Inmueble'}`, heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER }),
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
      'Valor mínimo': a.valor_min, 'Valor comercial': a.valor_sugerido, 'Valor máximo': a.valor_max,
      'Valor de realización': a.resultados?.realizacion?.valor || '', Confianza: a.confianza,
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
    if (a.datos?.normativa) XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet([{ ...a.datos.normativa.zonificacion, ...(a.datos.normativa.valoracion_municipal || {}) }]), 'Normativa')
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet((a.informe_md || '').split('\n').map((l: string) => [l])), 'Memoria')
    XLSX.writeFile(libro, `avaluo-${(a.datos?.sujeto?.direccion || 'inmueble').slice(0, 30).replace(/\s+/g, '-')}.xlsx`)
  }

  const texto = (k: string, label: string, pista?: string) => (
    <label className="block"><span className="text-xs text-text-muted">{label}</span>
      <input value={informe[k]} onChange={(e) => setInforme({ ...informe, [k]: e.target.value })} placeholder={pista}
        className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none" /></label>
  )

  const num = (obj: any, set: any, k: string, label: string, paso = 'any', ayuda?: string) => (
    <label className="block"><span className="text-xs text-text-muted inline-flex items-center gap-1">{label}{ayuda && <Ayuda termino={ayuda} />}</span>
      <input type="number" step={paso} value={obj[k]} onChange={(e) => set({ ...obj, [k]: e.target.value })}
        className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none" /></label>
  )

  return (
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
                {['departamento', 'casa', 'edificio', 'terreno', 'local', 'oficina', 'bodega', 'galpón', 'módulo habitable'].map((t) => <option key={t}>{t}</option>)}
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

        <div className="bg-white rounded-xl border border-border p-5">
          <p className="eyebrow mb-1">Datos del informe</p>
          <p className="text-xs text-text-muted mb-3">
            Van en la primera página del informe, en PDF, Word y Excel. Ninguno lo escribe la IA.
            Si dejas uno en blanco, esa fila simplemente no sale.
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
            {texto('solicitante', 'Solicitante', 'Quién pide el avalúo')}
            {texto('propietario', 'Propietario', 'A nombre de quién está el inmueble')}
            {texto('documento', 'Cédula o RUC', 'Del propietario')}
            <label className="block"><span className="text-xs text-text-muted">Propósito del avalúo</span>
              <select value={informe.proposito} onChange={(e) => setInforme({ ...informe, proposito: e.target.value })}
                className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm">
                {PROPOSITOS.filter((p) => p.texto !== 'Aporte a compañía').map((p) => <option key={p.texto} value={p.texto}>{p.texto}{p.requiere_perito ? ' (requiere perito)' : ''}</option>)}
              </select></label>
            {texto('codigo_catastral', 'Código o clave catastral', 'Si usaste el asistente municipal se llena solo')}
            <label className="inline-flex items-center gap-2 sm:col-span-2 text-xs"><input type="checkbox" checked={!!informe.fotos_reales} onChange={(e) => setInforme({ ...informe, fotos_reales: e.target.checked })} />
              Confirmo que el expediente incluye fotos reales del inmueble (nunca imágenes inventadas) <b>(obligatorio)</b></label>
            <label className="block sm:col-span-2"><span className="text-xs text-text-muted">Declaración del propietario sobre gravámenes, hipotecas o litigios <b>(obligatoria)</b></span>
              <input value={informe.gravamenes} onChange={(e) => setInforme({ ...informe, gravamenes: e.target.value })} placeholder="Si no tiene, escribe «Ninguno»"
                className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none" /></label>
            <label className="block"><span className="text-xs text-text-muted">Fecha de inspección</span>
              <input type="date" value={informe.fecha_inspeccion} onChange={(e) => setInforme({ ...informe, fecha_inspeccion: e.target.value })}
                className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
          </div>
          <div className="mt-4 rounded-lg border border-border p-3">
            <p className="text-xs font-semibold mb-2">¿Quién firma este informe?</p>
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="inline-flex items-center gap-1.5"><input type="radio" name="modo_firma" checked={informe.modo_firma === 'corredor'} onChange={() => setInforme({ ...informe, modo_firma: 'corredor' })} /> Corredor de bienes raíces <span className="text-[11px] text-text-muted">→ Opinión de Valor Referencial (OVR)</span></label>
              <label className="inline-flex items-center gap-1.5"><input type="radio" name="modo_firma" checked={informe.modo_firma === 'perito'} onChange={() => setInforme({ ...informe, modo_firma: 'perito' })} /> Perito calificado <span className="text-[11px] text-text-muted">→ Avalúo</span></label>
            </div>
            {informe.modo_firma === 'perito' && (
              <div className="grid sm:grid-cols-2 gap-3 mt-3">
                {texto('firmante_nombre', 'Nombre del perito')}
                <label className="block"><span className="text-xs text-text-muted">Entidad que lo calificó</span>
                  <select value={informe.firmante_entidad} onChange={(e) => setInforme({ ...informe, firmante_entidad: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm">
                    {ENTIDADES_PERITO.map((x) => <option key={x} value={x}>{x === 'SB' ? 'Superintendencia de Bancos' : x === 'SCVS' ? 'Superintendencia de Compañías' : 'Consejo de la Judicatura'}</option>)}
                  </select></label>
                {texto('firmante_registro', 'Número de registro')}
                <label className="block"><span className="text-xs text-text-muted">Calificación vigente hasta</span>
                  <input type="date" value={informe.firmante_vigencia} onChange={(e) => setInforme({ ...informe, firmante_vigencia: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
                <p className="sm:col-span-2 text-[11px] text-text-muted">Estos datos los declara quien firma: el sistema no verifica el registro.</p>
              </div>
            )}
            {informe.modo_firma === 'corredor' && (() => {
              const m = requierePerito({ proposito: informe.proposito, tipologia: sujeto.tipologia, usa_comparativo: cfg.comparativo.peso > 0, comparables_validos: comparables.filter((c) => Number(c.metros) > 0 && Number(c.precio) > 0).length, gravamenes: informe.gravamenes })
              return m.length
                ? <p className="mt-3 text-xs text-red-700">Como corredor no puedes emitir este informe: {m.join('; ')}. Se requiere un perito calificado. Cambia a «Perito calificado» si quien firma lo es, o deriva el caso.</p>
                : <p className="mt-3 text-[11px] text-text-muted">El informe se emite como <b>Opinión de Valor Referencial</b>, con aviso legal y vigencia de 90 días. Nunca se llama avalúo.</p>
            })()}
          </div>
        </div>

        <AsistenteAvaluo
          sujeto={sujeto} setSujeto={setSujeto} costo={costo} setCosto={setCosto}
          comparables={comparables} setComparables={setComparables}
          normativa={normativa} setNormativa={setNormativa}
          capacidad={capacidad} setCapacidad={setCapacidad}
          punto={punto} setPunto={setPunto}
          inspeccion={inspeccion} setInspeccion={setInspeccion} datosIA={datosIA} setDatosIA={setDatosIA} />

        <div className="bg-white rounded-xl border border-border p-5">
          <p className="eyebrow mb-1">Métodos y pesos</p>
          <details className="mb-3 rounded-lg border border-border bg-surface-alt p-3">
            <summary className="text-xs font-medium cursor-pointer">¿Qué pongo aquí? — léelo una vez y no vuelves a dudar</summary>
            <div className="text-xs text-text-muted mt-2 space-y-2">
              <p>
                Un avalúo serio no sale de una sola cuenta: se calcula el valor por <b>cuatro caminos distintos</b>
                y después se concilian. El <b>peso</b> es cuánto confiás en cada camino para <i>este</i> inmueble.
                Los pesos <b>se normalizan solos</b>: si pones 55, 30 y 15, eso ya suma 100; si pones 5, 3 y 2,
                el sistema entiende lo mismo. <b>Peso 0 = ese método no se usa</b> y no aparece en el informe.
              </p>
              <table className="w-full">
                <tbody className="align-top">
                  <tr><td className="pr-3 py-1 font-medium text-text whitespace-nowrap">Comparativo</td>
                    <td className="py-1">Qué se está pidiendo por inmuebles parecidos, ajustado por área, edad, estado y ubicación.
                      <b> Es el que manda cuando hay comparables de verdad.</b> Sin al menos 3, bájale el peso.</td></tr>
                  <tr><td className="pr-3 py-1 font-medium text-text">Costo</td>
                    <td className="py-1">Cuánto costaría hacerlo hoy de nuevo, menos lo que se gastó por los años y el estado, más el terreno.
                      <b> Manda en lo que casi no se transa:</b> galpones, obra en proceso, inmuebles atípicos.</td></tr>
                  <tr><td className="pr-3 py-1 font-medium text-text">Renta</td>
                    <td className="py-1">Cuánto vale por la plata que produce arrendado. <b>Solo tiene sentido si el bien renta</b>
                      (local, oficina, departamento en alquiler). Si no renta, déjalo en 0.</td></tr>
                  <tr><td className="pr-3 py-1 font-medium text-text">Residual</td>
                    <td className="py-1">Cuánto puede pagar un promotor por el <b>terreno</b>: valor de lo que se vendería menos el costo de
                      construirlo y su utilidad. <b>Es para suelo con proyecto</b>; en un departamento va en 0.</td></tr>
                </tbody>
              </table>
              <p>
                <b>Si no sabes qué poner, no toques nada:</b> los valores que trae la pantalla (55 comparativo,
                30 costo, 15 renta, 0 residual) son el reparto normal de un inmueble urbano con comparables.
                Cambiar un peso <b>no cambia ningún cálculo interno</b>, solo cuánto pesa ese resultado en el valor final,
                y el informe imprime la conciliación con los pesos que usaste.
              </p>
              <p>
                <b>Valor de realización:</b> lo que se obtendría vendiéndolo rápido, con un castigo por liquidez.
                El porcentaje necesita su fuente (se imprime en el informe). Ponlo en 0 si no lo quieres.
              </p>
            </div>
          </details>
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
                {num(cfg.realizacion, (v: any) => setCfg({ ...cfg, realizacion: v }), 'castigo_pct', 'Castigo de venta rápida %', 'any', 'valor_realizacion')}
              </div>
              <label className="block mt-2"><span className="text-xs text-text-muted">Fuente del porcentaje (obligatoria)</span>
                <textarea value={cfg.realizacion.fuente || ''} onChange={(e) => setCfg({ ...cfg, realizacion: { ...cfg.realizacion, fuente: e.target.value } })} rows={3}
                  className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-xs focus:border-accent focus:outline-none" /></label>
              <div className="mt-2 flex flex-wrap gap-2">
                {ESCALA_CASTIGO_PRACTICA.map((e) => (
                  <button key={e.clave} type="button" title={e.fuente} onClick={() => { setUsarCalc(false); setCfg({ ...cfg, realizacion: { castigo_pct: e.pct, fuente: e.fuente } }) }}
                    className="rounded-lg border border-border px-2.5 py-1 text-[11px] hover:border-accent">Usar {e.pct} % · {e.etiqueta.split(':')[0]}</button>
                ))}
              </div>
              <p className="text-[11px] text-text-muted mt-2">Pon 0 para no incluirlo. 5 % y 15 % son las dos prácticas verificadas en avalúos públicos de Ecuador (pasa el cursor para ver la fuente). Si escribes otro porcentaje, escribe también su fuente.</p>
              <div className="mt-3 rounded-lg border border-border p-3">
                <label className="inline-flex items-center gap-2 text-xs font-medium"><input type="checkbox" checked={usarCalc} onChange={(e) => setUsarCalc(e.target.checked)} /> Calcular el castigo en vez de usar un porcentaje fijo</label>
                {usarCalc && (() => {
                  let vista = ''
                  try { vista = `${String(calcularCastigo({ meses_acortados: Number(calc.meses), tasa_anual_pct: Number(calc.tasa), costos_venta_pct: Number(calc.costos) })).replace('.', ',')} %` } catch (e: any) { vista = e.message }
                  const campo = (k: keyof typeof calc, label: string, ph = '') => (
                    <label className="block"><span className="text-[11px] text-text-muted">{label}</span>
                      <input value={calc[k]} placeholder={ph} onChange={(e) => setCalc({ ...calc, [k]: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-2 py-1.5 text-sm" /></label>
                  )
                  return (
                    <div className="mt-3 space-y-3">
                      <p className="text-[11px] text-text-muted">Castigo = 1 − (1 − costos de venta) ÷ (1 + tasa)^(meses ÷ 12). Cada dato lleva su fuente; el informe las imprime.</p>
                      <div className="grid sm:grid-cols-3 gap-3">
                        {campo('meses', 'Meses que se acorta la venta')}{campo('tasa', 'Tasa anual del dinero (%)')}{campo('costos', 'Costos de venta (%)')}
                        {campo('fMeses', 'Fuente de los meses', 'Ej.: ventas cerradas de 321 2025-2026')}{campo('fTasa', 'Fuente de la tasa')}{campo('fCostos', 'Fuente de los costos', 'Ej.: comisión pactada + alcabala')}
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <button type="button" onClick={traerTasaBCE} className="rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent">Traer la tasa del Banco Central</button>
                        <span className="text-xs">Resultado: <b>{vista}</b></span>
                      </div>
                    </div>
                  )
                })()}
              </div>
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
              <div key={i} className="grid grid-cols-9 gap-1.5 items-end min-w-[800px]">
                {([['ubicacion', 'Sector'], ['metros', 'm²'], ['precio', 'Precio'], ['edad', 'Edad']] as const).map(([k, l]) => (
                  <label key={k} className="block"><span className="text-[11px] text-text-muted">{l}</span>
                    <input value={c[k]} onChange={(e) => setComparables(comparables.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))} className="mt-1 w-full rounded-lg border border-border px-2 py-1.5 text-sm" /></label>
                ))}
                <label className="block"><span className="text-[11px] text-text-muted">Estado</span>
                  <select value={c.estado ?? ''} onChange={(e) => setComparables(comparables.map((x, j) => (j === i ? { ...x, estado: e.target.value === '' ? '' : Number(e.target.value) } : x)))} className="mt-1 w-full rounded-lg border border-border px-1 py-1.5 text-sm">
                    <option value="">—</option>
                    {Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k} title={v}>{k}</option>)}
                  </select></label>
                <label className="block"><span className="text-[11px] text-text-muted">Mide</span>
                  <select value={c.superficie_tipo ?? ''} onChange={(e) => setComparables(comparables.map((x, j) => (j === i ? { ...x, superficie_tipo: e.target.value } : x)))} className="mt-1 w-full rounded-lg border border-border px-1 py-1.5 text-sm">
                    <option value="">—</option><option value="construccion">Construcción</option><option value="terreno">Terreno</option>
                  </select></label>
                {([['factor_ubicacion', 'F. ubic.'], ['factor_otros', 'F. otros']] as const).map(([k, l]) => (
                  <label key={k} className="block" title="1,10 = el comparable es 10 % mejor que tu inmueble (su precio baja); 0,90 = es peor (su precio sube)"><span className="text-[11px] text-text-muted">{l}</span>
                    <input type="number" step="0.01" value={c[k]} onChange={(e) => setComparables(comparables.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))} className="mt-1 w-full rounded-lg border border-border px-2 py-1.5 text-sm" /></label>
                ))}
                <div className="flex items-center gap-1 pb-1">
                  <label className="flex items-center gap-1 text-[11px] text-text-muted"><input type="checkbox" checked={c.es_oferta} onChange={(e) => setComparables(comparables.map((x, j) => (j === i ? { ...x, es_oferta: e.target.checked } : x)))} /> oferta</label>
                  <button onClick={() => setComparables(comparables.filter((_, j) => j !== i))} className="text-text-muted hover:text-red-600"><Trash2 size={13} /></button>
                </div>
                <div className="col-span-9 grid grid-cols-4 gap-1.5">
                  {([['url', 'Enlace del aviso', 'https://…'], ['fuente', 'Fuente (si no hay enlace)', 'Quién lo publicó y cómo contactarlo'], ['fecha_observacion', 'Fecha en que lo viste', ''], ['factor_negociacion', 'Negociación (0,5 a 1)', 'Vacío = el general']] as const).map(([k, l, ph]) => (
                    <label key={k} className="block"><span className="text-[11px] text-text-muted">{l}</span>
                      <input type={k === 'fecha_observacion' ? 'date' : 'text'} placeholder={ph} value={c[k] ?? ''} onChange={(e) => setComparables(comparables.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))} className="mt-1 w-full rounded-lg border border-border px-2 py-1.5 text-sm" /></label>
                  ))}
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
            {/* R1: los KPI dan el valor; esto dice qué tan sólido es lo que se va a firmar. */}
            <Lecturas items={lecturaAvaluo(avaluo)} titulo="¿Qué tan sólido es este informe?" />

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
                <button onClick={exportarWord} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent"><Download size={13} /> Word</button>
                <button onClick={exportarExcel} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent"><Download size={13} /> Excel</button>
                {isAdmin && avaluo.avaluo.estado !== 'firmado' && (
                  <button onClick={async () => { await firmarAvaluo(avaluo.avaluo.id).catch((e) => toast.error(e.message)); abrir(avaluo.avaluo.id); cargar() }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent"><FileSignature size={13} /> Firmar</button>
                )}
                {isAdmin && avaluo.avaluo.estado !== 'anulado' && (
                  <button onClick={anular} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs text-red-700 hover:border-red-400">Anular</button>
                )}
                {avaluo.avaluo.estado === 'firmado' && <span className="text-xs text-emerald-700 self-center">Firmado por {avaluo.avaluo.datos?.firma?.nombre || '—'}</span>}
                {avaluo.avaluo.estado === 'anulado' && <span className="text-xs text-red-700 self-center">Anulado</span>}
              </div>
              {avaluo.integridad?.hash_coincide === false && <p className="mb-3 rounded-lg bg-red-50 border border-red-200 p-2 text-xs text-red-800">El contenido de este informe cambió después de la firma: la huella ya no coincide. No lo uses.</p>}
              {(avaluo.avaluo.datos?.historial || []).length > 0 && (
                <div className="mb-3 text-[11px] text-text-muted">
                  <p className="font-medium">Rastro del informe</p>
                  <ul className="list-disc pl-4">{avaluo.avaluo.datos.historial.map((h: any, i: number) => <li key={i}>{h.accion} · {h.nombre || '—'} · {new Date(h.at).toLocaleString('es-EC')}{h.motivo ? ` · «${h.motivo}»` : ''}{h.hash ? ` · huella ${String(h.hash).slice(0, 10)}…` : ''}</li>)}</ul>
                </div>
              )}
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
  )
}
