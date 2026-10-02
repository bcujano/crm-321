'use client'

// Botón de «generar con IA» que SIEMPRE enseña antes cuánto cuesta: estimación típica y máxima por modelo, gasto del mes y tope.
// Nada se genera hasta que el administrador confirma; el costo máximo que aceptó viaja con la petición y el servidor lo respeta.
import { useState } from 'react'
import { Loader2, Sparkles, X } from 'lucide-react'
import { acaFetch } from '@/lib/academy/cliente'
import { NOMBRE_ACCION, type AccionIA, type Estimacion, type NivelModelo } from '@/lib/academy/ia-tipos'
import { toast } from '@/lib/toast'

const usd = (n: number) => (n < 0.01 ? '<$0,01' : '$' + n.toFixed(n < 0.1 ? 3 : 2).replace('.', ','))

interface Props<T> {
  cursoId: string
  accion: AccionIA
  etiqueta?: string
  /** Datos extra que necesita la acción (malla, indicaciones, medio_id…). */
  cuerpo?: Record<string, unknown>
  deshabilitado?: boolean
  clase?: string
  onResultado: (r: T) => void
  /** Nota que se muestra en la confirmación (por ejemplo, qué se va a reemplazar). */
  aviso?: string
}

export default function GenerarIA<T = unknown>({ cursoId, accion, etiqueta, cuerpo, deshabilitado, clase, onResultado, aviso }: Props<T>) {
  const [abierto, setAbierto] = useState(false)
  const [est, setEst] = useState<{ economico: Estimacion; premium: Estimacion } | null>(null)
  const [modelo, setModelo] = useState<NivelModelo>('economico')
  const [cargando, setCargando] = useState(false)
  const [generando, setGenerando] = useState(false)
  const [error, setError] = useState('')

  const abrir = async () => {
    setAbierto(true); setEst(null); setError(''); setCargando(true)
    try {
      const r = await acaFetch<{ estimacion: { economico: Estimacion; premium: Estimacion } }>(`/api/academy/cursos/${cursoId}/ia`, { body: { accion: 'estimar', para: accion, ...cuerpo } })
      setEst(r.estimacion)
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo estimar') } finally { setCargando(false) }
  }

  const generar = async () => {
    if (!est) return
    setGenerando(true); setError('')
    try {
      const r = await acaFetch<T>(`/api/academy/cursos/${cursoId}/ia`, { body: { accion, modelo, max_usd: est[modelo].costo_maximo_usd, ...cuerpo } })
      toast.success(`Listo: ${NOMBRE_ACCION[accion]} (costo típico ${usd(est[modelo].costo_tipico_usd)})`)
      setAbierto(false)
      onResultado(r)
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo generar') } finally { setGenerando(false) }
  }

  const actual = est?.[modelo]
  const sobreTope = actual ? actual.gasto_mes_usd + actual.costo_maximo_usd > actual.tope_mes_usd : false
  return (
    <>
      <button type="button" onClick={abrir} disabled={deshabilitado} className={clase || 'px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium disabled:opacity-40 inline-flex items-center gap-2'}>
        <Sparkles size={15} /> {etiqueta || `Generar ${NOMBRE_ACCION[accion].toLowerCase()}`}
      </button>
      {abierto && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4" onClick={() => !generando && setAbierto(false)}>
          <div className="relative w-full max-w-lg bg-white rounded-2xl p-6 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => !generando && setAbierto(false)} className="absolute right-4 top-4 text-text-muted" aria-label="Cerrar"><X size={18} /></button>
            <h3 className="font-semibold text-lg pr-6">Generar: {NOMBRE_ACCION[accion]}</h3>
            <p className="text-sm text-text-muted mt-1">Esto usa inteligencia artificial y tiene costo. Elige cómo hacerlo; no se gasta nada hasta que confirmes.</p>
            {cargando && <div className="flex items-center gap-2 text-sm text-text-muted mt-5"><Loader2 size={16} className="animate-spin" /> Calculando el costo…</div>}
            {est && (
              <div className="grid gap-2.5 mt-5">
                {(['economico', 'premium'] as NivelModelo[]).map((n) => (
                  <button type="button" key={n} onClick={() => setModelo(n)} className={`text-left rounded-xl border p-4 ${modelo === n ? 'border-accent ring-2 ring-accent/20' : 'border-border'}`}>
                    <div className="flex items-baseline justify-between gap-3"><b>{n === 'economico' ? 'Económico' : 'Premium'}</b><span className="text-sm tabular-nums">≈ <b>{usd(est[n].costo_tipico_usd)}</b> <span className="text-text-muted">(máx. {usd(est[n].costo_maximo_usd)})</span></span></div>
                    <p className="text-xs text-text-muted mt-1">{n === 'economico' ? 'Más barato (unas 5 veces menos). Suficiente para la mayoría de textos.' : 'Mejor redacción y más cuidado en documentos largos.'}</p>
                  </button>
                ))}
                <div className="text-xs text-text-muted rounded-lg bg-surface-alt px-3 py-2.5 grid gap-1">
                  <p><b className="text-text">De dónde sale el costo:</b> del texto que la IA lee (≈ {est[modelo].entrada_tokens.toLocaleString('es-EC')} unidades) y del que escribe (≈ {est[modelo].salida_tipica_tokens.toLocaleString('es-EC')}), pagado a OpenAI. Guardar, editar, exportar y mostrar la landing no cuestan nada.</p>
                  <p>Gastado este mes en IA: <b className="text-text">{usd(est[modelo].gasto_mes_usd)}</b> de un tope de {usd(est[modelo].tope_mes_usd)}.</p>
                </div>
                {aviso && <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">{aviso}</p>}
                {sobreTope && <p className="text-xs text-red-700">Con este costo se podría pasar del tope mensual. Si pasa, la generación se frena.</p>}
              </div>
            )}
            {error && <p className="text-sm text-red-600 mt-4">{error}</p>}
            <div className="flex gap-2 justify-end mt-6">
              <button type="button" onClick={() => setAbierto(false)} disabled={generando} className="px-4 py-2 text-sm text-text-muted">Cancelar</button>
              <button type="button" onClick={generar} disabled={!est || generando} className="px-5 py-2 bg-accent text-white rounded-lg text-sm font-medium disabled:opacity-40 inline-flex items-center gap-2">
                {generando && <Loader2 size={15} className="animate-spin" />}{generando ? 'Generando…' : actual ? `Generar (≈ ${usd(actual.costo_tipico_usd)})` : 'Generar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
