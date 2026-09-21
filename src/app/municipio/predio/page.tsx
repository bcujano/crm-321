'use client'

// Consulta de predio: la pregunta que se hace todo el día un arquitecto, un corredor o un
// desarrollador — "¿qué puedo hacer en este lote?". Todo sale de los datos abiertos del Municipio.
import { useState } from 'react'
import { Building2, Landmark, Loader2, Search } from 'lucide-react'
import { consultarPredioMunicipio } from '@/lib/api'
import { toast } from '@/lib/toast'
import { Kpi, PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import FuenteMunicipio from '@/components/municipio/FuenteMunicipio'

const usd = (n: number | null | undefined) => (n || n === 0 ? '$' + Number(n).toLocaleString('es-EC', { maximumFractionDigits: 0 }) : '—')
const dato = (v: unknown, sufijo = '') => (v === null || v === undefined || v === '' ? '—' : `${v}${sufijo}`)

export default function PredioPage() {
  const [busqueda, setBusqueda] = useState('')
  const [modo, setModo] = useState<'direccion' | 'clave' | 'coordenadas'>('direccion')
  const [terreno, setTerreno] = useState('')
  const [r, setR] = useState<any>(null)
  const [ocupado, setOcupado] = useState(false)

  async function consultar() {
    const q = busqueda.trim()
    if (!q) { toast.error('Escribe una dirección, una clave catastral o las coordenadas.'); return }
    setOcupado(true); setR(null)
    try {
      const base: any = { metros_terreno: Number(terreno) || undefined, sri: true }
      if (modo === 'clave') base.clave = q.replace(/\D/g, '')
      else if (modo === 'coordenadas') {
        const [lat, lon] = q.split(',').map((x) => Number(x.trim()))
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) { toast.error('Formato: -0.203600, -78.428700'); setOcupado(false); return }
        base.lat = lat; base.lon = lon
      } else base.direccion = q
      setR(await consultarPredioMunicipio(base))
      toast.success('Predio consultado')
    } catch (e: any) { toast.error(e.message) } finally { setOcupado(false) }
  }

  const nv = r?.normativa, z = nv?.zonificacion, vm = nv?.valoracion_municipal, ct = nv?.catastro

  return (
    <div>
      <PageHeader eyebrow="Municipio" title="Consulta de predio"
        subtitle="Qué se puede construir en un lote: uso, COS, CUS, pisos, altura, retiros, valor del suelo, ficha catastral y amenazas. Datos oficiales del Municipio, sin costo." />

      <div className="bg-white rounded-xl border border-border p-5 mb-5">
        <div className="grid sm:grid-cols-[150px_1fr_150px_auto] gap-3 items-end">
          <label className="block"><span className="text-xs text-text-muted">Buscar por</span>
            <select value={modo} onChange={(e) => setModo(e.target.value as any)} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm">
              <option value="direccion">Dirección</option>
              <option value="clave">Clave catastral</option>
              <option value="coordenadas">Coordenadas</option>
            </select></label>
          <label className="block"><span className="text-xs text-text-muted inline-flex items-center gap-1">
            {modo === 'clave' ? <>Clave catastral <Ayuda termino="clave_catastral" /></> : modo === 'coordenadas' ? 'Latitud, longitud' : 'Dirección o urbanización'}</span>
            <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && consultar()}
              placeholder={modo === 'clave' ? '1190417001' : modo === 'coordenadas' ? '-0.203600, -78.428700' : 'Av. Interoceánica y Francisco de Orellana, Cumbayá'}
              className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm focus:border-accent focus:outline-none" /></label>
          <label className="block"><span className="text-xs text-text-muted">m² de terreno (opcional)</span>
            <input type="number" value={terreno} onChange={(e) => setTerreno(e.target.value)} placeholder="del catastro"
              className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
          <button onClick={consultar} disabled={ocupado}
            className="rounded-lg bg-primary text-white px-5 py-2 text-sm font-medium disabled:opacity-50 inline-flex items-center gap-2">
            {ocupado ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />} Consultar
          </button>
        </div>
        <p className="text-[11px] text-text-muted mt-3">Si buscas por dirección y no la encuentra, usa la clave catastral: es exacta.</p>
      </div>

      {r && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Kpi label="COS planta baja" value={dato(z.cos_pb_pct, ' %')} />
            <Kpi label="COS total (CUS)" value={dato(z.cos_total_pct, ' %')} tone="text-accent" />
            <Kpi label="Pisos / altura" value={`${dato(z.pisos_maximos)} · ${dato(z.altura_maxima_m, ' m')}`} />
            <Kpi label="Suelo del sector" value={vm ? usd(vm.valor_m2_suelo) + '/m²' : '—'} />
          </div>

          {r.capacidad && (
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-3">Qué se puede construir aquí</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Kpi label="Terreno" value={`${r.capacidad.area_terreno_m2} m²`} />
                <Kpi label="Huella en planta baja" value={`${r.capacidad.area_planta_baja_m2} m²`} />
                <Kpi label="Área computable" value={`${r.capacidad.area_computable_m2} m²`} tone="text-accent" />
                <Kpi label="Área bruta estimada" value={`${r.capacidad.area_bruta_estimada_m2} m²`} hint="computable + 25 %" />
              </div>
              {r.costo_m2_construible && (
                <p className="mt-4 text-sm inline-flex items-center gap-1.5">
                  Costo del suelo por m² construible: <b className="text-accent">{usd(r.costo_m2_construible)}</b>
                  <Ayuda termino="costo_m2_construible" />
                </p>
              )}
            </div>
          )}

          <div className="grid lg:grid-cols-2 gap-5">
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-3 inline-flex items-center gap-1">Normativa del predio <Ayuda termino="normativa_predio" /></p>
              <table className="w-full text-sm">
                <tbody>
                  {([
                    ['Zonificación', dato(z.codigo)],
                    ['Clasificación', `${dato(z.clasificacion)}${z.subclasificacion ? ' · ' + z.subclasificacion : ''}`],
                    ['Uso principal', dato(z.uso_principal || z.uso_general)],
                    ['Tratamiento urbanístico', dato(z.tratamiento)],
                    ['Forma de ocupación', dato(z.forma_ocupacion)],
                    ['Retiros (frente/lateral/posterior)', z.retiros.frontal !== null ? `${z.retiros.frontal} / ${z.retiros.lateral} / ${z.retiros.posterior} m` : dato(z.retiros.crudo)],
                    ['Distancia entre bloques', dato(z.distancia_entre_bloques_m, ' m')],
                    ['Lote mínimo', dato(z.lote_minimo_m2, ' m²')],
                    ['Frente mínimo', dato(z.frente_minimo_m, ' m')],
                    ['Administración zonal', dato(z.administracion_zonal)],
                  ] as [string, string][]).map(([k, v]) => (
                    <tr key={k} className="border-b border-border last:border-0">
                      <td className="py-1.5 text-text-muted pr-3">{k}</td><td className="py-1.5 text-right font-medium">{v}</td>
                    </tr>
                  ))}
                  {z.maxima_pugs && (
                    <tr className="border-t border-border"><td className="py-1.5 text-text-muted pr-3">Edificabilidad máxima (PUGS)</td>
                      <td className="py-1.5 text-right font-medium">{dato(z.maxima_pugs.codigo)} · {dato(z.maxima_pugs.pisos)} pisos</td></tr>
                  )}
                </tbody>
              </table>
              <p className="mt-2 text-[11px] text-text-muted inline-flex items-center gap-1">Retiros <Ayuda termino="retiros" /> · COS <Ayuda termino="cos" /> · CUS <Ayuda termino="cus" /></p>
            </div>

            <div className="space-y-5">
              {ct ? (
                <div className="bg-white rounded-xl border border-border p-5">
                  <p className="eyebrow mb-3 inline-flex items-center gap-1">Ficha catastral <Ayuda termino="clave_catastral" /></p>
                  <table className="w-full text-sm">
                    <tbody>
                      {([
                        ['Clave catastral', dato(ct.clave_catastral)],
                        ['Parroquia', dato(ct.parroquia)],
                        ['Terreno (escritura)', dato(ct.area_terreno_escritura_m2, ' m²')],
                        ['Construcción', dato(ct.area_construccion_m2, ' m²')],
                        ['Frente', dato(ct.frente_m, ' m')],
                        ['Destino económico', dato(ct.destino_economico)],
                        ['Régimen', ct.regimen_propiedad_horizontal ? 'Propiedad horizontal' : 'Unipropiedad'],
                        ['Avalúo municipal', usd(ct.avaluo_municipal.total)],
                      ] as [string, string][]).map(([k, v]) => (
                        <tr key={k} className="border-b border-border last:border-0">
                          <td className="py-1.5 text-text-muted pr-3">{k}</td><td className="py-1.5 text-right font-medium">{v}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {ct.derechos_y_acciones && (
                    <p className="mt-3 rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-900 inline-flex items-center gap-1">
                      Este predio consta en derechos y acciones <Ayuda termino="derechos_y_acciones" />
                    </p>
                  )}
                  <p className="mt-2 text-[11px] text-text-muted inline-flex items-center gap-1">
                    El avalúo municipal es informativo <Ayuda termino="avaluo_municipal" /> · destino económico <Ayuda termino="destino_economico" />
                  </p>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-border p-5 text-sm text-text-muted">
                  El Municipio no publica ficha catastral para este punto. Suele pasar en predios rurales o no regularizados.
                </div>
              )}

              {vm && (
                <div className="bg-white rounded-xl border border-border p-5">
                  <p className="eyebrow mb-2 inline-flex items-center gap-1">Valor municipal del suelo <Ayuda termino="aiva" /></p>
                  <p className="text-sm">Área <b>{dato(vm.aiva)}</b> ({dato(vm.parroquia)}) · bienio {vm.bienio}</p>
                  <p className="text-2xl font-semibold text-accent mt-1">{usd(vm.valor_m2_suelo)}<span className="text-sm text-text-muted font-normal"> por m²</span></p>
                  <p className="text-xs text-text-muted mt-1">Lote tipo del sector: {dato(vm.lote_tipo.frente_m, ' m')} de frente × {dato(vm.lote_tipo.fondo_m, ' m')} de fondo ({dato(vm.lote_tipo.area_m2, ' m²')}).</p>
                </div>
              )}

              {!!nv.riesgos?.length && (
                <div className="bg-white rounded-xl border border-amber-200 p-5">
                  <p className="eyebrow mb-2 text-amber-800">Amenazas registradas</p>
                  <ul className="list-disc pl-4 text-sm text-amber-900 space-y-0.5">{nv.riesgos.map((x: string, i: number) => <li key={i}>{x}</li>)}</ul>
                </div>
              )}

              {r.empresa && (
                <div className="bg-white rounded-xl border border-border p-5">
                  <p className="eyebrow mb-2 inline-flex items-center gap-1"><Building2 size={13} /> El dueño es una empresa <Ayuda termino="ruc_sri" /></p>
                  <p className="text-sm font-medium">{r.empresa.razon_social}</p>
                  <p className="text-xs text-text-muted mt-1">RUC {r.empresa.ruc} · {r.empresa.estado} · {r.empresa.tipo}</p>
                  <p className="text-xs text-text-muted mt-1">{r.empresa.actividad}</p>
                  {!!r.empresa.representantes?.length && <p className="text-sm mt-2">Representante legal: <b>{r.empresa.representantes.join(', ')}</b></p>}
                  {!!r.empresa.establecimientos?.length && (
                    <p className="text-xs text-text-muted mt-2">{r.empresa.establecimientos[0].direccion}</p>
                  )}
                  <FuenteMunicipio fuente={r.empresa.fuente} />
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-border p-4">
            <p className="text-xs text-text-muted inline-flex items-center gap-1.5"><Landmark size={13} /> {r.ubicado || 'Punto consultado'}</p>
            <FuenteMunicipio fuente={{ nombre: nv.fuente.capas.join(' · '), vigencia: 'bienio 2026-2027', consultado_en: nv.consultado_en }} />
          </div>
        </div>
      )}
    </div>
  )
}
