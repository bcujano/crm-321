'use client'

// Buscador de lotes y predios del catastro municipal: captación para desarrolladores y corredores.
// Un millón de predios oficiales con filtros de verdad. No es scraping: es la API abierta del DMQ.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Building2, Download, Loader2, MapPin, Plus, Recycle, Search, Star, X } from 'lucide-react'
import { accionPredioMarcado, buscarLotesMunicipio, fetchParroquiasMunicipio, fetchPrediosMarcados } from '@/lib/api'
import ListaPro, { type ColumnaPro } from '@/components/ListaPro'
import PanelPredio from '@/components/municipio/PanelPredio'
import AccionesPredio, { etiquetaRevision, useRevision } from '@/components/municipio/AccionesPredio'
import MapaParroquias from '@/components/municipio/MapaParroquias'
import { ESTADOS_PREDIO, nombreEstadoPredio, type PredioMarcado } from '@/lib/municipio-marcados'
import { toast } from '@/lib/toast'
import { Kpi, PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import FuenteMunicipio from '@/components/municipio/FuenteMunicipio'
import { MapaUbicable } from '@/components/MapaUbicable'
import { Lecturas } from '@/components/Lecturas'
import { lecturaOportunidades } from '@/lib/lecturas-municipio'

const usd = (n: number | null | undefined) => (n || n === 0 ? '$' + Number(n).toLocaleString('es-EC', { maximumFractionDigits: 0 }) : '—')
const m2 = (n: number | null | undefined) => (n || n === 0 ? Number(n).toLocaleString('es-EC', { maximumFractionDigits: 0 }) + ' m²' : '—')

const DESTINOS = ['', 'HABITACIONAL', 'COMERCIAL', 'INDUSTRIAL', 'AGRICOLA', 'EDUCACIÓN', 'HOTEL', 'SERVICIOS', 'ESPACIO PÚBLICO']
const TIPOS = [
  { v: '', l: 'Cualquiera' },
  { v: 'CONSTRUCTORAS', l: 'Constructoras' },
  { v: 'COMPAÑIAS', l: 'Compañías' },
  { v: 'JURÍDICO', l: 'Personas jurídicas' },
  { v: 'BANCOS', l: 'Bancos' },
  { v: 'COOPERATIVA', l: 'Cooperativas' },
  { v: 'NATURAL', l: 'Personas naturales' },
]

export default function LotesPage() {
  const [modo, setModo] = useState<'catastro' | 'reciclaje'>('catastro')
  const [opciones, setOpciones] = useState<{ parroquias: string[]; zonales: string[] }>({ parroquias: [], zonales: [] })
  const [f, setF] = useState<any>({ parroquia: '', destino: '', tipo_propietario: '', terreno_min: 1000, terreno_max: '', avaluo_min: '', avaluo_max: '', solo_sin_construir: true, excluir_derechos_acciones: true })
  const [r, setR] = useState<any>(null)
  const [ocupado, setOcupado] = useState(false)
  const [empresa, setEmpresa] = useState<any>(null)
  // R7: el lote seleccionado para ver su contorno en el mapa. Uno a la vez: cada mapa es una carga.
  const [mapaClave, setMapaClave] = useState<string | null>(null)
  const [guia, setGuia] = useState(false)
  const [cargandoMas, setCargandoMas] = useState(false)
  const [vista, setVista] = useState<'buscar' | 'marcados'>('buscar')
  const [marcados, setMarcados] = useState<PredioMarcado[]>([])
  const [sinTabla, setSinTabla] = useState(false)
  const [abierto, setAbierto] = useState<any>(null)
  const { revision, sinTabla: sinTablaRev, poner: ponerRevision } = useRevision()
  const [verMapa, setVerMapa] = useState(false)
  const [ocultarVistos, setOcultarVistos] = useState(false)

  const cargarMarcados = useCallback(async () => {
    try { const d = await fetchPrediosMarcados(); setSinTabla(!!d.sin_tabla); setMarcados(d.marcados || []) } catch { /* se puede buscar igual */ }
  }, [])
  useEffect(() => { cargarMarcados() }, [cargarMarcados])
  const marcadoDe = useMemo(() => new Map(marcados.map((m) => [m.clave_catastral.replace(/\D/g, ''), m])), [marcados])
  const marcadosPorParroquia = useMemo(() => { const m: Record<string, number> = {}; for (const x of marcados) { const k = String((x.datos as any)?.parroquia || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim(); if (k) m[k] = (m[k] || 0) + 1 } return m }, [marcados])
  const claveLimpia = (x: any) => String(x?.clave_catastral || '').replace(/\D/g, '')

  async function marcar(x: any) {
    try {
      await accionPredioMarcado({ accion: 'marcar', clave: x.clave_catastral, origen: modo, datos: x })
      toast.success('Predio guardado en «Mis predios marcados»'); cargarMarcados()
    } catch (e: any) { toast.error(e.message) }
  }

  const cargar = useCallback(async () => {
    try { setOpciones(await fetchParroquiasMunicipio()) } catch { /* los desplegables quedan vacíos y se puede buscar igual */ }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  function cuerpoDe(desde: number) {
    return modo === 'reciclaje'
      ? { accion: 'reciclaje', parroquia: f.parroquia || undefined, solo_uniprop: f.solo_uniprop !== false, tipo: f.tipo_suelo || undefined, aiva: f.aiva || undefined, terreno_min: Number(f.terreno_min) || undefined, terreno_max: Number(f.terreno_max) || undefined, frente_min: Number(f.frente_min) || undefined, fondo_min: Number(f.fondo_min) || undefined, limite: 200, desde }
      : {
        parroquia: f.parroquia || undefined, destino: f.destino || undefined, tipo_propietario: f.tipo_propietario || undefined,
        terreno_min: Number(f.terreno_min) || undefined, terreno_max: Number(f.terreno_max) || undefined,
        avaluo_min: Number(f.avaluo_min) || undefined, avaluo_max: Number(f.avaluo_max) || undefined,
        solo_sin_construir: !!f.solo_sin_construir, excluir_derechos_acciones: !!f.excluir_derechos_acciones, limite: 200, desde,
      }
  }

  async function buscar() {
    setOcupado(true); setR(null); setEmpresa(null)
    try {
      const res = await buscarLotesMunicipio(cuerpoDe(0))
      setR(res)
      const n = res.total ?? 0
      toast.success(n ? `${n.toLocaleString('es-EC')} predios que calzan` : 'Sin resultados: abre los filtros')
    } catch (e: any) { toast.error(e.message) } finally { setOcupado(false) }
  }

  /** Trae la siguiente tanda y la agrega a la lista, sin perder lo ya cargado. */
  async function cargarMas() {
    if (!r) return
    const yaTengo = (modo === 'reciclaje' ? r.lotes : r.predios)?.length || 0
    setCargandoMas(true)
    try {
      const res = await buscarLotesMunicipio(cuerpoDe(yaTengo))
      setR((prev: any) => modo === 'reciclaje'
        ? { ...res, lotes: [...(prev.lotes || []), ...(res.lotes || [])] }
        : { ...res, predios: [...(prev.predios || []), ...(res.predios || [])] })
    } catch (e: any) { toast.error(e.message) } finally { setCargandoMas(false) }
  }

  /** Descarga lo que esta en pantalla. Para llevarselo a Excel o a una reunion. */
  async function descargar(formato: 'csv' | 'xlsx') {
    const datos = (modo === 'reciclaje' ? r?.lotes : r?.predios) || []
    if (!datos.length) { toast.error('Primero busca algo.'); return }
    const nombre = `predios-municipio-${modo}-${new Date().toISOString().slice(0, 10)}`
    if (formato === 'csv') {
      const cols = Object.keys(datos[0])
      const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`
      const texto = [cols.join(','), ...datos.map((d: any) => cols.map((c) => esc(d[c])).join(','))].join('\n')
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob(['\ufeff' + texto], { type: 'text/csv;charset=utf-8' }))
      a.download = nombre + '.csv'
      a.click()
    } else {
      const XLSX = await import('xlsx')
      const libro = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet(datos), 'Predios')
      XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet([{
        Fuente: r.fuente?.nombre, Vigencia: r.fuente?.vigencia, Consultado: r.fuente?.consultado_en,
        Filtro: r.fuente?.filtro, 'Total que calza': r.total, Descargados: datos.length,
      }]), 'Fuente')
      XLSX.writeFile(libro, nombre + '.xlsx')
    }
    toast.success(`${datos.length} filas descargadas`)
  }

  async function verEmpresa(ruc: string) {
    setEmpresa({ cargando: true })
    try { const x = await buscarLotesMunicipio({ accion: 'sri', ruc }); setEmpresa(x.empresa || { error: 'El SRI no devolvió datos.' }) }
    catch (e: any) { setEmpresa({ error: e.message }) }
  }

  const columnasLotes: ColumnaPro<any>[] = [
    { id: 'marca', titulo: '', ancho: '96px', render: (x) => <AccionesPredio clave={x.clave_catastral || ''} marcado={marcadoDe.has(claveLimpia(x))} revision={revision[claveLimpia(x)]} alMarcar={() => marcar(x)} alRevisar={(a) => ponerRevision([claveLimpia(x)], a)} /> },
    { id: 'clave', titulo: 'Clave catastral', render: (x) => <span className="font-medium tabular-nums">{x.clave_catastral || '—'}</span>, orden: (x) => x.clave_catastral || null },
    { id: 'parroquia', titulo: 'Parroquia', render: (x) => x.parroquia || '—', orden: (x) => x.parroquia || null },
    { id: 'terreno', titulo: 'Terreno', alinear: 'der', render: (x) => m2(x.area_terreno_m2), orden: (x) => x.area_terreno_m2 ?? null },
    { id: 'avaluo', titulo: <span className="inline-flex items-center gap-1">Avalúo <Ayuda termino="avaluo_municipal" /></span>, alinear: 'der', render: (x) => usd(x.avaluo_total), orden: (x) => x.avaluo_total ?? null },
    { id: 'referencial', titulo: <span className="inline-flex items-center gap-1">Valor ref. suelo <Ayuda termino="valor_referencial_suelo" /></span>, alinear: 'der', render: (x) => usd(x.valor_referencial_aiva), orden: (x) => x.valor_referencial_aiva ?? null },
    { id: 'm2', titulo: '$/m² suelo', alinear: 'der', ocultarMovil: true, render: (x) => usd(x.valor_m2_terreno_municipal ?? x.valor_m2_aiva), orden: (x) => x.valor_m2_terreno_municipal ?? x.valor_m2_aiva ?? null },
    { id: 'coef', titulo: 'Construido / lote', alinear: 'der', render: (x) => (x.coef_construido != null ? `${x.coef_construido}×` : '—'), orden: (x) => x.coef_construido ?? null },
    { id: 'construccion', titulo: 'Construcción', alinear: 'der', ocultarMovil: true, render: (x) => m2(x.area_construccion_m2), orden: (x) => x.area_construccion_m2 ?? null },
    { id: 'destino', titulo: 'Destino', ocultarMovil: true, render: (x) => x.destino || x.tipo || '—', orden: (x) => x.destino || x.tipo || null },
    { id: 'dueno', titulo: 'Dueño', ocultarMovil: true, render: (x) => x.propietario_oculto ? <span className="text-[11px] text-text-muted">Persona natural · oculto</span> : <span className="block max-w-[200px] truncate" title={x.propietario || ''}>{x.propietario || '—'}</span>, orden: (x) => x.propietario || null },
    { id: 'estado', titulo: 'Estado', render: (x) => { const m = marcadoDe.get(claveLimpia(x)); const e = ESTADOS_PREDIO.find((s) => s.id === m?.estado); return m ? <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${e?.color || ''}`}>{nombreEstadoPredio(m.estado)}{m.notas?.length ? ` · ${m.notas.length} 📝` : ''}</span> : <span className="text-text-muted">—</span> }, orden: (x) => marcadoDe.get(claveLimpia(x))?.estado || null },
  ]

  const filas = modo === 'reciclaje' ? r?.lotes : r?.predios

  return (
    <div>
      <PageHeader eyebrow="Municipio" title="Lotes y oportunidades"
        subtitle="Busca en el catastro oficial de Quito: terrenos vacíos, predios por avalúo, por dueño o por uso. Y los lotes que el Municipio marcó para redesarrollo." />

      <div className="flex gap-6 border-b border-border mb-5">
        {([['catastro', 'Catastro completo'], ['reciclaje', 'Reciclaje edificatorio']] as const).map(([id, label]) => (
          <button key={id} onClick={() => { setModo(id); setR(null); setVista('buscar') }}
            className={`pb-2.5 text-sm font-medium border-b-2 -mb-px transition inline-flex items-center gap-1.5 ${vista === 'buscar' && modo === id ? 'border-accent text-text' : 'border-transparent text-text-muted hover:text-text'}`}>
            {id === 'reciclaje' && <Recycle size={14} />}{label}
            {id === 'reciclaje' && <Ayuda termino="reciclaje_edificatorio" />}
          </button>
        ))}
        <button onClick={() => setVista('marcados')} className={`pb-2.5 text-sm font-medium border-b-2 -mb-px transition inline-flex items-center gap-1.5 ${vista === 'marcados' ? 'border-accent text-text' : 'border-transparent text-text-muted hover:text-text'}`}>
          <Star size={14} />Mis predios marcados ({marcados.length})<Ayuda termino="predio_marcado" />
        </button>
      </div>

      {sinTabla && <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">Para guardar predios y notas falta activar una tabla en la base de datos. Avisa al administrador (migración 051).</p>}

      {vista === 'marcados' && (
        <ListaPro<PredioMarcado>
          id="municipio-marcados" items={marcados} clave={(m) => m.id} nombrePlural="predios marcados"
          buscar={(m) => `${m.clave_catastral} ${String(m.datos?.parroquia || '')} ${String(m.datos?.direccion || '')} ${(m.etiquetas || []).join(' ')} ${(m.notas || []).map((n) => n.texto).join(' ')}`}
          placeholderBuscar="Buscar por clave, parroquia, etiqueta o texto de una nota…"
          alAbrir={(m) => setAbierto({ ...(m.datos as object), clave_catastral: m.clave_catastral, propietario_oculto: String(m.datos?.tipo_propietario || '') !== '' && !m.datos?.ruc })}
          ordenInicial={{ columna: 'actualizado', desc: true }}
          filtros={[
            { id: 'estado', titulo: 'Estado', botones: true, valor: (m) => m.estado, etiqueta: nombreEstadoPredio, orden: ESTADOS_PREDIO.map((e) => e.id) },
            { id: 'parroquia', titulo: 'Parroquia', valor: (m) => String(m.datos?.parroquia || '') || null },
            { id: 'origen', titulo: 'Origen', valor: (m) => m.origen, etiqueta: (v) => (v === 'reciclaje' ? 'Reciclaje' : 'Catastro') },
          ]}
          agrupar={[{ id: 'estado', titulo: 'Estado', valor: (m) => m.estado, etiqueta: nombreEstadoPredio, orden: ESTADOS_PREDIO.map((e) => e.id) }]}
          columnas={[
            { id: 'clave', titulo: 'Clave catastral', render: (m) => <span className="font-medium tabular-nums">{m.clave_catastral}</span>, orden: (m) => m.clave_catastral },
            { id: 'parroquia', titulo: 'Parroquia', render: (m) => String(m.datos?.parroquia || '—'), orden: (m) => String(m.datos?.parroquia || '') || null },
            { id: 'terreno', titulo: 'Terreno', alinear: 'der', render: (m) => m2(m.datos?.area_terreno_m2 as number), orden: (m) => (m.datos?.area_terreno_m2 as number) ?? null },
            { id: 'avaluo', titulo: 'Avalúo', alinear: 'der', render: (m) => usd(m.datos?.avaluo_total as number), orden: (m) => (m.datos?.avaluo_total as number) ?? null },
            { id: 'ref', titulo: 'Valor ref. suelo', alinear: 'der', render: (m) => usd(m.datos?.valor_referencial_aiva as number), orden: (m) => (m.datos?.valor_referencial_aiva as number) ?? null },
            { id: 'estado', titulo: 'Estado', render: (m) => <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${ESTADOS_PREDIO.find((e) => e.id === m.estado)?.color || ''}`}>{nombreEstadoPredio(m.estado)}</span>, orden: (m) => ESTADOS_PREDIO.findIndex((e) => e.id === m.estado) },
            { id: 'notas', titulo: 'Notas', render: (m) => (m.notas?.length ? <span className="block max-w-[260px] truncate text-text-muted" title={m.notas[0].texto}>{m.notas.length} · {m.notas[0].texto}</span> : '—'), orden: (m) => m.notas?.length || 0 },
            { id: 'actualizado', titulo: 'Actualizado', ocultarMovil: true, render: (m) => new Date(m.updated_at).toLocaleDateString('es-EC'), orden: (m) => m.updated_at },
          ]}
          vacio="Nada coincide."
        />
      )}

      {vista === 'buscar' && <>
      <p className="text-xs text-text-muted mb-3">
        {modo === 'catastro'
          ? 'Busca en el catastro entero de Quito: el mismo registro con el que el Municipio cobra el impuesto predial.'
          : 'Los lotes que el propio Municipio marcó como aptos para demoler lo viejo y construir algo más denso. La lista es de junio 2025: el avalúo y lo construido salen del catastro vivo, así que «Lo construido» te dice si ya se levantó algo desde entonces.'}
        <button onClick={() => setGuia((v) => !v)} className="ml-1 text-accent">{guia ? 'Ocultar' : 'Cuándo uso cada uno'}</button>
      </p>

      {guia && (
        <div className="rounded-xl border border-border bg-surface/60 p-4 mb-5 text-xs text-text-muted grid md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <p className="text-text font-medium">Catastro completo</p>
            <p>Un millón de predios con todos los filtros. Úsalo para <b>buscar</b>: terrenos vacíos para un proyecto, predios de un dueño concreto, inmuebles por rango de avalúo en una parroquia.</p>
            <p>Ejemplos: terrenos sin construir de más de 2.000 m² en Cumbayá · predios de constructoras que llevan años sin edificar · lotes grandes de bancos o cooperativas.</p>
            <p className="text-text">Para qué sirve: captación de terreno, banco de suelo y saber quién es el dueño antes de tocar la puerta.</p>
          </div>
          <div className="space-y-1.5">
            <p className="text-text font-medium">Reciclaje edificatorio</p>
            <p>8.369 lotes que el Municipio ya estudió y marcó como aptos para redesarrollo: hay algo construido, pero el suelo da para mucho más.</p>
            <p>Úsalo cuando buscas <b>densificar</b>: comprar una casa vieja en una zona con COS alto y levantar un edificio.</p>
            <p className="text-text">La ventaja: el trabajo de identificarlos ya lo hizo el Municipio. Es una lista corta y cocinada, no un millón de filas.</p>
          </div>
        </div>
      )}

      <div className="mb-3 flex flex-wrap items-center gap-3">
        <button onClick={() => setVerMapa((v) => !v)} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent"><MapPin size={13} /> {verMapa ? 'Ocultar el mapa de parroquias' : 'Mapa de parroquias'}</button>
        {f.parroquia && <span className="text-xs text-text-muted">Parroquia elegida: <b className="text-text">{f.parroquia}</b> <button className="text-accent underline" onClick={() => setF({ ...f, parroquia: '' })}>quitar</button></span>}
      </div>
      {verMapa && <div className="mb-5"><MapaParroquias seleccionada={f.parroquia || ''} marcadosPorParroquia={marcadosPorParroquia}
        alElegir={(nombre) => { const n = (x: string) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim(); const op = opciones.parroquias.find((p) => n(p) === n(nombre)); setF({ ...f, parroquia: nombre ? op || nombre.toUpperCase() : '' }) }} /></div>}

      <div className="bg-white rounded-xl border border-border p-5 mb-5">
        <div className="grid sm:grid-cols-3 lg:grid-cols-4 gap-3">
          <label className="block"><span className="text-xs text-text-muted">Parroquia</span>
            <select value={f.parroquia} onChange={(e) => setF({ ...f, parroquia: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm">
              <option value="">Todas</option>
              {opciones.parroquias.map((p) => <option key={p} value={p}>{p}</option>)}
            </select></label>
          <label className="block"><span className="text-xs text-text-muted">Terreno desde (m²)</span>
            <input type="number" value={f.terreno_min} onChange={(e) => setF({ ...f, terreno_min: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
          {modo === 'reciclaje' && (
            <>
              <label className="block"><span className="text-xs text-text-muted">Terreno hasta (m²)</span>
                <input type="number" value={f.terreno_max} onChange={(e) => setF({ ...f, terreno_max: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
              <label className="block"><span className="text-xs text-text-muted">Frente mínimo (m)</span>
                <input type="number" value={f.frente_min ?? ''} onChange={(e) => setF({ ...f, frente_min: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
              <label className="block"><span className="text-xs text-text-muted">Fondo mínimo (m)</span>
                <input type="number" value={f.fondo_min ?? ''} onChange={(e) => setF({ ...f, fondo_min: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
              <label className="flex items-end gap-2 pb-2 text-xs"><input type="checkbox" checked={f.solo_uniprop !== false} onChange={(e) => setF({ ...f, solo_uniprop: e.target.checked })} /> Excluir propiedad horizontal (ya es un edificio dividido en unidades)</label>
              <label className="block"><span className="text-xs text-text-muted">Suelo</span>
                <select value={f.tipo_suelo ?? ''} onChange={(e) => setF({ ...f, tipo_suelo: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm">
                  <option value="">Urbano y rural</option><option value="URBANO">Urbano</option><option value="RURAL">Rural</option>
                </select></label>
              <label className="block"><span className="text-xs text-text-muted">Sector (zona AIVA contiene)</span>
                <input value={f.aiva ?? ''} onChange={(e) => setF({ ...f, aiva: e.target.value })} placeholder="Ej.: BELLAVISTA" className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
            </>
          )}
          {modo === 'catastro' && (
            <>
              <label className="block"><span className="text-xs text-text-muted">Terreno hasta (m²)</span>
                <input type="number" value={f.terreno_max} onChange={(e) => setF({ ...f, terreno_max: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
              <label className="block"><span className="text-xs text-text-muted inline-flex items-center gap-1">Destino económico <Ayuda termino="destino_economico" /></span>
                <select value={f.destino} onChange={(e) => setF({ ...f, destino: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm">
                  {DESTINOS.map((d) => <option key={d} value={d}>{d || 'Cualquiera'}</option>)}
                </select></label>
              <label className="block"><span className="text-xs text-text-muted inline-flex items-center gap-1">Tipo de dueño <Ayuda termino="tipo_propietario" /></span>
                <select value={f.tipo_propietario} onChange={(e) => setF({ ...f, tipo_propietario: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm">
                  {TIPOS.map((t) => <option key={t.v} value={t.v}>{t.l}</option>)}
                </select></label>
              <label className="block"><span className="text-xs text-text-muted inline-flex items-center gap-1">Avalúo desde <Ayuda termino="avaluo_municipal" /></span>
                <input type="number" value={f.avaluo_min} onChange={(e) => setF({ ...f, avaluo_min: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
              <label className="block"><span className="text-xs text-text-muted">Avalúo hasta</span>
                <input type="number" value={f.avaluo_max} onChange={(e) => setF({ ...f, avaluo_max: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
              <div className="flex flex-col justify-end gap-1.5 text-xs">
                <label className="flex items-center gap-2"><input type="checkbox" checked={f.solo_sin_construir} onChange={(e) => setF({ ...f, solo_sin_construir: e.target.checked })} /> Solo terrenos sin construir</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={f.excluir_derechos_acciones} onChange={(e) => setF({ ...f, excluir_derechos_acciones: e.target.checked })} /> Excluir derechos y acciones <Ayuda termino="derechos_y_acciones" /></label>
              </div>
            </>
          )}
        </div>
        <button onClick={buscar} disabled={ocupado}
          className="mt-4 rounded-lg bg-primary text-white px-5 py-2 text-sm font-medium disabled:opacity-50 inline-flex items-center gap-2">
          {ocupado ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />} Buscar en el catastro
        </button>
      </div>

      {r && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Kpi label="Predios que calzan" value={(r.total || 0).toLocaleString('es-EC')} tone="text-accent" />
            <Kpi label="Cargados" value={(filas?.length || 0).toLocaleString('es-EC')} hint="los de mayor valor primero" />
            <Kpi label="Fuente" value="Municipio" hint="datos abiertos, sin costo" />
          </div>

          <div className="flex flex-wrap gap-2">
            <button onClick={() => descargar('xlsx')} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent"><Download size={13} /> Excel</button>
            <button onClick={() => descargar('csv')} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent"><Download size={13} /> CSV</button>
            {(filas?.length || 0) < (r.total || 0) && (
              <button onClick={cargarMas} disabled={cargandoMas} className="inline-flex items-center gap-1.5 rounded-lg border border-accent text-accent px-3 py-1.5 text-xs disabled:opacity-50">
                {cargandoMas ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />} Cargar 200 más
              </button>
            )}
            <span className="self-center text-[11px] text-text-muted">
              Mostrando {(filas?.length || 0).toLocaleString('es-EC')} de {(r.total || 0).toLocaleString('es-EC')}. La descarga incluye solo lo cargado.
            </span>
          </div>

          {/* R1: la tabla lista predios; esto dice cuáles son accionables y por dónde empezar. */}
          <Lecturas items={lecturaOportunidades(r, modo)} titulo="¿Qué hago con esta lista?" />

          {mapaClave && (
            <div className="bg-white rounded-xl border border-border p-5">
              <div className="flex items-center justify-between mb-1">
                <p className="eyebrow inline-flex items-center gap-1"><MapPin size={13} /> Lote {mapaClave}</p>
                <button onClick={() => setMapaClave(null)} className="text-text-muted hover:text-text" title="Cerrar el mapa"><X size={14} /></button>
              </div>
              <MapaUbicable
                auto
                clave={mapaClave}
                alto={300}
                ayuda="El contorno rojo es el lindero que publica el catastro. Mira si el lote tiene frente a una vía y qué hay alrededor: eso decide si sirve para desarrollar."
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={ocultarVistos} onChange={(e) => setOcultarVistos(e.target.checked)} /> Ocultar los que ya revisé o descarté</label>
            <span className="text-text-muted">Ojo = ya lo revisé · X = descartar · estrella = guardar en mis predios marcados</span>
            {sinTablaRev && <span className="text-amber-700">Falta activar la tabla de revisados (migración 054).</span>}
          </div>
          <ListaPro<any>
            id={`municipio-lotes-${modo}`} items={(filas || []).filter((x: any) => !ocultarVistos || !revision[claveLimpia(x)])} clave={(x) => x.clave_catastral || String(Math.random())}
            buscar={(x) => `${x.clave_catastral} ${x.parroquia} ${x.direccion || ''} ${x.destino || ''} ${x.propietario || ''}`}
            columnas={columnasLotes} alAbrir={setAbierto} nombrePlural="predios"
            placeholderBuscar="Buscar por clave, parroquia, dirección o dueño…"
            filtros={[
              { id: 'revision', titulo: 'Revisión', valor: (x) => revision[claveLimpia(x)] || 'sin', etiqueta: etiquetaRevision, orden: ['sin', 'revisado', 'descartado'] },
              { id: 'marcado', titulo: 'Marcado', valor: (x) => (marcadoDe.has(claveLimpia(x)) ? 'si' : 'no'), etiqueta: (v) => (v === 'si' ? 'Ya marcados' : 'Sin marcar') },
              { id: 'edificacion', titulo: 'Lo construido', valor: (x) => (x.coef_construido == null ? null : x.coef_construido < 0.2 ? 'casi vacío' : x.coef_construido < 1 ? 'bajo' : x.coef_construido < 2.5 ? 'medio' : 'alto (posible edificio)'), orden: ['casi vacío', 'bajo', 'medio', 'alto (posible edificio)'] },
              { id: 'parroquia', titulo: 'Parroquia', valor: (x) => x.parroquia || null },
              { id: 'destino', titulo: 'Destino', valor: (x) => x.destino || null },
              { id: 'dueno', titulo: 'Tipo de dueño', valor: (x) => (x.ruc ? 'Empresa' : x.propietario_oculto ? 'Persona natural' : x.tipo_propietario || null) },
            ]}
            agrupar={[{ id: 'parroquia', titulo: 'Parroquia', valor: (x) => x.parroquia || '' }, { id: 'destino', titulo: 'Destino', valor: (x) => x.destino || '' }]}
            ordenInicial={{ columna: 'referencial', desc: true }}
            claseFila={(x) => (revision[claveLimpia(x)] ? 'opacity-50' : '')}
            vacio="Ningún predio calza con esos filtros. Prueba quitando algún filtro de la lista."
          />
          <FuenteMunicipio fuente={r.fuente} />

          {empresa && (
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-2 inline-flex items-center gap-1"><Building2 size={13} /> Ficha del SRI <Ayuda termino="ruc_sri" /></p>
              {empresa.cargando && <p className="text-sm text-text-muted inline-flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Consultando al SRI…</p>}
              {empresa.error && <p className="text-sm text-red-600">{empresa.error}</p>}
              {empresa.razon_social && (
                <>
                  <p className="text-sm font-medium">{empresa.razon_social}</p>
                  <p className="text-xs text-text-muted mt-1">RUC {empresa.ruc} · {empresa.estado} · {empresa.tipo} · desde {empresa.inicio_actividades || '—'}</p>
                  <p className="text-xs text-text-muted mt-1">{empresa.actividad}</p>
                  {!!empresa.representantes?.length && <p className="text-sm mt-2">Representante legal: <b>{empresa.representantes.join(', ')}</b></p>}
                  {!!empresa.establecimientos?.length && (
                    <ul className="mt-2 text-xs text-text-muted space-y-0.5">
                      {empresa.establecimientos.slice(0, 4).map((e: any, i: number) => <li key={i}>{e.matriz ? 'Matriz: ' : ''}{e.direccion}</li>)}
                    </ul>
                  )}
                  <FuenteMunicipio fuente={empresa.fuente} />
                </>
              )}
            </div>
          )}

          <p className="text-[11px] text-text-muted">
            El «$/m² suelo» es el valor unitario que el Municipio aplicó a ese predio, no el del sector: en lotes grandes y rurales baja mucho.
            Los datos del propietario salen de una base de acceso público (catastro del DMQ). Si contactas a alguien de esta lista,
            el primer mensaje debe decir de dónde salió su dato y cómo darse de baja, como exige la LOPDP. Prospección lo hace solo.
          </p>
        </div>
      )}
      </>}

      {abierto && <PanelPredio verEmpresa={verEmpresa} predio={abierto} origen={modo} marcado={marcadoDe.get(claveLimpia(abierto))} alCambiar={cargarMarcados} cerrar={() => setAbierto(null)} />}
    </div>
  )
}
