'use client'

// MARKETING → ANUNCIOS. Qué producto promociona cada anuncio de Meta y a qué precio.
// Es lo que lee el agente de WhatsApp cuando un cliente llega desde un anuncio (lib/anuncios.ts).
// Los anuncios y su texto se traen solos de Meta; aquí una persona confirma el producto y el precio.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, Loader2, RefreshCw } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { getAuthHeaders } from '@/lib/auth-context'
import { toast } from '@/lib/toast'
import type { Lectura } from '@/lib/hoy-lectura'

type Producto = { id: string; nombre: string; precio: number | null; precio_desde: number | null; metros_cuadrados: number | null }
type Anuncio = {
  id: string; nombre: string | null; campana: string | null; estado: string | null; titulo: string | null; texto: string | null
  creado_en: string | null; producto_id: string | null; precio_anuncio: number | null; es_promo: boolean | null
  promo_hasta: string | null; detectado: { precios?: number[]; metros?: number[] } | null; revisado: boolean
}

const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')
const ACTIVO = (e: string | null) => e === 'ACTIVE'
const ESTADO: Record<string, string> = {
  ACTIVE: 'Activo', PAUSED: 'Pausado', CAMPAIGN_PAUSED: 'Campaña pausada', ADSET_PAUSED: 'Conjunto pausado',
  ARCHIVED: 'Archivado', DELETED: 'Eliminado', WITH_ISSUES: 'Con problemas', DISAPPROVED: 'Rechazado',
}

function lecturasAnuncios(anuncios: Anuncio[], productos: Producto[]): Lectura[] {
  const c: Lectura[] = []
  const sinRevisar = anuncios.filter((a) => !a.revisado)
  const activosSinRevisar = sinRevisar.filter((a) => ACTIVO(a.estado))
  if (activosSinRevisar.length) {
    c.push({
      titulo: `${activosSinRevisar.length} anuncios activos sin revisar`,
      texto: 'Mientras un anuncio no está revisado, el agente de WhatsApp avisa que el precio no está confirmado y pide verificar antes de comprometerse. Confirmar producto y precio toma un minuto por anuncio.',
      fuente: 'Anuncios de la cuenta de Meta sincronizados con el CRM', tono: 'alerta', para: 'Quien maneja la pauta',
    })
  }
  const varios = sinRevisar.filter((a) => (a.detectado?.precios?.length || 0) > 1)
  if (varios.length) {
    c.push({
      titulo: `${varios.length} anuncios muestran más de un precio`,
      texto: 'El CRM no elige por ti cuál es el precio del producto: marca el correcto. Si el anuncio compara precios («antes $X, ahora $Y»), el que vale es el que el cliente puede pagar hoy.',
      fuente: 'Precios leídos del texto de cada anuncio', tono: 'dato', para: 'Quien maneja la pauta',
    })
  }
  const sinProducto = anuncios.filter((a) => a.revisado && !a.producto_id).length
  if (!productos.length) {
    c.push({
      titulo: 'El catálogo no tiene productos activos',
      texto: 'Sin catálogo, el agente no puede dar precios y ofrece cotizar. Carga los productos en Operación → Catálogo 321.',
      fuente: 'Catálogo 321', tono: 'alerta', para: 'Dirección', cruzar: { texto: 'Catálogo 321', href: '/catalogo-321' },
    })
  } else if (sinProducto) {
    c.push({
      titulo: `${sinProducto} anuncios revisados no corresponden a ningún producto del catálogo`,
      texto: 'Si el anuncio promociona algo que se vende (una casa, un modelo nuevo), conviene crearlo en el catálogo: así su precio queda en un solo lugar y el agente lo conoce.',
      fuente: 'Anuncios revisados sin producto', tono: 'dato', para: 'Dirección',
    })
  }
  return c
}

export default function AnunciosPage() {
  const [anuncios, setAnuncios] = useState<Anuncio[]>([])
  const [productos, setProductos] = useState<Producto[]>([])
  const [cargando, setCargando] = useState(true)
  const [ocupado, setOcupado] = useState('')
  const [soloActivos, setSoloActivos] = useState(false)
  const [edicion, setEdicion] = useState<Record<string, { producto_id: string; precio: string; promo_hasta: string }>>({})

  const cargar = useCallback(async () => {
    setCargando(true)
    try {
      const r = await fetch('/api/anuncios', { headers: await getAuthHeaders() })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || 'No se pudo cargar')
      setAnuncios(d.anuncios); setProductos(d.productos)
    } catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo cargar') }
    setCargando(false)
  }, [])
  useEffect(() => { void cargar() }, [cargar])

  async function sincronizar() {
    setOcupado('sync')
    try {
      const r = await fetch('/api/anuncios', { method: 'POST', headers: await getAuthHeaders() })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error)
      toast.success(`${d.anuncios} anuncios traídos de Meta`)
      await cargar()
    } catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo sincronizar') }
    setOcupado('')
  }

  async function guardar(a: Anuncio) {
    const e = edicion[a.id] || { producto_id: a.producto_id || '', precio: a.precio_anuncio ? String(a.precio_anuncio) : '', promo_hasta: a.promo_hasta || '' }
    setOcupado(a.id)
    try {
      const r = await fetch('/api/anuncios', {
        method: 'PATCH', headers: { ...(await getAuthHeaders()), 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: a.id, producto_id: e.producto_id || null, precio_anuncio: e.precio || null, promo_hasta: e.promo_hasta || null }),
      })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error)
      setAnuncios((xs) => xs.map((x) => (x.id === a.id ? d.anuncio : x)))
      toast.success('Anuncio confirmado')
    } catch (err) { toast.error(err instanceof Error ? err.message : 'No se pudo guardar') }
    setOcupado('')
  }

  const visibles = useMemo(() => anuncios.filter((a) => !soloActivos || ACTIVO(a.estado)), [anuncios, soloActivos])
  const campo = (a: Anuncio) => edicion[a.id] || { producto_id: a.producto_id || '', precio: a.precio_anuncio ? String(a.precio_anuncio) : '', promo_hasta: a.promo_hasta || '' }
  const cambiar = (a: Anuncio, k: 'producto_id' | 'precio' | 'promo_hasta', v: string) =>
    setEdicion((x) => ({ ...x, [a.id]: { ...campo(a), [k]: v } }))

  return (
    <div className="max-w-6xl">
      <PageHeader
        eyebrow="Marketing"
        title="Anuncios"
        subtitle="Qué producto promociona cada anuncio y a qué precio. El agente de WhatsApp lo usa para atender a quien llega desde un anuncio, durante las primeras 24 horas."
        actions={
          <button onClick={sincronizar} disabled={!!ocupado} className="px-3 py-2 text-xs font-medium rounded-lg bg-accent text-white hover:opacity-90 disabled:opacity-50 inline-flex items-center gap-1.5">
            {ocupado === 'sync' ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />} Traer anuncios de Meta
          </button>
        }
      />
      <Lecturas items={lecturasAnuncios(anuncios, productos)} />

      <label className="text-xs text-text-muted inline-flex items-center gap-1.5 mb-3">
        <input type="checkbox" checked={soloActivos} onChange={(e) => setSoloActivos(e.target.checked)} /> Solo anuncios activos
      </label>

      {cargando ? (
        <div className="flex justify-center py-16"><Loader2 className="animate-spin text-accent" /></div>
      ) : !anuncios.length ? (
        <p className="text-sm text-text-muted bg-white rounded-xl border border-border p-6">Todavía no hay anuncios. Toca «Traer anuncios de Meta».</p>
      ) : (
        <div className="bg-white rounded-xl border border-border overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-text-muted border-b border-border">
                <th className="p-3 font-medium">Anuncio</th>
                <th className="p-3 font-medium">Precios en el texto</th>
                <th className="p-3 font-medium">Producto <Ayuda termino="anuncio_producto" /></th>
                <th className="p-3 font-medium">Precio del anuncio <Ayuda termino="precio_promocional" lado="izquierda" /></th>
                <th className="p-3 font-medium">Promo hasta</th>
                <th className="p-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {visibles.map((a) => {
                const e = campo(a)
                const prod = productos.find((p) => p.id === (e.producto_id || a.producto_id))
                return (
                  <tr key={a.id} className="border-b border-border last:border-0 align-top">
                    <td className="p-3 max-w-xs">
                      <p className="font-medium">{a.nombre || a.titulo || a.id}</p>
                      <p className="text-[11px] text-text-muted">{ESTADO[a.estado || ''] || a.estado} · {a.creado_en ? new Date(a.creado_en).toLocaleDateString('es-EC') : '—'}{a.campana ? ` · ${a.campana}` : ''}</p>
                      {a.texto && <p className="text-xs text-text-muted mt-1 line-clamp-3" title={a.texto}>{a.texto}</p>}
                    </td>
                    <td className="p-3 text-xs tabular-nums whitespace-nowrap">
                      {a.detectado?.precios?.length ? a.detectado.precios.map(usd).join(' · ') : '—'}
                      {a.detectado?.metros?.length ? <span className="block text-text-muted">{a.detectado.metros.join(', ')} m²</span> : null}
                    </td>
                    <td className="p-3">
                      <select value={e.producto_id} onChange={(ev) => cambiar(a, 'producto_id', ev.target.value)} className="rounded-lg border border-border px-2 py-1.5 text-xs max-w-[180px]">
                        <option value="">No es un producto del catálogo</option>
                        {productos.map((p) => <option key={p.id} value={p.id}>{p.nombre}{p.precio ? ` · ${usd(p.precio)}` : ''}</option>)}
                      </select>
                    </td>
                    <td className="p-3">
                      <input value={e.precio} onChange={(ev) => cambiar(a, 'precio', ev.target.value.replace(/[^\d.]/g, ''))} placeholder="—" className="w-24 rounded-lg border border-border px-2 py-1.5 text-xs tabular-nums" />
                      {prod?.precio && Number(e.precio) > 0 && (
                        <span className={`block text-[11px] mt-1 ${Number(e.precio) < prod.precio ? 'text-emerald-700' : Number(e.precio) > prod.precio ? 'text-amber-700' : 'text-text-muted'}`}>
                          {Number(e.precio) < prod.precio ? `Promoción: ${Math.round((1 - Number(e.precio) / prod.precio) * 100)} % bajo catálogo`
                            : Number(e.precio) > prod.precio ? 'Por encima del catálogo' : 'Igual al catálogo'}
                        </span>
                      )}
                    </td>
                    <td className="p-3"><input type="date" value={e.promo_hasta} onChange={(ev) => cambiar(a, 'promo_hasta', ev.target.value)} className="rounded-lg border border-border px-2 py-1.5 text-xs" /></td>
                    <td className="p-3 whitespace-nowrap">
                      <button onClick={() => guardar(a)} disabled={!!ocupado} className="rounded-lg border border-border px-2.5 py-1.5 text-xs hover:border-accent inline-flex items-center gap-1 disabled:opacity-50">
                        {ocupado === a.id ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />} {a.revisado ? 'Revisado' : 'Confirmar'}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
