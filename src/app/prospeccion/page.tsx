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
  const [cat, setCat] = useState<any>({ parroquia: '', terreno_min: 1000, solo_sin_construir: true, solo_empresas: false, limite: 30 })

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

  async function buscarCatastro() {
    setOcupado('catastro')
    try {
      const r = await accionProspeccion({ accion: 'catastro', filtros: cat }) as any
      toast.success(`${r.guardados} dueño(s) nuevos de ${r.encontrados} predios · ${r.enriquecidos_con_sri} con datos del SRI · costo $0`)
      cargar()
    } catch (e: any) { toast.error(e.message) }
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

      <details className="bg-white rounded-xl border border-border p-4 mb-5">
        <summary className="text-sm font-medium cursor-pointer">Cómo funciona esto — léelo una vez</summary>
        <div className="text-xs text-text-muted mt-3 space-y-3">
          <p>
            Prospección <b className="text-text">busca clientes en vez de esperarlos</b>. Tiene tres motores
            que alimentan la misma lista, y cada prospecto queda con <b className="text-text">de dónde salió</b> y
            con qué base legal se guardó, porque la LOPDP lo exige.
          </p>
          <table className="w-full">
            <tbody className="align-top">
              <tr><td className="pr-3 py-1 font-medium text-text whitespace-nowrap">Catastro <span className="text-[10px] rounded px-1 bg-surface-alt">321</span></td>
                <td className="py-1">Los <b className="text-text">dueños de los lotes</b> que encajan con lo que buscas, del catastro del Municipio:
                  1.014.714 predios, dato oficial. Si el dueño es una compañía, el SRI añade representante legal y dirección.
                  <b className="text-text"> Costo $0</b> y cada prospecto trae su clave catastral y el enlace al IRM.</td></tr>
              <tr><td className="pr-3 py-1 font-medium text-text">Búsqueda</td>
                <td className="py-1">Le pides en lenguaje normal a quién buscar y sale a internet con fuentes citadas.
                  No inventa teléfonos: si el dato no está en la fuente, el campo queda vacío. Cuesta ~$0,05 por búsqueda.</td></tr>
              <tr><td className="pr-3 py-1 font-medium text-text">Perfil</td>
                <td className="py-1">Al revés: le das un inmueble tuyo y te dice <b className="text-text">a quién venderlo</b>, dónde
                  encontrarlo y te deja la búsqueda lista para pulsar.</td></tr>
            </tbody>
          </table>
          <p>
            Todo lo que encuentra se <b className="text-text">compara contra tus leads y prospectos</b> antes de guardarse:
            si ya lo tienes, se descarta. Y el <b className="text-text">puntaje</b> de la derecha es una cuenta, no una opinión.
          </p>
          <p className="font-medium text-text">Las pestañas de abajo son el estado de cada prospecto, de izquierda a derecha:</p>
          <table className="w-full">
            <tbody className="align-top">
              <tr><td className="pr-3 py-0.5 font-medium text-text">Todos</td><td className="py-0.5">Todo, sin filtrar.</td></tr>
              <tr><td className="pr-3 py-0.5 font-medium text-text">Nuevo</td><td className="py-0.5">Recién encontrado, nadie lo ha tocado. <b className="text-text">Aquí es donde hay trabajo por hacer.</b></td></tr>
              <tr><td className="pr-3 py-0.5 font-medium text-text">Contactado</td><td className="py-0.5">Ya le escribiste o llamaste, y todavía no contesta.</td></tr>
              <tr><td className="pr-3 py-0.5 font-medium text-text">Respondió</td><td className="py-0.5">Contestó. <b className="text-text">Es lo más caliente que tienes.</b></td></tr>
              <tr><td className="pr-3 py-0.5 font-medium text-text">Convertido</td><td className="py-0.5">Pasó a ser <b className="text-text">lead</b> y ya vive en tu pipeline.</td></tr>
              <tr><td className="pr-3 py-0.5 font-medium text-text">Descartado</td><td className="py-0.5">No sirve. Se guarda para no volver a encontrarlo, y para dejar constancia si pidió la baja.</td></tr>
            </tbody>
          </table>
        </div>
      </details>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <Kpi label="Prospectos" value={s.total || 0} icon={<Target size={15} className="text-text-muted" />} />
        <Kpi label="Sin contactar" value={s.nuevos || 0} tone={s.nuevos ? 'text-amber-600' : ''} />
        <Kpi label="Contactados" value={s.contactados || 0} />
        <Kpi label="Respondieron" value={s.respondieron || 0} tone={s.respondieron ? 'text-emerald-600' : ''} />
        <Kpi label="Convertidos a lead" value={s.convertidos || 0} hint={`Puntaje promedio ${s.puntaje_promedio || 0}`} />
      </div>

      <div className="bg-white rounded-xl border border-border p-5 mb-4">
        <div className="flex items-center gap-2 mb-1">
          <p className="eyebrow">Dueños de lotes · catastro del Municipio</p>
          <span className="text-[10px] font-semibold rounded px-1.5 py-0.5 bg-surface-alt text-text-muted">321</span>
          <span className="text-[10px] font-semibold rounded px-1.5 py-0.5 bg-emerald-50 text-emerald-700">costo $0</span>
        </div>
        <p className="text-xs text-text-muted mb-3">
          Dato oficial y abierto: 1.014.714 predios. Sale el <b className="text-text">nombre del dueño</b>, y si es una
          compañía, el SRI añade su <b className="text-text">representante legal y su dirección</b>. No trae teléfono
          — el catastro no lo tiene — pero con nombre, RUC y representante ya se puede tocar la puerta.
        </p>
        <div className="grid sm:grid-cols-5 gap-3 items-end">
          <label className="block sm:col-span-2"><span className="text-xs text-text-muted">Parroquia (opcional)</span>
            <input value={cat.parroquia} onChange={(e) => setCat({ ...cat, parroquia: e.target.value.toUpperCase() })} placeholder="CUMBAYA"
              className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm focus:border-accent focus:outline-none" /></label>
          <label className="block"><span className="text-xs text-text-muted">Terreno mínimo m²</span>
            <input type="number" value={cat.terreno_min} onChange={(e) => setCat({ ...cat, terreno_min: e.target.value })}
              className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
          <label className="flex items-center gap-2 text-xs text-text-muted pb-2">
            <input type="checkbox" checked={cat.solo_sin_construir} onChange={(e) => setCat({ ...cat, solo_sin_construir: e.target.checked })} />
            Solo sin construir</label>
          <label className="flex items-center gap-2 text-xs text-text-muted pb-2">
            <input type="checkbox" checked={cat.solo_empresas} onChange={(e) => setCat({ ...cat, solo_empresas: e.target.checked })} />
            Solo empresas</label>
        </div>
        <button onClick={buscarCatastro} disabled={!!ocupado}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-accent text-white px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50">
          {ocupado === 'catastro' ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />} Buscar dueños en el catastro
        </button>
        <p className="text-[11px] text-text-muted mt-2">
          Se excluyen los predios en <b>derechos y acciones</b>: son copropiedades sin división material y negociar
          uno es ponerse de acuerdo con varios dueños a la vez. Base legal del guardado: <b>fuente de acceso
          público</b> (LOPDP Art. 7.7). La cédula de una persona natural no se guarda.
        </p>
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
