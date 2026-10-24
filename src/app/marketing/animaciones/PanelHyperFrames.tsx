'use client'

// Controles solo de HyperFrames: ejemplo base, subtítulos y piezas del catálogo oficial (bloques y componentes). Nada de Remotion aquí.
import { useMemo, useState } from 'react'
import Ayuda from '@/components/Ayuda'
import catalogo from '@/lib/motores/hyperframes-catalogo.json'
import { Bento } from './Bento'

export interface ConfigHyperFrames { ejemplo: string; subtitulos: string; piezas: string[] }
export const CONFIG_HF_INICIAL: ConfigHyperFrames = { ejemplo: '', subtitulos: 'motor', piezas: [] }

interface Item { n: string; t: string; ti: string; d: string; tags: string[]; w?: number; h?: number; dur?: number; img?: string; vid?: string }
const ITEMS = catalogo as Item[]
const ETIQUETAS: [string, string][] = [['', 'Todo'], ['transition', 'Transiciones'], ['camera', 'Cámara'], ['typography', 'Tipografía'], ['title-card', 'Títulos'], ['overlay', 'Superposiciones'],
  ['texture', 'Texturas'], ['background', 'Fondos'], ['motion-primitive', 'Movimientos'], ['3d', '3D'], ['vertical', 'Vertical'], ['data', 'Datos'], ['handwritten', 'A mano'], ['lower-third', 'Rótulos']]

function Tarjeta({ it, elegido, alternar }: { it: Item; elegido: boolean; alternar: () => void }) {
  const [ver, setVer] = useState(false)
  const [malImg, setMalImg] = useState(false)   // si la vista previa no carga, se muestra la ficha de texto (nunca un cuadro roto)
  const [malVid, setMalVid] = useState(false)
  const proporcion = it.w && it.h ? `${it.w} / ${it.h}` : '16 / 9'   // cada tarjeta tiene la forma real de su video: las verticales son altas, las anchas bajas
  return (
    <button type="button" onClick={alternar} onMouseEnter={() => setVer(true)} onMouseLeave={() => setVer(false)}
      className={`flex h-full w-full flex-col overflow-hidden rounded-lg border text-left ${elegido ? 'border-accent ring-2 ring-accent/40' : 'border-border hover:border-accent'}`}>
      <div className="flex w-full flex-none items-center justify-center bg-black" style={{ aspectRatio: proporcion }}>
        {ver && it.vid && !malVid ? <video src={it.vid} autoPlay muted loop playsInline onError={() => setMalVid(true)} className="h-full w-full object-contain" />
          : it.img && !malImg ? <img src={it.img} alt="" loading="lazy" onError={() => setMalImg(true)} className="h-full w-full object-contain" />
          : <span className="px-2 text-center text-[10px] leading-tight text-white/70">{it.ti}</span>}
      </div>
      <div className="min-h-0 flex-1 overflow-hidden p-1.5">
        <p className="truncate text-[11px] font-medium leading-tight">{it.ti} <span className="text-text-muted">· {it.t === 'block' ? 'bloque' : it.t === 'component' ? 'componente' : 'ejemplo'}</span></p>
        <p className="line-clamp-2 text-[10px] leading-snug text-text-muted">{it.d}</p>
      </div>
    </button>
  )
}

export function PanelHyperFrames({ valor, cambiar }: { valor: ConfigHyperFrames; cambiar: (v: ConfigHyperFrames) => void }) {
  const [busca, setBusca] = useState('')
  const [tag, setTag] = useState('')
  const ejemplos = ITEMS.filter((i) => i.t === 'example')
  const subtitulos = ITEMS.filter((i) => i.t === 'component' && i.tags.includes('captions'))
  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase()
    return ITEMS.filter((i) => i.t !== 'example' && !i.tags.includes('captions') && (!tag || i.tags.includes(tag))
      && (!q || i.n.includes(q) || i.ti.toLowerCase().includes(q) || i.d.toLowerCase().includes(q) || i.tags.some((t) => t.includes(q))))
      .sort((a, b) => Number(!!b.img) - Number(!!a.img)).slice(0, 48)
  }, [busca, tag])
  const alternar = (n: string) => cambiar({ ...valor, piezas: valor.piezas.includes(n) ? valor.piezas.filter((x) => x !== n) : [...valor.piezas, n].slice(0, 12) })
  return (
    <div className="grid min-w-0 max-w-full gap-3 overflow-x-hidden rounded-xl border border-border bg-surface-alt/40 p-3">
      <p className="text-xs font-semibold">Ajustes de HyperFrames <Ayuda termino="hf_catalogo" /></p>
      <div>
        <p className="mb-1 text-[11px] font-medium text-text-muted">1 · Ejemplo base: el estilo de TODO el video <Ayuda termino="hf_ejemplo" /></p>
        <Bento altoMax={420} items={[{ n: '', ti: '', t: '', d: '', tags: [], w: 4, h: 3 } as Item, ...ejemplos]}
          hijo={(e) => e.n === ''
            ? <button type="button" onClick={() => cambiar({ ...valor, ejemplo: '' })} className={`h-full w-full rounded-lg border p-3 text-left text-[11px] ${!valor.ejemplo ? 'border-accent ring-2 ring-accent/40' : 'border-border'}`}><b>Ninguno</b><br />La IA decide el estilo con las reglas de la skill (buena opción para empezar).</button>
            : <Tarjeta it={e} elegido={valor.ejemplo === e.n} alternar={() => cambiar({ ...valor, ejemplo: valor.ejemplo === e.n ? '' : e.n })} />} />
      </div>
      <label className="block"><span className="mb-1 block text-[11px] font-medium text-text-muted">2 · Subtítulos <Ayuda termino="hf_subtitulos" /></span>
        <select className="w-full rounded-lg border border-border bg-white px-2 py-1.5 text-xs" value={valor.subtitulos} onChange={(e) => cambiar({ ...valor, subtitulos: e.target.value })}>
          <option value="motor">Sincronizados del motor (frase con la palabra resaltada)</option>
          <option value="ninguno">Sin subtítulos</option>
          {subtitulos.map((s) => <option key={s.n} value={s.n}>Catálogo · {s.ti}</option>)}
        </select></label>
      <div>
        <p className="mb-1 text-[11px] font-medium text-text-muted">3 · Efectos y recursos extra que se suman al video ({valor.piezas.length}/12) <Ayuda termino="hf_piezas" /></p>
        {valor.piezas.length > 0 && <div className="mb-2 flex flex-wrap gap-1">{valor.piezas.map((p) => <button key={p} type="button" onClick={() => alternar(p)} className="rounded-full bg-accent/10 px-2 py-0.5 text-[11px] text-accent">{p} ✕</button>)}</div>}
        <div className="mb-2 flex flex-wrap gap-1">{ETIQUETAS.map(([id, txt]) => <button key={id} type="button" onClick={() => setTag(id)} className={`rounded-full border px-2 py-0.5 text-[11px] ${tag === id ? 'border-accent text-accent' : 'border-border text-text-muted'}`}>{txt}</button>)}</div>
        <input className="mb-2 w-full rounded-lg border border-border bg-white px-2 py-1.5 text-xs" placeholder="Buscar en inglés: zoom, glitch, film grain, map…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <Bento altoMax={560} items={lista} hijo={(i) => <Tarjeta it={i} elegido={valor.piezas.includes(i.n)} alternar={() => alternar(i.n)} />} />
      </div>
    </div>
  )
}
