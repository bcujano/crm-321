'use client'

import { useState } from 'react'
import { AlertTriangle, Check, Loader2, RefreshCw, Send, Trash2, X } from 'lucide-react'
import { accionContenidoIA } from '@/lib/api'
import { toast } from '@/lib/toast'
import type { PiezaContenido } from '@/types'
import { FichaPieza } from '@/app/marketing/animaciones/FichaPieza'
import { BotonDescargar } from '@/components/marketing/BotonDescargar'
import { mediosDePieza } from '@/lib/descarga'
import { ECUADOR_TZ, ESTADOS, LINEAS, ORIGENES, TIPOS, esVideo } from './constantes'

const EDITABLES = ['propuesta', 'por_generar', 'por_aprobar', 'pendiente', 'error_generacion', 'error']

function aInputLocal(iso: string) {
  const d = new Date(iso)
  const f = d.toLocaleDateString('en-CA', { timeZone: ECUADOR_TZ })
  const h = d.toLocaleTimeString('en-GB', { timeZone: ECUADOR_TZ, hour: '2-digit', minute: '2-digit' })
  return `${f}T${h}`
}

interface Props {
  pieza: PiezaContenido
  onClose: () => void
  onCambio: () => void
}

export function DetallePieza({ pieza, onClose, onCambio }: Props) {
  const [caption, setCaption] = useState(pieza.caption || '')
  const [fecha, setFecha] = useState(aInputLocal(pieza.fecha_programada))
  const [ocupado, setOcupado] = useState<string | null>(null)
  const [indice, setIndice] = useState(0)
  const [ficha, setFicha] = useState(false)   // ficha completa con el historial (trazabilidad, 2026-10-30)
  if (ficha) return <FichaPieza id={pieza.id} cerrar={() => setFicha(false)} />

  const est = ESTADOS[pieza.estado] || ESTADOS.pendiente
  const editable = EDITABLES.includes(pieza.estado)
  const esIA = pieza.origen === 'ia'
  const media = pieza.media_urls || []
  const origen = ORIGENES.find((o) => o.id === pieza.parametros?.origen)
  const huboCambios = caption !== (pieza.caption || '') || fecha !== aInputLocal(pieza.fecha_programada)

  async function ejecutar(action: string, extra: Record<string, unknown> = {}, mensaje: string) {
    setOcupado(action)
    try {
      await accionContenidoIA(action, { id: pieza.id, ...extra })
      toast.success(mensaje)
      onCambio()
      onClose()
    } catch (e: any) {
      toast.error(e.message)
    }
    setOcupado(null)
  }

  const guardar = () =>
    ejecutar('editar', { caption, fecha_programada: new Date(`${fecha}:00-05:00`).toISOString() }, 'Cambios guardados')

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col md:flex-row">
        <div className="md:w-1/2 bg-gray-900 flex flex-col items-center justify-center min-h-[280px]">
          {media.length === 0 ? (
            <div className="text-gray-400 text-sm p-8 text-center">
              {pieza.estado === 'generando' ? 'La IA está produciendo esta pieza…' : 'Todavía sin contenido generado'}
            </div>
          ) : esVideo(media[indice]) ? (
            <video src={media[indice]} controls className="max-h-[70vh] w-full object-contain" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={media[indice]} alt="" className="max-h-[70vh] w-full object-contain" />
          )}
          {media.length > 1 && (
            <div className="flex gap-1.5 p-2 overflow-x-auto max-w-full">
              {media.map((u, i) => (
                <button key={u} onClick={() => setIndice(i)}
                  className={`w-12 h-12 shrink-0 rounded overflow-hidden border-2 ${i === indice ? 'border-accent' : 'border-transparent opacity-60'}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt="" className="w-full h-full object-contain bg-black" />
                </button>
              ))}
            </div>
          )}
          {media.length > 0 && <div className="p-2"><BotonDescargar urls={mediosDePieza(pieza)} nombre={pieza.propiedad_nombre || 'pieza'} /></div>}
        </div>

        <div className="md:w-1/2 flex flex-col overflow-y-auto">
          <div className="flex items-start justify-between p-5 border-b border-border">
            <div>
              <span className={`inline-block text-xs border rounded-full px-2 py-0.5 mb-1.5 ${est.chip}`}>{est.label}</span>
              <h3 className="font-semibold">{pieza.propiedad_nombre}</h3>
              <p className="text-xs text-text-muted mt-0.5">
                {TIPOS[pieza.tipo]} · {pieza.linea ? LINEAS[pieza.linea] : 'Manual'}
                {origen ? ` · ${origen.titulo}` : ''} · {(pieza.plataformas || []).join(' + ')}
              </p>
              <button type="button" onClick={() => setFicha(true)} className="mt-1 text-[11px] font-medium text-accent hover:underline">Ver ficha completa →</button>
            </div>
            <button onClick={onClose} className="p-1 rounded-lg hover:bg-surface-alt" aria-label="Cerrar"><X size={18} /></button>
          </div>

          <div className="p-5 space-y-4 flex-1">
            {pieza.error_mensaje && (['error', 'error_generacion'].includes(pieza.estado) ? (
              <div className="flex gap-2 rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-700">
                <AlertTriangle size={16} className="shrink-0" />
                <span>{pieza.error_mensaje}</span>
              </div>
            ) : (
              <div className="flex gap-2 rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
                <AlertTriangle size={16} className="shrink-0" />
                <span>{pieza.estado === 'publicado' ? 'La pieza salió, pero una red falló: ' : 'El último intento falló y se reintenta solo: '}{pieza.error_mensaje.replace(/^Aviso: /, '')}</span>
              </div>
            ))}

            <label className="block">
              <span className="text-xs font-medium text-text-muted">Fecha y hora de publicación (Ecuador)</span>
              <input type="datetime-local" value={fecha} disabled={!editable} onChange={(e) => setFecha(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm disabled:bg-surface-alt" />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-text-muted">Texto de la publicación</span>
              <textarea value={caption} disabled={!editable} onChange={(e) => setCaption(e.target.value)} rows={10}
                placeholder={pieza.estado === 'por_generar' ? 'La IA lo escribirá al generar la pieza' : ''}
                className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm leading-relaxed disabled:bg-surface-alt" />
            </label>

            {pieza.parametros?.instrucciones && (
              <p className="text-xs text-text-muted"><b>Instrucciones:</b> {pieza.parametros.instrucciones}</p>
            )}
            {pieza.generacion && (
              <p className="text-xs text-text-muted">
                Generado con {(pieza.generacion.modelos || []).join(', ')} · {pieza.generacion.creditos ?? 0} créditos Higgsfield
                {pieza.generacion.render_ia ? ' · incluye render IA' : ''}
              </p>
            )}
          </div>

          {editable && (
            <div className="p-5 border-t border-border flex flex-wrap gap-2">
              {pieza.estado === 'propuesta' && (
                <button onClick={() => ejecutar('aprobar_idea', {}, 'Idea aprobada: la IA la generará y volverá a Por aprobar')} disabled={!!ocupado}
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-600 text-white px-4 py-2 text-sm font-medium hover:bg-emerald-700 disabled:opacity-50">
                  {ocupado === 'aprobar_idea' ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                  Aprobar idea · {Number(pieza.parametros?.creditos_estimados ?? 0)} créditos
                </button>
              )}
              {pieza.estado === 'por_aprobar' && (
                <button onClick={() => ejecutar('aprobar', {}, 'Aprobada: se publicará en la fecha programada')} disabled={!!ocupado}
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-600 text-white px-4 py-2 text-sm font-medium hover:bg-emerald-700 disabled:opacity-50">
                  {ocupado === 'aprobar' ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Aprobar
                </button>
              )}
              {['pendiente', 'por_aprobar'].includes(pieza.estado) && media.length > 0 && (
                <button disabled={!!ocupado}
                  onClick={() => confirm('¿Publicar esta pieza ahora mismo en redes?') && ejecutar('publicar', {
                    cuenta_ig: pieza.parametros?.cuenta_ig, pagina_id: pieza.parametros?.pagina_id,
                    facebook: (pieza.plataformas || []).includes('facebook'), cuando: 'ahora',
                  }, 'Enviada a publicar: sale en un momento')}
                  className="flex items-center gap-1.5 rounded-lg bg-primary text-white px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50">
                  {ocupado === 'publicar' ? <Loader2 size={16} className="animate-spin" /> : <Send size={15} />} Publicar ahora
                </button>
              )}
              {huboCambios && (
                <button onClick={guardar} disabled={!!ocupado}
                  className="rounded-lg bg-primary text-white px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50">
                  {ocupado === 'editar' ? 'Guardando…' : 'Guardar cambios'}
                </button>
              )}
              {esIA && pieza.estado !== 'por_generar' && (
                <button onClick={() => ejecutar('regenerar', {}, 'Enviada a regenerar')} disabled={!!ocupado}
                  className="flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm hover:bg-surface-alt disabled:opacity-50">
                  <RefreshCw size={15} /> Regenerar
                </button>
              )}
              <button onClick={() => confirm('¿Cancelar esta pieza? No se publicará.') && ejecutar('cancelar', {}, 'Pieza cancelada')}
                disabled={!!ocupado}
                className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50 ml-auto">
                <Trash2 size={15} /> Cancelar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
