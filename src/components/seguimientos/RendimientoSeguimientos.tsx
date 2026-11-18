'use client'

// ¿Funcionan las secuencias de seguimiento? Cuentas sobre los datos reales del CRM; si falta un dato, lo dice.
import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { ETAPAS_LABEL } from './etiquetas'
import { getAuthHeaders } from '@/lib/auth-context'
import type { Rendimiento } from '@/lib/rendimiento-seguimientos'

export default function RendimientoSeguimientos() {
  const [d, setD] = useState<Rendimiento | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { (async () => { try { const r = await fetch('/api/follow-ups/rendimiento', { headers: await getAuthHeaders() }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'No se pudo calcular'); setD(j) } catch (e) { setError(e instanceof Error ? e.message : 'Error') } })() }, [])
  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (!d) return <div className="flex justify-center py-12"><Loader2 className="animate-spin text-text-muted" /></div>
  const p = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)} %` : '—')
  return (
    <div className="grid gap-5 max-w-5xl">
      <Lecturas items={d.lecturas} titulo="¿Qué dicen los números de los seguimientos?" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[['Leads', d.totales.leads], ['Escribieron alguna vez', d.totales.conMensaje], ['Seguimientos enviados', d.totales.seguimientosEnviados], ['Por enviar', d.totales.pendientes]].map(([k, v]) => (
          <div key={String(k)} className="rounded-xl border border-border bg-white p-4"><p className="text-[11px] uppercase tracking-wider text-text-muted">{k}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{v}</p></div>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-white p-5 overflow-x-auto">
        <h3 className="font-semibold text-sm inline-flex items-center gap-2">Prueba con grupo de control <Ayuda termino="grupo_control_seguimiento" /></h3>
        <p className="mt-1 text-xs text-text-muted">Leads nuevos desde el {new Date(d.prueba.inicio).toLocaleDateString('es-EC', { day: 'numeric', month: 'long' })}: {d.prueba.porcentajeControl} % al azar no recibe plantillas. Hacen falta {d.prueba.minimo} leads en cada grupo para concluir.</p>
        <table className="mt-3 w-full text-xs">
          <thead><tr className="text-left text-text-muted"><th className="py-1.5 pr-3 font-medium">Grupo</th><th className="pr-3 text-right font-medium">Leads</th><th className="pr-3 text-right font-medium">Conversaron</th><th className="pr-3 text-right font-medium">Avanzaron de etapa</th><th className="pr-3 text-right font-medium">Agendaron</th><th className="font-medium">¿Alcanza el dato?</th></tr></thead>
          <tbody>
            {d.prueba.grupos.map((g) => (
              <tr key={g.grupo} className="border-t border-border">
                <td className="py-2 pr-3">{g.grupo === 'control' ? 'Sin plantillas (control)' : 'Con plantillas'}</td><td className="pr-3 text-right tabular-nums">{g.leads}</td>
                <td className="pr-3 text-right tabular-nums">{g.escribieron} <span className="text-text-muted">({p(g.escribieron, g.leads)})</span></td>
                <td className="pr-3 text-right tabular-nums">{g.avanzaron} <span className="text-text-muted">({p(g.avanzaron, g.leads)})</span></td>
                <td className="pr-3 text-right tabular-nums">{g.agendaron} <span className="text-text-muted">({p(g.agendaron, g.leads)})</span></td>
                <td>{g.leads >= d.prueba.minimo ? <span className="text-emerald-700">Sí</span> : <span className="text-amber-700">Todavía no (faltan {d.prueba.minimo - g.leads})</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl border border-border bg-white p-5 overflow-x-auto">
        <h3 className="font-semibold text-sm inline-flex items-center gap-2">Por plantilla: qué pasó en los 7 días siguientes <Ayuda termino="resultado_seguimiento" /></h3>
        <p className="mt-1 text-xs text-text-muted">Solo envíos que llegaron. «Respondieron» incluye a quien dijo que no; lo que importa es avanzar o agendar.</p>
        <table className="mt-3 w-full text-xs">
          <thead><tr className="text-left text-text-muted"><th className="py-1.5 pr-3 font-medium">Plantilla</th><th className="pr-3 text-right font-medium">Llegaron</th><th className="pr-3 text-right font-medium">Respondieron</th><th className="pr-3 text-right font-medium">Avanzaron</th><th className="pr-3 text-right font-medium">Agendaron</th><th className="pr-3 text-right font-medium">Pidieron la baja</th><th className="font-medium">¿Alcanza el dato?</th></tr></thead>
          <tbody>
            {d.resultados.map((x) => (
              <tr key={x.plantilla} className="border-t border-border">
                <td className="py-2 pr-3 break-all">{x.plantilla}</td><td className="pr-3 text-right tabular-nums">{x.enviados}</td>
                <td className="pr-3 text-right tabular-nums">{x.respondieron} <span className="text-text-muted">({p(x.respondieron, x.enviados)})</span></td>
                <td className="pr-3 text-right tabular-nums">{x.avanzaron} <span className="text-text-muted">({p(x.avanzaron, x.enviados)})</span></td>
                <td className="pr-3 text-right tabular-nums">{x.agendaron} <span className="text-text-muted">({p(x.agendaron, x.enviados)})</span></td>
                <td className="pr-3 text-right tabular-nums">{x.bajas} <span className="text-text-muted">({p(x.bajas, x.enviados)})</span></td>
                <td>{x.suficiente ? <span className="text-emerald-700">Sí</span> : <span className="text-amber-700">Todavía no</span>}</td>
              </tr>
            ))}
            {!d.resultados.length && <tr><td colSpan={7} className="py-4 text-center text-text-muted">Todavía no hay envíos registrados.</td></tr>}
          </tbody>
        </table>
      </div>

      {d.entrega && (
        <div className="rounded-xl border border-border bg-white p-5 overflow-x-auto">
          <h3 className="font-semibold text-sm">Por plantilla: entrega y respuesta</h3>
          <p className="mt-1 text-xs text-text-muted">De {d.entrega.total} envíos registrados. «Respondieron» cuenta quienes escribieron o tocaron un botón después del mensaje.</p>
          <table className="mt-3 w-full text-xs">
            <thead><tr className="text-left text-text-muted"><th className="py-1.5 pr-3 font-medium">Plantilla</th><th className="pr-3 text-right font-medium">Enviados</th><th className="pr-3 text-right font-medium">Entregados</th><th className="pr-3 text-right font-medium">Leídos</th><th className="pr-3 text-right font-medium">Fallidos</th><th className="pr-3 text-right font-medium">Respondieron</th><th className="font-medium">Botones tocados</th></tr></thead>
            <tbody>
              {d.entrega.plantillas.map((x) => (
                <tr key={`${x.plantilla}|${x.variante}`} className="border-t border-border align-top">
                  <td className="py-2 pr-3 break-all">{x.plantilla}</td><td className="pr-3 text-right tabular-nums">{x.enviados}</td>
                  <td className="pr-3 text-right tabular-nums">{x.entregados} <span className="text-text-muted">({p(x.entregados, x.enviados)})</span></td>
                  <td className="pr-3 text-right tabular-nums">{x.leidos} <span className="text-text-muted">({p(x.leidos, x.enviados)})</span></td>
                  <td className="pr-3 text-right tabular-nums">{x.fallidos}{x.errores.length ? <span className="block text-[10px] text-red-600">{x.errores.join(' · ')}</span> : null}</td>
                  <td className="pr-3 text-right tabular-nums">{x.respondieron} <span className="text-text-muted">({p(x.respondieron, x.enviados)}{x.horasMediaRespuesta != null ? ` · ${x.horasMediaRespuesta} h` : ''})</span></td>
                  <td>{Object.entries(x.botones).map(([b, n]) => `${b}: ${n}`).join(' · ') || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="rounded-xl border border-border bg-white p-5 overflow-x-auto">
        <h3 className="font-semibold text-sm inline-flex items-center gap-2">Respuesta por paso <Ayuda termino="respuesta_seguimiento" /></h3>
        <p className="mt-1 text-xs text-text-muted">Cuántos clientes escribieron después de recibir cada mensaje. Con menos de 30 envíos por paso el porcentaje todavía no sirve para decidir.</p>
        <table className="mt-3 w-full text-xs">
          <thead><tr className="text-left text-text-muted"><th className="py-1.5 pr-3 font-medium">Secuencia</th><th className="pr-3 font-medium">Paso</th><th className="pr-3 text-right font-medium">Enviados</th><th className="pr-3 text-right font-medium">Respondieron en 24 h</th><th className="pr-3 text-right font-medium">En 72 h</th><th className="font-medium">¿Alcanza el dato?</th></tr></thead>
          <tbody>
            {d.pasos.map((x) => (
              <tr key={x.clave} className="border-t border-border">
                <td className="py-2 pr-3">{x.secuencia}</td><td className="pr-3 text-text-muted" title={x.guia}>{x.paso ?? '—'}</td>
                <td className="pr-3 text-right tabular-nums">{x.enviados}</td><td className="pr-3 text-right tabular-nums">{x.responde24} <span className="text-text-muted">({p(x.responde24, x.enviados)})</span></td><td className="pr-3 text-right tabular-nums">{x.responde72} <span className="text-text-muted">({p(x.responde72, x.enviados)})</span></td>
                <td>{x.suficiente ? <span className="text-emerald-700">Sí</span> : <span className="text-amber-700">Todavía no (faltan {30 - x.enviados})</span>}</td>
              </tr>
            ))}
            {!d.pasos.length && <tr><td colSpan={6} className="py-4 text-center text-text-muted">Todavía no hay seguimientos enviados.</td></tr>}
          </tbody>
        </table>
        <p className="mt-3 text-[11px] text-text-muted">Dato que falta: si WhatsApp entregó o leyó cada mensaje. Hoy no se guarda, por eso un «0 %» no distingue entre «no lo vieron» y «no llegó».</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-white p-5">
          <h3 className="font-semibold text-sm">¿Arrancan las secuencias solas?</h3>
          <p className="mt-1 text-xs text-text-muted">Leads que están hoy en la etapa que dispara seguimiento vs. cuántos ya tienen uno en curso.</p>
          <ul className="mt-3 grid gap-2 text-xs">
            {d.cobertura.map((c) => (
              <li key={c.etapa} className="flex items-center justify-between gap-3"><span>«{ETAPAS_LABEL[c.etapa] || c.etapa}» <span className="text-text-muted">· {c.secuencia}</span></span><b className="tabular-nums">{c.activaciones} de {c.cambios}</b></li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-border bg-white p-5">
          <h3 className="font-semibold text-sm">Embudo hoy</h3>
          <ul className="mt-3 grid gap-1.5 text-xs">
            {d.embudo.map((e) => (
              <li key={e.etapa} className="grid items-center gap-3" style={{ gridTemplateColumns: '110px minmax(0,1fr) 36px' }}>
                <span className="text-text-muted">{ETAPAS_LABEL[e.etapa] || e.etapa}</span>
                <div className="h-2 rounded-full bg-surface-alt"><div className="h-2 rounded-full bg-accent" style={{ width: `${Math.round((e.leads / Math.max(1, d.totales.leads)) * 100)}%` }} /></div>
                <b className="text-right tabular-nums">{e.leads}</b>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
