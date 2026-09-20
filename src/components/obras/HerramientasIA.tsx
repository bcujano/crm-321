'use client'

// Herramientas de IA dentro de una obra: render, lectura de planos, foto de avance, factura,
// precios de mercado, proyección de cierre y el Gerente de Obra IA.
import { useRef, useState } from 'react'
import { Camera, DollarSign, FileImage, Image as ImageIcon, Loader2, MessageSquare, Receipt, Ruler, TrendingUp } from 'lucide-react'
import { accionObraIA, accionObraPro } from '@/lib/api'
import { toast } from '@/lib/toast'

const usd = (n: number) => '$' + Number(n || 0).toLocaleString('es-EC', { maximumFractionDigits: 0 })

const HERRAMIENTAS = [
  { id: 'render', label: 'Render con IA', icon: ImageIcon, ayuda: 'Sube una foto de la obra, un boceto o un plano y la IA genera el render del resultado final.' },
  { id: 'plano', label: 'Cantidades desde el plano', icon: Ruler, ayuda: 'Sube el plano y la IA saca áreas, partidas y el costo con tu base de precios CAMICON.' },
  { id: 'avance', label: 'Foto de avance', icon: Camera, ayuda: 'Sube la foto del día: la IA describe el avance, sugiere el porcentaje y marca riesgos. Se guarda en la bitácora.' },
  { id: 'factura', label: 'Factura a gasto', icon: Receipt, ayuda: 'Foto de la factura: extrae proveedor, monto y rubro, verifica la suma y registra el gasto.' },
  { id: 'precios', label: 'Precios de mercado', icon: DollarSign, ayuda: 'Busca en internet precios actuales de materiales en Ecuador, con proveedor y enlace.' },
  { id: 'proyeccion', label: 'Proyección de cierre', icon: TrendingUp, ayuda: 'Con el ritmo real calcula cuándo termina la obra y en cuánto cierra el costo.' },
  { id: 'consultar', label: 'Gerente de Obra IA', icon: MessageSquare, ayuda: 'Pregúntale lo que sea de esta obra: responde con los datos reales, sin inventar.' },
] as const

export default function HerramientasIA({ obraId }: { obraId: string }) {
  const [tool, setTool] = useState<string>('consultar')
  const [texto, setTexto] = useState('')
  const [archivo, setArchivo] = useState<{ base64: string; mime: string; nombre: string; preview: string } | null>(null)
  const [cargando, setCargando] = useState(false)
  const [res, setRes] = useState<any>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const necesitaImagen = ['render', 'plano', 'avance', 'factura'].includes(tool)
  const actual = HERRAMIENTAS.find((h) => h.id === tool)!

  async function elegirArchivo(f: File | null) {
    if (!f) return
    if (f.size > 8 * 1024 * 1024) return toast.error('La imagen pesa más de 8 MB. Usa una más liviana.')
    const base64 = await new Promise<string>((ok, err) => {
      const r = new FileReader()
      r.onload = () => ok(String(r.result).split(',')[1])
      r.onerror = () => err(new Error('No se pudo leer el archivo'))
      r.readAsDataURL(f)
    })
    setArchivo({ base64, mime: f.type || 'image/jpeg', nombre: f.name, preview: URL.createObjectURL(f) })
  }

  async function ejecutar(guardar = false) {
    if (necesitaImagen && !archivo) return toast.error('Sube una imagen primero')
    if (['precios', 'consultar'].includes(tool) && !texto.trim()) return toast.error('Escribe qué necesitas')
    setCargando(true)
    try {
      const r = tool === 'plan_semanal'
        ? await accionObraPro(obraId, { accion: 'plan_semanal' })
        : await accionObraIA(obraId, {
            accion: tool, guardar,
            instrucciones: texto || undefined, consulta: texto || undefined, pregunta: texto || undefined,
            imagen_base64: archivo?.base64, mime: archivo?.mime,
          })
      setRes(r)
      if (guardar) toast.success('Guardado en la obra')
    } catch (e: any) { toast.error(e.message) }
    setCargando(false)
  }

  return (
    <div className="grid lg:grid-cols-[260px_1fr] gap-5">
      <div className="space-y-1.5">
        {HERRAMIENTAS.map((h) => (
          <button key={h.id} onClick={() => { setTool(h.id); setRes(null); setArchivo(null); setTexto('') }}
            className={`w-full flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm text-left transition ${tool === h.id ? 'border-accent bg-accent/5 text-text' : 'border-border bg-white text-text-muted hover:text-text'}`}>
            <h.icon size={15} />{h.label}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-border p-5">
          <p className="text-sm font-medium">{actual.label}</p>
          <p className="text-sm text-text-muted mt-1 mb-4">{actual.ayuda}</p>

          {necesitaImagen && (
            <div className="mb-3">
              <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => elegirArchivo(e.target.files?.[0] || null)} />
              <button onClick={() => inputRef.current?.click()} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:border-accent">
                <FileImage size={15} /> {archivo ? archivo.nombre.slice(0, 32) : 'Elegir imagen'}
              </button>
              {archivo && <img src={archivo.preview} alt="" className="mt-3 max-h-56 rounded-lg border border-border" />}
            </div>
          )}

          {tool !== 'proyeccion' && (
            <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={tool === 'consultar' ? 3 : 2}
              placeholder={
                tool === 'render' ? 'Fachada terminada con enlucido blanco, madera y ventanas grandes, atardecer' :
                tool === 'plano' ? 'Cuantifica solo mampostería y enlucidos' :
                tool === 'avance' ? 'Opcional: qué quieres que revise' :
                tool === 'factura' ? 'Opcional: a qué rubro cargarlo' :
                tool === 'precios' ? 'Precio del saco de cemento Holcim y del bloque de 15 en Quito' :
                '¿Alcanza el presupuesto para terminar? ¿Qué priorizo esta semana?'
              }
              className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:border-accent focus:outline-none" />
          )}

          <div className="flex flex-wrap gap-2 mt-3">
            <button onClick={() => ejecutar(false)} disabled={cargando}
              className="inline-flex items-center gap-2 rounded-lg bg-primary text-white px-4 py-2 text-sm disabled:opacity-50">
              {cargando ? <Loader2 size={15} className="animate-spin" /> : <actual.icon size={15} />} Ejecutar
            </button>
            {['avance', 'factura'].includes(tool) && res && (
              <button onClick={() => ejecutar(true)} disabled={cargando} className="rounded-lg border border-border px-3 py-2 text-sm hover:border-accent">
                Guardar en la obra
              </button>
            )}
          </div>
        </div>

        {res && (
          <div className="bg-white rounded-xl border border-border p-5">
            {res.url && <img src={res.url} alt="Render" className="w-full rounded-lg border border-border mb-3" />}
            {res.url && <a href={res.url} target="_blank" rel="noreferrer" className="text-xs text-accent">Abrir en tamaño completo · queda guardado en Planos y Docs</a>}

            {res.partidas && (
              <>
                <div className="flex justify-between items-end mb-3">
                  <div>
                    <p className="eyebrow">Cantidades y costo</p>
                    {res.lectura && <p className="text-sm text-text-muted mt-1">{res.lectura}</p>}
                  </div>
                  <p className="text-lg font-semibold tabular-nums">{usd(res.total)}</p>
                </div>
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-text-muted text-xs"><th className="pb-2">Partida</th><th>Cantidad</th><th>Unitario</th><th className="text-right">Costo</th></tr></thead>
                  <tbody>
                    {res.partidas.map((p: any, i: number) => (
                      <tr key={i} className="border-t border-border">
                        <td className="py-2 pr-3">{p.descripcion}<br /><span className="text-xs text-text-muted">{p.formula}</span></td>
                        <td className="tabular-nums">{p.cantidad} {p.unidad}</td>
                        <td className="tabular-nums">{usd(p.costo_unitario)}</td>
                        <td className="text-right tabular-nums">{usd(p.costo)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {res.confianza != null && <p className="text-xs text-text-muted mt-2">Confianza de la lectura: {res.confianza}/100</p>}
              </>
            )}

            {res.avance_sugerido_pct != null && (
              <div className="space-y-2 text-sm">
                <p><span className="text-text-muted">Lo que se ve:</span> {res.descripcion}</p>
                <p><span className="text-text-muted">Avance sugerido:</span> <b>{res.avance_sugerido_pct} %</b> · fase probable: {res.fase_probable || '—'} · calidad: {res.calidad}</p>
                {res.siguiente_paso && <p><span className="text-text-muted">Siguiente paso:</span> {res.siguiente_paso}</p>}
                {res.riesgos?.length > 0 && <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900"><b>Riesgos:</b><ul className="list-disc pl-4">{res.riesgos.map((x: string, i: number) => <li key={i}>{x}</li>)}</ul></div>}
                {res.seguridad?.length > 0 && <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-800"><b>Seguridad:</b><ul className="list-disc pl-4">{res.seguridad.map((x: string, i: number) => <li key={i}>{x}</li>)}</ul></div>}
              </div>
            )}

            {res.total != null && res.proveedor !== undefined && (
              <div className="space-y-2 text-sm">
                <p><b>{res.proveedor}</b> · RUC {res.ruc || '—'} · factura {res.numero || 's/n'} · {res.fecha}</p>
                <p>Subtotal {usd(res.subtotal)} · IVA {usd(res.iva)} · <b>Total {usd(res.total)}</b> · rubro: {res.rubro}</p>
                <p className={res.cuadra_aritmetica ? 'text-emerald-700 text-xs' : 'text-red-700 text-xs'}>
                  {res.cuadra_aritmetica ? '✓ La suma cuadra (subtotal + IVA = total)' : '✗ La suma NO cuadra: revisa la factura antes de guardar'}
                </p>
                {res.dudas?.length > 0 && <p className="text-xs text-amber-800">Dudas de lectura: {res.dudas.join(', ')}</p>}
              </div>
            )}

            {res.proyeccion && (
              <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <p><span className="text-text-muted">Avance real:</span> <b>{res.proyeccion.avance} %</b> en {res.proyeccion.dias_transcurridos} días</p>
                <p><span className="text-text-muted">Ritmo:</span> {res.proyeccion.ritmo_pct_dia ?? '—'} % por día</p>
                <p><span className="text-text-muted">Termina el:</span> <b>{res.proyeccion.fecha_fin_proyectada || '—'}</b> {res.proyeccion.atraso_dias != null && res.proyeccion.atraso_dias > 0 && <span className="text-red-600">({res.proyeccion.atraso_dias} días tarde)</span>}</p>
                <p><span className="text-text-muted">Planificado:</span> {res.proyeccion.fecha_fin_planificada || '—'}</p>
                <p><span className="text-text-muted">Costo final proyectado:</span> <b>{usd(res.proyeccion.costo_final_proyectado || 0)}</b></p>
                <p><span className="text-text-muted">Desvío:</span> <b className={Number(res.proyeccion.desvio_pct) > 0 ? 'text-red-600' : 'text-emerald-600'}>{res.proyeccion.desvio_pct ?? '—'} %</b></p>
              </div>
            )}

            {(res.respuesta || res.plan) && <div className="text-sm whitespace-pre-line">{res.respuesta || res.plan}</div>}
            {res.fuentes?.length > 0 && (
              <div className="mt-3 text-xs text-text-muted">
                <p className="font-medium mb-1">Fuentes:</p>
                <ul className="space-y-0.5">{res.fuentes.map((f: any, i: number) => <li key={i}><a href={f.url} target="_blank" rel="noreferrer" className="text-accent hover:underline">{f.titulo || f.url}</a></li>)}</ul>
              </div>
            )}
            {res.supuestos?.length > 0 && (
              <div className="mt-3 rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                <b>Supuestos (verifícalos):</b><ul className="list-disc pl-4">{res.supuestos.map((x: string, i: number) => <li key={i}>{x}</li>)}</ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
