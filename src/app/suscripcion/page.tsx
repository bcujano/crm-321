'use client'

// MI SUSCRIPCIÓN: lo único que ve una empresa con la cuenta suspendida. Estado, próximo cobro, pagar, historial, exportar datos y baja.
import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, Download, Loader2 } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import MejorarPlan from '@/components/suscripcion/MejorarPlan'
import ExtrasHerramientas from '@/components/suscripcion/ExtrasHerramientas'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { getAuthHeaders, useAuth } from '@/lib/auth-context'
import { ahorroAnual, ETIQUETA_FORMA } from '@/lib/suscripciones/reglas'
import type { Lectura } from '@/lib/hoy-lectura'

interface Estado {
  empresa: string; cuenta: 'activa' | 'por_pagar' | 'suspendida' | 'cancelada'; texto: string
  suscripcion: { periodo: 'mensual' | 'anual'; forma: 'paypal' | 'payphone' | 'transferencia' | 'gratis'; estado: string; precio: number; proximo_cobro: string | null; cancelar_al_final: boolean } | null
  plan: { nombre: string; precio_mensual: number; precio_anual: number | null; usuarios_max: number | null } | null
  cobros: { id: string; concepto: string; monto: number; forma: string; estado: string; pagado_at: string | null; created_at: string; token: string }[]
  pendiente: { enlace: string; monto: number; concepto: string } | null
  formas: string[]
}
const usd = (n: number) => '$' + Number(n).toLocaleString('es-EC', { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 })
const ESTADO: Record<string, string> = { activa: 'Al día', por_pagar: 'Por pagar', suspendida: 'Suspendida', cancelada: 'Cancelada' }
const COBRO: Record<string, string> = { pendiente: 'Por pagar', pagado: 'Pagado', por_verificar: 'Por verificar', cancelado: 'Cancelado', reembolsado: 'Reembolsado' }

export default function SuscripcionPage() {
  const { isAdmin, logout } = useAuth()
  const [e, setE] = useState<Estado | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [trabajando, setTrabajando] = useState(false)
  const [baja, setBaja] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [accesos, setAccesos] = useState<{ accion: string; agente_nombre: string | null; created_at: string; detalle: { ruta?: string } }[]>([])

  const cargar = useCallback(async () => {
    const r = await fetch('/api/suscripcion', { headers: await getAuthHeaders() })
    if (r.ok) setE(await r.json()); else setError('No se pudo leer tu suscripción.')
  }, [])
  useEffect(() => { void cargar() }, [cargar])
  useEffect(() => { (async () => { const r = await fetch('/api/suscripcion/accesos', { headers: await getAuthHeaders() }); if (r.ok) setAccesos((await r.json()).registro || []) })() }, [])

  async function accion(cuerpo: Record<string, unknown>) {
    setTrabajando(true); setError(null)
    try {
      const r = await fetch('/api/suscripcion', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(await getAuthHeaders()) }, body: JSON.stringify(cuerpo) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) { setError(j.error || 'No se pudo completar.'); return }
      if (j.paso?.url) { window.location.href = j.paso.url; return }
      setBaja(false); await cargar()
    } finally { setTrabajando(false) }
  }

  async function exportar() {
    setTrabajando(true)
    try {
      const r = await fetch('/api/suscripcion/exportar', { headers: await getAuthHeaders() })
      if (!r.ok) { setError('No se pudo preparar la exportación.'); return }
      const a = document.createElement('a'); a.href = URL.createObjectURL(await r.blob()); a.download = `mis-datos-${new Date().toISOString().slice(0, 10)}.json`; a.click()
    } finally { setTrabajando(false) }
  }

  if (!e) return <div className="flex justify-center py-24">{error ? <p className="text-sm text-red-700">{error}</p> : <Loader2 className="animate-spin text-accent" size={28} />}</div>
  const s = e.suscripcion
  const bloqueada = e.cuenta === 'suspendida' || e.cuenta === 'cancelada'
  const lecturas: Lectura[] = []
  if (s && e.plan && s.periodo === 'mensual' && e.plan.precio_anual) {
    const a = ahorroAnual(e.plan)
    if (a > 0) lecturas.push({ titulo: 'Pagando el año ahorras', texto: `Con el plan anual pagas ${usd(e.plan.precio_anual)} en vez de ${usd(e.plan.precio_mensual * 12)} en 12 meses: ${usd(a)} menos. Si piensas seguir todo el año, conviene el anual.`, fuente: `Precios del plan ${e.plan.nombre}`, tono: 'oportunidad', para: 'Administrador de la empresa' })
  }
  if (e.cuenta === 'por_pagar' || e.cuenta === 'suspendida') lecturas.push({ titulo: 'Tus datos están a salvo', texto: 'Mientras no pagas no puedes usar el sistema, pero no borramos nada: al pagar entras con todo como lo dejaste. Si prefieres irte, puedes llevarte tus datos con «Exportar mis datos».', fuente: 'Estado de tu cuenta', tono: 'dato', para: 'Administrador de la empresa' })

  return (
    <div className="mx-auto max-w-3xl p-4 sm:p-6">
      <PageHeader eyebrow={e.empresa} title="Mi suscripción" subtitle="Tu plan, tus pagos y tus datos."
        actions={bloqueada ? <button onClick={() => logout().then(() => (window.location.href = '/login'))} className="rounded-lg border border-border px-4 py-2 text-sm">Cerrar sesión</button> : undefined} />
      <Lecturas items={lecturas} />

      {isAdmin && s && (s.precio === 0 || s.estado === 'pendiente') && <MejorarPlan planActual={e.plan?.nombre} />}
      {isAdmin && s && <ExtrasHerramientas />}

      {s ? (
        <>
          <div className={`rounded-xl border p-5 ${e.cuenta === 'activa' ? 'border-emerald-200 bg-emerald-50' : e.cuenta === 'por_pagar' ? 'border-amber-200 bg-amber-50' : 'border-red-200 bg-red-50'}`}>
            <div className="flex items-start gap-3">
              {e.cuenta === 'activa' ? <CheckCircle2 className="mt-0.5 text-emerald-700" size={20} /> : <AlertTriangle className="mt-0.5 text-amber-700" size={20} />}
              <div>
                <p className="font-semibold text-text">{ESTADO[e.cuenta]} <Ayuda termino="estado_cuenta" /></p>
                <p className="text-sm text-text">{e.texto}</p>
                {s.cancelar_al_final && <p className="mt-1 text-sm text-text">Pediste la baja: no se te volverá a cobrar.</p>}
              </div>
            </div>
            {e.pendiente && isAdmin && <a href={e.pendiente.enlace} className="mt-4 inline-block rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white">Pagar {usd(e.pendiente.monto)}</a>}
            {!e.pendiente && isAdmin && !s.cancelar_al_final && (e.cuenta !== 'activa' || s.estado === 'pendiente') && s.forma !== 'paypal' && (
              <button disabled={trabajando} onClick={() => accion({ accion: 'pagar' })} className="mt-4 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">Generar mi enlace de pago</button>
            )}
            {isAdmin && (s.estado === 'pendiente' || (s.estado === 'por_pagar' && s.forma !== 'paypal')) && e.formas.length > 1 && (
              <div className="mt-4 border-t border-black/10 pt-3">
                <p className="text-xs text-text-muted">¿Prefieres pagar de otra forma? Elígela y te damos el enlace nuevo.</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {e.formas.filter((f) => f !== s.forma).map((f) => <button key={f} disabled={trabajando} onClick={() => accion({ accion: 'cambiar_forma', forma: f })} className="btn btn-borde !min-h-9 text-xs">{ETIQUETA_FORMA[f as keyof typeof ETIQUETA_FORMA] || f}</button>)}
                </div>
              </div>
            )}
            {isAdmin && s.forma === 'paypal' && s.estado === 'pendiente' && (
              <button disabled={trabajando} onClick={() => accion({ accion: 'pagar' })} className="mt-4 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">Aprobar la suscripción en PayPal</button>
            )}
          </div>

          <div className="mt-4 grid gap-3 rounded-xl border border-border bg-white p-5 text-sm sm:grid-cols-2">
            <p><span className="text-text-muted">Plan <Ayuda termino="plan_saas" />:</span> <b>{e.plan?.nombre}</b>{e.plan?.usuarios_max ? ` · hasta ${e.plan.usuarios_max} usuarios` : ''}</p>
            <p><span className="text-text-muted">Período <Ayuda termino="periodo_suscripcion" />:</span> <b>{s.periodo === 'anual' ? 'Anual' : 'Mensual'} · {usd(s.precio)}</b></p>
            <p><span className="text-text-muted">Forma de pago <Ayuda termino={s.forma === 'paypal' ? 'cobro_automatico' : 'cobro_con_enlace'} />:</span> <b>{ETIQUETA_FORMA[s.forma]}</b></p>
            <p><span className="text-text-muted">Próximo cobro:</span> <b>{s.proximo_cobro || 'al pagar el primer período'}</b></p>
          </div>

          <div className="mt-4 rounded-xl border border-border bg-white p-5">
            <h2 className="mb-3 font-semibold text-text">Historial de pagos</h2>
            {e.cobros.length === 0 ? <p className="text-sm text-text-muted">Todavía no hay pagos.</p> : (
              <table className="w-full text-sm"><tbody>
                {e.cobros.map((c) => (
                  <tr key={c.id} className="border-t border-border"><td className="py-2">{(c.pagado_at || c.created_at).slice(0, 10)}</td><td>{c.concepto}</td><td className="text-right">{usd(c.monto)}</td><td className="pl-3 text-right text-text-muted">{COBRO[c.estado] || c.estado}</td></tr>
                ))}
              </tbody></table>
            )}
          </div>

          {isAdmin && (
            <div className="mt-4 flex flex-wrap items-start gap-3 rounded-xl border border-border bg-white p-5">
              <button disabled={trabajando} onClick={exportar} className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm"><Download size={16} /> Exportar mis datos</button>
              {!s.cancelar_al_final && e.cuenta !== 'cancelada' && (baja ? (
                <div className="w-full space-y-2">
                  <p className="text-sm text-text">Seguirás usando el sistema hasta {s.proximo_cobro || 'hoy'} y no se te volverá a cobrar. Tus datos se conservan; exporta una copia antes si quieres.</p>
                  <input value={motivo} onChange={(x) => setMotivo(x.target.value)} placeholder="¿Por qué te vas? (opcional)" className="w-full rounded-lg border border-border px-3 py-2 text-sm" />
                  <div className="flex gap-2">
                    <button disabled={trabajando} onClick={() => accion({ accion: 'baja', motivo })} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">Confirmar la baja</button>
                    <button onClick={() => setBaja(false)} className="rounded-lg border border-border px-4 py-2 text-sm">Mejor no</button>
                  </div>
                </div>
              ) : <button onClick={() => setBaja(true)} className="rounded-lg border border-border px-4 py-2 text-sm text-red-700">Pedir la baja</button>)}
            </div>
          )}
        </>
      ) : <p className="rounded-xl border border-border bg-white p-5 text-sm text-text-muted">Tu empresa no tiene una suscripción: usa el sistema sin cobro.</p>}
      {isAdmin && accesos.length > 0 && (
        <div className="mt-4 rounded-xl border border-border bg-white p-5">
          <h2 className="mb-1 font-semibold text-text">Accesos de soporte a tu empresa</h2>
          <p className="mb-3 text-xs text-text-muted">Cuando nuestro equipo entra a tu cuenta para ayudarte, queda aquí: quién, cuándo y qué.</p>
          <table className="w-full text-sm"><tbody>
            {accesos.slice(0, 30).map((a, i) => <tr key={i} className="border-t border-border"><td className="py-1.5">{a.created_at.slice(0, 16).replace('T', ' ')}</td><td>{a.agente_nombre || 'Soporte'}</td><td className="text-text-muted">{{ entrar: 'Entró a tu cuenta', salir: 'Salió', cambio: 'Hizo un cambio', suspender: 'Suspendió la cuenta', reactivar: 'Reactivó la cuenta', regalar_dias: 'Regaló días', marcar_pago: 'Confirmó un pago' }[a.accion] || a.accion}</td></tr>)}
          </tbody></table>
        </div>
      )}
      {error && <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
    </div>
  )
}
