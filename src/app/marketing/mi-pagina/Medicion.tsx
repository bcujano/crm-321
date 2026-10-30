'use client'
// Panel → Mi página → Medición (doc 35 §14). Quién visita, de dónde, cuándo, qué vio, qué tocó y cuánto dejó.
// Todo es cuenta sobre las visitas guardadas (SQL 072) y las compras (regla C). Antes de registrarse, una persona es «Anónimo»
// con su ciudad, red y dispositivo; cuando se registra, todas sus visitas quedan con su nombre.
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronDown, ChevronRight, RefreshCw } from 'lucide-react'
import { getAuthHeaders } from '@/lib/auth-context'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { lecturasMedicion, resumirMedicion, type CompraMedida, type SesionFila } from '@/lib/pagina/resumen-medicion'

const tarjeta = 'rounded-xl border border-border bg-white p-4'
const usd = (n: number) => '$' + n.toLocaleString('es-EC', { maximumFractionDigits: 2 })
const fecha = (iso: string) => new Date(iso).toLocaleString('es-EC', { timeZone: 'America/Guayaquil', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const tiempo = (s: number) => (s < 60 ? `${s} s` : s < 3600 ? `${Math.floor(s / 60)} min ${s % 60 ? `${s % 60} s` : ''}` : `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`)
const SECCION: Record<string, string> = {
  viaje: 'Portada', manifiesto: 'Manifiesto', hago: 'Lo que hago', obra: 'Del lote al edificio', obras: 'Salón de obras', lote: 'Consulta tu lote',
  giro: 'Trayectoria', sistema: 'Niveles del CRM', modulos: 'Módulos', servicios: 'Servicios', mas: 'Más para tu negocio', academy: 'iAcademy',
  redes: 'Redes', consultoria: 'Cierre', proyecto: 'Proyecto inmobiliario', yo: 'Final',
}
const EVENTO: Record<string, string> = {
  seccion: 'Vio', clic: 'Tocó', clic_whatsapp: 'Fue a WhatsApp', clic_registro: 'Abrió el registro', registro: 'Se registró', clic_link: 'Link tree', clic_academy: 'Abrió un curso',
  clic_regalo: 'Bajó un regalo', lo_quiero: '«Lo quiero»', pedido: 'Pidió', compra: 'Compró', idioma: 'Idioma', menu: 'Menú', producto: 'Producto', salida: 'Se fue',
}
const CONV: Record<string, string> = { registro: 'Registro', whatsapp: 'WhatsApp', pedido: 'Pedido', compra: 'Compra' }
const PERIODOS = [[1, 'Hoy'], [7, '7 días'], [30, '30 días'], [90, '90 días']] as const

function Barras({ titulo, filas, total, termino }: { titulo: string; filas: (readonly [string, number])[]; total: number; termino?: string }) {
  const max = Math.max(1, ...filas.map((f) => f[1]))
  return (
    <div className={tarjeta}>
      <p className="mb-2 text-sm font-medium">{titulo} {termino && <Ayuda termino={termino} />}</p>
      {filas.length ? filas.slice(0, 8).map(([k, v]) => (
        <div key={k} className="mb-1.5 text-xs">
          <div className="flex justify-between gap-2"><span className="truncate capitalize">{k}</span><span className="tabular-nums text-text-muted">{v} · {total ? Math.round((v / total) * 100) : 0} %</span></div>
          <div className="mt-0.5 h-1.5 rounded-full bg-surface-alt"><div className="h-full rounded-full bg-primary" style={{ width: `${(v / max) * 100}%` }} /></div>
        </div>
      )) : <p className="text-xs text-text-muted">Sin datos todavía.</p>}
    </div>
  )
}

export default function Medicion({ respaldo, pixel }: { respaldo: React.ReactNode; pixel: boolean }) {
  const [dias, setDias] = useState(30)
  const [pagina, setPagina] = useState<'' | 'cargotectura'>('')
  const [datos, setDatos] = useState<{ sesiones: SesionFila[]; compras: CompraMedida[]; falta_sql?: boolean; capi?: boolean } | null>(null)
  const [cargando, setCargando] = useState(false)
  const [abierta, setAbierta] = useState<string | null>(null)
  const cargar = useCallback(async () => {
    setCargando(true)
    try {
      const r = await fetch(`/api/pagina/medicion?dias=${dias}${pagina ? `&slug=${pagina}` : ''}`, { headers: await getAuthHeaders() })
      setDatos(await r.json())
    } finally { setCargando(false) }
  }, [dias, pagina])
  useEffect(() => { void cargar() }, [cargar])
  const r = useMemo(() => (datos ? resumirMedicion(datos.sesiones, datos.compras) : null), [datos])
  const lecturas = useMemo(() => (r ? lecturasMedicion(r) : []), [r])

  if (datos?.falta_sql) return (
    <div className="space-y-3">
      <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm">Para ver quién visita, de dónde y qué toca, falta pegar el SQL <b>072_pagina_medicion.sql</b> en Supabase. Mientras tanto, estos son los contadores por red:</p>
      {respaldo}
    </div>
  )
  if (!r) return <p className="text-sm text-text-muted">Cargando…</p>
  const sesionesDe = (clave: string) => (datos?.sesiones || []).filter((s) => (s.visitante_id || `anon:${s.anonimo}`) === clave)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1">{([['', 'Mi página'], ['cargotectura', 'Cargotectura']] as const).map(([v, t]) => <button key={v} onClick={() => setPagina(v)} className={`rounded-lg border px-3 py-1.5 text-xs ${pagina === v ? 'border-primary bg-primary text-white' : 'border-border bg-white'}`}>{t}</button>)}</div>
        <div className="flex gap-1">{PERIODOS.map(([n, t]) => <button key={n} onClick={() => setDias(n)} className={`rounded-lg border px-3 py-1.5 text-xs ${dias === n ? 'border-primary bg-primary text-white' : 'border-border bg-white'}`}>{t}</button>)}</div>
        <button onClick={() => void cargar()} disabled={cargando} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1.5 text-xs"><RefreshCw size={13} className={cargando ? 'animate-spin' : ''} /> Actualizar</button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {([
          ['Visitas', r.visitas, 'pagina_visitas'], ['Personas', r.personas, 'pagina_personas'], ['Con nombre', r.registrados, 'pagina_con_nombre'], ['Volvieron', r.vuelven, 'pagina_volvieron'],
          ['Dinero', usd(r.ingresos), 'pagina_dinero'], ['Se van sin ver nada', `${r.rebotePct} %`, 'pagina_rebote'], ['Tiempo típico', tiempo(r.segundosMediana), 'pagina_tiempo'], ['Cuánto bajan', `${r.profundidadMediana} %`, 'pagina_profundidad'],
        ] as const).map(([t, v, k]) => (
          <div key={t} className={tarjeta}><p className="text-xs text-text-muted">{t} <Ayuda termino={k} /></p><p className="mt-1 text-xl font-semibold tabular-nums">{v}</p></div>
        ))}
      </div>

      <Lecturas items={lecturas} />

      <div className={tarjeta}>
        <p className="mb-3 text-sm font-medium">Del vistazo al pago <Ayuda termino="pagina_embudo" /></p>
        {r.embudo.map((p, i) => (
          <div key={p.paso} className="mb-2 grid grid-cols-[180px_1fr_auto] items-center gap-3 text-xs">
            <span>{p.paso}</span>
            <div className="h-5 rounded bg-surface-alt"><div className="h-full rounded bg-primary/80" style={{ width: `${r.visitas ? Math.max(2, (p.n / r.visitas) * 100) : 0}%` }} /></div>
            <span className="tabular-nums">{p.n}{i > 0 && r.embudo[i - 1].n ? <span className="text-text-muted"> · {Math.round((p.n / r.embudo[i - 1].n) * 100)} % del paso anterior</span> : ''}</span>
          </div>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        <Barras titulo="De qué red llegan" filas={r.redes} total={r.visitas} termino="pagina_red" />
        <Barras titulo="Desde dónde" filas={r.ciudades} total={r.visitas} termino="pagina_ciudad" />
        <Barras titulo="Con qué equipo" filas={r.dispositivos} total={r.visitas} />
        <Barras titulo="Landings más vistas" filas={r.paginas} total={r.visitas} />
        <Barras titulo="Hasta dónde llegan en la portada" filas={r.alcance.map(([k, v]) => [SECCION[k] || k, v] as const)} total={100} termino="pagina_alcance" />
        <Barras titulo="Campañas (utm_campaign)" filas={r.campanas} total={r.visitas} />
      </div>

      <div className={tarjeta}>
        <p className="mb-2 text-sm font-medium">A qué hora entran (hora de Ecuador)</p>
        <div className="flex h-24 items-end gap-0.5">
          {r.horas.map((n, h) => <div key={h} title={`${h}:00 · ${n} visitas`} className="flex-1 rounded-t bg-primary/70" style={{ height: `${(n / Math.max(1, ...r.horas)) * 100}%`, minHeight: n ? 3 : 0 }} />)}
        </div>
        <div className="mt-1 flex justify-between text-[10px] text-text-muted"><span>0 h</span><span>6 h</span><span>12 h</span><span>18 h</span><span>23 h</span></div>
      </div>

      <div className={tarjeta}>
        <p className="mb-2 text-sm font-medium">Quién te visitó <Ayuda termino="pagina_quien" /></p>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="text-left text-text-muted"><tr><th className="py-1.5 pr-3">Persona</th><th className="pr-3">Última visita</th><th className="pr-3">Visitas</th><th className="pr-3">Tiempo</th><th className="pr-3">Desde</th><th className="pr-3">Red</th><th className="pr-3">Vio</th><th className="pr-3">Resultado</th></tr></thead>
            <tbody>
              {r.lista.slice(0, 300).map((p) => (
                <Fragment key={p.clave}>
                  <tr className="cursor-pointer border-t border-border hover:bg-surface-alt" onClick={() => setAbierta(abierta === p.clave ? null : p.clave)}>
                    <td className="py-1.5 pr-3">{abierta === p.clave ? <ChevronDown size={12} className="inline" /> : <ChevronRight size={12} className="inline" />} {p.nombre ? <b>{p.nombre}</b> : <span className="text-text-muted">Anónimo · {p.clave.slice(5, 11)}</span>}{p.telefono && <span className="block pl-4 text-text-muted">{p.telefono}{p.califica ? ' · califica' : ''}</span>}</td>
                    <td className="pr-3">{fecha(p.ultima)}</td><td className="pr-3 tabular-nums">{p.visitas}</td><td className="pr-3">{tiempo(p.segundos)}</td>
                    <td className="pr-3">{p.ciudad || '—'}</td><td className="pr-3 capitalize">{p.red}</td>
                    <td className="max-w-[200px] truncate pr-3">{p.paginas.join(', ') || 'Portada'}</td>
                    <td className="pr-3">{p.convirtio.map((c) => <span key={c} className="mr-1 rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">{CONV[c] || c}</span>)}{p.dinero > 0 && <b className="text-emerald-700">{usd(p.dinero)}</b>}</td>
                  </tr>
                  {abierta === p.clave && (
                    <tr><td colSpan={8} className="bg-surface-alt px-4 py-3">
                      {sesionesDe(p.clave).map((s) => (
                        <div key={s.id} className="mb-3">
                          <p className="font-medium">{fecha(s.inicio)} · {s.pagina || 'Portada'} · {tiempo(s.segundos)} · bajó {s.profundidad} % · {s.dispositivo} {s.navegador ? `(${s.navegador})` : ''} · {[s.ciudad, s.region, s.pais].filter(Boolean).join(', ') || 'sin ciudad'}{s.utm?.utm_campaign ? ` · campaña ${s.utm.utm_campaign}` : ''}{s.referer ? ` · llegó de ${s.referer.replace(/^https?:\/\//, '').slice(0, 40)}` : ''}</p>
                          {s.secciones.length > 0 && <p className="text-text-muted">Vio: {s.secciones.map((x) => SECCION[x] || x).join(' → ')}</p>}
                          {s.eventos.filter((e) => e.e !== 'salida').length > 0 && <ul className="mt-1 space-y-0.5">{s.eventos.filter((e) => e.e !== 'salida').map((e, i) => <li key={i}><span className="tabular-nums text-text-muted">{tiempo(e.s)}</span> · {EVENTO[e.e] || e.e}{e.d ? `: ${e.d}` : ''}</li>)}</ul>}
                        </div>
                      ))}
                    </td></tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
          {!r.lista.length && <p className="py-2 text-xs text-text-muted">Todavía no hay visitas en este periodo. Se cuentan desde que la página está publicada (la vista previa no se mide).</p>}
        </div>
      </div>

      <div className={tarjeta}>
        <p className="text-sm font-medium">Pixel de Meta <Ayuda termino="pagina_pixel" /></p>
        <p className="mt-1 text-xs text-text-muted">
          {pixel ? 'Activo en la página, las landings y el registro.' : 'Sin Pixel: falta la variable LANDINGS_PIXEL_ID en Vercel.'}{' '}
          {datos?.capi ? 'Los registros y las compras también se mandan desde el servidor (no se pierden con bloqueadores).' : 'Sin envío desde el servidor: falta META_PAGE_ACCESS_TOKEN.'}
          {' '}Eventos: PageView y ViewContent (con el producto y su precio en cada landing), Contact (WhatsApp), Lead y LeadCalificado (registro), InitiateCheckout (pedido) y Purchase (compra pagada).
        </p>
      </div>
    </div>
  )
}
