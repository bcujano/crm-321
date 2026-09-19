'use client'

import { useState } from 'react'
import { Megaphone } from 'lucide-react'

// Segmentación para AdsBoom: se llena al crear o editar una propiedad, Airbnb, producto o servicio.
// AdsBoom la usa tal cual al proponer anuncios (si falta, la IA la sugiere y lo avisa).
export type SegmentacionAds = {
  objetivo?: string
  ubicaciones?: string[]
  radio_km?: number | null
  edad_min?: number | null
  edad_max?: number | null
  genero?: 'todos' | 'hombres' | 'mujeres'
  perfil?: string
  intereses?: string[]
  presupuesto_diario?: number | null
}

const OBJETIVOS = [
  { id: 'mensajes_whatsapp', label: 'Mensajes a WhatsApp' },
  { id: 'mensajes_instagram', label: 'Mensajes a Instagram' },
  { id: 'formulario', label: 'Formulario de contacto' },
  { id: 'trafico', label: 'Visitas a la web' },
]

const lista = (v: string) => v.split(',').map((x) => x.trim()).filter(Boolean)
const numero = (v: string) => (v === '' ? null : Number(v))

/** Limpia la segmentación para guardarla: null si está vacía (así AdsBoom sabe que debe sugerirla). */
export function segmentacionParaGuardar(s: SegmentacionAds | null | undefined): SegmentacionAds | null {
  if (!s) return null
  const util = Object.entries(s).some(([k, v]) => k !== 'objetivo' && k !== 'genero' && (Array.isArray(v) ? v.length : v !== null && v !== undefined && v !== ''))
  return util ? s : null
}

// Campo de lista separada por comas: guarda el texto tal como se escribe y entrega la lista limpia.
function ListaInput({ valor, onCambio, placeholder, className }: {
  valor: string[] | undefined; onCambio: (v: string[]) => void; placeholder: string; className: string
}) {
  const [texto, setTexto] = useState((valor || []).join(', '))
  return <input value={texto} placeholder={placeholder} className={className}
    onChange={(e) => { setTexto(e.target.value); onCambio(lista(e.target.value)) }} />
}

export function SegmentacionAdsEditor({ value, onChange, abierto = false }: {
  value: SegmentacionAds | null | undefined
  onChange: (v: SegmentacionAds) => void
  abierto?: boolean
}) {
  const s: SegmentacionAds = value || {}
  const set = (cambio: Partial<SegmentacionAds>) => onChange({ ...s, ...cambio })
  const input = 'w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20'

  return (
    <details open={abierto} className="rounded-xl border border-border bg-surface-alt/50 group">
      <summary className="cursor-pointer select-none px-4 py-3 text-sm font-medium flex items-center gap-2">
        <Megaphone size={16} className="text-accent" /> Segmentación para AdsBoom
        <span className="ml-auto text-xs font-normal text-text-muted">{segmentacionParaGuardar(value) ? 'Configurada' : 'Opcional'}</span>
      </summary>
      <div className="px-4 pb-4 space-y-3">
        <p className="text-xs text-text-muted">A quién le vendes esto. AdsBoom la usa al crear los anuncios con IA; si la dejas vacía, la IA la sugiere.</p>
        <div>
          <label className="block text-xs font-medium mb-1">¿A quién le vendes? (perfil del comprador)</label>
          <textarea rows={2} value={s.perfil || ''} onChange={(e) => set({ perfil: e.target.value })}
            placeholder="Ej. familias jóvenes de Quito que buscan su primera casa; inversionistas que quieren rentar en Airbnb"
            className={input} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">Objetivo del anuncio</label>
            <select value={s.objetivo || 'mensajes_whatsapp'} onChange={(e) => set({ objetivo: e.target.value })} className={input}>
              {OBJETIVOS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Presupuesto diario ($)</label>
            <input type="number" min={1} value={s.presupuesto_diario ?? ''} onChange={(e) => set({ presupuesto_diario: numero(e.target.value) })} placeholder="5" className={input} />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className="block text-xs font-medium mb-1">Ubicaciones (separadas por coma)</label>
            <ListaInput valor={s.ubicaciones} onCambio={(v) => set({ ubicaciones: v })} placeholder="Quito, Sangolquí, Cumbayá" className={input} />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className="block text-xs font-medium mb-1">Radio (km)</label>
            <input type="number" min={1} value={s.radio_km ?? ''} onChange={(e) => set({ radio_km: numero(e.target.value) })} placeholder="25" className={input} />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Edad desde</label>
            <input type="number" min={18} max={65} value={s.edad_min ?? ''} onChange={(e) => set({ edad_min: numero(e.target.value) })} placeholder="28" className={input} />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Edad hasta</label>
            <input type="number" min={18} max={65} value={s.edad_max ?? ''} onChange={(e) => set({ edad_max: numero(e.target.value) })} placeholder="60" className={input} />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Género</label>
            <select value={s.genero || 'todos'} onChange={(e) => set({ genero: e.target.value as SegmentacionAds['genero'] })} className={input}>
              <option value="todos">Todos</option><option value="hombres">Hombres</option><option value="mujeres">Mujeres</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Intereses (separados por coma)</label>
            <ListaInput valor={s.intereses} onCambio={(v) => set({ intereses: v })} placeholder="Bienes raíces, Airbnb" className={input} />
          </div>
        </div>
      </div>
    </details>
  )
}
