'use client'

// Ebooks como negocio: dónde está publicado cada ebook y a qué precio, cuánto se ha vendido y ganado, qué pasaría si, y las reglas para vender contenido hecho con IA.
// Solo dirección. Todo número es una cuenta sobre lo cargado (regla C); la conversión y el tráfico son supuestos de la persona, no datos.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ExternalLink, Loader2, Plus, Trash2 } from 'lucide-react'
import { Kpi, Pills } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { acaFetch } from '@/lib/academy/cliente'
import { dinero } from '@/lib/academy/precios'
import { lecturasEbooksNegocio } from '@/lib/lecturas-academy'
import {
  PLATAFORMAS, netoPorUnidad, proyectar, resumenPorProducto, tendencia, totalesPorMes,
  type Plataforma, type Producto, type Publicacion, type SupuestosProyeccion, type Venta,
} from '@/lib/academy/ebooks-negocio'

interface Datos {
  sin_tablas?: boolean
  productos: Producto[]; publicaciones: Publicacion[]; ventas: Venta[]; supuestos: SupuestosProyeccion
  disponibles: { curso_id?: string; libro_id?: string; titulo: string; nivel: number | null; paginas: number | null; origen: 'curso' | 'estudio' }[]
}
type Pestana = 'resumen' | 'catalogo' | 'ventas' | 'proyeccion' | 'ia'
const NIVEL = ['', 'Básico', 'Estándar', 'Pro', 'Premium']
const mesActual = () => new Date().toISOString().slice(0, 7)
const campo = 'w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm'
const boton = 'inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50'

export default function NegocioEbooks() {
  const [d, setD] = useState<Datos | null>(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<Pestana>('resumen')
  const cargar = useCallback(() => acaFetch<Datos>('/api/academy/ebooks-negocio').then(setD).catch((e) => setError(e.message)), [])
  useEffect(() => { cargar() }, [cargar])
  const accion = async (cuerpo: Record<string, unknown>) => { try { await acaFetch('/api/academy/ebooks-negocio', { body: cuerpo }); await cargar(); setError('') } catch (e) { setError((e as Error).message) } }

  const calc = useMemo(() => {
    if (!d || d.sin_tablas) return null
    const filas = resumenPorProducto(d.productos, d.publicaciones, d.ventas)
    const meses = totalesPorMes(d.productos, d.publicaciones, d.ventas)
    const activas = d.publicaciones.filter((p) => p.activo && p.precio_usd > 0)
    const netos = activas.map((p) => netoPorUnidad(p, d.productos.find((x) => x.id === p.producto_id) || null).neto)
    const netoProm = netos.length ? netos.reduce((a, b) => a + b, 0) / netos.length : null
    const proy = proyectar(netoProm, d.supuestos)
    const tend = tendencia(meses)
    return { filas, meses, netoProm, proy, tend }
  }, [d])

  if (error && !d) return <p className="text-sm text-red-600">{error}</p>
  if (!d) return <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>
  if (d.sin_tablas) return (
    <div className="max-w-2xl">
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm">Falta aplicar la migración <b>048</b> en Supabase (el archivo <code>sql/048_ebooks_negocio.sql</code> se pega en el SQL Editor). Con ella se guarda cada ebook, dónde está publicado y lo que ha vendido.</div></div>
  )
  const c = calc!
  const ingresoNeto = c.filas.reduce((t, f) => t + f.neto, 0), costo = c.filas.reduce((t, f) => t + f.producto.costo_produccion_usd, 0)
  const unidades = c.filas.reduce((t, f) => t + f.unidades, 0)

  return (
    <div className="max-w-6xl grid gap-5">
      <p className="max-w-2xl text-sm text-text-muted">Dónde vendes cada ebook, a qué precio, cuánto te deja y cuánto has ganado. Con eso se ve si de verdad es un buen negocio.</p>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <Lecturas items={lecturasEbooksNegocio(c.filas, c.meses, c.proy, c.tend)} />
      <Pills<Pestana> value={tab} onChange={setTab} items={[{ id: 'resumen', label: 'Resumen' }, { id: 'catalogo', label: 'Catálogo y precios' }, { id: 'ventas', label: 'Ventas' }, { id: 'proyeccion', label: 'Proyección' }, { id: 'ia', label: 'Vender contenido con IA' }]} />

      {tab === 'resumen' && (
        <>
          <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
            <Kpi label="Ebooks en el catálogo" value={d.productos.length} hint={`${d.publicaciones.length} publicaciones`} />
            <Kpi label="Unidades vendidas" value={unidades} hint="Suma de todos los meses cargados" />
            <Kpi label={<span className="inline-flex items-center gap-1">Lo que te dejaron <Ayuda termino="ebook_regalia" /></span> as unknown as string} value={dinero(ingresoNeto)} hint="Después de la comisión de cada plataforma" />
            <Kpi label={<span className="inline-flex items-center gap-1">Ganancia <Ayuda termino="ebook_recuperado" /></span> as unknown as string} value={dinero(ingresoNeto - costo)} tone={ingresoNeto - costo >= 0 ? 'text-emerald-700' : 'text-red-600'} hint={`Menos ${dinero(costo)} de producción`} />
          </div>
          <div className="rounded-xl border border-border bg-white p-5 overflow-x-auto">
            <h3 className="text-sm font-semibold">Ventas netas por mes</h3>
            {c.meses.length ? (
              <div className="mt-3 flex items-end gap-2 h-36">
                {c.meses.map((m) => { const max = Math.max(...c.meses.map((x) => x.neto), 1); return (
                  <div key={m.periodo} className="flex flex-1 min-w-[34px] flex-col items-center gap-1 text-[10px] text-text-muted">
                    <span className="tabular-nums">{dinero(m.neto)}</span>
                    <div className="w-full rounded-t bg-accent/80" style={{ height: `${Math.max(4, (m.neto / max) * 90)}px` }} title={`${m.unidades} unidades`} />
                    <span>{m.periodo.slice(2)}</span>
                  </div>) })}
              </div>
            ) : <p className="mt-2 text-sm text-text-muted">Aún no hay ventas cargadas. Ve a la pestaña Ventas.</p>}
          </div>
          <div className="rounded-xl border border-border bg-white p-5 overflow-x-auto">
            <h3 className="text-sm font-semibold">Cada ebook</h3>
            <table className="mt-3 w-full text-xs">
              <thead><tr className="text-left text-text-muted"><th className="py-1.5 pr-3 font-medium">Ebook</th><th className="pr-3 text-right font-medium">Unidades</th><th className="pr-3 text-right font-medium">Te dejó</th><th className="pr-3 text-right font-medium">Costó producirlo</th><th className="pr-3 text-right font-medium">Ganancia</th><th className="font-medium">Estado</th></tr></thead>
              <tbody>{c.filas.map((f) => (
                <tr key={f.producto.id} className="border-t border-border">
                  <td className="py-2 pr-3">{f.producto.titulo}</td><td className="pr-3 text-right tabular-nums">{f.unidades}</td>
                  <td className="pr-3 text-right tabular-nums">{dinero(f.neto)}{f.netoEstimado ? <span className="text-text-muted" title="Estimado con la regla de la plataforma: carga el neto que te pagó para afinarlo"> *</span> : null}</td>
                  <td className="pr-3 text-right tabular-nums">{dinero(f.producto.costo_produccion_usd)}</td>
                  <td className={`pr-3 text-right tabular-nums ${f.utilidad >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>{dinero(f.utilidad)}</td>
                  <td>{f.unidades === 0 ? 'Sin ventas' : f.recuperado ? 'Costo recuperado' : `Faltan ${dinero(f.falta)}`}</td>
                </tr>))}
                {!c.filas.length && <tr><td colSpan={6} className="py-4 text-text-muted">Registra tu primer ebook en «Catálogo y precios».</td></tr>}
              </tbody>
            </table>
            <p className="mt-2 text-[11px] text-text-muted">* Estimado con la regla de la plataforma. Si cargas lo que la plataforma te pagó, el dato real reemplaza al estimado.</p>
          </div>
          {c.tend && (
            <div className="rounded-xl border border-border bg-white p-5">
              <h3 className="text-sm font-semibold inline-flex items-center gap-2">Hacia dónde va, si todo sigue igual <Ayuda termino="ebook_conversion" /></h3>
              <p className="mt-1 text-xs text-text-muted">Recta sobre tus {c.meses.length} meses con ventas. No es una predicción: una campaña o una temporada la cambian.</p>
              <div className="mt-3 grid grid-cols-3 lg:grid-cols-6 gap-2 text-center text-xs">{c.tend.proyeccion.map((p) => <div key={p.periodo} className="rounded-lg bg-surface px-2 py-2"><div className="text-text-muted">{p.periodo}</div><div className="font-semibold tabular-nums">{dinero(p.neto)}</div></div>)}</div>
            </div>
          )}
        </>
      )}

      {tab === 'catalogo' && <Catalogo d={d} accion={accion} />}
      {tab === 'ventas' && <Ventas d={d} accion={accion} />}
      {tab === 'proyeccion' && <Proyeccion d={d} netoProm={c.netoProm} accion={accion} />}
      {tab === 'ia' && <ReglasIA />}
    </div>
  )
}

function Catalogo({ d, accion }: { d: Datos; accion: (b: Record<string, unknown>) => Promise<void> }) {
  const [nuevo, setNuevo] = useState({ titulo: '', nivel: '', uso_ia: 'asistida', costo_produccion_usd: '', peso_mb: '', paginas: '' })
  const [pub, setPub] = useState<Record<string, { plataforma: Plataforma; precio_usd: string; regalia_pct: string; costo_impresion_usd: string; url: string }>>({})
  const unaPub = (id: string) => pub[id] || { plataforma: 'kdp_kindle' as Plataforma, precio_usd: '', regalia_pct: '', costo_impresion_usd: '', url: '' }
  return (
    <div className="grid gap-4">
      {d.disponibles.length > 0 && (
        <div className="rounded-xl border border-border bg-white p-5">
          <h3 className="text-sm font-semibold">Ebooks que ya tienes (de tus cursos y del Estudio)</h3>
          <p className="mt-1 text-xs text-text-muted">Tráelos al catálogo para ponerles precio y seguir sus ventas.</p>
          <div className="mt-3 flex flex-wrap gap-2">{d.disponibles.map((x) => (
            <button key={x.curso_id || x.libro_id} className={boton} onClick={() => accion({ accion: 'producto', titulo: x.titulo, curso_id: x.curso_id, libro_id: x.libro_id, nivel: x.nivel, paginas: x.paginas, uso_ia: x.nivel && x.nivel >= 2 ? 'asistida' : 'sin_ia' })}><Plus size={12} />{x.titulo}{x.nivel ? ` · ${NIVEL[x.nivel]}` : ''} · {x.origen === 'curso' ? 'de un curso' : 'del Estudio'}</button>))}</div>
        </div>
      )}
      <div className="rounded-xl border border-border bg-white p-5">
        <h3 className="text-sm font-semibold">Agregar un ebook</h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
          <input className={`${campo} sm:col-span-2`} placeholder="Título" value={nuevo.titulo} onChange={(e) => setNuevo({ ...nuevo, titulo: e.target.value })} />
          <select className={campo} value={nuevo.nivel} onChange={(e) => setNuevo({ ...nuevo, nivel: e.target.value })}><option value="">Nivel…</option>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{NIVEL[n]}</option>)}</select>
          <label className="grid gap-0.5 text-[11px] text-text-muted"><span className="inline-flex items-center gap-1">Cuánto escribió la IA <Ayuda termino="ebook_uso_ia" /></span>
            <select className={campo} value={nuevo.uso_ia} onChange={(e) => setNuevo({ ...nuevo, uso_ia: e.target.value })}><option value="sin_ia">Nada (sin IA)</option><option value="asistida">Asistida y editada</option><option value="generada">Casi todo generado</option></select></label>
          <input className={campo} placeholder="Costo de producir $" inputMode="decimal" value={nuevo.costo_produccion_usd} onChange={(e) => setNuevo({ ...nuevo, costo_produccion_usd: e.target.value })} />
          <input className={campo} placeholder="Peso del archivo (MB)" inputMode="decimal" value={nuevo.peso_mb} onChange={(e) => setNuevo({ ...nuevo, peso_mb: e.target.value })} />
        </div>
        <button className={`${boton} mt-3`} disabled={!nuevo.titulo.trim()} onClick={async () => { await accion({ accion: 'producto', ...nuevo }); setNuevo({ titulo: '', nivel: '', uso_ia: 'asistida', costo_produccion_usd: '', peso_mb: '', paginas: '' }) }}><Plus size={12} />Agregar</button>
      </div>
      {d.productos.map((p) => {
        const mias = d.publicaciones.filter((x) => x.producto_id === p.id), f = unaPub(p.id)
        return (
          <div key={p.id} className="rounded-xl border border-border bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div><h4 className="font-semibold text-sm">{p.titulo}</h4><p className="text-xs text-text-muted">{p.nivel ? `${NIVEL[p.nivel]} · ` : ''}{p.uso_ia === 'sin_ia' ? 'Sin IA' : p.uso_ia === 'asistida' ? 'IA asistida y editada' : 'Casi todo generado con IA'} · producir costó {dinero(p.costo_produccion_usd)}{p.peso_mb ? ` · ${p.peso_mb} MB` : ''}</p></div>
              <button title="Quitar ebook" className="text-text-muted hover:text-red-600" onClick={() => confirm('¿Quitar este ebook y sus ventas del catálogo?') && accion({ accion: 'producto_borrar', id: p.id })}><Trash2 size={14} /></button>
            </div>
            <table className="mt-3 w-full text-xs">
              <thead><tr className="text-left text-text-muted"><th className="py-1.5 pr-3 font-medium">Plataforma</th><th className="pr-3 text-right font-medium">Precio</th><th className="pr-3 text-right font-medium">Te queda por venta <Ayuda termino="ebook_regalia" /></th><th className="font-medium">Cómo se calculó</th><th /></tr></thead>
              <tbody>{mias.map((x) => { const u = netoPorUnidad(x, p); return (
                <tr key={x.id} className="border-t border-border align-top">
                  <td className="py-2 pr-3">{PLATAFORMAS[x.plataforma].nombre}{x.url ? <a href={x.url} target="_blank" rel="noreferrer" className="ml-1 inline-block align-middle text-accent"><ExternalLink size={11} /></a> : null}</td>
                  <td className="pr-3 text-right tabular-nums">{dinero(x.precio_usd)}</td><td className="pr-3 text-right tabular-nums font-semibold">{dinero(u.neto)}</td>
                  <td className="text-text-muted">{u.detalle}</td>
                  <td><button title="Quitar" className="text-text-muted hover:text-red-600" onClick={() => accion({ accion: 'publicacion_borrar', id: x.id })}><Trash2 size={12} /></button></td>
                </tr>) })}
                {!mias.length && <tr><td colSpan={5} className="py-3 text-text-muted">Todavía no está publicado en ninguna plataforma.</td></tr>}
              </tbody>
            </table>
            <div className="mt-3 grid gap-2 sm:grid-cols-5">
              <select className={campo} value={f.plataforma} onChange={(e) => setPub({ ...pub, [p.id]: { ...f, plataforma: e.target.value as Plataforma } })}>{(Object.keys(PLATAFORMAS) as Plataforma[]).map((k) => <option key={k} value={k}>{PLATAFORMAS[k].nombre}</option>)}</select>
              <input className={campo} placeholder="Precio $" inputMode="decimal" value={f.precio_usd} onChange={(e) => setPub({ ...pub, [p.id]: { ...f, precio_usd: e.target.value } })} />
              <input className={campo} placeholder="Tu regalía % (opcional)" inputMode="decimal" value={f.regalia_pct} onChange={(e) => setPub({ ...pub, [p.id]: { ...f, regalia_pct: e.target.value } })} />
              {f.plataforma === 'kdp_tapa_blanda' ? <input className={campo} placeholder="Costo de impresión $" inputMode="decimal" value={f.costo_impresion_usd} onChange={(e) => setPub({ ...pub, [p.id]: { ...f, costo_impresion_usd: e.target.value } })} /> : <input className={campo} placeholder="Enlace (opcional)" value={f.url} onChange={(e) => setPub({ ...pub, [p.id]: { ...f, url: e.target.value } })} />}
              <button className={boton} disabled={!f.precio_usd} onClick={async () => { await accion({ accion: 'publicacion', producto_id: p.id, ...f }); setPub({ ...pub, [p.id]: unaPub('') }) }}><Plus size={12} />Publicar</button>
            </div>
            <p className="mt-2 text-[11px] text-text-muted">{PLATAFORMAS[f.plataforma].regla}{PLATAFORMAS[f.plataforma].fuente ? <> <a href={PLATAFORMAS[f.plataforma].fuente} target="_blank" rel="noreferrer" className="text-accent underline">Confírmalo en la fuente</a>{PLATAFORMAS[f.plataforma].revisada ? ` (contrastado el ${PLATAFORMAS[f.plataforma].revisada})` : ''}.</> : null}</p>
          </div>
        )
      })}
    </div>
  )
}

function Ventas({ d, accion }: { d: Datos; accion: (b: Record<string, unknown>) => Promise<void> }) {
  const [f, setF] = useState({ publicacion_id: '', periodo: mesActual(), unidades: '', devoluciones: '', neto_usd: '' })
  const nombre = (id: string) => { const pb = d.publicaciones.find((x) => x.id === id); const pr = d.productos.find((x) => x.id === pb?.producto_id); return pb ? `${pr?.titulo ?? '?'} · ${PLATAFORMAS[pb.plataforma].nombre}` : '?' }
  return (
    <div className="grid gap-4">
      <div className="rounded-xl border border-border bg-white p-5">
        <h3 className="text-sm font-semibold">Cargar las ventas de un mes</h3>
        <p className="mt-1 text-xs text-text-muted">Sácalas del reporte mensual de la plataforma (Amazon y Hotmart tienen descarga). Si pones lo que la plataforma te pagó, ese monto real reemplaza al estimado. Cargar el mismo mes otra vez lo corrige.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-6">
          <select className={`${campo} sm:col-span-2`} value={f.publicacion_id} onChange={(e) => setF({ ...f, publicacion_id: e.target.value })}><option value="">Ebook y plataforma…</option>{d.publicaciones.map((x) => <option key={x.id} value={x.id}>{nombre(x.id)}</option>)}</select>
          <input type="month" className={campo} value={f.periodo} onChange={(e) => setF({ ...f, periodo: e.target.value })} />
          <input className={campo} placeholder="Unidades" inputMode="numeric" value={f.unidades} onChange={(e) => setF({ ...f, unidades: e.target.value })} />
          <input className={campo} placeholder="Devoluciones" inputMode="numeric" value={f.devoluciones} onChange={(e) => setF({ ...f, devoluciones: e.target.value })} />
          <input className={campo} placeholder="Te pagaron $ (opcional)" inputMode="decimal" value={f.neto_usd} onChange={(e) => setF({ ...f, neto_usd: e.target.value })} />
        </div>
        <button className={`${boton} mt-3`} disabled={!f.publicacion_id || !f.unidades} onClick={async () => { await accion({ accion: 'venta', ...f }); setF({ ...f, unidades: '', devoluciones: '', neto_usd: '' }) }}><Plus size={12} />Guardar mes</button>
      </div>
      <div className="rounded-xl border border-border bg-white p-5 overflow-x-auto">
        <table className="w-full text-xs">
          <thead><tr className="text-left text-text-muted"><th className="py-1.5 pr-3 font-medium">Mes</th><th className="pr-3 font-medium">Ebook</th><th className="pr-3 text-right font-medium">Unidades</th><th className="pr-3 text-right font-medium">Devoluciones</th><th className="pr-3 text-right font-medium">Te pagaron</th><th /></tr></thead>
          <tbody>{[...d.ventas].reverse().map((v) => (
            <tr key={v.id} className="border-t border-border"><td className="py-2 pr-3">{v.periodo.slice(0, 7)}</td><td className="pr-3">{nombre(v.publicacion_id)}</td><td className="pr-3 text-right tabular-nums">{v.unidades}</td><td className="pr-3 text-right tabular-nums">{v.devoluciones}</td><td className="pr-3 text-right tabular-nums">{v.neto_usd != null ? dinero(v.neto_usd) : <span className="text-text-muted">estimado</span>}</td>
              <td><button title="Quitar" className="text-text-muted hover:text-red-600" onClick={() => accion({ accion: 'venta_borrar', id: v.id })}><Trash2 size={12} /></button></td></tr>))}
            {!d.ventas.length && <tr><td colSpan={6} className="py-4 text-text-muted">Sin ventas cargadas todavía.</td></tr>}</tbody>
        </table>
      </div>
    </div>
  )
}

function Proyeccion({ d, netoProm, accion }: { d: Datos; netoProm: number | null; accion: (b: Record<string, unknown>) => Promise<void> }) {
  const [s, setS] = useState({ ...d.supuestos })
  const p = proyectar(netoProm, s)
  const num = (k: keyof SupuestosProyeccion, etiqueta: string, ayuda?: string) => (
    <label className="grid gap-0.5 text-[11px] text-text-muted"><span className="inline-flex items-center gap-1">{etiqueta} {ayuda ? <Ayuda termino={ayuda} /> : null}</span>
      <input className={campo} inputMode="decimal" value={s[k] || ''} onChange={(e) => setS({ ...s, [k]: Number(e.target.value.replace(',', '.')) || 0 })} /></label>
  )
  return (
    <div className="grid gap-4">
      <div className="rounded-xl border border-border bg-white p-5">
        <h3 className="text-sm font-semibold">Tus supuestos</h3>
        <p className="mt-1 text-xs text-text-muted">{netoProm != null ? <>Cada venta te deja en promedio <b>{dinero(netoProm)}</b> (promedio de tus publicaciones activas con precio).</> : 'Primero publica un ebook con precio en «Catálogo y precios»: sin eso no se sabe cuánto te deja una venta.'} Los números de abajo los pones tú: ninguna plataforma te dice cuántas visitas tuvo tu libro.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-5">
          {num('visitas_mes', 'Visitas al mes')}{num('conversion_pct', 'Conversión (%)', 'ebook_conversion')}{num('gasto_ads_mes', 'Gasto en anuncios al mes $')}{num('costo_clic_usd', 'Costo por clic $')}{num('meta_mensual_usd', 'Meta de ingreso al mes $')}
        </div>
        <button className={`${boton} mt-3`} onClick={() => accion({ accion: 'supuestos', supuestos: s })}>Guardar supuestos</button>
      </div>
      {p.escenarios.length > 0 && (
        <div className="rounded-xl border border-border bg-white p-5 overflow-x-auto">
          <h3 className="text-sm font-semibold">¿Y si la conversión fuera distinta?</h3>
          <table className="mt-3 w-full text-xs">
            <thead><tr className="text-left text-text-muted"><th className="py-1.5 pr-3 font-medium">Escenario</th><th className="pr-3 text-right font-medium">Conversión</th><th className="pr-3 text-right font-medium">Ventas al mes</th><th className="pr-3 text-right font-medium">Te deja</th><th className="pr-3 text-right font-medium">Anuncios</th><th className="pr-3 text-right font-medium">Queda al mes</th><th className="text-right font-medium">En un año</th></tr></thead>
            <tbody>{p.escenarios.map((e) => (
              <tr key={e.etiqueta} className="border-t border-border"><td className="py-2 pr-3">{e.etiqueta}</td><td className="pr-3 text-right tabular-nums">{e.conversion} %</td><td className="pr-3 text-right tabular-nums">{e.ventas}</td><td className="pr-3 text-right tabular-nums">{dinero(e.neto)}</td><td className="pr-3 text-right tabular-nums">{dinero(e.gastoAds)}</td>
                <td className={`pr-3 text-right tabular-nums font-semibold ${e.utilidad >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>{dinero(e.utilidad)}</td><td className="text-right tabular-nums">{dinero(e.utilidad * 12)}</td></tr>))}</tbody>
          </table>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <Kpi label="Ventas al mes para tu meta" value={p.ventasParaMeta ?? '—'} hint={p.ventasParaMeta ? `Para llegar a ${dinero(s.meta_mensual_usd)} al mes` : 'Pon una meta mensual'} />
        <Kpi label={<span className="inline-flex items-center gap-1">Máximo por venta en anuncios <Ayuda termino="ebook_costo_maximo" /></span> as unknown as string} value={p.costoMaximoPorVenta != null ? dinero(p.costoMaximoPorVenta) : '—'} hint="Más que eso y pierdes con cada compra" />
        <Kpi label={<span className="inline-flex items-center gap-1">Conversión mínima <Ayuda termino="ebook_conversion_minima" /></span> as unknown as string} value={p.conversionMinima != null ? `${p.conversionMinima} %` : '—'} hint={p.conversionMinima != null ? 'Con tu costo por clic, para no perder' : 'Pon el costo por clic'} />
      </div>
    </div>
  )
}

function ReglasIA() {
  const fila = (t: string, c: string, href?: string, hl = 'Fuente') => (
    <li className="rounded-lg border border-border bg-white p-3 text-sm"><b>{t}</b><p className="mt-1 text-text-muted">{c}</p>{href ? <a href={href} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs text-accent underline">{hl}<ExternalLink size={11} /></a> : null}</li>
  )
  return (
    <div className="grid gap-3 max-w-3xl">
      <div className="rounded-xl border border-border bg-white p-5">
        <h3 className="text-sm font-semibold">¿Se puede vender un ebook hecho con IA?</h3>
        <p className="mt-2 text-sm">Sí se puede vender, con tres condiciones: <b>declararlo donde la plataforma lo pida</b>, <b>no depender solo de la IA</b> (para que sea tuyo y de calidad) y <b>no copiar lo de otros</b>. Esto es información general, no asesoría legal.</p>
      </div>
      <ul className="grid gap-2">
        {fila('Amazon KDP pide declarar el contenido generado con IA', 'Según la política de KDP, si el texto, las imágenes o la traducción los produjo una herramienta de IA, hay que declararlo al publicar (o al republicar una edición). Importante: lo que la IA crea cuenta como generado por IA aunque lo edites mucho después. Lo que no hay que declarar es lo que tú escribiste y solo lo mejoraste, corregiste o pensaste con ayuda de IA con IA. Declararlo no te impide vender; ocultarlo sí puede costarte la cuenta.', 'https://kdp.amazon.com/es_ES/help/topic/G200672390', 'Políticas de contenido de KDP')}
        {fila('El texto 100 % generado por IA no tiene derecho de autor en EE. UU.', 'La Oficina de Derechos de Autor de EE. UU. concluyó (enero de 2025) que solo se protege lo que aporta una persona: escribir un prompt no basta; sí cuenta lo que editas, seleccionas, ordenas y reescribes. Consecuencia práctica: si publicas texto puro de IA, cualquiera podría copiarlo y tú no podrías reclamar. Cuanto más lo trabajes tú, más es tuyo.', 'https://www.copyright.gov/ai/', 'Oficina de Derechos de Autor (EE. UU.)')}
        {fila('En Ecuador consulta a un abogado de propiedad intelectual', 'No se encontró una regla ecuatoriana específica sobre autoría de contenido generado con IA, y la ley de propiedad intelectual (Código Ingenios) parte de un autor persona natural. Hasta tener criterio de un abogado, asume el mismo principio: el contenido que editas y firmas como autor es el defendible.')}
        {fila('Cómo hacerlo bien con lo que ya genera Academy', 'Los ebooks de Academy salen de la malla real de tu curso, con casos y datos que tú aportas: eso es contenido de autor con IA como asistente, no libros masivos de IA. Antes de publicar: revisa y edita el texto, agrega tu experiencia y casos reales, verifica cada dato, usa imágenes con licencia clara y marca en el catálogo cuánto escribió la IA.')}
        {fila('Lo que sí te puede sacar de una plataforma', 'Contenido repetido en muchos títulos, datos inventados, imágenes de terceros sin permiso, promesas falsas y portadas engañosas. Publicar muchos libros casi iguales dañó a cuentas enteras en Amazon.')}
      </ul>
    </div>
  )
}
