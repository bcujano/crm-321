'use client'

// Index 321: el termómetro del mercado inmobiliario ecuatoriano.
// Cinco pestañas, cada tarjeta explicada y cada número con su fuente a la vista.
// Nada aquí lo inventa un modelo: las conclusiones se calculan sobre los datos que ya están.
import ListaPro from '@/components/ListaPro'
import { useCallback, useEffect, useState } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AlertTriangle, Download, Landmark, Lightbulb, Loader2, RefreshCw, TrendingDown, TrendingUp } from 'lucide-react'
import { actualizarIndex, fetchIndexMercado, fetchSueloMunicipio } from '@/lib/api'
import { toast } from '@/lib/toast'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { lecturaIndex } from '@/lib/lecturas-mercado'
import HistoricoSuelo from '@/components/municipio/HistoricoSuelo'

const usd = (n: number) => '$' + Number(n || 0).toLocaleString('es-EC', { maximumFractionDigits: 0 })
// El arriendo por m² al mes se muestra con centavos: redondearlo desvirtúa la rentabilidad.
const usdc = (n: number) => '$' + Number(n || 0).toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const miles = (n: number) => Number(n || 0).toLocaleString('es-EC', { maximumFractionDigits: 1 })
const cap = (s: string) => String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1).toLowerCase()
const COLOR = 'var(--color-accent)'
const TABS = ['Resumen', 'Suelo', 'Venta y alquiler', 'Rentabilidad', 'Economía'] as const

/** Tarjeta de número con su explicación y su origen. Nunca un dato suelto sin contexto. */
// Cada tarjeta del resumen es la puerta de su pestaña: Byron pidió poder entrar al detalle
// desde el número, sin tener que adivinar en qué pestaña vive.
function Dato({ label, valor, detalle, fuente, ayuda, tono = '', onIr, irA }: {
  label: string; valor: string; detalle?: string; fuente?: string; ayuda?: string; tono?: string
  onIr?: () => void; irA?: string
}) {
  const cuerpo = (
    <>
      <p className="eyebrow inline-flex items-center gap-1">{label}{ayuda && <Ayuda termino={ayuda} />}</p>
      <p className={`text-2xl font-semibold tabular-nums mt-1 ${tono}`}>{valor}</p>
      {detalle && <p className="text-xs text-text-muted mt-1">{detalle}</p>}
      {fuente && <p className="text-[10px] text-text-muted mt-1.5 leading-tight">{fuente}</p>}
      {irA && <p className="text-[11px] text-accent mt-2">Ver {irA} &rarr;</p>}
    </>
  )
  if (!onIr) return <div className="bg-white rounded-xl border border-border p-4">{cuerpo}</div>
  return (
    <button onClick={onIr} className="text-left bg-white rounded-xl border border-border p-4 hover:border-accent transition">
      {cuerpo}
    </button>
  )
}

/**
 * Vela de valor del suelo por zona, con datos oficiales del Municipio.
 *
 * El cuerpo va del valor del bienio anterior al del bienio vigente — verde si subió, rojo si bajó —
 * y la mecha marca el mínimo y el máximo de las áreas de valoración de esa zona. Es la lectura que
 * pidió Byron: de un vistazo se ve **hacia dónde se mueve** la zona y **cuánto se dispersa por dentro**.
 * Una zona que sube poco pero tiene una mecha larga esconde sectores baratos que son la oportunidad.
 */
function Vela(props: any) {
  const { x, y, width, height, payload } = props
  if (!payload || !Number.isFinite(x)) return null
  const { abre, cierra, min, max } = payload
  const alto = Math.max(1e-9, max - min)
  const escala = (v: number) => y + height - ((v - min) / alto) * height
  const sube = cierra >= abre
  const color = sube ? '#16a34a' : '#dc2626'
  const cx = x + width / 2
  const arriba = escala(Math.max(abre, cierra))
  const abajo = escala(Math.min(abre, cierra))
  return (
    <g>
      <line x1={cx} x2={cx} y1={escala(max)} y2={escala(min)} stroke={color} strokeWidth={1.5} />
      <rect x={x + width * 0.2} width={width * 0.6} y={arriba} height={Math.max(2, abajo - arriba)} fill={color} opacity={0.85} rx={1} />
    </g>
  )
}

function Variacion({ v }: { v: number | null }) {
  if (v === null || v === undefined) return <span className="text-text-muted">—</span>
  const sube = v > 0.5, baja = v < -0.5
  return (
    <span className={`inline-flex items-center gap-1 tabular-nums ${sube ? 'text-emerald-700' : baja ? 'text-red-600' : 'text-text-muted'}`}>
      {sube && <TrendingUp size={12} />}{baja && <TrendingDown size={12} />}{v > 0 ? '+' : ''}{v.toFixed(1)} %
    </span>
  )
}

export default function IndexPanel() {
  const [d, setD] = useState<any>(null)
  const [suelo, setSuelo] = useState<any>(null)
  const [cargando, setCargando] = useState(true)
  const [actualizando, setActualizando] = useState('')
  const [tab, setTab] = useState<(typeof TABS)[number]>('Resumen')

  const cargar = useCallback(async () => {
    try { setD(await fetchIndexMercado()) } catch (e: any) { toast.error(e.message) }
    setCargando(false)
    // El suelo del Municipio se pide aparte: es pesado la primera vez del día y cacheado después.
    fetchSueloMunicipio().then(setSuelo).catch(() => { /* la pestaña de Suelo avisa */ })
  }, [])
  useEffect(() => { cargar() }, [cargar])

  async function actualizar(parte: string) {
    setActualizando(parte)
    try { await actualizarIndex(parte); toast.success('Index actualizado'); cargar() }
    catch (e: any) { toast.error(e.message) }
    setActualizando('')
  }

  if (cargando) return <div className="flex items-center gap-2 text-sm text-text-muted p-8"><Loader2 size={16} className="animate-spin" /> Cargando el Index…</div>
  if (d?.falta_sql) return <div className="bg-white rounded-xl border border-border p-8 text-sm text-text-muted">Falta aplicar la migración <code>039</code> para guardar las series del Index.</div>

  const serie = (clave: string) => (d?.series?.[clave] || []).map((x: any) => ({ periodo: x.periodo, valor: Number(x.valor) }))
  const ultimo = (clave: string) => { const s = serie(clave); return s.length ? s[s.length - 1] : null }
  const variacion = (clave: string) => {
    const s = serie(clave)
    if (s.length < 2) return null
    const a = s[s.length - 2].valor, b = s[s.length - 1].valor
    return a ? ((b - a) / a) * 100 : null
  }

  const mapaSuelo = suelo || d?.suelo
  const sectoresVenta = (d?.sectores || []).filter((x: any) => x.tipo !== 'arriendo').sort((a: any, b: any) => b.precio_m2 - a.precio_m2)
  const sectoresArriendo = (d?.sectores || []).filter((x: any) => x.tipo === 'arriendo')
  const rent = d?.rentabilidad || []
  const conclusiones = d?.conclusiones || []
  const comentario = (d?.series?.comentario || []).slice(-1)[0]
  const remesas = ultimo('remesas')
  const rentMedia = rent.length ? rent.reduce((t: number, r: any) => t + r.bruta_pct, 0) / rent.length : null

  async function descargar() {
    const XLSX = await import('xlsx')
    const libro = XLSX.utils.book_new()
    const hoja = (nombre: string, filas: any[]) => { if (filas?.length) XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet(filas), nombre) }
    hoja('Conclusiones', conclusiones.map((c: any) => ({ Titulo: c.titulo, Lectura: c.texto, Para: c.para, Fuente: c.fuente })))
    hoja('Precios por sector', (d?.sectores || []).map((x: any) => ({ Periodo: x.periodo, Sector: x.sector, Tipo: x.tipo, 'USD/m2': x.precio_m2, Muestras: x.muestras, 'Variacion %': x.variacion_pct })))
    hoja('Rentabilidad', rent.map((r: any) => ({ Sector: r.sector, 'Venta USD/m2': r.venta_m2, 'Arriendo USD/m2 mes': r.arriendo_m2, 'Renta anual USD/m2': r.renta_anual_m2, 'Bruta %': r.bruta_pct, 'Anios de repago': r.anios_repago })))
    hoja('Suelo por zona', (mapaSuelo?.zonales || []).map((z: any) => ({ Zona: z.nombre, 'Bienio anterior': z.valor_m2_anterior, 'Bienio vigente': z.valor_m2, 'Variacion %': z.variacion_pct, AIVAs: z.aivas })))
    hoja('Suelo por parroquia', (mapaSuelo?.parroquias || []).map((p: any) => ({ Parroquia: p.nombre, 'Bienio anterior': p.valor_m2_anterior, 'Bienio vigente': p.valor_m2, 'Variacion %': p.variacion_pct, AIVAs: p.aivas })))
    hoja('Macro', Object.entries(d?.series || {}).flatMap(([clave, pts]: any) => (pts || []).map((x: any) => ({ Serie: clave, Nombre: x.nombre, Periodo: x.periodo, Valor: x.valor, Unidad: x.unidad, Fuente: x.fuente }))))
    hoja('Tu demanda', (d?.demanda || []).map((x: any) => ({ Periodo: x.periodo, Leads: x.leads, 'Presupuesto mediano': x.presupuesto_mediano })))
    hoja('Frescura', (d?.frescura || []).map((f: any) => ({ Bloque: f.bloque, Fuente: f.fuente, 'Ultima actualizacion': f.fecha, 'Dias': f.dias, Estado: f.estado })))
    XLSX.writeFile(libro, `index-321-${new Date().toISOString().slice(0, 10)}.xlsx`)
    toast.success('Index descargado')
  }

  return (
    <div className="space-y-5">
      {/* Frescura y acciones: lo primero es saber de cuándo son los datos. */}
      <div className="bg-white rounded-xl border border-border p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="eyebrow inline-flex items-center gap-1">De cuándo son estos datos <Ayuda termino="frescura_dato" /></p>
          <div className="flex flex-wrap gap-2">
            <button onClick={descargar} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent"><Download size={13} /> Excel</button>
            {[['coyuntura', 'Tasas'], ['sectores', 'Precios'], ['arriendos', 'Arriendos'], ['macro', 'Macro']].map(([parte, label]) => (
              <button key={parte} onClick={() => actualizar(parte)} disabled={!!actualizando}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent disabled:opacity-50">
                {actualizando === parte ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />} {label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          {(d?.frescura || []).map((f: any) => (
            <span key={f.bloque} className={`text-[11px] rounded-lg border px-2 py-1 ${
              f.estado === 'al día' ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : f.estado === 'por actualizar' ? 'border-amber-200 bg-amber-50 text-amber-800'
                  : 'border-red-200 bg-red-50 text-red-800'}`}>
              <b>{f.bloque}</b> · {f.estado}{f.dias !== null ? ` · ${f.dias} día${f.dias === 1 ? '' : 's'}` : ''} · {f.fuente}
            </span>
          ))}
        </div>
      </div>

      <div className="flex gap-6 border-b border-border overflow-x-auto">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`pb-2.5 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition ${tab === t ? 'border-accent text-text' : 'border-transparent text-text-muted hover:text-text'}`}>{t}</button>
        ))}
      </div>

      {tab === 'Resumen' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Dato label="Suelo mediano de Quito" valor={mapaSuelo ? usd(mapaSuelo.resumen.valor_m2_ciudad) + '/m²' : '—'}
              detalle={mapaSuelo ? `${mapaSuelo.resumen.aivas_vigentes.toLocaleString('es-EC')} áreas de valoración` : 'cargando…'}
              fuente="Municipio de Quito · AIVA 2026-2027" ayuda="aiva" tono="text-accent"
              onIr={() => setTab('Suelo')} irA="el suelo zona por zona" />
            <Dato label="Venta mediana medida" valor={sectoresVenta.length ? usd(sectoresVenta[Math.floor(sectoresVenta.length / 2)].precio_m2) + '/m²' : '—'}
              detalle={`${sectoresVenta.length} zonas medidas`} fuente="Búsqueda con fuentes citadas"
              onIr={() => setTab('Venta y alquiler')} irA="venta y alquiler" />
            <Dato label="Rentabilidad bruta media" valor={rentMedia ? rentMedia.toFixed(2) + ' %' : '—'}
              detalle={rent.length ? `${rent.length} zonas con venta y arriendo` : 'faltan datos de arriendo'}
              fuente="Cálculo propio: arriendo anual ÷ precio" ayuda="rentabilidad_bruta"
              onIr={() => setTab('Rentabilidad')} irA="la rentabilidad por zona" />
            <Dato label="Crédito de vivienda" valor={ultimo('tasa_hipotecaria_banca') ? `${ultimo('tasa_hipotecaria_banca').valor} %` : '—'}
              detalle={ultimo('tasa_biess') ? `BIESS ${ultimo('tasa_biess').valor} %` : ''} fuente="BCE y BIESS"
              onIr={() => setTab('Economía')} irA="la economía" />
          </div>

          <div>
            {/* R1: las conclusiones dicen qué pasa en el mercado; esto, para qué te sirve hoy. */}
            <Lecturas items={lecturaIndex(d)} titulo="¿Para qué me sirve el Index hoy?" />

            <p className="eyebrow mb-2 inline-flex items-center gap-1.5"><Lightbulb size={14} /> Lectura del mercado <Ayuda termino="index_321" /></p>
            <p className="text-xs text-text-muted mb-3">Cada conclusión es una cuenta sobre los datos de abajo. Sirven para sustentar una decisión o una conversación, no para adornar.</p>
            {!conclusiones.length && <div className="bg-white rounded-xl border border-border p-5 text-sm text-text-muted">Todavía no hay datos suficientes. Pulsa «Tasas» y «Precios» arriba para traerlos.</div>}
            <div className="grid md:grid-cols-2 gap-3">
              {conclusiones.map((c: any, i: number) => (
                <div key={i} className={`bg-white rounded-xl border p-4 ${c.tono === 'alerta' ? 'border-amber-200' : c.tono === 'oportunidad' ? 'border-emerald-200' : 'border-border'}`}>
                  <p className="text-sm font-medium inline-flex items-center gap-1.5">
                    {c.tono === 'alerta' && <AlertTriangle size={13} className="text-amber-600" />}
                    {c.titulo}
                  </p>
                  <p className="text-sm text-text-muted mt-1.5 leading-relaxed">{c.texto}</p>
                  <p className="text-[11px] text-text-muted mt-2.5 pt-2 border-t border-border">
                    Útil para: <b className="text-text">{c.para}</b> · Fuente: {c.fuente}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {comentario?.nota && (
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-1">Coyuntura del mes</p>
              <p className="text-sm text-text-muted">{comentario.nota}</p>
              <p className="text-[11px] text-text-muted mt-2">Investigación con fuentes citadas · {comentario.periodo}</p>
            </div>
          )}

          {!!(d?.noticias || []).length && (
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-2">Lo que se está diciendo</p>
              <ul className="space-y-1.5">
                {d.noticias.slice(0, 5).map((n: any, i: number) => (
                  <li key={i} className="text-sm">
                    <a href={n.url} target="_blank" rel="noreferrer" className="hover:text-accent">{n.titulo}</a>
                    <span className="text-xs text-text-muted"> · {n.categoria} · {n.fecha}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {tab === 'Suelo' && (
        <div className="space-y-4">
          <HistoricoSuelo conLecturas={false} />
          {!!(mapaSuelo?.zonales || []).length && (
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-1">Hacia dónde se mueve el suelo, zona por zona</p>
              <p className="text-xs text-text-muted mb-3">
                <b className="text-text">Cómo se lee:</b> el cuerpo de cada vela va del valor del <b className="text-text">bienio
                anterior</b> al del <b className="text-text">bienio vigente</b> — verde si subió, rojo si bajó — y la línea
                marca el <b className="text-text">mínimo y el máximo</b> de las áreas de valoración dentro de esa zona.
                Una zona que sube poco pero tiene la línea muy larga esconde sectores baratos: ahí está la
                oportunidad de compra. Una zona con la línea corta ya está pareja y no deja margen.
                Todo con el valor oficial del Municipio, no con precios de anuncios.
              </p>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={(mapaSuelo.zonales || []).slice(0, 12).map((z: any) => ({
                  nombre: cap(z.nombre), abre: z.valor_m2_anterior ?? z.valor_m2, cierra: z.valor_m2,
                  min: z.minimo ?? Math.min(z.valor_m2_anterior ?? z.valor_m2, z.valor_m2),
                  max: z.maximo ?? Math.max(z.valor_m2_anterior ?? z.valor_m2, z.valor_m2),
                  rango: [z.minimo ?? 0, z.maximo ?? z.valor_m2],
                }))} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.4} />
                  <XAxis dataKey="nombre" tick={{ fontSize: 10 }} interval={0} angle={-25} textAnchor="end" height={64} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => usd(v)} />
                  <Tooltip formatter={(_v: any, _n: any, o: any) => [
                    `${usd(o.payload.abre)} → ${usd(o.payload.cierra)}/m² · rango ${usd(o.payload.min)}–${usd(o.payload.max)}`, 'Suelo',
                  ]} />
                  <Bar dataKey="rango" shape={<Vela />} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="bg-white rounded-xl border border-border p-4">
            <p className="text-sm text-text-muted">
              Este es el valor que el <b className="text-text">Municipio</b> le pone al suelo para cobrar el impuesto predial, por zona y por parroquia,
              comparado contra el bienio anterior. No es precio de oferta: es la única variación de precio de suelo con respaldo oficial en Quito.
              <Ayuda termino="variacion_suelo" />
            </p>
          </div>
          {!mapaSuelo && <div className="bg-white rounded-xl border border-border p-8 text-sm text-text-muted inline-flex items-center gap-2"><Loader2 size={15} className="animate-spin" /> Trayendo las áreas de valoración del Municipio…</div>}
          {mapaSuelo && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Dato label="Suelo mediano" valor={usd(mapaSuelo.resumen.valor_m2_ciudad) + '/m²'} tono="text-accent" fuente="AIVA 2026-2027" />
                <Dato label="Parroquias que suben" valor={String(mapaSuelo.resumen.suben)} detalle={`de ${mapaSuelo.resumen.parroquias_comparables}`} />
                <Dato label="Parroquias que bajan" valor={String(mapaSuelo.resumen.bajan)} />
                <Dato label="Áreas de valoración" valor={mapaSuelo.resumen.aivas_vigentes.toLocaleString('es-EC')} detalle="bienio vigente" />
              </div>
              <div className="bg-white rounded-xl border border-border p-5">
                <p className="eyebrow mb-3">Por administración zonal</p>
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-text-muted border-b border-border"><th className="pb-2">Zona</th><th className="text-right">Anterior</th><th className="text-right">Vigente</th><th className="text-right">Variación</th></tr></thead>
                  <tbody>
                    {mapaSuelo.zonales.map((z: any) => (
                      <tr key={z.nombre} className="border-b border-border last:border-0">
                        <td className="py-2 font-medium">{cap(z.nombre)}</td>
                        <td className="text-right tabular-nums text-text-muted">{usd(z.valor_m2_anterior)}</td>
                        <td className="text-right tabular-nums font-medium">{usd(z.valor_m2)}</td>
                        <td className="text-right"><Variacion v={z.variacion_pct} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-[11px] text-text-muted mt-3 inline-flex items-center gap-1"><Landmark size={11} /> {mapaSuelo.fuente.nombre} · consultado {new Date(mapaSuelo.fuente.consultado_en).toLocaleString('es-EC')}</p>
              </div>
              <div className="bg-white rounded-xl border border-border p-5">
                <p className="eyebrow mb-3">Las 10 parroquias que más subieron</p>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={[...mapaSuelo.parroquias].filter((p: any) => p.variacion_pct !== null).sort((a: any, b: any) => b.variacion_pct - a.variacion_pct).slice(0, 10).map((p: any) => ({ nombre: cap(p.nombre), v: p.variacion_pct }))}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="nombre" tick={{ fontSize: 10 }} interval={0} angle={-25} textAnchor="end" height={70} />
                    <YAxis tick={{ fontSize: 11 }} unit="%" />
                    <Tooltip formatter={(v: any) => `${v} %`} />
                    <Bar dataKey="v" radius={[4, 4, 0, 0]}>
                      {[...mapaSuelo.parroquias].filter((p: any) => p.variacion_pct !== null).sort((a: any, b: any) => b.variacion_pct - a.variacion_pct).slice(0, 10).map((_: any, i: number) => <Cell key={i} fill={COLOR} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'Venta y alquiler' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-border p-4">
            <p className="text-sm text-text-muted">
              Precios <b className="text-text">publicados</b> (lo que se pide, no lo que se cierra), investigados con fuentes citadas.
              La columna de muestras dice sobre cuántos avisos se calculó: con pocas muestras, tómalo como referencia.
            </p>
          </div>
          <div className="bg-white rounded-xl border border-border p-5">
            <p className="eyebrow mb-3">Precio de venta por m² · {sectoresVenta.length} zonas</p>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={sectoresVenta.map((x: any) => ({ nombre: cap(x.sector), v: x.precio_m2 }))}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="nombre" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={60} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: any) => usd(Number(v)) + '/m²'} />
                <Bar dataKey="v" radius={[4, 4, 0, 0]}>{sectoresVenta.map((_: any, i: number) => <Cell key={i} fill={COLOR} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="bg-white rounded-xl border border-border p-5 overflow-x-auto">
            <p className="eyebrow mb-3">Tabla completa</p>
            <ListaPro<any>
              id="index-sectores" items={d?.sectores || []} clave={(x) => `${x.sector}-${x.tipo}-${x.periodo}`} buscar={(x) => `${x.sector} ${x.tipo}`} nombrePlural="zonas" placeholderBuscar="Buscar zona…"
              filtros={[{ id: 'operacion', titulo: 'Operación', botones: true, valor: (x) => (x.tipo === 'arriendo' ? 'arriendo' : 'venta'), etiqueta: (v) => (v === 'arriendo' ? 'Arriendo' : 'Venta') }]}
              ordenInicial={{ columna: 'precio', desc: true }}
              columnas={[
                { id: 'zona', titulo: 'Zona', render: (x) => cap(x.sector), orden: (x) => x.sector },
                { id: 'op', titulo: 'Operación', render: (x) => <span className="text-text-muted">{x.tipo === 'arriendo' ? 'arriendo (mes)' : 'venta'}</span>, orden: (x) => x.tipo },
                { id: 'precio', titulo: 'USD/m²', alinear: 'der', render: (x) => <span className="tabular-nums font-medium">{x.tipo === 'arriendo' ? usdc(x.precio_m2) : usd(x.precio_m2)}</span>, orden: (x) => Number(x.precio_m2) || null },
                { id: 'muestras', titulo: 'Muestras', alinear: 'der', render: (x) => <span className="tabular-nums text-text-muted">{x.muestras || '—'}</span>, orden: (x) => x.muestras ?? null },
                { id: 'variacion', titulo: 'Variación', alinear: 'der', render: (x) => <Variacion v={x.variacion_pct} />, orden: (x) => x.variacion_pct ?? null },
                { id: 'periodo', titulo: 'Período', alinear: 'der', render: (x) => <span className="text-xs text-text-muted">{x.periodo}</span>, orden: (x) => String(x.periodo || '') },
              ]}
            />
            <p className="text-xs text-text-muted mt-3">
              <b className="text-text">Quito y el resto del país no se miden igual, y conviene saberlo.</b>{' '}
              En Quito el valor del suelo sale del <b className="text-text">Municipio</b>: dato oficial, del
              bienio vigente y gratis. Fuera de Quito <b className="text-text">no existe un equivalente abierto</b>,
              así que Guayaquil, Samborondón, Cuenca, Ambato, Manta y Galápagos se miden solo con
              búsqueda con fuentes citadas. Son precios de oferta publicados, útiles para comparar
              ciudades y para una conversación con un inversionista, pero <b className="text-text">no tienen el
              respaldo oficial que sí tiene Quito</b>. La columna Fuente de cada fila dice de dónde salió.
            </p>
            {sectoresArriendo.length < sectoresVenta.length && <p className="text-xs text-amber-700 mt-3">Hay arriendo en {sectoresArriendo.length} de {sectoresVenta.length} zonas. Pulsa «Arriendos» arriba para completar las que faltan: sin arriendo no hay rentabilidad.</p>}
          </div>
        </div>
      )}

      {tab === 'Rentabilidad' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-border p-4">
            <p className="text-sm text-text-muted">
              La cuenta que hace un inversionista: <b className="text-text">arriendo de un año dividido para el precio de compra</b>.
              <Ayuda termino="rentabilidad_bruta" /> Es bruta: no descuenta vacancia, alícuotas, impuesto predial ni administración.
              Para la cuenta fina, usa el método de renta del avalúo.
            </p>
          </div>
          {!rent.length && <div className="bg-white rounded-xl border border-border p-8 text-sm text-text-muted">Hace falta precio de venta y de arriendo de la misma zona. Pulsa «Precios» arriba.</div>}
          {!!rent.length && (
            <div className="bg-white rounded-xl border border-border p-5 overflow-x-auto">
              <ListaPro<any>
                id="index-rentabilidad" items={rent} clave={(r) => r.sector} buscar={(r) => r.sector} nombrePlural="zonas" placeholderBuscar="Buscar zona…"
                ordenInicial={{ columna: 'bruta', desc: true }}
                columnas={[
                  { id: 'zona', titulo: 'Zona', render: (r) => <span className="font-medium">{cap(r.sector)}</span>, orden: (r) => r.sector },
                  { id: 'compra', titulo: 'Compra USD/m²', alinear: 'der', render: (r) => <span className="tabular-nums">{usd(r.venta_m2)}</span>, orden: (r) => r.venta_m2 ?? null },
                  { id: 'arriendo', titulo: 'Arriendo USD/m² mes', alinear: 'der', render: (r) => <span className="tabular-nums">{usdc(r.arriendo_m2)}</span>, orden: (r) => r.arriendo_m2 ?? null },
                  { id: 'renta', titulo: 'Renta al año', alinear: 'der', render: (r) => <span className="tabular-nums text-text-muted">{usd(r.renta_anual_m2)}</span>, orden: (r) => r.renta_anual_m2 ?? null },
                  { id: 'bruta', titulo: 'Bruta', alinear: 'der', render: (r) => <span className="tabular-nums font-medium text-accent">{r.bruta_pct.toFixed(2)} %</span>, orden: (r) => r.bruta_pct },
                  { id: 'repago', titulo: <span className="inline-flex items-center gap-1">Repago <Ayuda termino="anios_repago" /></span>, alinear: 'der', render: (r) => <span className="tabular-nums">{r.anios_repago} años</span>, orden: (r) => Number(r.anios_repago) || null },
                ]}
              />
              <p className="text-[11px] text-text-muted mt-3">Calculado por 321 con los precios del Index. Como referencia de mercado, el índice de Plusvalía publicó 6,50 % bruto y 15,4 años para Quito en octubre de 2025.</p>
            </div>
          )}
        </div>
      )}

      {tab === 'Economía' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Dato label="Remesas a Ecuador" valor={remesas ? usd(remesas.valor / 1e6) + ' M' : '—'} detalle={remesas ? `año ${remesas.periodo}` : ''}
              fuente="Banco Mundial" tono={(variacion('remesas') || 0) > 0 ? 'text-emerald-700' : ''} />
            <Dato label="Costos de construcción" valor={ultimo('ipco_variacion_anual') ? `${ultimo('ipco_variacion_anual').valor} %` : '—'} detalle="IPCO anual" fuente="INEC" ayuda="ipco" />
            <Dato label="Inflación" valor={ultimo('inflacion') ? `${ultimo('inflacion').valor.toFixed(2)} %` : '—'} detalle="anual" fuente="Banco Mundial" />
            <Dato label="Inversión extranjera" valor={ultimo('ied') ? usd(ultimo('ied').valor / 1e6) + ' M' : '—'} fuente="Banco Mundial" />
          </div>
          <div className="grid lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-1">Remesas recibidas por Ecuador</p>
              <p className="text-xs text-text-muted mb-3">De aquí sale buena parte del pago inicial del comprador migrante.</p>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={serie('remesas').map((x: any) => ({ periodo: x.periodo, valor: x.valor / 1e6 }))}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="periodo" tick={{ fontSize: 10 }} /><YAxis tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(v: any) => usd(Number(v)) + ' M'} />
                  <Area dataKey="valor" stroke={COLOR} fill={COLOR} fillOpacity={0.15} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-1 inline-flex items-center gap-1">Tu demanda real <Ayuda termino="brecha_demanda" /></p>
              <p className="text-xs text-text-muted mb-3">Leads por mes y presupuesto mediano. El único dato de demanda que nadie más tiene.</p>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={d?.demanda || []}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="periodo" tick={{ fontSize: 10 }} /><YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Line dataKey="leads" stroke={COLOR} dot={false} strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
          {!!(d?.leadsPorZona || []).length && (
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-3">Dónde te están buscando</p>
              <table className="w-full text-sm">
                <thead><tr className="text-left text-text-muted border-b border-border"><th className="pb-2">Zona que pide el lead</th><th className="text-right">Leads</th><th className="text-right">Presupuesto mediano</th></tr></thead>
                <tbody>
                  {d.leadsPorZona.slice(0, 10).map((z: any) => (
                    <tr key={z.zona} className="border-b border-border last:border-0">
                      <td className="py-1.5">{cap(z.zona)}</td>
                      <td className="text-right tabular-nums">{z.leads}</td>
                      <td className="text-right tabular-nums">{z.presupuesto_mediano ? usd(z.presupuesto_mediano) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-[11px] text-text-muted mt-3">CRM 321 · campo «ubicación del proyecto» de tus leads</p>
            </div>
          )}
          <div className="bg-white rounded-xl border border-border p-5">
            <p className="eyebrow mb-3">Series completas del Banco Mundial</p>
            <div className="grid sm:grid-cols-3 gap-3 text-sm">
              {[['pib', 'Crecimiento del PIB', '%'], ['desempleo', 'Desempleo', '%'], ['poblacion_urbana', 'Población urbana', '%']].map(([clave, nombre, u]) => {
                const x = ultimo(clave)
                return (
                  <div key={clave} className="rounded-lg border border-border p-3">
                    <p className="text-xs text-text-muted">{nombre}</p>
                    <p className="text-lg font-semibold tabular-nums">{x ? `${miles(x.valor)} ${u}` : '—'}</p>
                    <p className="text-[11px] text-text-muted">{x ? `año ${x.periodo}` : ''} · {serie(clave).length} años de serie</p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
