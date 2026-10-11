'use client'

// MARKETING → ANUNCIOS. Qué producto promociona cada anuncio de Meta y a qué precio.
// Es lo que lee el agente de WhatsApp cuando un cliente llega desde un anuncio (lib/anuncios.ts).
// Los anuncios y su texto se traen solos de Meta; aquí una persona confirma el producto y el precio.
import { useCallback, useEffect, useState } from 'react'
import { Check, Loader2, RefreshCw } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import ListaPro from '@/components/ListaPro'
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

      {cargando ? (
        <div className="flex justify-center py-16"><Loader2 className="animate-spin text-accent" /></div>
      ) : !anuncios.length ? (
        <p className="text-sm text-text-muted bg-white rounded-xl border border-border p-6">Todavía no hay anuncios. Toca «Traer anuncios de Meta».</p>
      ) : (
        <ListaPro<Anuncio>
          id="anuncios" items={anuncios} clave={(a) => a.id} nombrePlural="anuncios" placeholderBuscar="Buscar por nombre, campaña o texto del anuncio…"
          buscar={(a) => `${a.nombre || ''} ${a.titulo || ''} ${a.campana || ''} ${a.texto || ''} ${productos.find((p) => p.id === a.producto_id)?.nombre || ''}`}
          agruparInicial="" ordenInicial={{ columna: 'creado', desc: true }}
          filtros={[
            { id: 'estado', titulo: 'Estado', botones: true, valor: (a) => a.estado || null, etiqueta: (v) => ESTADO[v] || v, orden: ['ACTIVE', 'PAUSED', 'CAMPAIGN_PAUSED', 'ADSET_PAUSED', 'WITH_ISSUES', 'ARCHIVED'] },
            { id: 'revisado', titulo: 'Revisión', valor: (a) => (a.revisado ? 'si' : 'no'), etiqueta: (v) => (v === 'si' ? 'Revisados' : 'Sin revisar') },
            { id: 'producto', titulo: 'Producto', valor: (a) => (a.producto_id ? 'con' : 'sin'), etiqueta: (v) => (v === 'con' ? 'Con producto del catálogo' : 'Sin producto asignado') },
            { id: 'promo', titulo: 'Promoción', valor: (a) => (a.es_promo ? 'si' : 'no'), etiqueta: (v) => (v === 'si' ? 'En promoción' : 'Sin promoción') },
            { id: 'campana', titulo: 'Campaña', valor: (a) => a.campana || null },
          ]}
          agrupar={[
            { id: 'campana', titulo: 'Campaña', valor: (a) => a.campana || '' },
            { id: 'estado', titulo: 'Estado', valor: (a) => a.estado || '', etiqueta: (v) => ESTADO[v] || v },
            { id: 'producto', titulo: 'Producto', valor: (a) => productos.find((p) => p.id === a.producto_id)?.nombre || '' },
          ]}
          resumen={(v) => (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[['Anuncios en la vista', v.length, `${v.filter((a) => ACTIVO(a.estado)).length} activos`], ['Sin revisar', v.filter((a) => !a.revisado).length, 'el agente avisa que el precio no está confirmado'], ['Con promoción', v.filter((a) => a.es_promo).length, 'precio distinto al del catálogo'], ['Sin producto', v.filter((a) => !a.producto_id).length, 'no ligados al catálogo']].map(([a, b, c]) => (
                <div key={String(a)} className="rounded-xl border border-border bg-white p-4"><p className="eyebrow">{a}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{b}</p><p className="mt-0.5 text-[11px] text-text-muted">{c}</p></div>
              ))}
            </div>
          )}
          columnas={[
            { id: 'anuncio', titulo: 'Anuncio', orden: (a) => (a.nombre || a.titulo || '').toLowerCase(), render: (a) => (
              <div className="max-w-xs min-w-[200px]"><p className="font-medium">{a.nombre || a.titulo || a.id}</p>
                <p className="text-[11px] text-text-muted">{ESTADO[a.estado || ''] || a.estado}{a.campana ? ` · ${a.campana}` : ''}</p>
                {a.texto && <p className="text-xs text-text-muted mt-1 line-clamp-2" title={a.texto}>{a.texto}</p>}</div>) },
            { id: 'creado', titulo: 'Creado', ocultarMovil: true, orden: (a) => a.creado_en, render: (a) => <span className="whitespace-nowrap text-xs text-text-muted">{a.creado_en ? new Date(a.creado_en).toLocaleDateString('es-EC') : '—'}</span> },
            { id: 'precios', titulo: 'Precios en el texto', ocultarMovil: true, render: (a) => <span className="text-xs tabular-nums whitespace-nowrap">{a.detectado?.precios?.length ? a.detectado.precios.map(usd).join(' · ') : '—'}{a.detectado?.metros?.length ? <span className="block text-text-muted">{a.detectado.metros.join(', ')} m²</span> : null}</span> },
            { id: 'producto', titulo: <span className="inline-flex items-center gap-1">Producto <Ayuda termino="anuncio_producto" /></span>, render: (a) => { const e = campo(a); return (
              <select value={e.producto_id} onChange={(ev) => cambiar(a, 'producto_id', ev.target.value)} className="rounded-lg border border-border px-2 py-1.5 text-xs max-w-[180px]">
                <option value="">No es un producto del catálogo</option>
                {productos.map((p) => <option key={p.id} value={p.id}>{p.nombre}{p.precio ? ` · ${usd(p.precio)}` : ''}</option>)}
              </select>) } },
            { id: 'precio', titulo: <span className="inline-flex items-center gap-1">Precio del anuncio <Ayuda termino="precio_promocional" lado="izquierda" /></span>, render: (a) => { const e = campo(a), prod = productos.find((p) => p.id === (e.producto_id || a.producto_id)); return (
              <div><input value={e.precio} onChange={(ev) => cambiar(a, 'precio', ev.target.value.replace(/[^\d.]/g, ''))} placeholder="—" className="w-24 rounded-lg border border-border px-2 py-1.5 text-xs tabular-nums" />
                {prod?.precio && Number(e.precio) > 0 && (
                  <span className={`block text-[11px] mt-1 ${Number(e.precio) < prod.precio ? 'text-emerald-700' : Number(e.precio) > prod.precio ? 'text-amber-700' : 'text-text-muted'}`}>
                    {Number(e.precio) < prod.precio ? `Promoción: ${Math.round((1 - Number(e.precio) / prod.precio) * 100)} % bajo catálogo` : Number(e.precio) > prod.precio ? 'Por encima del catálogo' : 'Igual al catálogo'}
                  </span>)}</div>) } },
            { id: 'promo', titulo: 'Promo hasta', ocultarMovil: true, render: (a) => <input type="date" value={campo(a).promo_hasta} onChange={(ev) => cambiar(a, 'promo_hasta', ev.target.value)} className="rounded-lg border border-border px-2 py-1.5 text-xs" /> },
            { id: 'confirmar', titulo: '', render: (a) => (
              <button onClick={() => guardar(a)} disabled={!!ocupado} className="rounded-lg border border-border px-2.5 py-1.5 text-xs hover:border-accent inline-flex items-center gap-1 disabled:opacity-50 whitespace-nowrap">
                {ocupado === a.id ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />} {a.revisado ? 'Revisado' : 'Confirmar'}
              </button>) },
          ]}
        />
      )}
    </div>
  )
}
