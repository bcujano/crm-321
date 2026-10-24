'use client'

// Controles solo de Remotion: transiciones de @remotion/transitions, subtítulos, fuente y efectos. Nada de HyperFrames aquí.
import Ayuda from '@/components/Ayuda'
import { RM_EFECTOS, RM_FUENTES, RM_SUBTITULOS, RM_TRANSICIONES, RM_TRANSICIONES_CINE, type ConfigRemotion, type OpcionRemotion } from '@/lib/motores/remotion-catalogo'

function Marcas({ opciones, elegidas, cambiar }: { opciones: OpcionRemotion[]; elegidas: string[]; cambiar: (v: string[]) => void }) {
  return (
    <div className="grid gap-1 sm:grid-cols-2">
      {opciones.map((o) => (
        <label key={o.id} className={`flex cursor-pointer gap-2 rounded-lg border p-2 text-[11px] ${elegidas.includes(o.id) ? 'border-accent bg-accent/5' : 'border-border'}`}>
          <input type="checkbox" checked={elegidas.includes(o.id)} onChange={() => cambiar(elegidas.includes(o.id) ? elegidas.filter((x) => x !== o.id) : [...elegidas, o.id])} />
          <span><b>{o.nombre}</b><br /><span className="text-text-muted">{o.detalle}</span></span>
        </label>
      ))}
    </div>
  )
}

export function PanelRemotion({ valor, cambiar }: { valor: ConfigRemotion; cambiar: (v: ConfigRemotion) => void }) {
  return (
    <div className="grid min-w-0 max-w-full gap-3 overflow-x-hidden rounded-xl border border-border bg-surface-alt/40 p-3">
      <p className="text-xs font-semibold">Controles de Remotion <Ayuda termino="rm_controles" /></p>
      <div><p className="mb-1 text-[11px] font-medium text-text-muted">Transiciones entre escenas (se alternan) <Ayuda termino="rm_transiciones" /></p>
        <Marcas opciones={RM_TRANSICIONES} elegidas={valor.transiciones} cambiar={(v) => cambiar({ ...valor, transiciones: v })} /></div>
      <div><p className="mb-1 text-[11px] font-medium text-text-muted">Transiciones de cine (experimentales) <Ayuda termino="rm_transiciones_cine" /></p>
        <Marcas opciones={RM_TRANSICIONES_CINE} elegidas={valor.cine} cambiar={(v) => cambiar({ ...valor, cine: v })} /></div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block"><span className="mb-1 block text-[11px] font-medium text-text-muted">Subtítulos</span>
          <select className="w-full rounded-lg border border-border bg-white px-2 py-1.5 text-xs" value={valor.subtitulos} onChange={(e) => cambiar({ ...valor, subtitulos: e.target.value })}>
            {RM_SUBTITULOS.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
          </select></label>
        <label className="block"><span className="mb-1 block text-[11px] font-medium text-text-muted">Fuente</span>
          <select className="w-full rounded-lg border border-border bg-white px-2 py-1.5 text-xs" value={valor.fuente} onChange={(e) => cambiar({ ...valor, fuente: e.target.value })}>
            {RM_FUENTES.map((o) => <option key={o.id} value={o.id}>{o.nombre} — {o.detalle}</option>)}
          </select></label>
        <label className="block"><span className="mb-1 block text-[11px] font-medium text-text-muted">Duración de cada transición</span>
          <select className="w-full rounded-lg border border-border bg-white px-2 py-1.5 text-xs" value={valor.transicionCuadros} onChange={(e) => cambiar({ ...valor, transicionCuadros: Number(e.target.value) })}>
            {[6, 9, 12, 15, 20].map((n) => <option key={n} value={n}>{(n / 30).toFixed(2).replace('.', ',')} s</option>)}
          </select></label>
      </div>
      <div><p className="mb-1 text-[11px] font-medium text-text-muted">Efectos</p>
        <Marcas opciones={RM_EFECTOS} elegidas={valor.efectos} cambiar={(v) => cambiar({ ...valor, efectos: v })} /></div>
    </div>
  )
}
