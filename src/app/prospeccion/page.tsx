'use client'

// Prospección con IA: buscar prospectos, ver a quién le sirve cada inmueble y pasarlos al pipeline.
import { useCallback, useEffect, useState } from 'react'
import { Crosshair, ExternalLink, Loader2, Search, Target, UserPlus, X } from 'lucide-react'
import { accionProspeccion, fetchProspeccion } from '@/lib/api'
import { toast } from '@/lib/toast'
import { Kpi, PageHeader } from '@/components/ui'

const ESTADOS = ['todos', 'nuevo', 'contactado', 'respondio', 'convertido', 'descartado'] as const

export default function ProspeccionPage() {
  const [d, setD] = useState<any>({ prospectos: [], stats: {}, tipos: [] })
  const [estado, setEstado] = useState<(typeof ESTADOS)[number]>('todos')
  const [pedido, setPedido] = useState('')
  const [tipo, setTipo] = useState('comprador')
  const [inmueble, setInmueble] = useState('')
  const [perfiles, setPerfiles] = useState<any>(null)
  const [ocupado, setOcupado] = useState('')

  const cargar = useCallback(async () => {
    try { setD(await fetchProspeccion(estado)) } catch (e: any) { toast.error(e.message) }
  }, [estado])
  useEffect(() => { cargar() }, [cargar])

  async function buscar() {
    if (!pedido.trim()) return toast.error('Dime a quién buscar')
    setOcupado('buscar')
    try {
      const r = await accionProspeccion({ accion: 'buscar', pedido, tipo })
      toast.success(`${r.guardados} prospecto(s) nuevos · ${r.descartados_por_duplicado} ya estaban en el CRM`)
      cargar()
    } catch (e: any) { toast.error(e.message) }
    setOcupado('')
  }

  async function perfilar() {
    if (!inmueble.trim()) return toast.error('Describe el inmueble')
    setOcupado('perfil'); setPerfiles(null)
    try { setPerfiles(await accionProspeccion({ accion: 'perfil', descripcion: inmueble })) } catch (e: any) { toast.error(e.message) }
    setOcupado('')
  }

  async function convertir(id: string) {
    try { await accionProspeccion({ accion: 'convertir', id }); toast.success('Pasó a Leads'); cargar() } catch (e: any) { toast.error(e.message) }
  }
  async function descartar(id: string) {
    try { await accionProspeccion({ accion: 'descartar', id, motivo: 'Descartado manualmente' }); cargar() } catch (e: any) { toast.error(e.message) }
  }

  const s = d.stats || {}

  return (
    <div>
      <PageHeader eyebrow="Prospección" title="Buscar clientes, no esperarlos"
        subtitle="La IA busca prospectos en fuentes públicas, los califica, los compara con tu CRM para no repetir y los pasa al pipeline." />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <Kpi label="Prospectos" value={s.total || 0} icon={<Target size={15} className="text-text-muted" />} />
        <Kpi label="Sin contactar" value={s.nuevos || 0} tone={s.nuevos ? 'text-amber-600' : ''} />
        <Kpi label="Contactados" value={s.contactados || 0} />
        <Kpi label="Respondieron" value={s.respondieron || 0} tone={s.respondieron ? 'text-emerald-600' : ''} />
        <Kpi label="Convertidos a lead" value={s.convertidos || 0} hint={`Puntaje promedio ${s.puntaje_promedio || 0}`} />
      </div>

      <div className="grid lg:grid-cols-2 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-border p-5">
          <p className="eyebrow mb-1">Buscar prospectos</p>
          <p className="text-xs text-text-muted mb-3">Escríbelo como se lo pedirías a un asistente. Ejemplos: "dueños que venden casas en Cumbayá", "empresas que necesitan oficinas modulares en Quito", "constructoras que compran terrenos en el Valle".</p>
          <div className="flex flex-wrap gap-2">
            <select value={tipo} onChange={(e) => setTipo(e.target.value)} className="rounded-lg border border-border px-3 py-2 text-sm">
              {(d.tipos || []).map((t: any) => <option key={t.clave} value={t.clave}>{t.etiqueta}</option>)}
            </select>
            <input value={pedido} onChange={(e) => setPedido(e.target.value)} placeholder="¿A quién busco?"
              className="flex-1 min-w-[200px] rounded-lg border border-border px-3 py-2 text-sm focus:border-accent focus:outline-none" />
            <button onClick={buscar} disabled={!!ocupado} className="inline-flex items-center gap-1.5 rounded-lg bg-primary text-white px-4 py-2 text-sm disabled:opacity-50">
              {ocupado === 'buscar' ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />} Buscar
            </button>
          </div>
          <p className="text-[11px] text-text-muted mt-3">Solo datos públicos, con la fuente guardada. Cada prospecto queda con su origen y base legal (LOPDP) y se puede dar de baja.</p>
        </div>

        <div className="bg-white rounded-xl border border-border p-5">
          <p className="eyebrow mb-1">¿A quién le vendo esto?</p>
          <p className="text-xs text-text-muted mb-3">Describe el inmueble y la IA define los perfiles de comprador y la búsqueda exacta para encontrarlos.</p>
          <div className="flex flex-wrap gap-2">
            <input value={inmueble} onChange={(e) => setInmueble(e.target.value)} placeholder="Edificio de $2,7 M con 35 parqueaderos en la González Suárez"
              className="flex-1 min-w-[200px] rounded-lg border border-border px-3 py-2 text-sm focus:border-accent focus:outline-none" />
            <button onClick={perfilar} disabled={!!ocupado} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm hover:border-accent disabled:opacity-50">
              {ocupado === 'perfil' ? <Loader2 size={14} className="animate-spin" /> : <Crosshair size={14} />} Perfilar
            </button>
          </div>
          {perfiles?.perfiles && (
            <div className="mt-3 space-y-2">
              {perfiles.perfiles.map((p: any, i: number) => (
                <div key={i} className="rounded-lg border border-border p-3">
                  <p className="text-sm font-medium">{p.perfil}</p>
                  <p className="text-xs text-text-muted mt-0.5">{p.por_que}</p>
                  <p className="text-xs text-text-muted mt-1"><b>Dónde:</b> {p.donde_encontrarlos}</p>
                  {p.busqueda_sugerida && (
                    <button onClick={() => { setPedido(p.busqueda_sugerida); toast.success('Búsqueda lista: pulsa Buscar') }}
                      className="mt-2 text-xs text-accent hover:underline">Usar esta búsqueda →</button>
                  )}
                </div>
              ))}
              {perfiles.precio_comentario && <p className="text-xs text-text-muted">{perfiles.precio_comentario}</p>}
            </div>
          )}
        </div>
      </div>

      <div className="flex gap-4 border-b border-border mb-4 overflow-x-auto">
        {ESTADOS.map((e) => (
          <button key={e} onClick={() => setEstado(e)}
            className={`pb-2 text-sm font-medium capitalize border-b-2 -mb-px whitespace-nowrap transition ${estado === e ? 'border-accent text-text' : 'border-transparent text-text-muted hover:text-text'}`}>{e}</button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-border divide-y divide-border">
        {(d.prospectos || []).length === 0 && <p className="p-8 text-sm text-text-muted text-center">Sin prospectos todavía. Haz una búsqueda arriba.</p>}
        {(d.prospectos || []).map((p: any) => (
          <div key={p.id} className="flex items-start justify-between gap-4 p-4">
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{p.nombre} {p.empresa && <span className="text-text-muted">· {p.empresa}</span>}</p>
              <p className="text-xs text-text-muted mt-0.5">{p.telefono || 'sin teléfono'} {p.email ? `· ${p.email}` : ''} · {p.datos?.ciudad || ''}</p>
              {p.datos?.por_que && <p className="text-xs text-text-muted mt-1">{p.datos.por_que}</p>}
              {p.origen_url && <a href={p.origen_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] text-accent mt-1 hover:underline"><ExternalLink size={11} /> fuente</a>}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className={`text-xs rounded-full border px-2 py-0.5 ${p.puntaje >= 70 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : p.puntaje >= 40 ? 'bg-amber-50 text-amber-800 border-amber-300' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>{p.puntaje}</span>
              {p.estado === 'nuevo' && (
                <>
                  <button onClick={() => convertir(p.id)} className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs hover:border-accent"><UserPlus size={12} /> A leads</button>
                  <button onClick={() => descartar(p.id)} className="text-text-muted hover:text-red-600"><X size={14} /></button>
                </>
              )}
              {p.estado !== 'nuevo' && <span className="text-xs text-text-muted capitalize">{p.estado}</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
