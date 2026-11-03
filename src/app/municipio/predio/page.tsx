'use client'

// Consulta de predio: la pregunta que se hace todo el día un arquitecto, un corredor o un
// desarrollador — "¿qué puedo hacer en este lote?". Todo sale de los datos abiertos del Municipio.
import { useEffect, useState } from 'react'
import { Building2, Landmark, Loader2, Search } from 'lucide-react'
import { accionPredioMarcado, consultarPredioMunicipio, fetchPrediosMarcados } from '@/lib/api'
import AccionesPredio, { useRevision } from '@/components/municipio/AccionesPredio'
import { toast } from '@/lib/toast'
import { Kpi, PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import FuenteMunicipio from '@/components/municipio/FuenteMunicipio'
import IrmOficial from '@/components/municipio/IrmOficial'
import Mapa from '@/components/Mapa'
import { Lecturas } from '@/components/Lecturas'
import { lecturaPredio } from '@/lib/lecturas-municipio'

const usd = (n: number | null | undefined) => (n || n === 0 ? '$' + Number(n).toLocaleString('es-EC', { maximumFractionDigits: 0 }) : '—')
const dato = (v: unknown, sufijo = '') => (v === null || v === undefined || v === '' ? '—' : `${v}${sufijo}`)

export default function PredioPage() {
  const [busqueda, setBusqueda] = useState('')
  const [modo, setModo] = useState<'coordenadas' | 'predio' | 'clave' | 'direccion'>('coordenadas')
  const [candidatos, setCandidatos] = useState<any[]>([])
  const [guia, setGuia] = useState(false)
  const [terreno, setTerreno] = useState('')
  const [r, setR] = useState<any>(null)
  const [ocupado, setOcupado] = useState(false)
  const { revision, poner: ponerRevision } = useRevision()
  const [marcadas, setMarcadas] = useState<Set<string>>(new Set())
  useEffect(() => { fetchPrediosMarcados().then((d) => setMarcadas(new Set((d.marcados || []).map((m: any) => String(m.clave_catastral).replace(/\D/g, ''))))).catch(() => undefined) }, [])
  async function marcarPredio(c: any) {
    try {
      const area = c.area_terreno_lote_m2 || c.area_terreno_grafica_m2 || c.area_terreno_escritura_m2 || null
      const av = c.avaluo_municipal || {}
      await accionPredioMarcado({ accion: 'marcar', clave: c.clave_catastral, origen: 'catastro', datos: {
        parroquia: c.parroquia, direccion: c.nomenclatura, area_terreno_m2: area, area_construccion_m2: c.area_construccion_m2, avaluo_total: av.total, avaluo_terreno: av.terreno,
        valor_m2_aiva: av.valor_m2_aiva, valor_referencial_aiva: av.valor_m2_aiva && area ? Math.round(av.valor_m2_aiva * area) : undefined, destino: c.destino_economico, frente_m: c.frente_m,
        tipo_propietario: c.propietario?.tipo === 'natural' ? 'NATURAL' : undefined, ...(c.propietario?.tipo === 'juridica' ? { propietario: c.propietario?.nombre, ruc: c.propietario?.identificacion } : {}),
        propiedad_horizontal: !!c.regimen_propiedad_horizontal, derechos_y_acciones: !!c.derechos_y_acciones,
      } })
      setMarcadas((m) => new Set(m).add(String(c.clave_catastral).replace(/\D/g, '')))
      toast.success('Predio guardado en «Mis predios marcados» (Municipio → Lotes y oportunidades)')
    } catch (e: any) { toast.error(e.message) }
  }

  // Viene de «Lotes y oportunidades»: deja la clave catastral lista para consultar con un clic.
  useEffect(() => { const c = new URLSearchParams(window.location.search).get('clave'); if (c) { setModo('clave'); setBusqueda(c.replace(/\D/g, '')) } }, [])

  async function consultar(forzar?: { lat: number; lon: number }) {
    const q = busqueda.trim()
    if (!forzar && !q) { toast.error('Escribe las coordenadas, el número de predio, la clave catastral o la dirección.'); return }
    setOcupado(true); setR(null); setCandidatos([])
    try {
      const base: any = { metros_terreno: Number(terreno) || undefined, sri: true }
      if (forzar) { base.lat = forzar.lat; base.lon = forzar.lon }
      else if (modo === 'clave' || modo === 'predio') base.clave = q.replace(/\D/g, '')
      else if (modo === 'coordenadas') {
        const [lat, lon] = q.split(',').map((x) => Number(x.trim()))
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) { toast.error('Formato: -0.203600, -78.428700'); setOcupado(false); return }
        base.lat = lat; base.lon = lon
      } else base.direccion = q
      const res = await consultarPredioMunicipio(base)
      // Si la calle tiene varios tramos, se le pregunta cual en vez de adivinar.
      if (res.candidatos) { setCandidatos(res.candidatos); toast.success(res.mensaje); return }
      setR(res)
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
            <select value={modo} onChange={(e) => { setModo(e.target.value as any); setCandidatos([]) }} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm">
              <option value="coordenadas">Coordenadas</option>
              <option value="predio">N.º de predio</option>
              <option value="clave">Clave catastral</option>
              <option value="direccion">Dirección</option>
            </select></label>
          <label className="block"><span className="text-xs text-text-muted inline-flex items-center gap-1">
            {modo === 'clave' ? <>Clave catastral <Ayuda termino="clave_catastral" /></>
              : modo === 'predio' ? 'Número de predio (el de la carta del impuesto)'
              : modo === 'coordenadas' ? 'Latitud, longitud' : 'Nombre de la calle'}</span>
            <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && consultar()}
              placeholder={modo === 'clave' ? '1190417001' : modo === 'predio' ? '3640617' : modo === 'coordenadas' ? '-0.203600, -78.428700' : 'Whymper'}
              className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm focus:border-accent focus:outline-none" /></label>
          <label className="block"><span className="text-xs text-text-muted">m² de terreno (opcional)</span>
            <input type="number" value={terreno} onChange={(e) => setTerreno(e.target.value)} placeholder="del catastro"
              className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
          <button onClick={() => consultar()} disabled={ocupado}
            className="rounded-lg bg-primary text-white px-5 py-2 text-sm font-medium disabled:opacity-50 inline-flex items-center gap-2">
            {ocupado ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />} Consultar
          </button>
        </div>
        <p className="text-[11px] text-text-muted mt-3">
          Las <b>coordenadas</b> nunca fallan: abre Google Maps, haz clic derecho sobre el lote y copia el par de números.
          El <b>número de predio</b> sale en la carta del impuesto predial (7 dígitos); la <b>clave catastral</b>, en el plano y las escrituras (10 dígitos).
          La <b>dirección</b> busca por nombre de calle en el callejero del Municipio.
          <button onClick={() => setGuia((v) => !v)} className="ml-1 text-accent">{guia ? 'Ocultar' : 'Para qué sirve esta herramienta'}</button>
        </p>

        {guia && (
          <div className="mt-3 rounded-lg border border-border bg-surface/60 p-4 text-xs text-text-muted space-y-1.5">
            <p className="text-text font-medium">Cuándo usarla</p>
            <p>Te ofrecen un terreno: antes de pedir planos, mira cuánto se puede construir y si el suelo del sector aguanta el precio que te piden.</p>
            <p>Vas a hacer un avalúo: aquí sacas COS, CUS, retiros y el avalúo municipal sin ir al Municipio.</p>
            <p>Un cliente pregunta si puede subir un piso más: pisos y altura máxima, al instante.</p>
            <p>Vas a captar una propiedad: confirmas los metros de escritura y si está en derechos y acciones antes de firmar.</p>
            <p>Evalúas riesgo: el Municipio publica el grado de deslizamiento, inundación y flujo volcánico del predio.</p>
            <p>Quieres saber de quién es un lote vacío: sale el propietario y, si es empresa, su ficha del SRI con representante legal.</p>
            <p>Comparas dos terrenos: el costo del m² construible te dice cuál rinde más, aunque el otro parezca más barato.</p>
          </div>
        )}

        {candidatos.length > 0 && (
          <div className="mt-3 rounded-lg border border-border p-3">
            <p className="text-xs text-text-muted mb-2">Varios tramos con ese nombre. Elige el tuyo:</p>
            <div className="flex flex-wrap gap-2">
              {candidatos.map((c, i) => (
                <button key={i} onClick={() => consultar({ lat: c.lat, lon: c.lon })}
                  className="rounded-lg border border-border px-2.5 py-1.5 text-xs hover:border-accent">
                  {c.nombre} <span className="text-text-muted">({c.lat.toFixed(4)}, {c.lon.toFixed(4)})</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {r && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Kpi label="COS planta baja" value={z.cos_pb_pct ? dato(z.cos_pb_pct, ' %') : z.cos_pb_crudo || '—'} />
            <Kpi label="COS total (CUS)" value={z.cos_total_pct ? dato(z.cos_total_pct, ' %') : z.cos_total_crudo || '—'} tone="text-accent" />
            <Kpi label="Pisos / altura" value={`${dato(z.pisos_maximos)} · ${dato(z.altura_maxima_m, ' m')}`} />
            <Kpi label="Suelo del sector" value={vm ? usd(vm.valor_m2_suelo) + '/m²' : '—'} />
          </div>

          {/* R1: la ficha de arriba dice QUÉ es el predio; esto dice qué se puede hacer con él. */}
          <Lecturas items={lecturaPredio(r)} titulo="¿Qué se puede hacer con este lote?" />

          <Mapa lat={r.punto?.lat} lon={r.punto?.lon} poligono={r.poligono} etiqueta={r.ubicado}
            ayuda="La vista híbrida muestra lo que hay construido hoy: sirve para contrastar el área de construcción del catastro contra la realidad." />

          {r.normativa?.catastro?.discrepa && (() => {
            const c = r.normativa.catastro
            const m = (v: number) => Number(v).toLocaleString('es-EC') + ' m²'
            return (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <b>Los dos campos de superficie del Municipio no coinciden.</b>{' '}
                «Área de escritura» dice {m(c.area_terreno_escritura_m2)} y «área de lote»,{' '}
                {m(c.area_terreno_lote_m2 ?? c.area_terreno_grafica_m2)}.{' '}
                {c.desfasada
                  ? <>Es <b>cien veces</b>: ese campo viene sin el punto decimal.</>
                  : <>No es un problema de decimales, así que <b>no sabemos la causa y no la inventamos</b>. En propiedad horizontal ese campo suele ser el lote global del conjunto, no el de esta unidad.</>}{' '}
                <b>No corregimos el dato del Municipio</b>, te lo mostramos tal cual; los cálculos de esta
                pantalla usan el área de lote, que es la que el Municipio saca del polígono y la que
                coincide con el IRM. Para un avalúo, confirma la superficie con la escritura.
              </div>
            )
          })()}

          {r.normativa?.catastro?.propietario && (
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-2">De quién es este predio</p>
              <p className="text-lg font-medium">{r.normativa.catastro.propietario.oculto ? 'Nombre reservado' : r.normativa.catastro.propietario.nombre}</p>
              <p className="text-xs text-text-muted mt-1">
                {r.normativa.catastro.propietario.tipo === 'natural' ? 'Persona natural' : 'Persona jurídica'}
                {r.normativa.catastro.propietario.identificacion ? ` · RUC ${r.normativa.catastro.propietario.identificacion}` : ''}
                {r.normativa.catastro.propietario.total_propietarios > 1 ? ` · ${r.normativa.catastro.propietario.total_propietarios} copropietarios` : ''}
              </p>
              <p className="text-[11px] text-text-muted mt-2">
                Titular del dominio según el catastro del Municipio, que es una base de acceso público
                (LOPDP Art. 7.7). <b>La cédula de una persona natural no sale del sistema</b>; de una
                compañía sí se muestra el RUC, porque es público y permite consultarla en el SRI.
              </p>
            </div>
          )}

          {z.cos_variable && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <b>El Municipio marca este predio como «variable» (V).</b> La ordenanza no le fija un COS ni un
              número de pisos fijo: son predios de equipamiento, áreas de promoción especial o planes
              parciales, donde la edificabilidad se define caso por caso.{' '}
              <b>El dato solo sale del IRM oficial</b>, con el enlace de abajo. Por eso aquí no se muestra un
              porcentaje: preferimos dejarlo en blanco antes que entregarte un número que no existe.
            </div>
          )}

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
              <IrmOficial numeroPredio={ct?.numero_predio} claveCatastral={ct?.clave_catastral} />
              {ct ? (
                <div className="bg-white rounded-xl border border-border p-5">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <p className="eyebrow inline-flex items-center gap-1">Ficha catastral <Ayuda termino="clave_catastral" /></p>
                    <AccionesPredio clave={ct.clave_catastral || ''} marcado={marcadas.has(String(ct.clave_catastral || '').replace(/\D/g, ''))} revision={revision[String(ct.clave_catastral || '').replace(/\D/g, '')]}
                      alMarcar={() => marcarPredio(ct)} alRevisar={(a) => ponerRevision([String(ct.clave_catastral || '').replace(/\D/g, '')], a)} />
                  </div>
                  <table className="w-full text-sm">
                    <tbody>
                      {([
                        ['N.º de predio', dato(ct.numero_predio)],
                        ['Clave catastral', dato(ct.clave_catastral)],
                        ['Parroquia', dato(ct.parroquia)],
                        ['Terreno (escritura)', dato(ct.area_terreno_escritura_m2, ' m²')],
                        ['Construcción', dato(ct.area_construccion_m2, ' m²')],
                        ['Frente', dato(ct.frente_m, ' m')],
                        ['Destino económico', dato(ct.destino_economico)],
                        ['Régimen', ct.regimen_propiedad_horizontal == null ? 'No consta en el catastro' : ct.regimen_propiedad_horizontal ? 'Propiedad horizontal' : 'Unipropiedad'],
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
