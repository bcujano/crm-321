'use client'

// Inteligencia de mercado · Opinión de Valor Referencial.
// El formulario guía: pide lo mínimo legal, avisa cuándo hace falta un perito y muestra el rango, nunca una cifra sola.
import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, FileSignature, Loader2, Plus, Scale, Trash2 } from 'lucide-react'
import { emitirValoracion, fetchValoraciones, fetchValoracion, firmarValoracion } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'
import { Kpi, PageHeader } from '@/components/ui'

const MOTIVOS = [
  { clave: 'credito', etiqueta: 'Crédito hipotecario, banco o BIESS' },
  { clave: 'judicial', etiqueta: 'Juicio, partición, sucesión o remate' },
  { clave: 'societario', etiqueta: 'Aporte a una compañía o NIIF' },
  { clave: 'expropiacion', etiqueta: 'Expropiación o reclamo de avalúo' },
  { clave: 'seguro', etiqueta: 'Seguro, garantía o dación en pago' },
  { clave: 'atipico', etiqueta: 'Industrial, hotelero, agrícola o en planos' },
  { clave: 'legal', etiqueta: 'Gravámenes, litigio o linderos discutidos' },
]
const ESTADOS = ['nuevo', 'muy_bueno', 'bueno', 'regular', 'malo']
const usd = (n: number) => '$' + Number(n || 0).toLocaleString('es-EC', { maximumFractionDigits: 0 })
const vacio = { fuente: 'Portal inmobiliario', url: '', metros: '', precio: '', antiguedad: '', estado_conservacion: 'bueno', ubicacion: '' }

export default function ValoracionPage() {
  const { isAdmin } = useAuth()
  const [d, setD] = useState<any>({ direccion: '', metros_construccion: '', metros_terreno: '', antiguedad: '', estado_conservacion: 'bueno', origen_superficie: 'escritura', codigo_catastral: '', costo_m2: '', precio_m2_terreno: '', renta_mensual: '', tasa_capitalizacion_pct: '7' })
  const [comparables, setComparables] = useState<any[]>([{ ...vacio }, { ...vacio }, { ...vacio }])
  const [motivos, setMotivos] = useState<string[]>([])
  const [res, setRes] = useState<any>(null)
  const [lista, setLista] = useState<any[]>([])
  const [emitiendo, setEmitiendo] = useState(false)

  const cargar = useCallback(async () => {
    try { setLista((await fetchValoraciones()).ovrs || []) } catch (e: any) { toast.error(e.message) }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  async function emitir() {
    setEmitiendo(true); setRes(null)
    try {
      const r = await emitirValoracion({ datos: d, comparables: comparables.filter((c) => c.metros && c.precio), motivos_perito: motivos })
      setRes(r)
      if (!r.bloqueado) { toast.success('Opinión de valor emitida'); cargar() }
    } catch (e: any) { toast.error(e.message) }
    setEmitiendo(false)
  }

  async function ver(id: string) {
    try { setRes({ ovr: (await fetchValoracion(id)).ovr }) } catch (e: any) { toast.error(e.message) }
  }
  async function firmar(id: string) {
    if (!confirm('Vas a firmar esta opinión de valor con tu nombre. ¿Continuar?')) return
    try { await firmarValoracion(id); toast.success('Firmada'); cargar(); ver(id) } catch (e: any) { toast.error(e.message) }
  }

  const campo = (k: string, label: string, tipo = 'text', ayuda?: string) => (
    <label className="block">
      <span className="text-xs text-text-muted">{label}</span>
      <input type={tipo} value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })}
        className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none" />
      {ayuda && <span className="text-[11px] text-text-muted">{ayuda}</span>}
    </label>
  )

  return (
    <div>
      <PageHeader eyebrow="Inteligencia de mercado" title="Opinión de Valor Referencial"
        subtitle="Cálculo con fórmulas (no con IA) y rango de precio sugerido. No es un avalúo: para banco, BIESS o juicios se requiere un perito calificado." />

      <div className="grid lg:grid-cols-[1.15fr_1fr] gap-6">
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-border p-5">
            <p className="eyebrow mb-3">1 · Para qué se va a usar</p>
            <p className="text-sm text-text-muted mb-3">Marca lo que aplique. Si marcas algo, el sistema no emite y deriva a un perito calificado (así lo exige la ley).</p>
            <div className="grid sm:grid-cols-2 gap-2">
              {MOTIVOS.map((m) => (
                <label key={m.clave} className="flex items-start gap-2 text-sm">
                  <input type="checkbox" checked={motivos.includes(m.clave)} className="mt-0.5"
                    onChange={(e) => setMotivos(e.target.checked ? [...motivos, m.clave] : motivos.filter((x) => x !== m.clave))} />
                  <span>{m.etiqueta}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-border p-5">
            <p className="eyebrow mb-3">2 · El inmueble</p>
            <div className="grid sm:grid-cols-2 gap-3">
              {campo('direccion', 'Dirección')}
              {campo('codigo_catastral', 'Código catastral (opcional)')}
              {campo('metros_construccion', 'm² de construcción', 'number')}
              {campo('metros_terreno', 'm² de terreno', 'number')}
              {campo('antiguedad', 'Edad en años', 'number')}
              <label className="block">
                <span className="text-xs text-text-muted">Estado de conservación</span>
                <select value={d.estado_conservacion} onChange={(e) => setD({ ...d, estado_conservacion: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm">
                  {ESTADOS.map((e) => <option key={e} value={e}>{e.replace('_', ' ')}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-xs text-text-muted">Origen de la superficie</span>
                <select value={d.origen_superficie} onChange={(e) => setD({ ...d, origen_superficie: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm">
                  <option value="escritura">Escritura</option><option value="catastro">Catastro</option><option value="medicion">Medición en sitio</option>
                </select>
              </label>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-border p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="eyebrow">3 · Comparables (mínimo 3)</p>
                <p className="text-xs text-text-muted mt-1">Ofertas reales del mismo sector, con su enlace.</p>
              </div>
              <button onClick={() => setComparables([...comparables, { ...vacio }])} className="inline-flex items-center gap-1 text-xs text-accent"><Plus size={13} /> Agregar</button>
            </div>
            <div className="space-y-3">
              {comparables.map((c, i) => (
                <div key={i} className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-end">
                  {(['ubicacion', 'metros', 'precio', 'antiguedad'] as const).map((k) => (
                    <label key={k} className="block">
                      <span className="text-[11px] text-text-muted">{k === 'ubicacion' ? 'Sector' : k === 'metros' ? 'm²' : k === 'precio' ? 'Precio $' : 'Años'}</span>
                      <input value={c[k]} onChange={(e) => setComparables(comparables.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))}
                        className="mt-1 w-full rounded-lg border border-border px-2 py-1.5 text-sm" />
                    </label>
                  ))}
                  <div className="flex items-center gap-2">
                    <input placeholder="enlace" value={c.url} onChange={(e) => setComparables(comparables.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))}
                      className="w-full rounded-lg border border-border px-2 py-1.5 text-sm" />
                    <button onClick={() => setComparables(comparables.filter((_, j) => j !== i))} className="text-text-muted hover:text-red-600"><Trash2 size={14} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <details className="bg-white rounded-xl border border-border p-5">
            <summary className="eyebrow cursor-pointer">4 · Métodos adicionales (opcional)</summary>
            <div className="grid sm:grid-cols-2 gap-3 mt-3">
              {campo('costo_m2', 'Costo de reposición por m² ($)', 'number', 'Activa el método de costo')}
              {campo('precio_m2_terreno', 'Precio del terreno por m² ($)', 'number')}
              {campo('renta_mensual', 'Renta mensual ($)', 'number', 'Activa el método de renta')}
              {campo('tasa_capitalizacion_pct', 'Tasa de capitalización (%)', 'number')}
            </div>
          </details>

          <button onClick={emitir} disabled={emitiendo}
            className="w-full rounded-lg bg-primary text-white py-2.5 text-sm font-medium disabled:opacity-50 inline-flex items-center justify-center gap-2">
            {emitiendo ? <Loader2 size={15} className="animate-spin" /> : <Scale size={15} />} Calcular opinión de valor
          </button>
        </div>

        <div className="space-y-4">
          {res?.bloqueado && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-5">
              <p className="flex items-center gap-2 text-sm font-medium text-amber-900"><AlertTriangle size={15} /> No se emite</p>
              <p className="text-sm text-amber-900 mt-2">{res.mensaje}</p>
            </div>
          )}
          {res?.ovr && (
            <div className="bg-white rounded-xl border border-border p-5">
              <div className="grid grid-cols-3 gap-3 mb-4">
                <Kpi label="Mínimo" value={usd(res.ovr.valor_min)} />
                <Kpi label="Sugerido" value={usd(res.ovr.valor_sugerido)} tone="text-accent" />
                <Kpi label="Máximo" value={usd(res.ovr.valor_max)} />
              </div>
              <p className="text-xs text-text-muted mb-3">Confianza {res.ovr.confianza}/100 · métodos: {(res.ovr.metodos || []).join(', ')}</p>
              <div className="prose prose-sm max-w-none whitespace-pre-line text-sm text-text">{res.ovr.informe_md}</div>
              <div className="flex gap-2 mt-4">
                {isAdmin && res.ovr.estado !== 'firmado' && (
                  <button onClick={() => firmar(res.ovr.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent">
                    <FileSignature size={13} /> Firmar
                  </button>
                )}
                <button onClick={() => navigator.clipboard.writeText(res.ovr.informe_md)} className="rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent">Copiar informe</button>
                {res.ovr.estado === 'firmado' && <span className="text-xs text-emerald-700 self-center">Firmada</span>}
              </div>
            </div>
          )}

          <div className="bg-white rounded-xl border border-border p-5">
            <p className="eyebrow mb-3">Opiniones emitidas</p>
            {lista.length === 0 && <p className="text-sm text-text-muted">Todavía ninguna.</p>}
            {lista.map((o) => (
              <button key={o.id} onClick={() => ver(o.id)} className="w-full text-left flex justify-between gap-3 py-2 border-b border-border last:border-0 hover:bg-surface/60">
                <span className="text-sm truncate">{o.datos?.direccion || 'Sin dirección'}</span>
                <span className="text-xs text-text-muted shrink-0 tabular-nums">{usd(o.valor_min)}–{usd(o.valor_max)} · {o.estado}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
