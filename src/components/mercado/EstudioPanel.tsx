'use client'

// Estudio de mercado (ACM): pantalla propia dentro de Mercado.
// Investiga una zona con datos del CRM + búsqueda web con citas, y lo entrega en PDF o Word.
import { useCallback, useEffect, useState } from 'react'
import { BarChart3, Download, Loader2 } from 'lucide-react'
import { accionMercado, fetchMercado } from '@/lib/api'
import { toast } from '@/lib/toast'
import { MapaUbicable } from '@/components/MapaUbicable'
import { Lecturas } from '@/components/Lecturas'
import { lecturaAcm } from '@/lib/lecturas-mercado'
import { Kpi } from '@/components/ui'
import { getAuthHeaders } from '@/lib/auth-context'
import Ayuda from '@/components/Ayuda'

const usd = (n: number) => '$' + Number(n || 0).toLocaleString('es-EC', { maximumFractionDigits: 0 })

export default function EstudioPanel() {
  const [zona, setZona] = useState('')
  const [segmento, setSegmento] = useState('')
  const [operacion, setOperacion] = useState('venta')
  const [producto, setProducto] = useState('')
  const [estudio, setEstudio] = useState<any>(null)
  const [mercado, setMercado] = useState<any>({ index: [], estudios: [] })
  const [ocupado, setOcupado] = useState('')

  const cargar = useCallback(async () => {
    try { setMercado(await fetchMercado()) } catch (e: any) { toast.error(e.message) }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  // D1: el PDF se arma en `lib/estudio-pdf.ts` con fuente Unicode, tablas reales, cabecera y pie en
  // todas las páginas, y los gráficos calculados con el Index y la demanda depurada del CRM.
  async function exportarPDF(e: any) {
    setOcupado('pdf')
    try {
      const { exportarEstudioPDF } = await import('@/lib/estudio-pdf')
      // La demanda depurada por producto sale del Cruce de datos: es la misma que usa todo el CRM.
      const cruce = await fetch('/api/cruce', { headers: await getAuthHeaders() }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      await exportarEstudioPDF({
        zona: e.zona || zona, operacion: e.operacion || operacion, producto: e.producto ?? producto,
        informe: e.informe, estadistica: e.estadistica, fuentes: e.fuentes || [],
        index: mercado.index || [], perfil: cruce?.leads?.perfil || null,
      })
    } catch (err: any) { toast.error(err?.message || 'No se pudo armar el PDF') }
    setOcupado('')
  }

  async function exportarWord(e: any) {
    const { Document, Packer, Paragraph, HeadingLevel, AlignmentType } = await import('docx')
    const hijos: any[] = [
      new Paragraph({ text: '321 SOLUCIONES INMOBILIARIAS', alignment: AlignmentType.CENTER }),
      new Paragraph({ text: `Estudio de mercado · ${e.zona || zona}`, heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER }),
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
    a.download = `estudio-mercado-${(e.zona || zona).replace(/\s+/g, '-').toLowerCase()}.docx`
    a.click()
  }

  return (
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
              try { const r = await accionMercado({ accion: 'estudio', zona, segmento, operacion, producto }); setEstudio({ ...r, zona, operacion, producto }); cargar(); toast.success('Estudio listo') } catch (e: any) { toast.error(e.message) }
              setOcupado('')
            }} disabled={!zona || !!ocupado} className="w-full rounded-lg bg-primary text-white py-2.5 text-sm font-medium disabled:opacity-50 inline-flex items-center justify-center gap-2">
              {ocupado === 'estudio' ? <Loader2 size={15} className="animate-spin" /> : <BarChart3 size={15} />} Investigar la zona
            </button>

            {/* R7: ver la zona en el mapa antes de encargar el estudio. Un ACM se hace sobre un
                sector concreto, y «Cumbayá» o «Conocoto» no significan lo mismo para todos: mirar
                el mapa evita pedir un estudio de una zona distinta de la que se tenía en la cabeza.
                Solo se ubica cuando el usuario lo pide, porque cuesta una consulta y una carga de mapa. */}
            {zona.trim().length >= 3 && (
              <MapaUbicable
                lugar={zona}
                alto={220}
                etiquetaBoton="Ver la zona en el mapa"
                ayuda="Ubicación aproximada de la zona. El estudio se hace sobre este sector: si el mapa no cae donde pensabas, cambia el nombre antes de encargarlo."
              />
            )}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-border p-5">
          <p className="eyebrow mb-3">Estudios anteriores</p>
          {(mercado.estudios || []).length === 0 && <p className="text-sm text-text-muted">Todavía ninguno.</p>}
          {(mercado.estudios || []).map((e: any) => (
            <button key={e.id} onClick={() => setEstudio({ informe: e.informe_md, estadistica: e.datos?.estadistica, fuentes: e.datos?.fuentes || [], zona: e.datos?.zona || '', operacion: e.datos?.operacion || 'venta', producto: e.datos?.producto || '' })} className="w-full text-left py-2 border-b border-border last:border-0 hover:bg-surface/60">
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
            {/* R1: el informe dice cómo está el mercado; esto dice cuánto te puedes apoyar en él. */}
            <Lecturas items={lecturaAcm(estudio.estadistica, estudio.zona || zona)} titulo="¿Cuánto me puedo apoyar en este estudio?" />

            <div className="flex flex-wrap gap-2 mb-4">
              <button onClick={() => exportarPDF(estudio)} disabled={!!ocupado} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent disabled:opacity-50">{ocupado === 'pdf' ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />} PDF</button>
              <button onClick={() => exportarWord(estudio)} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent"><Download size={13} /> Word</button>
              <button onClick={() => { navigator.clipboard.writeText(estudio.informe || ''); toast.success('Copiado') }} className="rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent">Copiar</button>
              <a href={`https://wa.me/?text=${encodeURIComponent((estudio.informe || '').slice(0, 1200))}`} target="_blank" rel="noreferrer" className="rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent">WhatsApp</a>
              <a href={`mailto:?subject=${encodeURIComponent('Estudio de mercado · ' + (estudio.zona || zona))}&body=${encodeURIComponent((estudio.informe || '').slice(0, 1800))}`} className="rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent">Correo</a>
            </div>
            {estudio.estadistica && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                <Kpi label="Fichas en la zona" value={estudio.estadistica.fichas_crm} />
                <Kpi label="$/m² mediano" value={estudio.estadistica.precio_m2_mediano_crm ? usd(estudio.estadistica.precio_m2_mediano_crm) : '—'} />
                <Kpi label="Leads de la zona" value={estudio.estadistica.demanda_leads} hint={`${estudio.estadistica.leads_calientes} calientes`} />
                {/* Solo los estudios nuevos traen el presupuesto depurado por producto. Los anteriores guardaron la
                    mediana cruda, sesgada por la campaña de suites de $23.000: esa cifra no se muestra. */}
                <Kpi label="Presupuesto de vivienda"
                  value={estudio.estadistica.presupuesto_calidad && estudio.estadistica.presupuesto_mediano_leads ? usd(estudio.estadistica.presupuesto_mediano_leads) : '—'}
                  hint={<>{estudio.estadistica.presupuesto_calidad ? (estudio.estadistica.presupuesto_mediano_leads ? 'depurado por producto' : 'no hay datos suficientes') : 'estudio anterior a la depuración'} <Ayuda termino="sesgo_campana" /></>} />
              </div>
            )}
            <div className="text-sm whitespace-pre-line">{estudio.informe}</div>
          </>
        )}
      </div>
    </div>
  )
}
