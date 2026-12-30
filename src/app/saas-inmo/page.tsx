'use client'

// SaaS inmo (antes Dirección → Planes): qué se vende, a cuánto y quién ya contrató. Solo el superadmin de la plataforma. Nada se ofrece en /registro
// hasta que un plan se marca como publicado y hay al menos una forma de pago abierta.
import { Suspense, useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CheckCircle2, Download, Loader2, XCircle } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { getAuthHeaders } from '@/lib/auth-context'
import type { Lectura } from '@/lib/hoy-lectura'

interface Plan { id: string; codigo: string; nombre: string; descripcion: string; caracteristicas: string[]; precio_mensual: number; precio_usa_mensual?: number | null; precio_usa_anual?: number | null; cuota_usa?: number | null; precio_anual: number | null; cuota_inicial: number; usuarios_max: number | null; publicado: boolean }
interface Sus { id: string; empresa_id: string; suspension_manual?: boolean; empresa: { nombre: string; estado_cuenta: string; email_contacto: string | null; telefono_contacto: string | null } | null; plan: string; periodo: string; estado: string; forma: string; precio: number; proximo_cobro: string | null; cancelar_al_final: boolean; created_at: string }
interface Resumen { total_empresas: number; nuevas_mes: number; por_estado: Record<string, number>; registros: { mes: string; empresas: number }[]; ingreso_mes: number; ingreso_total: number; ingreso_por_forma: Record<string, number>; ultimos_pagos: { id: string; empresa: string; concepto: string; monto: number; forma: string; pagado_at: string }[]; proximos_cobros: { empresa: string; plan: string; forma: string; monto: number; fecha: string; dias: number }[]; origenes: { campana: string; fuente: string; registros: number; pagaron: number; cobrado: number }[] }
interface Datos { planes: Plan[]; suscripciones: Sus[]; mrr: number; resumen: Resumen; formas: string[]; cobro: { paypal: boolean; paypal_aviso: boolean; payphone: boolean } }
const usd = (n: number) => '$' + Number(n).toLocaleString('es-EC', { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 })
const campo = 'w-full rounded-lg border border-border bg-white px-3 py-1.5 text-sm'

export default function SaasInmoPage() {
  return <Suspense fallback={null}><PlanesVista /></Suspense>
}

function PlanesVista() {
  const router = useRouter()
  const params = useSearchParams()
  const [d, setD] = useState<Datos | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState<string | null>(null)
  const [demo, setDemo] = useState<{ cargando: boolean; informe: { tabla: string; filas: number; descartadas?: string[]; error?: string }[] | null; error: string | null }>({ cargando: false, informe: null, error: null })
  // La pestaña vive en el enlace (?vista=): la barra lateral de «SaaS inmo» abre cada una directo.
  const pedida = params.get('vista')
  const vista: 'resumen' | 'suscriptores' | 'planes' = pedida === 'suscriptores' || pedida === 'planes' ? pedida : 'resumen'
  const setVista = (k: 'resumen' | 'suscriptores' | 'planes') => router.replace(`/saas-inmo?vista=${k}`)
  const [edit, setEdit] = useState<Record<string, Partial<Plan> & { texto?: string }>>({})

  function exportar(filas: Sus[]) {
    const cab = ['Empresa', 'Correo', 'Teléfono', 'Plan', 'Período', 'Precio', 'Forma de pago', 'Estado', 'Próximo cobro', 'Alta']
    const celda = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const lineas = filas.map((x) => [x.empresa?.nombre, x.empresa?.email_contacto, x.empresa?.telefono_contacto, x.plan, x.periodo, x.precio, x.forma, x.estado, x.proximo_cobro, x.created_at.slice(0, 10)].map(celda).join(';'))
    const blob = new Blob(['\ufeff' + [cab.map(celda).join(';'), ...lineas].join('\r\n')], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `suscriptores-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(a.href)
  }

  async function empresaDemo(accion: 'sembrar' | 'quitar') {
    setDemo({ cargando: true, informe: null, error: null })
    const r = await fetch('/api/saas/demo', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(await getAuthHeaders()) }, body: JSON.stringify({ accion }) })
    const j = await r.json().catch(() => ({}))
    setDemo({ cargando: false, informe: r.ok ? j.informe : null, error: r.ok ? null : (j.error || 'No se pudo completar.') })
  }

  const cargar = useCallback(async () => {
    const r = await fetch('/api/saas/planes', { headers: await getAuthHeaders() })
    const j = await r.json().catch(() => ({}))
    if (r.ok) setD(j); else setError(j.error || 'No se pudieron leer los planes.')
  }, [])
  useEffect(() => { void cargar() }, [cargar])

  async function soporte(s: Sus, accion: string, dias?: number) {
    setError(null); setGuardando(s.id)
    const r = await fetch('/api/saas/soporte', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(await getAuthHeaders()) }, body: JSON.stringify({ accion, empresa_id: s.empresa_id, dias }) })
    const j = await r.json().catch(() => ({}))
    setGuardando(null)
    if (!r.ok) { setError(j.error || 'No se pudo completar.'); return }
    if (accion === 'entrar') {
      window.sessionStorage.setItem('empresa_activa_id', s.empresa_id)
      window.sessionStorage.setItem('empresa_activa_nombre', s.empresa?.nombre || 'Empresa')
      window.location.href = '/'
      return
    }
    await cargar()
  }

  async function guardar(p: Plan, extra: Partial<Plan> = {}) {
    setGuardando(p.id); setError(null)
    const e = edit[p.id] || {}
    const cuerpo = { id: p.id, ...e, ...extra, ...(e.texto !== undefined ? { caracteristicas: e.texto.split('\n') } : {}) }
    delete (cuerpo as { texto?: string }).texto
    const r = await fetch('/api/saas/planes', { method: 'PATCH', headers: { 'Content-Type': 'application/json', ...(await getAuthHeaders()) }, body: JSON.stringify(cuerpo) })
    const j = await r.json().catch(() => ({}))
    setGuardando(null)
    if (!r.ok) { setError(j.error || 'No se pudo guardar.'); return }
    setEdit((x) => { const n = { ...x }; delete n[p.id]; return n })
    await cargar()
  }

  if (!d) return <div className="flex justify-center py-24">{error ? <p className="text-sm text-red-700">{error}</p> : <Loader2 className="animate-spin text-accent" size={28} />}</div>

  const listos = [
    { ok: d.cobro.paypal, texto: 'PayPal con credenciales (PAYPAL_CLIENT_ID y PAYPAL_CLIENT_SECRET en Vercel)' },
    { ok: d.cobro.paypal_aviso, texto: 'PayPal con el aviso configurado (PAYPAL_WEBHOOK_ID); sin él no se ofrece el cobro automático' },
    { ok: d.cobro.payphone, texto: 'PayPhone configurado (enlace de pago cada período)' },
    { ok: d.planes.some((p) => p.publicado), texto: 'Al menos un plan publicado' },
  ]
  const vivas = d.suscripciones.filter((s) => s.estado === 'activa' || s.estado === 'por_pagar')
  const lecturas: Lectura[] = []
  if (vivas.length) {
    const anuales = vivas.filter((s) => s.periodo === 'anual').length
    lecturas.push({ titulo: 'Cuánto de tu ingreso ya está asegurado', texto: `${anuales} de ${vivas.length} empresas pagan por año. Más anuales significa dinero cobrado por adelantado y menos bajas; si son pocas, el plan anual necesita un empujón (más ahorro o mejor oferta en la página de registro).`, fuente: 'Suscripciones activas o por pagar', tono: 'dato', para: 'Dirección' })
  }
  const porPagar = d.suscripciones.filter((s) => s.estado === 'por_pagar' || s.estado === 'suspendida')
  if (porPagar.length) lecturas.push({ titulo: 'Hay empresas con el pago atrasado', texto: `${porPagar.length} empresa${porPagar.length > 1 ? 's' : ''} sin pagar a tiempo. Un mensaje tuyo a quien se atrasó suele recuperar más que esperar la suspensión.`, fuente: 'Estado de las suscripciones', tono: 'alerta', para: 'Dirección', cruzar: { texto: 'Cruza con la tabla de empresas suscritas, más abajo' } })

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6">
      <PageHeader eyebrow="SaaS inmo" title={<>Planes y suscripciones <Ayuda termino="plan_saas" /></>} subtitle="Lo que vendes, a cuánto, y quién ya contrató."
        actions={<Link href="/registro" target="_blank" className="rounded-lg border border-border px-4 py-2 text-sm">Ver la página de registro</Link>} />
      <Lecturas items={lecturas} />

      <div className="mb-5 inline-flex rounded-lg border border-border bg-white p-0.5 text-sm" role="tablist">
        {([['resumen', 'Resumen'], ['suscriptores', 'Suscriptores'], ['planes', 'Planes']] as const).map(([k, t]) => (
          <button key={k} role="tab" aria-selected={vista === k} onClick={() => setVista(k)} className={`rounded-md px-4 py-1.5 ${vista === k ? 'bg-accent font-semibold text-white' : 'text-text-muted'}`}>{t}</button>
        ))}
      </div>

      {vista === 'resumen' && (
        <div className="mb-6 space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            {[
              { t: 'Empresas', v: String(d.resumen.total_empresas), s: `${d.resumen.nuevas_mes} nueva${d.resumen.nuevas_mes === 1 ? '' : 's'} este mes`, ayuda: '' },
              { t: 'Ingreso mensual recurrente', v: usd(d.mrr), s: `${vivas.length} empresa${vivas.length === 1 ? '' : 's'} pagando`, ayuda: 'ingreso_mensual_recurrente' },
              { t: 'Cobrado este mes', v: usd(d.resumen.ingreso_mes), s: `${usd(d.resumen.ingreso_total)} en total`, ayuda: 'ingreso_cobrado' },
              { t: 'Por pagar o suspendidas', v: String((d.resumen.por_estado.por_pagar || 0) + (d.resumen.por_estado.suspendida || 0)), s: `${d.resumen.por_estado.pendiente || 0} sin pagar su primer período`, ayuda: '' },
            ].map((k) => (
              <div key={k.t} className="rounded-xl border border-border bg-white p-4">
                <p className="text-xs text-text-muted">{k.t} {k.ayuda && <Ayuda termino={k.ayuda} />}</p>
                <p className="mt-1 text-2xl font-bold text-text">{k.v}</p>
                <p className="text-xs text-text-muted">{k.s}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-border bg-white p-5">
              <h2 className="mb-3 font-semibold text-text">Empresas nuevas por mes</h2>
              {d.resumen.registros.every((r) => r.empresas === 0)
                ? <p className="text-sm text-text-muted">Todavía no se ha registrado nadie.</p>
                : <div className="h-48"><ResponsiveContainer width="100%" height="100%"><BarChart data={d.resumen.registros}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="mes" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} width={28} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="empresas" name="Empresas" fill="#c9a24b" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>}
            </div>
            <div className="rounded-xl border border-border bg-white p-5">
              <h2 className="mb-3 font-semibold text-text">Cobrado este mes por forma de pago</h2>
              {Object.keys(d.resumen.ingreso_por_forma).length === 0
                ? <p className="text-sm text-text-muted">Aún no hay pagos confirmados este mes.</p>
                : <ul className="space-y-2 text-sm">{Object.entries(d.resumen.ingreso_por_forma).map(([f, m]) => <li key={f} className="flex justify-between border-b border-border pb-1"><span className="capitalize">{f}</span><b>{usd(m)}</b></li>)}</ul>}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-white p-5">
            <h2 className="font-semibold text-text">De dónde llegan tus empresas</h2>
            <p className="mb-3 text-xs text-text-muted">Por campaña de anuncios (UTM): cuántas se registraron, cuántas ya pagaron y cuánto dinero trajo cada una. Sirve para saber qué anuncio apagar y cuál escalar.</p>
            {d.resumen.origenes.length === 0 ? <p className="text-sm text-text-muted">Todavía no hay registros.</p> : (
              <table className="w-full text-sm"><thead><tr className="text-left text-xs text-text-muted"><th className="py-1">Campaña</th><th>Fuente</th><th className="text-right">Registros</th><th className="text-right">Pagaron</th><th className="text-right">Cobrado</th></tr></thead><tbody>
                {d.resumen.origenes.map((o) => <tr key={o.campana + o.fuente} className="border-t border-border"><td className="py-1.5 font-medium">{o.campana}</td><td className="text-text-muted">{o.fuente}</td><td className="text-right tabular-nums">{o.registros}</td><td className="text-right tabular-nums">{o.pagaron}</td><td className="text-right font-semibold tabular-nums">{usd(o.cobrado)}</td></tr>)}
              </tbody></table>
            )}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-border bg-white p-5">
              <h2 className="mb-3 font-semibold text-text">Últimos pagos</h2>
              {d.resumen.ultimos_pagos.length === 0 ? <p className="text-sm text-text-muted">Todavía no hay pagos.</p> : (
                <ul className="space-y-2 text-sm">{d.resumen.ultimos_pagos.map((p) => (
                  <li key={p.id} className="flex items-start justify-between gap-3 border-b border-border pb-1.5">
                    <span><b>{p.empresa || 'Empresa'}</b><span className="block text-xs text-text-muted">{p.concepto} · {p.forma}</span></span>
                    <span className="text-right"><b>{usd(p.monto)}</b><span className="block text-xs text-text-muted">{p.pagado_at?.slice(0, 10)}</span></span>
                  </li>))}</ul>)}
            </div>
            <div className="rounded-xl border border-border bg-white p-5">
              <h2 className="mb-3 font-semibold text-text">Próximos cobros <Ayuda termino="proximo_cobro" /></h2>
              {d.resumen.proximos_cobros.length === 0 ? <p className="text-sm text-text-muted">No hay cobros por venir.</p> : (
                <ul className="space-y-2 text-sm">{d.resumen.proximos_cobros.map((c, i) => (
                  <li key={i} className="flex items-start justify-between gap-3 border-b border-border pb-1.5">
                    <span><b>{c.empresa}</b><span className="block text-xs text-text-muted">{c.plan} · {c.forma}</span></span>
                    <span className="text-right"><b>{usd(c.monto)}</b><span className={`block text-xs ${c.dias < 0 ? 'text-red-600' : 'text-text-muted'}`}>{c.fecha}{c.dias < 0 ? ` · ${-c.dias} día${c.dias === -1 ? '' : 's'} de atraso` : c.dias === 0 ? ' · hoy' : ` · en ${c.dias} días`}</span></span>
                  </li>))}</ul>)}
            </div>
          </div>
      <div className="rounded-xl border border-border bg-white p-5">
        <h2 className="mb-3 font-semibold text-text">Para empezar a vender</h2>
        <ul className="space-y-1.5 text-sm">{listos.map((l) => <li key={l.texto} className="flex items-start gap-2">{l.ok ? <CheckCircle2 size={16} className="mt-0.5 text-emerald-600" /> : <XCircle size={16} className="mt-0.5 text-red-500" />}<span className={l.ok ? 'text-text' : 'text-text-muted'}>{l.texto}</span></li>)}</ul>
        <p className="mt-3 text-sm text-text">Ingreso mensual recurrente <Ayuda termino="ingreso_mensual_recurrente" />: <b>{usd(d.mrr)}</b> · {vivas.length} empresa{vivas.length === 1 ? '' : 's'}</p>
      </div>

        </div>
      )}

      {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {vista === 'planes' && (
        <div className="mb-6 rounded-xl border border-border bg-white p-5">
          <h2 className="font-semibold text-text">Empresa de demostración</h2>
          <p className="mt-1 text-sm text-text-muted">Datos ficticios (propiedades, obras, Airbnb, catálogo, avalúos, mercado y noticias) que ven los suscriptores cuando exploran en modo demo un módulo que su plan no incluye. Cada tabla se arma con lo que existe en la base; el informe dice qué entró y qué no.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button disabled={demo.cargando} onClick={() => empresaDemo('sembrar')} className="btn btn-primario">{demo.cargando ? 'Armando…' : 'Armar o actualizar la demo'}</button>
            <button disabled={demo.cargando} onClick={() => window.confirm('¿Quitar todos los datos de la demo?') && empresaDemo('quitar')} className="btn btn-borde">Quitar los datos</button>
          </div>
          {demo.error && <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{demo.error}</p>}
          {demo.informe && (
            <table className="mt-3 w-full text-sm"><thead><tr className="text-left text-xs text-text-muted"><th className="py-1">Tabla</th><th>Filas</th><th>Detalle</th></tr></thead><tbody>
              {demo.informe.map((t) => <tr key={t.tabla} className="border-t border-border"><td className="py-1.5 font-medium">{t.tabla}</td><td>{t.filas}</td><td className={t.error ? 'text-red-700' : 'text-text-muted'}>{t.error || (t.descartadas?.length ? `Columnas que no existen y se omitieron: ${t.descartadas.join(', ')}` : 'Bien')}</td></tr>)}
            </tbody></table>
          )}
        </div>
      )}
      {vista === 'planes' && <div className="space-y-4">
        {d.planes.length === 0 && <p className="rounded-xl border border-border bg-white p-5 text-sm text-text-muted">No hay planes. Falta pegar la migración 120 en Supabase (o el catálogo no tiene CRM_BASICO con precio mensual).</p>}
        {d.planes.map((p) => {
          const e = edit[p.id] || {}
          const v = <K extends keyof Plan>(k: K) => (e[k] ?? p[k]) as Plan[K]
          const cambia = (k: string, val: unknown) => setEdit((x) => ({ ...x, [p.id]: { ...x[p.id], [k]: val } }))
          return (
            <div key={p.id} className="rounded-xl border border-border bg-white p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-text">{p.nombre} <span className="text-xs font-normal text-text-muted">({p.codigo})</span></h3>
                <span className={`rounded-full px-3 py-0.5 text-xs font-semibold ${p.publicado ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-100 text-neutral-600'}`}>{p.publicado ? 'Publicado' : 'Sin publicar'}</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-4">
                <label className="text-xs text-text-muted">Precio al mes<input className={campo} type="number" step="0.01" value={v('precio_mensual')} onChange={(x) => cambia('precio_mensual', x.target.value)} /></label>
                <label className="text-xs text-text-muted">Precio al año (vacío = no hay anual)<input className={campo} type="number" step="0.01" value={v('precio_anual') ?? ''} onChange={(x) => cambia('precio_anual', x.target.value)} /></label>
                <label className="text-xs text-text-muted">Instalación (primer pago)<input className={campo} type="number" step="0.01" value={v('cuota_inicial')} onChange={(x) => cambia('cuota_inicial', x.target.value)} /></label>
                <label className="text-xs text-text-muted">EE. UU. y Canadá: al mes<input className={campo} type="number" step="0.01" value={v('precio_usa_mensual') ?? ''} onChange={(x) => cambia('precio_usa_mensual', x.target.value)} /></label>
                <label className="text-xs text-text-muted">EE. UU. y Canadá: al año<input className={campo} type="number" step="0.01" value={v('precio_usa_anual') ?? ''} onChange={(x) => cambia('precio_usa_anual', x.target.value)} /></label>
                <label className="text-xs text-text-muted">EE. UU. y Canadá: instalación<input className={campo} type="number" step="0.01" value={v('cuota_usa') ?? ''} onChange={(x) => cambia('cuota_usa', x.target.value)} /></label>
                <label className="text-xs text-text-muted">Usuarios máximos<input className={campo} type="number" value={v('usuarios_max') ?? ''} onChange={(x) => cambia('usuarios_max', x.target.value)} /></label>
                <label className="text-xs text-text-muted sm:col-span-4">Descripción corta<input className={campo} value={v('descripcion')} onChange={(x) => cambia('descripcion', x.target.value)} /></label>
                <label className="text-xs text-text-muted sm:col-span-4">Qué incluye (una frase por línea)<textarea className={campo} rows={4} value={e.texto ?? p.caracteristicas.join('\n')} onChange={(x) => cambia('texto', x.target.value)} /></label>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button disabled={guardando === p.id || !Object.keys(e).length} onClick={() => guardar(p)} className="rounded-lg bg-accent px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-50">Guardar cambios</button>
                <button disabled={guardando === p.id} onClick={() => guardar(p, { publicado: !p.publicado })} className="rounded-lg border border-border px-4 py-1.5 text-sm">{p.publicado ? 'Dejar de vender' : 'Publicar y vender'}</button>
              </div>
              <p className="mt-2 text-xs text-text-muted">Cambiar un precio no toca a quien ya contrató: su precio quedó fijo al registrarse.</p>
            </div>
          )
        })}
      </div>}

      {vista === 'suscriptores' && <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold text-text">Empresas suscritas <Ayuda termino="estado_cuenta" /></h2>
        <button onClick={() => exportar(d.suscripciones)} disabled={!d.suscripciones.length} className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-3 py-1.5 text-sm disabled:opacity-50"><Download size={14} /> Exportar a Excel</button>
      </div>
      <div className="overflow-x-auto rounded-xl border border-border bg-white">
        <table className="w-full text-sm"><thead><tr className="text-left text-xs text-text-muted"><th className="p-3">Empresa</th><th>Plan</th><th>Pago</th><th>Estado</th><th>Próximo cobro <Ayuda termino="proximo_cobro" /></th><th className="pr-3">Soporte <Ayuda termino="soporte_plataforma" /></th></tr></thead><tbody>
          {d.suscripciones.length === 0 && <tr><td colSpan={6} className="p-4 text-text-muted">Todavía nadie se ha registrado.</td></tr>}
          {d.suscripciones.map((s) => (
            <tr key={s.id} className="border-t border-border">
              <td className="p-3"><b>{s.empresa?.nombre}</b><span className="block text-xs text-text-muted">{s.empresa?.email_contacto} · {s.empresa?.telefono_contacto}</span></td>
              <td>{s.plan} · {s.periodo} · {usd(s.precio)}</td><td>{s.forma}</td>
              <td>{s.estado}{s.cancelar_al_final ? ' (baja pedida)' : ''}</td><td>{s.proximo_cobro || '—'}</td>
              <td className="py-2 pr-3">
                <div className="flex flex-wrap gap-1.5">
                  <button disabled={guardando === s.id} onClick={() => soporte(s, 'entrar')} className="rounded-md bg-accent px-2.5 py-1 text-xs font-semibold text-white">Entrar</button>
                  {s.estado === 'suspendida' || s.suspension_manual
                    ? <button disabled={guardando === s.id} onClick={() => soporte(s, 'reactivar')} className="rounded-md border border-border px-2.5 py-1 text-xs">Reactivar</button>
                    : <button disabled={guardando === s.id} onClick={() => window.confirm(`¿Suspender a ${s.empresa?.nombre}? Dejará de entrar hasta que la reactives.`) && soporte(s, 'suspender')} className="rounded-md border border-border px-2.5 py-1 text-xs">Suspender</button>}
                  <button disabled={guardando === s.id} onClick={() => { const d = Number(window.prompt('¿Cuántos días de regalo?', '30')); if (d > 0) void soporte(s, 'regalar_dias', d) }} className="rounded-md border border-border px-2.5 py-1 text-xs">+ días</button>
                  {s.forma !== 'paypal' && <button disabled={guardando === s.id} onClick={() => window.confirm(`¿Confirmas que recibiste el pago de ${s.empresa?.nombre}?`) && soporte(s, 'marcar_pago')} className="rounded-md border border-border px-2.5 py-1 text-xs">Pago recibido</button>}
                  <button disabled={guardando === s.id} onClick={() => { const n = s.empresa?.nombre || ''; if (window.confirm(`¿Eliminar a ${n}? Se borran su empresa, sus datos y sus usuarios. No se puede deshacer.`) && window.prompt(`Para confirmar, escribe el nombre exacto: ${n}`) === n) void soporte(s, 'eliminar') }} className="rounded-md border border-red-300 px-2.5 py-1 text-xs text-red-700">Eliminar</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody></table>
      </div>
      </>}
    </div>
  )
}
