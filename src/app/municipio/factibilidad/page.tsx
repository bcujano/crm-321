'use client'

// Factibilidad de proyecto: ¿este lote aguanta un proyecto y con cuánto margen?
//
// Es el enfoque de **desarrollo inmobiliario** que Byron pidió el 20-sep y repitió el 26-sep.
// Vive en Municipio porque empieza donde empieza un proyecto: en un lote y en lo que la ordenanza
// deja construir ahí.
//
// Los números salen de tres fuentes que el CRM ya tiene y no se inventa ninguna:
//   · lo construible → Municipio de Quito (COS y pisos de la ordenanza)
//   · el precio de venta → Index 321, precio por m² de la zona
//   · el costo de construcción → lo pone el usuario, o la base CAMICON
// El cálculo es de `lib/factibilidad.ts`: fórmulas, sin IA.

import { useCallback, useEffect, useState } from 'react'
import { Loader2, Save, Search } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import { toast } from '@/lib/toast'
import { fetchNormativaPredio, fetchPrediosMarcados } from '@/lib/api'
import { nombreEstadoPredio } from '@/lib/municipio-marcados'
import Mapa from '@/components/Mapa'
import Ayuda from '@/components/Ayuda'

const usd = (n: number) => '$' + Math.round(Number(n) || 0).toLocaleString('es-EC')
const cap = (s: string) => String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1)

export default function FactibilidadPage() {
  const [ident, setIdent] = useState('')
  const [f, setF] = useState<any>({
    area_terreno_m2: '', area_computable_m2: '', factor_area_bruta: 1.25, eficiencia_vendible_pct: 75,
    // F2 (2026-09-28): el costo sale de CAMICON al cargar; el tamaño de unidad y el ritmo de venta los pone
    // quien conoce el proyecto. Antes venían $650/m², 70 m² y 2 al mes escritos a mano, sin fuente.
    precio_venta_m2: '', costo_construccion_m2: '', costo_terreno: '',
    indirectos_pct: 18, comercializacion_pct: 4, meses_obra: 18,
    absorcion_unidades_mes: '', area_unidad_m2: '', meses_preventa: 6, tasa_descuento_anual_pct: 12,
    // Supuestos a la vista (cámbialos por los de tu proyecto)
    contingencia_pct: 5, gastos_terreno_pct: 0, cobro_entrada_pct: 30, cobro_cuotas_pct: 0, sobrecosto_pesimista_pct: 10, margen_objetivo_pct: 20, impuestos_utilidad_pct: 0,
  })
  const [r, setR] = useState<any>(null)
  const [ctx, setCtx] = useState<any>({ precios_zona: {}, estudios: [] })
  const [predio, setPredio] = useState<any>(null)
  const [ocupado, setOcupado] = useState('')
  const [marcados, setMarcados] = useState<any[]>([])
  useEffect(() => { fetchPrediosMarcados().then((d) => setMarcados((d.marcados || []).filter((m: any) => m.estado !== 'descartado'))).catch(() => undefined) }, [])

  const cargar = useCallback(async () => {
    try {
      const res = await fetch('/api/factibilidad')
      if (res.ok) {
        const d = await res.json()
        setCtx(d)
        if (d.costo_construccion?.costo_m2) setF((p: any) => (p.costo_construccion_m2 === '' ? { ...p, costo_construccion_m2: d.costo_construccion.costo_m2 } : p))
      }
    } catch { /* la pantalla funciona igual escribiendo los números a mano */ }
  }, [])
  useEffect(() => { cargar() }, [cargar])
  // Viene de «Lotes y oportunidades»: deja la clave del predio lista para traerlo con un clic.
  useEffect(() => { const c = new URLSearchParams(window.location.search).get('clave'); if (c) setIdent(c.replace(/\D/g, '')) }, [])

  async function traerPredio() {
    const id = ident.replace(/\D/g, '')
    if (!id) return toast.error('Pon el número de predio o la clave catastral')
    setOcupado('predio')
    try {
      const d: any = await fetchNormativaPredio({ direccion: id })
      setPredio(d)
      const cat = d.normativa?.catastro
      const area = cat?.area_terreno_lote_m2 || cat?.area_terreno_grafica_m2 || 0
      setF((p: any) => ({
        ...p,
        area_terreno_m2: area || p.area_terreno_m2,
        area_computable_m2: d.capacidad?.area_computable_m2 || p.area_computable_m2,
        // El avalúo municipal del terreno es lo mínimo que va a costar el lote. No es el precio de
        // mercado, pero es un piso con respaldo oficial y mejor que dejarlo en cero.
        costo_terreno: cat?.avaluo_municipal?.terreno || p.costo_terreno,
      }))
      toast.success('Lote cargado desde el Municipio. Revisa el costo del terreno: el avalúo municipal es un piso, no el precio de venta.')
    } catch (e: any) { toast.error(e.message) } finally { setOcupado('') }
  }

  async function calcular(guardar = false) {
    setOcupado(guardar ? 'guardar' : 'calcular')
    try {
      const res = await fetch('/api/factibilidad', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, guardar, etiqueta: predio?.ubicado || ident }),
      })
      const j = await res.json()
      if (!res.ok) throw new Error(j.errores?.length ? j.errores.join(' · ') : j.faltan ? `Falta ${j.faltan.join(' · ')}` : (j.error || 'No se pudo calcular'))
      setR(j)
      if (guardar) { toast.success('Estudio guardado'); cargar() }
    } catch (e: any) { toast.error(e.message) } finally { setOcupado('') }
  }

  const num = (k: string, label: string, pista?: string, paso = 'any') => (
    <label className="block">
      <span className="text-xs text-text-muted">{label}</span>
      <input type="number" step={paso} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })}
        className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none" />
      {pista && <span className="block text-[10px] text-text-muted mt-0.5 leading-snug">{pista}</span>}
    </label>
  )

  return (
    <div>
      <PageHeader eyebrow="Municipio" title="Factibilidad de proyecto"
        subtitle="¿Este lote aguanta un proyecto y con cuánto margen? Tres escenarios, flujo de caja, VAN y TIR." />

      <div className="bg-white rounded-xl border border-border p-4 mb-5">
        <p className="text-xs text-text-muted">
          <b className="text-text">De dónde salen los números.</b> Lo que se puede construir lo pone la
          ordenanza del <b className="text-text">Municipio</b>; el precio de venta por m², el{' '}
          <b className="text-text">Index 321</b> de esa zona; el costo de construcción lo pones tú o sale de la
          base CAMICON. <b className="text-text">Ninguna cifra la escribe una IA: esto son fórmulas.</b>{' '}
          Y siempre son tres escenarios, porque un solo número en factibilidad es una promesa, no un análisis.
        </p>
      </div>

      <div className="grid xl:grid-cols-[1fr_1.1fr] gap-6">
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-border p-5">
            <p className="eyebrow mb-3">1 · El lote</p>
            <div className="flex flex-wrap gap-2 items-end mb-3">
              <label className="block flex-1 min-w-[180px]">
                <span className="text-xs text-text-muted">N.º de predio o clave catastral</span>
                <input value={ident} onChange={(e) => setIdent(e.target.value)} placeholder="1190417001"
                  className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm focus:border-accent focus:outline-none" />
              </label>
              <button id="traer-predio" onClick={traerPredio} disabled={!!ocupado}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs hover:border-accent disabled:opacity-50">
                {ocupado === 'predio' ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />} Traer del Municipio
              </button>
            </div>
            {!!marcados.length && (
              <label className="block mb-3">
                <span className="text-xs text-text-muted">O elige uno de tus predios marcados</span>
                <select value="" onChange={(e) => { if (e.target.value) { setIdent(e.target.value); setTimeout(() => document.getElementById('traer-predio')?.click(), 0) } }}
                  className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm">
                  <option value="">Predios marcados ({marcados.length})…</option>
                  {marcados.map((m: any) => <option key={m.id} value={m.clave_catastral}>{m.clave_catastral} · {m.datos?.parroquia || '—'}{m.datos?.area_terreno_m2 ? ` · ${Math.round(m.datos.area_terreno_m2).toLocaleString('es-EC')} m²` : ''} · {nombreEstadoPredio(m.estado)}</option>)}
                </select>
              </label>
            )}
            {predio?.normativa && (
              <p className="text-[11px] text-text-muted mb-3">
                {predio.ubicado} · COS total {predio.normativa.zonificacion.cos_total_pct ?? predio.normativa.zonificacion.cos_total_crudo ?? '—'} %
                {' '}· {predio.normativa.zonificacion.pisos_maximos ?? '—'} pisos
              </p>
            )}
            <div className="grid sm:grid-cols-2 gap-3">
              {num('area_terreno_m2', 'Terreno m²')}
              {num('area_computable_m2', 'Área computable m²', 'Lo que deja construir la ordenanza: terreno × COS total')}
              {num('factor_area_bruta', 'Factor de área bruta', 'Lo no computable (circulación, bodegas, parqueaderos) suele sumar 25 %', '0.01')}
              {num('eficiencia_vendible_pct', 'Eficiencia vendible %', 'Del área bruta, cuánto se vende de verdad. 70–80 % es lo normal')}
            </div>
            {predio?.punto && (
              <div className="mt-3">
                <Mapa lat={predio.punto.lat} lon={predio.punto.lon} poligono={predio.poligono} alto={200}
                  ayuda="Comprueba que el contorno sea el lote del proyecto antes de calcular." />
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-border p-5">
            <p className="eyebrow mb-1">2 · Precios y costos</p>
            {!!Object.keys(ctx.precios_zona || {}).length && (
              <p className="text-[11px] text-text-muted mb-3">
                Precio de venta por m² del Index, para pegar:{' '}
                {Object.entries(ctx.precios_zona).slice(0, 8).map(([z, v]: any) => (
                  <button key={z} onClick={() => setF({ ...f, precio_venta_m2: v })}
                    className="underline hover:text-accent mr-2">{cap(z)} {usd(v)}</button>
                ))}
              </p>
            )}
            <p className="text-[11px] text-text-muted mb-3">
              Indirectos, comercialización y tasa de descuento vienen con valores de partida <b className="text-text">sin fuente</b>:
              son supuestos tuyos, cámbialos por los de tu proyecto. <Ayuda termino="costo_directo_camicon" />
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              {num('precio_venta_m2', 'Precio de venta $/m²', 'Del Index de la zona, o el de tu estudio')}
              {num('costo_construccion_m2', 'Costo de construcción $/m²', ctx.costo_construccion
                ? `CAMICON ${usd(ctx.costo_construccion.costo_m2)}/m² directo: ${ctx.costo_construccion.modelo}, ${ctx.costo_construccion.rubros} rubros a precios ${ctx.costo_construccion.periodo_precios || 'vigentes'}. Sin utilidad, administración, imprevistos ni terreno`
                : 'Sin dato de CAMICON todavía: escríbelo tú. Directo, sobre área bruta')}
              {num('costo_terreno', 'Costo del terreno $', 'Si ya es tuyo, pon su valor de mercado: es capital inmovilizado igual')}
              {num('indirectos_pct', 'Indirectos %', 'Diseño, permisos, gerencia y financieros, sobre el costo directo')}
              {num('comercializacion_pct', 'Comercialización %', 'Comisión y marketing, sobre el ingreso')}
              {num('tasa_descuento_anual_pct', 'Tasa de descuento % anual', 'Tu costo de oportunidad. Es la que define el VAN')}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-border p-5">
            <p className="eyebrow mb-1">Supuestos y cobros</p>
            <p className="text-[11px] text-text-muted mb-3">Valores de partida <b className="text-text">sin fuente</b>: son supuestos, cámbialos por los de tu proyecto. Todo se calcula antes de impuestos mientras ese campo esté en 0.</p>
            <div className="grid sm:grid-cols-2 gap-3">
              {num('contingencia_pct', 'Imprevistos de obra %', 'Sobre el costo directo. 5–10 % es lo habitual')}
              {num('gastos_terreno_pct', 'Gastos de compra del terreno %', 'Alcabala, notaría, registro, plusvalía')}
              {num('cobro_entrada_pct', 'Se cobra al vender %', 'Reserva y entrada de cada unidad')}
              {num('cobro_cuotas_pct', 'Se cobra en cuotas durante la obra %', 'El resto se cobra a la entrega')}
              {num('sobrecosto_pesimista_pct', 'Sobrecosto en el pesimista %')}
              {num('margen_objetivo_pct', 'Margen que exiges %', 'Sobre ventas: define el terreno residual y el precio objetivo')}
              {num('impuestos_utilidad_pct', 'Impuestos sobre la utilidad %', '0 = resultados antes de impuestos')}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-border p-5">
            <p className="eyebrow mb-1">3 · Producto y ritmo</p>
            <p className="text-xs text-text-muted mb-3">
              La <b className="text-text">velocidad de venta</b> es la variable que más proyectos mata: no el costo.
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              {num('area_unidad_m2', 'm² por unidad', 'Tamaño medio vendible de cada departamento o casa')}
              {num('absorcion_unidades_mes', 'Unidades vendidas por mes', 'Ritmo real de la zona, no el que te gustaría')}
              {num('meses_obra', 'Meses de obra')}
              {num('meses_preventa', 'Meses de preventa', 'Cuántos meses antes de terminar empiezas a vender')}
            </div>
            <div className="flex flex-wrap gap-2 mt-4">
              <button onClick={() => calcular(false)} disabled={!!ocupado}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent text-white px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50">
                {ocupado === 'calcular' ? <Loader2 size={14} className="animate-spin" /> : null} Calcular factibilidad
              </button>
              {r && (
                <button onClick={() => calcular(true)} disabled={!!ocupado}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm hover:border-accent disabled:opacity-50">
                  {ocupado === 'guardar' ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Guardar estudio
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {!r && (
            <div className="bg-white rounded-xl border border-border p-8 text-sm text-text-muted">
              Trae un lote del Municipio o escribe los números a mano y pulsa <b className="text-text">Calcular
              factibilidad</b>. Vas a ver los tres escenarios, el flujo de caja mes a mes, el VAN, la TIR y —lo
              más importante— <b className="text-text">cuánta plata tienes que poner antes de que el proyecto se
              pague solo</b>.
            </div>
          )}

          {r?.escenarios?.length > 0 && (
            <>
              <div className="bg-white rounded-xl border border-border p-5">
                <p className="eyebrow mb-3">Los tres escenarios</p>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs min-w-[520px]">
                    <thead><tr className="text-left text-text-muted border-b border-border">
                      <th className="pb-2">Escenario</th><th className="pb-2 text-right">Unidades</th>
                      <th className="pb-2 text-right">Ingreso</th><th className="pb-2 text-right">Utilidad</th>
                      <th className="pb-2 text-right">Margen</th><th className="pb-2 text-right">TIR</th>
                      <th className="pb-2 text-right">Meses</th>
                    </tr></thead>
                    <tbody>
                      {r.escenarios.map((x: any) => (
                        <tr key={x.nombre} className={`border-b border-border last:border-0 ${x.nombre === 'Base' ? 'bg-accent/5' : ''}`}>
                          <td className="py-2 font-medium">{x.nombre}</td>
                          <td className="py-2 text-right tabular-nums">{x.unidades}</td>
                          <td className="py-2 text-right tabular-nums">{usd(x.ingreso_total)}</td>
                          <td className={`py-2 text-right tabular-nums font-medium ${x.utilidad < 0 ? 'text-red-600' : ''}`}>{usd(x.utilidad)}</td>
                          <td className="py-2 text-right tabular-nums">{x.margen_pct} %</td>
                          <td className="py-2 text-right tabular-nums">{x.tir_anual_pct === null ? '—' : `${x.tir_anual_pct} %`}</td>
                          <td className="py-2 text-right tabular-nums">{x.meses_total}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-[11px] text-text-muted mt-2">
                  El pesimista vende 10 % más barato y a un ritmo 40 % más lento; el optimista, 8 % más caro y
                  40 % más rápido. Se mueven esas dos variables porque son las que deciden: el costo casi nunca
                  es la sorpresa, el ritmo de venta siempre lo es.
                </p>
              </div>

              <div className="bg-white rounded-xl border border-border p-5">
                <p className="eyebrow mb-3">Qué significa esto</p>
                <ul className="space-y-2">
                  {r.lecturas.map((l: string, i: number) => (
                    <li key={i} className="text-sm text-text-muted border-l-2 border-accent/40 pl-3">{l}</li>
                  ))}
                </ul>
              </div>

              {!!r.advertencias?.length && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-xs font-semibold text-amber-900 mb-1">Revisa esto antes de decidir</p>
                  <ul className="list-disc pl-4 text-xs text-amber-900 space-y-1">{r.advertencias.map((a: string, i: number) => <li key={i}>{a}</li>)}</ul>
                </div>
              )}

              {r.extra && (
                <div className="bg-white rounded-xl border border-border p-5">
                  <p className="eyebrow mb-3">Cuánto puedes pagar y a cuánto vender</p>
                  <div className="grid sm:grid-cols-3 gap-3 text-sm">
                    <div className="rounded-lg border border-border p-3"><p className="text-[11px] text-text-muted">Terreno residual (margen {r.extra.margen_objetivo_pct} %)</p><p className="text-lg font-semibold tabular-nums">{r.extra.terreno_residual > 0 ? usd(r.extra.terreno_residual) : 'No cierra'}</p>{r.extra.terreno_residual_por_m2 && r.extra.terreno_residual > 0 && <p className="text-[11px] text-text-muted">{usd(r.extra.terreno_residual_por_m2)}/m²</p>}</div>
                    <div className="rounded-lg border border-border p-3"><p className="text-[11px] text-text-muted">Precio para tu margen</p><p className="text-lg font-semibold tabular-nums">{r.extra.precio_objetivo_m2 ? usd(r.extra.precio_objetivo_m2) + '/m²' : '—'}</p></div>
                    <div className="rounded-lg border border-border p-3"><p className="text-[11px] text-text-muted">Precio de equilibrio (utilidad 0)</p><p className="text-lg font-semibold tabular-nums">{usd(r.extra.precio_equilibrio_m2)}/m²</p></div>
                  </div>
                  <p className="eyebrow mt-4 mb-2">Sensibilidad del margen base</p>
                  <div className="overflow-x-auto"><table className="w-full text-xs min-w-[420px]">
                    <thead><tr className="text-text-muted"><th className="pb-1 text-left">Precio ↓ · Costo →</th>{r.extra.sensibilidad.costo_pct.map((c: number) => <th key={c} className="pb-1 text-right">{c > 0 ? '+' : ''}{c} %</th>)}</tr></thead>
                    <tbody>{r.extra.sensibilidad.precio_pct.map((p: number, i: number) => (
                      <tr key={p} className="border-t border-border"><td className="py-1.5 text-text-muted">{p > 0 ? '+' : ''}{p} %</td>{r.extra.sensibilidad.margen[i].map((m: number, j: number) => <td key={j} className={`py-1.5 text-right tabular-nums ${m < 0 ? 'text-red-600' : m < r.extra.margen_objetivo_pct ? 'text-amber-700' : 'text-emerald-700'} ${p === 0 && r.extra.sensibilidad.costo_pct[j] === 0 ? 'font-semibold' : ''}`}>{m} %</td>)}</tr>
                    ))}</tbody>
                  </table></div>
                  <p className="mt-1 text-[11px] text-text-muted">Verde: cumple tu margen · ámbar: positivo pero por debajo · rojo: pérdida.</p>
                </div>
              )}

              {r.verificacion && (
                <p className={`text-[11px] ${r.verificacion.ok ? 'text-emerald-700' : 'text-red-600'}`}>
                  {r.verificacion.ok ? `✔ El cálculo pasó sus ${r.verificacion.pruebas.length} verificaciones internas (la utilidad cuadra con el flujo, el VAN y la TIR).` : '✘ El cálculo NO pasó su verificación interna: no lo uses.'}
                </p>
              )}

              <div className="bg-white rounded-xl border border-border p-5">
                <p className="eyebrow mb-1">Plata que tienes que poner · escenario base</p>
                <p className="text-3xl font-semibold tabular-nums text-accent mt-1">
                  {usd(r.escenarios[1].exposicion_maxima)}
                </p>
                <p className="text-xs text-text-muted mt-1">
                  Es la exposición máxima de caja: lo más negativo que llega a estar el acumulado antes de que las
                  ventas lo levanten. <b className="text-text">Esta cifra, y no la utilidad, es la que decide si
                  puedes tomar el proyecto.</b>
                </p>
              </div>
            </>
          )}

          {!!(ctx.estudios || []).length && (
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-3">Estudios guardados</p>
              <div className="space-y-1.5">
                {ctx.estudios.slice(0, 8).map((x: any) => (
                  <div key={x.id} className="flex items-center justify-between gap-3 text-xs border-b border-border last:border-0 py-1.5">
                    <span className="truncate">{x.datos?.etiqueta || 'Sin etiqueta'}</span>
                    <span className="text-text-muted shrink-0">
                      {new Date(x.created_at).toLocaleDateString('es-EC', { day: 'numeric', month: 'short' })} ·{' '}
                      <b className={Number(x.valor_sugerido) < 0 ? 'text-red-600' : 'text-text'}>{usd(x.valor_sugerido)}</b>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
