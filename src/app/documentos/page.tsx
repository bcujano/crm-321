'use client'

// Documentos: plantillas del negocio + redacción con IA y descarga en Word, PDF o texto.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, FileText, Loader2, Mail, MessageCircle, Sparkles } from 'lucide-react'
import { fetchDocumentos, generarDocumento } from '@/lib/api'
import { toast } from '@/lib/toast'
import { PageHeader } from '@/components/ui'
import { EMPRESA } from '@/lib/empresa'

export default function DocumentosPage() {
  const [d, setD] = useState<any>({ plantillas: [], generados: [] })
  const [plantilla, setPlantilla] = useState<any>(null)
  const [instrucciones, setInstrucciones] = useState('')
  const [doc, setDoc] = useState<any>(null)
  const [generando, setGenerando] = useState(false)
  const [busca, setBusca] = useState('')

  const cargar = useCallback(async () => {
    try { setD(await fetchDocumentos()) } catch (e: any) { toast.error(e.message) }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  const porCategoria = useMemo(() => {
    const filtradas = (d.plantillas || []).filter((p: any) => !busca || `${p.nombre} ${p.descripcion}`.toLowerCase().includes(busca.toLowerCase()))
    return filtradas.reduce((m: Record<string, any[]>, p: any) => ({ ...m, [p.categoria]: [...(m[p.categoria] || []), p] }), {})
  }, [d, busca])

  async function generar() {
    if (!plantilla && !instrucciones.trim()) return toast.error('Elige una plantilla o describe qué necesitas')
    setGenerando(true); setDoc(null)
    try {
      const r = await generarDocumento({ plantilla: plantilla?.clave, instrucciones })
      setDoc(r.documento); cargar(); toast.success('Documento listo')
    } catch (e: any) { toast.error(e.message) }
    setGenerando(false)
  }

  const textoPlano = () => !doc ? '' : `${doc.titulo}\n\n${(doc.secciones || []).map((s: any) => `${s.encabezado}\n${(s.parrafos || []).join('\n\n')}`).join('\n\n')}`

  async function descargarWord() {
    if (!doc) return
    const { Document, Packer, Paragraph, HeadingLevel, AlignmentType } = await import('docx')
    const hijos: any[] = [
      new Paragraph({ text: '321 SOLUCIONES INMOBILIARIAS', alignment: AlignmentType.CENTER }),
      new Paragraph({ text: doc.titulo, heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER }),
      new Paragraph({ text: '' }),
    ]
    for (const s of doc.secciones || []) {
      hijos.push(new Paragraph({ text: s.encabezado, heading: HeadingLevel.HEADING_2 }))
      for (const p of s.parrafos || []) hijos.push(new Paragraph({ text: p, spacing: { after: 160 } }))
    }
    const blob = await Packer.toBlob(new Document({ sections: [{ children: hijos }] }))
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${doc.titulo.slice(0, 50).replace(/[^\w\sáéíóúñ-]/gi, '').replace(/\s+/g, '-')}.docx`
    a.click()
  }

  async function descargarPDF() {
    if (!doc) return
    const { jsPDF } = await import('jspdf')
    // Fuente Unicode (`lib/pdf-321.ts`): con Helvetica los guiones, comillas y símbolos de un contrato se
    // perdían o pegaban números entre sí, igual que en el Estudio ACM (D1).
    const { prepararFuente, normalizar, FUENTE } = await import('@/lib/pdf-321')
    const pdf = new jsPDF()
    const f = await prepararFuente(pdf)
    const n = (t: string) => normalizar(t, f === FUENTE)
    pdf.setFont(f, 'bold'); pdf.setFontSize(9); pdf.text('321 SOLUCIONES INMOBILIARIAS', 105, 14, { align: 'center' })
    pdf.setFontSize(13); pdf.text(pdf.splitTextToSize(n(doc.titulo), 170), 105, 24, { align: 'center' })
    let y = 40
    pdf.setFontSize(10)
    for (const s of doc.secciones || []) {
      if (y > 265) { pdf.addPage(); y = 20 }
      pdf.setFont(f, 'bold'); pdf.text(n(s.encabezado), 18, y); y += 6
      pdf.setFont(f, 'normal')
      for (const p of s.parrafos || []) {
        for (const l of pdf.splitTextToSize(n(p), 174)) {
          if (y > 275) { pdf.addPage(); y = 20 }
          pdf.text(l, 18, y); y += 5
        }
        y += 3
      }
    }
    pdf.save(`${doc.titulo.slice(0, 50).replace(/\s+/g, '-')}.pdf`)
  }

  return (
    <div>
      <PageHeader eyebrow="Documentos" title="Plantillas y redacción con IA"
        subtitle="Contratos, actas, órdenes y solicitudes del negocio. La IA los redacta con los datos del CRM y los descargas en Word o PDF." />

      <div className="grid lg:grid-cols-[320px_1fr] gap-6">
        <div className="space-y-4">
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar plantilla"
            className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none" />
          {Object.entries(porCategoria).map(([cat, items]: any) => (
            <div key={cat} className="bg-white rounded-xl border border-border p-4">
              <p className="eyebrow mb-2">{cat}</p>
              <div className="space-y-1">
                {items.map((p: any) => (
                  <button key={p.clave} onClick={() => { setPlantilla(p); setDoc(null) }}
                    className={`w-full text-left rounded-lg px-3 py-2 text-sm transition ${plantilla?.clave === p.clave ? 'bg-accent/10 text-text' : 'hover:bg-surface text-text-muted hover:text-text'}`}>
                    {p.nombre}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-border p-5">
            {plantilla ? (
              <>
                <p className="text-sm font-medium">{plantilla.nombre}</p>
                <p className="text-sm text-text-muted mt-1">{plantilla.descripcion}</p>
                <p className="text-xs text-text-muted mt-2">Datos que conviene tener: {plantilla.campos?.join(' · ')}</p>
              </>
            ) : <p className="text-sm text-text-muted">Elige una plantilla de la izquierda, o descríbeme el documento que necesitas.</p>}

            <textarea value={instrucciones} onChange={(e) => setInstrucciones(e.target.value)} rows={4}
              placeholder="Ejemplo: promesa de compraventa del departamento 103 de Le Paysage a favor de Juan Pérez, precio $124.000, 30% de entrada y saldo con crédito BIESS, plazo 60 días, multa del 10%."
              className="mt-4 w-full rounded-lg border border-border px-3 py-2 text-sm focus:border-accent focus:outline-none" />

            <button onClick={generar} disabled={generando}
              className="mt-3 w-full rounded-lg bg-primary text-white py-2.5 text-sm font-medium disabled:opacity-50 inline-flex items-center justify-center gap-2">
              {generando ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />} Redactar documento
            </button>
          </div>

          {doc && (
            <div className="bg-white rounded-xl border border-border p-6">
              <div className="flex flex-wrap gap-2 mb-4">
                <button onClick={descargarWord} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent"><Download size={13} /> Word</button>
                <button onClick={descargarPDF} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent"><Download size={13} /> PDF</button>
                <button onClick={() => { navigator.clipboard.writeText(textoPlano()); toast.success('Copiado') }} className="rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent">Copiar</button>
                <a href={`https://wa.me/?text=${encodeURIComponent(textoPlano().slice(0, 1200))}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent"><MessageCircle size={13} /> WhatsApp</a>
                <a href={`mailto:?subject=${encodeURIComponent(doc.titulo)}&body=${encodeURIComponent(textoPlano().slice(0, 1800))}`} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent"><Mail size={13} /> Correo</a>
              </div>

              <h2 className="font-display text-2xl text-center mb-1">{doc.titulo}</h2>
              <p className="text-center text-xs text-text-muted mb-6">{EMPRESA.nombre} · Quito</p>
              {(doc.secciones || []).map((s: any, i: number) => (
                <div key={i} className="mb-4">
                  <p className="font-medium text-sm mb-1.5">{s.encabezado}</p>
                  {(s.parrafos || []).map((p: string, j: number) => <p key={j} className="text-sm leading-relaxed mb-2 text-justify">{p}</p>)}
                </div>
              ))}
              {doc.faltantes?.length > 0 && (
                <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                  <p className="font-medium mb-1">Completa antes de firmar:</p>
                  <ul className="list-disc pl-4">{doc.faltantes.map((f: string, i: number) => <li key={i}>{f}</li>)}</ul>
                </div>
              )}
            </div>
          )}

          {(d.generados || []).length > 0 && (
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-3 flex items-center gap-1.5"><FileText size={13} /> Documentos recientes</p>
              {d.generados.map((g: any) => (
                <div key={g.id} className="flex justify-between gap-3 py-2 border-b border-border last:border-0 text-sm">
                  <span className="truncate">{g.titulo}</span>
                  <span className="text-xs text-text-muted shrink-0">{new Date(g.created_at).toLocaleDateString('es-EC')}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
