'use client'

// Ventas → Aliados: quién se registró en el programa de aliados, a qué clientes trajo y la comisión de cada uno, calculada con
// la cotización aceptada (contrato) y los cobros pagados del cliente (lib/aliados-comision.ts). Solo administradores.
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronDown, ExternalLink, Loader2 } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { getAuthHeaders, useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'
import { STAGE_CONFIG } from '@/types'
import programa from '@/data/aliados-programa.json'
import { ESTADO_COMISION, type ResumenAliado } from '@/lib/aliados-comision'
import { lecturasAliados } from '@/lib/lecturas-aliados'

const usd = (n: number) => '$' + n.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const fecha = (s: string) => new Date(s).toLocaleDateString('es-EC', { day: 'numeric', month: 'short', year: 'numeric' })
const TIPO = Object.fromEntries(programa.tipos.map((t) => [t.clave, t.nombre]))
const ESTADOS = [['nuevo', 'Nuevo'], ['activo', 'Activo'], ['pausado', 'Pausado']] as const
const COLOR_COMISION: Record<string, string> = { sin_contrato: 'text-text-muted', esperando_inicio: 'text-amber-700', primera: 'text-emerald-700', completa: 'text-emerald-700' }

export default function Aliados() {
  const { agent } = useAuth()
  const [aliados, setAliados] = useState<ResumenAliado[] | null>(null)
  const [error, setError] = useState('')
  const [abierto, setAbierto] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    try {
      const r = await fetch('/api/aliados', { headers: await getAuthHeaders() })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error || 'No se pudieron leer los aliados')
      setAliados(j.aliados)
    } catch (e) { setError(e instanceof Error ? e.message : 'Error') }
  }, [])
  useEffect(() => { void cargar() }, [cargar])

  async function cambiarEstado(id: string, estado: string) {
    const r = await fetch('/api/aliados', { method: 'PATCH', headers: { ...(await getAuthHeaders()), 'Content-Type': 'application/json' }, body: JSON.stringify({ id, estado }) })
    if (!r.ok) return toast.error('No se pudo cambiar el estado')
    setAliados((xs) => xs && xs.map((a) => (a.id === id ? { ...a, estado } : a)))
  }

  if (agent && agent.role !== 'admin' && agent.role !== 'superadmin') return <p className="p-6 text-text-muted">Esta pantalla es solo para administradores.</p>
  if (error) return <p className="p-6 text-red-700">{error}</p>
  if (!aliados) return <div className="flex items-center gap-2 p-6 text-text-muted"><Loader2 className="animate-spin" size={18} /> Cargando aliados…</div>

  const refs = aliados.flatMap((a) => a.referidos)
  const listo = aliados.reduce((s, a) => s + a.habilitada, 0)
  const porHabilitar = aliados.reduce((s, a) => s + a.porHabilitar, 0)
  const tarjetas: [string, string, string][] = [
    ['Aliados', String(aliados.length), 'aliado'],
    ['Clientes referidos', String(refs.length), 'aliado'],
    ['Con contrato', String(refs.filter((r) => r.contrato != null).length), 'comision_aliado'],
    ['Lista para pagar', usd(listo), 'mitad_comision_aliado'],
    ['Por habilitar', usd(porHabilitar), 'mitad_comision_aliado'],
  ]

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2">Aliados <Ayuda termino="aliado" /></h1>
          <p className="text-sm text-text-muted">Comisión: {programa.comision_pct} % del contrato firmado, {programa.iva_incluido ? 'IVA incluido' : 'más IVA'}, en dos mitades. Un aliado por cliente: el primero que lo registra.</p>
        </div>
        <a href="/aliados" target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline">Página de registro de aliados <ExternalLink size={14} /></a>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {tarjetas.map(([t, v, ayuda]) => (
          <div key={t} className="rounded-xl border border-border bg-white p-3">
            <p className="text-xs text-text-muted flex items-center gap-1">{t} <Ayuda termino={ayuda} /></p>
            <p className="mt-1 text-xl font-semibold tabular-nums">{v}</p>
          </div>
        ))}
      </div>

      <Lecturas items={lecturasAliados(aliados)} />

      {!aliados.length && <p className="rounded-xl border border-border bg-white p-6 text-text-muted">Todavía no se ha registrado ningún aliado. Comparte la página de aliados con inmobiliarias, corredores, lotizadoras y arquitectos.</p>}

      <div className="space-y-3">
        {aliados.map((a) => {
          const ver = abierto === a.id
          return (
            <div key={a.id} className="rounded-xl border border-border bg-white">
              <div className="flex flex-wrap items-center gap-3 p-4">
                <button onClick={() => setAbierto(ver ? null : a.id)} aria-expanded={ver} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                  <ChevronDown size={18} className={`shrink-0 transition-transform ${ver ? 'rotate-180' : ''}`} />
                  <div className="min-w-0">
                    <p className="font-medium truncate">{a.nombre}{a.empresa ? <span className="text-text-muted font-normal"> · {a.empresa}</span> : null}</p>
                    <p className="text-xs text-text-muted">{TIPO[a.tipo] || a.tipo} · +{a.telefono}{a.email ? ` · ${a.email}` : ''} · desde {fecha(a.created_at)}</p>
                  </div>
                </button>
                <div className="flex items-center gap-4 text-sm">
                  <span className="tabular-nums">{a.referidos.length} referido(s) · {a.firmados} con contrato</span>
                  <span className="tabular-nums font-medium text-emerald-700" title="Lista para pagar">{usd(a.habilitada)}</span>
                  <select value={a.estado} onChange={(e) => cambiarEstado(a.id, e.target.value)} className="rounded-lg border border-border px-2 py-1 text-sm" aria-label={`Estado de ${a.nombre}`}>
                    {ESTADOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                  </select>
                  <a href={`https://wa.me/${a.telefono}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">WhatsApp</a>
                </div>
              </div>
              {ver && (
                <div className="border-t border-border p-4 overflow-x-auto">
                  {!a.referidos.length ? <p className="text-sm text-text-muted">Todavía no ha registrado clientes.</p> : (
                    <table className="w-full min-w-[720px] text-sm">
                      <thead className="text-left text-xs text-text-muted">
                        <tr>
                          <th className="py-1.5 pr-3 font-normal">Cliente</th><th className="py-1.5 pr-3 font-normal">Etapa</th>
                          <th className="py-1.5 pr-3 font-normal text-right">Contrato <Ayuda termino="comision_aliado" /></th>
                          <th className="py-1.5 pr-3 font-normal text-right">Pagó el cliente</th>
                          <th className="py-1.5 pr-3 font-normal text-right">Comisión</th>
                          <th className="py-1.5 font-normal">Estado <Ayuda termino="mitad_comision_aliado" /></th>
                        </tr>
                      </thead>
                      <tbody>
                        {a.referidos.map((r) => (
                          <tr key={r.leadId} className="border-t border-border/60 align-top">
                            <td className="py-2 pr-3"><Link href={`/leads/${r.leadId}`} className="text-primary hover:underline">{r.nombre}</Link><p className="text-xs text-text-muted">registrado {fecha(r.registrado)}</p></td>
                            <td className="py-2 pr-3">{STAGE_CONFIG[r.etapa as keyof typeof STAGE_CONFIG]?.label || r.etapa}</td>
                            <td className="py-2 pr-3 text-right tabular-nums" title={r.contratoOrigen}>{r.contrato == null ? <span className="text-text-muted">Sin dato</span> : usd(r.contrato)}</td>
                            <td className="py-2 pr-3 text-right tabular-nums">{usd(r.pagado)}{r.pagadoPct != null && <span className="block text-xs text-text-muted">{r.pagadoPct} % del contrato</span>}</td>
                            <td className="py-2 pr-3 text-right tabular-nums">{r.comision == null ? <span className="text-text-muted">Sin dato</span> : <>{usd(r.comision)}<span className="block text-xs text-text-muted">{r.mitades.map((m) => usd(m.monto || 0)).join(' + ')}</span></>}</td>
                            <td className={`py-2 ${COLOR_COMISION[r.estado]}`}>{ESTADO_COMISION[r.estado]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
