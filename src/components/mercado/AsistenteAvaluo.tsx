'use client'

// Asistente del avalúo: trae la normativa del Municipio, busca comparables en internet
// y lee las fotos del inmueble para prellenar los métodos.
// Nada de esto decide el valor: solo llena el formulario, que Byron revisa antes de calcular.
import { useRef, useState } from 'react'
import { Camera, Images, Landmark, Loader2, MapPin, Search } from 'lucide-react'
import { buscarComparables, fetchNormativaPredio, leerFotosAvaluo } from '@/lib/api'
import { toast } from '@/lib/toast'
import Ayuda from '@/components/Ayuda'
import Mapa from '@/components/Mapa'

const usd = (n: number) => '$' + Number(n || 0).toLocaleString('es-EC', { maximumFractionDigits: 0 })
const dato = (v: unknown, sufijo = '') => (v === null || v === undefined || v === '' ? '—' : `${v}${sufijo}`)

type Props = {
  sujeto: any; setSujeto: (v: any) => void
  costo: any; setCosto: (v: any) => void
  comparables: any[]; setComparables: (v: any[]) => void
  normativa: any; setNormativa: (v: any) => void
  capacidad: any; setCapacidad: (v: any) => void
  punto: { lat: number; lon: number } | null; setPunto: (v: { lat: number; lon: number } | null) => void
  inspeccion: any; setInspeccion: (v: any) => void
}

export default function AsistenteAvaluo(p: Props) {
  const [ocupado, setOcupado] = useState('')
  const [coords, setCoords] = useState('')
  // Número de predio (7 dígitos, el de la carta del impuesto) o clave catastral (10, la del plano).
  // Es la forma más exacta de identificar el inmueble: no depende de escribir bien la dirección.
  const [ident, setIdent] = useState('')
  // Contorno del lote según el catastro, para dibujarlo y poder comprobar a ojo que es el predio correcto.
  const [poligono, setPoligono] = useState<{ lat: number; lng: number }[] | null>(null)
  const archivos = useRef<HTMLInputElement>(null)

  async function traerNormativa() {
    setOcupado('normativa')
    try {
      const [lat, lon] = coords.split(',').map((x) => Number(x.trim()))
      const id = ident.replace(/\D/g, '')
      // Orden de preferencia: el identificador catastral es exacto; las coordenadas, precisas;
      // la dirección, lo último, porque el callejero devuelve el punto medio de la calle.
      const q: any = id
        ? { direccion: id, metros_terreno: Number(p.sujeto.metros_terreno) || undefined }
        : Number.isFinite(lat) && Number.isFinite(lon)
          ? { lat, lon, metros_terreno: Number(p.sujeto.metros_terreno) || undefined }
          : { direccion: p.sujeto.direccion || p.sujeto.sector, metros_terreno: Number(p.sujeto.metros_terreno) || undefined }
      if (!q.lat && !q.direccion) { toast.error('Pon el número de predio o la clave catastral, o la dirección, o pega las coordenadas.'); return }
      const r = await fetchNormativaPredio(q)
      p.setNormativa(r.normativa); p.setCapacidad(r.capacidad); setPoligono(r.poligono || null)
      p.setPunto(r.normativa.punto)
      setCoords(`${r.normativa.punto.lat.toFixed(6)}, ${r.normativa.punto.lon.toFixed(6)}`)
      toast.success(r.ubicado ? `Predio ubicado: ${String(r.ubicado).slice(0, 60)}` : 'Normativa del predio cargada.')
    } catch (e: any) { toast.error(e.message) } finally { setOcupado('') }
  }

  /** Lo que el Municipio ya sabe pasa al formulario, sin sobrescribir lo que Byron ya escribió. */
  function usarDatosMunicipio() {
    const nv = p.normativa
    if (!nv) return
    const cat = nv.catastro, vm = nv.valoracion_municipal
    const s = { ...p.sujeto }
    // El área de lote y la gráfica son las que el Municipio calcula sobre el polígono. La de
    // escritura llega en algunos predios sin el punto decimal (58.816.412 por 588.164,12), así que
    // solo se usa si el propio Municipio no se contradice. Un avalúo con el terreno ×100 se firma mal.
    const areaCat = cat?.area_terreno_lote_m2 || cat?.area_terreno_grafica_m2
      || (cat?.discrepa ? null : cat?.area_terreno_escritura_m2)
    if (areaCat && !Number(s.metros_terreno)) s.metros_terreno = areaCat
    // En propiedad horizontal el catastro da el área de TODO el edificio, no la de la unidad: no se copia (un avalúo con 10 unidades × el área de una sale ×10).
    const enPH = cat?.regimen_propiedad_horizontal === true
    if (cat?.area_construccion_m2 && !Number(s.metros_construccion) && !enPH) s.metros_construccion = cat.area_construccion_m2
    if (!s.sector && (vm?.aiva || cat?.parroquia)) s.sector = vm?.aiva || cat?.parroquia
    p.setSujeto(s)
    if (vm?.valor_m2_suelo && !Number(p.costo.precio_m2_terreno)) p.setCosto({ ...p.costo, precio_m2_terreno: vm.valor_m2_suelo })
    toast.success(enPH
      ? 'Datos municipales aplicados. El predio está en propiedad horizontal: escribe tú los m² de la unidad y su alícuota (el catastro da el edificio entero).'
      : 'Datos municipales aplicados. Revísalos contra la escritura antes de calcular.')
  }

  async function buscar() {
    setOcupado('comparables')
    try {
      const r = await buscarComparables({
        sector: p.sujeto.sector || p.sujeto.direccion, tipologia: p.sujeto.tipologia,
        metros: Number(p.sujeto.metros_construccion) || Number(p.sujeto.metros_terreno) || 0,
      })
      if (r.comparables?.length) {
        p.setComparables([...r.comparables, ...p.comparables.filter((c) => Number(c.precio) > 0)])
        toast.success(`${r.comparables.length} comparables cargados con su enlace.`)
      }
      if (r.aviso) toast.error(r.aviso)
      if (r.descartados?.length) toast.success(`Descartados ${r.descartados.length}: ${r.descartados.slice(0, 2).join(' · ')}`)
    } catch (e: any) { toast.error(e.message) } finally { setOcupado('') }
  }

  async function leerFotos(lista: FileList | null) {
    if (!lista?.length) return
    setOcupado('fotos')
    try {
      const fotos = await Promise.all(Array.from(lista).slice(0, 12).map(async (f) => ({
        mime: f.type || 'image/jpeg',
        base64: await new Promise<string>((ok, mal) => {
          const lector = new FileReader()
          lector.onload = () => ok(String(lector.result).split(',')[1])
          lector.onerror = mal
          lector.readAsDataURL(f)
        }),
      })))
      const r = await leerFotosAvaluo({ fotos, sujeto: p.sujeto })
      const pre = r.prellenado
      p.setSujeto({ ...p.sujeto, ...pre.sujeto })
      p.setCosto({
        ...p.costo,
        avance_obra_pct: pre.costo.avance_obra_pct ?? p.costo.avance_obra_pct ?? '',
        mantenimiento_pct: pre.costo.mantenimiento_pct ?? p.costo.mantenimiento_pct ?? '',
        instalaciones_especiales: pre.costo.instalaciones_especiales?.length ? pre.costo.instalaciones_especiales : p.costo.instalaciones_especiales,
        obras_exteriores: pre.costo.obras_exteriores?.length ? pre.costo.obras_exteriores : p.costo.obras_exteriores,
      })
      p.setInspeccion(r.ficha)
      toast.success(`${fotos.length} fotos leídas. Estado y acabados prellenados; los valores los pones tú.`)
    } catch (e: any) { toast.error(e.message) } finally { setOcupado(''); if (archivos.current) archivos.current.value = '' }
  }

  const nv = p.normativa, z = nv?.zonificacion, vm = nv?.valoracion_municipal, ct = nv?.catastro
  const ins = p.inspeccion

  return (
    <div className="bg-white rounded-xl border border-border p-5 space-y-4">
      <div>
        <p className="eyebrow inline-flex items-center gap-1">Asistente del avalúo <Ayuda termino="normativa_predio" /></p>
        <p className="text-xs text-text-muted mt-1">
          El Municipio, la búsqueda con citas y las fotos llenan el formulario. Tú revisas y firmas.
          Normativa: $0 · comparables: ~$0,03 · fotos: ~$0,002.
        </p>
      </div>

      <div className="grid sm:grid-cols-[1fr_auto] gap-2 items-end">
        <label className="block sm:col-span-2"><span className="text-xs text-text-muted">N.º de predio o clave catastral — <b className="text-text">la forma más exacta</b></span>
          <input value={ident} onChange={(e) => setIdent(e.target.value)} placeholder="801370  ·  o  ·  1100504001"
            className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm focus:border-accent focus:outline-none" />
          <span className="block text-[11px] text-text-muted mt-1">El <b>número de predio</b> (7 dígitos) sale en la carta del impuesto predial; la <b>clave catastral</b> (10), en el plano y en las escrituras. Con cualquiera de los dos el CRM trae superficies, avalúo municipal, normativa y valor del suelo del predio <b>exacto</b>, sin depender de la dirección.</span></label>
        <label className="block"><span className="text-xs text-text-muted">O coordenadas (lat, lon)</span>
          <input value={coords} onChange={(e) => setCoords(e.target.value)} placeholder="-0.203600, -78.428700"
            className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm focus:border-accent focus:outline-none" /></label>
        <button onClick={traerNormativa} disabled={!!ocupado}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs hover:border-accent disabled:opacity-50">
          {ocupado === 'normativa' ? <Loader2 size={14} className="animate-spin" /> : <Landmark size={14} />} Traer normativa del Municipio
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button onClick={buscar} disabled={!!ocupado}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs hover:border-accent disabled:opacity-50">
          {ocupado === 'comparables' ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />} Buscar comparables en internet
        </button>
        <button onClick={() => archivos.current?.click()} disabled={!!ocupado}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs hover:border-accent disabled:opacity-50">
          {ocupado === 'fotos' ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />} Subir fotos del inmueble
        </button>
        <input ref={archivos} type="file" accept="image/*" multiple className="hidden" onChange={(e) => leerFotos(e.target.files)} />
        {nv && <button onClick={usarDatosMunicipio} className="inline-flex items-center gap-1.5 rounded-lg border border-accent text-accent px-3 py-2 text-xs">
          <MapPin size={14} /> Usar superficies y valor del suelo del Municipio
        </button>}
      </div>

      <Mapa lat={p.punto?.lat} lon={p.punto?.lon} poligono={poligono} etiqueta={nv ? 'Predio del avalúo' : null}
        onMover={(q) => { p.setPunto(q); setCoords(`${q.lat.toFixed(6)}, ${q.lon.toFixed(6)}`) }}
        ayuda="Comprueba que el contorno sea el inmueble que estás valorando antes de calcular: un avalúo con las superficies del lote vecino se firma igual." />

      {nv && (
        <div className="rounded-lg border border-border p-3 text-xs space-y-2">
          <p className="font-medium text-text">Normativa del predio · {dato(z.codigo)} <span className="text-text-muted font-normal">({dato(z.clasificacion)}{z.tratamiento ? ` · ${z.tratamiento}` : ''})</span></p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-text-muted">
            <span className="inline-flex items-center gap-1">COS PB <Ayuda termino="cos" />: <b className="text-text">{dato(z.cos_pb_pct, ' %')}</b></span>
            <span className="inline-flex items-center gap-1">COS total <Ayuda termino="cus" />: <b className="text-text">{dato(z.cos_total_pct, ' %')}</b></span>
            <span>Pisos: <b className="text-text">{dato(z.pisos_maximos)}</b></span>
            <span>Altura: <b className="text-text">{dato(z.altura_maxima_m, ' m')}</b></span>
            <span className="inline-flex items-center gap-1">Retiros <Ayuda termino="retiros" />: <b className="text-text">{z.retiros.frontal !== null ? `${z.retiros.frontal}/${z.retiros.lateral}/${z.retiros.posterior} m` : dato(z.retiros.crudo)}</b></span>
            <span>Lote mín.: <b className="text-text">{dato(z.lote_minimo_m2, ' m²')}</b></span>
            <span>Frente mín.: <b className="text-text">{dato(z.frente_minimo_m, ' m')}</b></span>
            <span>Ocupación: <b className="text-text">{dato(z.forma_ocupacion)}</b></span>
          </div>
          {p.capacidad && (
            <p className="text-text-muted">Con {p.capacidad.area_terreno_m2} m² de terreno se puede construir una huella de <b className="text-text">{p.capacidad.area_planta_baja_m2} m²</b> y hasta <b className="text-text">{p.capacidad.area_computable_m2} m² computables</b> (~{p.capacidad.area_bruta_estimada_m2} m² brutos).</p>
          )}
          {vm && <p className="text-text-muted inline-flex items-center gap-1">
            AIVA <Ayuda termino="aiva" /> {dato(vm.aiva)} ({dato(vm.parroquia)}): el Municipio valora el suelo en <b className="text-text">{usd(vm.valor_m2_suelo)}/m²</b> · lote tipo {dato(vm.lote_tipo.area_m2, ' m²')}.
          </p>}
          {ct && <p className="text-text-muted inline-flex items-center gap-1 flex-wrap">
            Catastro <Ayuda termino="clave_catastral" /> {dato(ct.clave_catastral)}: terreno <b className="text-text">{dato(ct.area_terreno_escritura_m2, ' m²')}</b>, construcción <b className="text-text">{dato(ct.area_construccion_m2, ' m²')}</b>, avalúo municipal <b className="text-text">{usd(ct.avaluo_municipal.total || 0)}</b> (informativo).
            {ct.derechos_y_acciones && <span className="text-amber-700 inline-flex items-center gap-1">· derechos y acciones <Ayuda termino="derechos_y_acciones" /></span>}
          </p>}
          {!!nv.riesgos?.length && <p className="text-amber-700">Amenazas registradas: {nv.riesgos.join(' · ')}</p>}
          <p className="text-[11px] text-text-muted">Fuente: {nv.fuente.nombre}. Sin costo y sin clave.</p>
        </div>
      )}

      {ins && (
        <div className="rounded-lg border border-border p-3 text-xs space-y-1.5">
          <p className="font-medium text-text inline-flex items-center gap-1"><Images size={13} /> Inspección por fotos</p>
          <p className="text-text-muted">Estado <b className="text-text">{ins.estado_conservacion}</b> · acabados <b className="text-text">{dato(ins.calidad_acabados)}</b> · estructura <b className="text-text">{dato(ins.estructura)}</b>{ins.edad_aparente_anios ? <> · edad aparente <b className="text-text">{ins.edad_aparente_anios} años</b></> : null}</p>
          {ins.estado_justificacion && <p className="text-text-muted">{ins.estado_justificacion}</p>}
          {!!ins.patologias?.length && <p className="text-amber-700">Patologías: {ins.patologias.join(' · ')}</p>}
          {!!ins.no_visible?.length && <p className="text-text-muted">No evaluable con estas fotos: {ins.no_visible.join(' · ')}</p>}
        </div>
      )}
    </div>
  )
}
