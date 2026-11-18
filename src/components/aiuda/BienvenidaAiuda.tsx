'use client'

// Bienvenida de AiUDA en la ficha de un cliente ganado de AiUDA: componentes editables, texto que recibirá, aprobación y estado.
import { useCallback, useEffect, useState } from 'react'
import { Loader2, Send, Check, X, RotateCcw, Sparkles } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { getAuthHeaders } from '@/lib/auth-context'
import { toast } from '@/lib/toast'
import { lecturasBienvenida } from '@/lib/lecturas-bienvenida'
import type { Bienvenida } from '@/lib/aiuda/bienvenida-reglas'

type Datos = { bienvenida: Bienvenida | null; texto: string | null; plantilla: string | null; hora: number; automatico: boolean }

const ESTADO: Record<Bienvenida['estado'], string> = { pendiente: 'Pendiente', enviada: 'Enviada', fallida: 'No salió', cancelada: 'Cancelada' }
const fechaEc = (iso: string) => new Date(iso).toLocaleString('es-EC', { timeZone: 'America/Guayaquil', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

export function BienvenidaAiuda({ leadId }: { leadId: string }) {
  const [d, setD] = useState<Datos | null>(null)
  const [lista, setLista] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const url = `/api/leads/${leadId}/bienvenida`

  const pedir = useCallback(async (metodo: string, cuerpo?: unknown) => {
    const r = await fetch(url, { method: metodo, headers: { ...(await getAuthHeaders()), 'Content-Type': 'application/json' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(j.error || `Error ${r.status}`)
    const datos = j as Datos
    setD(datos); setLista((datos.bienvenida?.componentes || []).join('\n'))
  }, [url])
  useEffect(() => { pedir('GET').catch(() => setD({ bienvenida: null, texto: null, plantilla: null, hora: 7, automatico: false })) }, [pedir])

  const hacer = async (metodo: string, cuerpo: unknown, ok: string) => {
    setOcupado(true)
    try { await pedir(metodo, cuerpo); toast.success(ok) } catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo guardar') } finally { setOcupado(false) }
  }
  const componentes = () => lista.split('\n').map((x) => x.trim()).filter(Boolean)

  if (!d) return null
  const b = d.bienvenida
  const editable = b && (b.estado === 'pendiente' || b.estado === 'fallida')
  const cambio = b && componentes().join('\n') !== b.componentes.join('\n')

  return (
    <div className="bg-white rounded-xl border border-border p-5 mb-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-text flex items-center gap-2"><Sparkles size={16} /> Bienvenida de AiUDA <Ayuda termino="bienvenida_aiuda" /></h3>
        {b && <span className="text-xs px-2 py-0.5 rounded-full bg-surface-alt border border-border text-text-muted">{ESTADO[b.estado]}{b.estado === 'pendiente' && b.aprobada ? ' · aprobada' : ''}</span>}
      </div>

      {!b ? (
        <div className="text-sm text-text-muted">
          <p className="mb-3">Este cliente todavía no tiene bienvenida. Se prepara sola cuando acepta la propuesta en CREATOR; si cerró por otro lado, prepárala aquí.</p>
          <button disabled={ocupado} onClick={() => hacer('POST', { accion: 'preparar' }, 'Bienvenida preparada')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-accent text-white text-sm disabled:opacity-50">
            {ocupado ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />} Preparar bienvenida
          </button>
        </div>
      ) : (
        <>
          <p className="text-sm text-text-muted mb-3">
            {b.estado === 'enviada' && b.enviada_en ? `Enviada el ${fechaEc(b.enviada_en)}.` : `Sale el ${fechaEc(b.enviar_en)}`}
            {b.estado === 'pendiente' && (b.aprobada || d.automatico ? ', por el número de AiUDA.' : ', cuando la apruebes.')}
          </p>

          <label className="block text-xs font-medium text-text-muted mb-1">Componentes del sistema (uno por línea)</label>
          <textarea value={lista} onChange={(e) => setLista(e.target.value)} disabled={!editable || ocupado} rows={Math.max(4, componentes().length + 1)}
            className="w-full border border-border rounded-lg p-2 text-sm mb-2 disabled:bg-surface-alt" placeholder={'iAgente de WhatsApp\nfábrica de reels'} />

          {d.texto && (
            <div className="bg-surface-alt rounded-lg p-3 text-sm whitespace-pre-line text-text mb-3 border border-border">
              <div className="text-xs text-text-muted mb-1">Lo que recibirá{d.plantilla ? ` (plantilla ${d.plantilla})` : ''}{cambio ? ' · guarda para ver los cambios' : ''}:</div>
              {d.texto}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {editable && cambio && (
              <button disabled={ocupado} onClick={() => hacer('PATCH', { componentes: componentes() }, 'Componentes guardados')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border text-sm">
                <Check size={14} /> Guardar componentes
              </button>
            )}
            {b.estado === 'pendiente' && !cambio && (
              b.aprobada
                ? <button disabled={ocupado} onClick={() => hacer('PATCH', { aprobada: false }, 'Aprobación retirada')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border text-sm"><X size={14} /> Quitar aprobación</button>
                : <button disabled={ocupado || !b.componentes.length} onClick={() => hacer('PATCH', { aprobada: true }, 'Aprobada: sale a su hora')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-accent text-white text-sm disabled:opacity-50"><Send size={14} /> Aprobar envío</button>
            )}
            {b.estado === 'pendiente' && <button disabled={ocupado} onClick={() => hacer('PATCH', { cancelar: true }, 'Bienvenida cancelada')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border text-sm text-text-muted"><X size={14} /> Cancelar</button>}
            {(b.estado === 'cancelada' || b.estado === 'fallida') && <button disabled={ocupado} onClick={() => hacer('PATCH', { reactivar: true, ...(cambio ? { componentes: componentes() } : {}) }, 'Reactivada')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border text-sm"><RotateCcw size={14} /> Reactivar</button>}
          </div>
        </>
      )}
      <Lecturas items={lecturasBienvenida(b, { automatico: d.automatico, plantilla: d.plantilla })} className="mt-4 rounded-xl border border-border" />
    </div>
  )
}
