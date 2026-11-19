'use client'

// «Cierre» (Byron, 2026-11-19): los leads que valen la pena y no tienen siguiente paso, con qué hacer hoy y el mensaje listo para su «dale».
// Las cuentas y las reglas viven en lib/cierre.ts; aquí solo se muestran. Nada sale sin el toque de Byron.
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Loader2, Phone, Send, CalendarClock, AlertTriangle, PauseCircle, PlayCircle } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import ListaPro from '@/components/ListaPro'
import { getAuthHeaders } from '@/lib/auth-context'
import { toast } from '@/lib/toast'
import type { FilaCierre, FilaLlamada } from '@/lib/cierre'
import type { Lectura } from '@/lib/hoy-lectura'

type Datos = { filas: FilaCierre[]; resumen: { leads: number; conValor: number; total: number; texto: string }; whatsapp: { bloqueado: boolean; motivo: string | null }; pausa?: { pausada: boolean; motivo: string | null; desde: string | null; leadsEsperando: number }; cobros?: { id: string; leadId: string | null; nombre: string; telefono: string | null; concepto: string; monto: number; venceEl: string; vencida: boolean; cuota: string | null }[] }
const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')
const ETAPA: Record<string, string> = { contactado: 'Contactado', calificado: 'Calificado', cotizado: 'Cotizado', videollamada: 'Videollamada', negociacion: 'Negociación' }
const telVisible = (t: string | null) => (t ? '+' + t.replace(/\D/g, '') : 'sin teléfono')

export default function CierreSeguimientos() {
  const [d, setD] = useState<Datos | null>(null)
  const [error, setError] = useState('')
  const [abierta, setAbierta] = useState<FilaCierre | null>(null)
  const [texto, setTexto] = useState('')
  const [fecha, setFecha] = useState('')
  const [trabajando, setTrabajando] = useState(false)
  const [llamadas, setLlamadas] = useState<FilaLlamada[] | null>(null)
  const [llamada, setLlamada] = useState<FilaLlamada | null>(null)
  const [volver, setVolver] = useState('')
  const [notaLlamada, setNotaLlamada] = useState('')
  const cargar = useCallback(async () => {
    try { const r = await fetch('/api/cierre', { headers: await getAuthHeaders() }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'No se pudo armar la lista'); setD(j) } catch (e) { setError(e instanceof Error ? e.message : 'Error') }
  }, [])
  const cargarLlamadas = useCallback(async () => {
    try { const r = await fetch('/api/cierre?parte=llamadas', { headers: await getAuthHeaders() }); const j = await r.json(); if (r.ok) setLlamadas(j.llamadas || []) } catch { setLlamadas([]) }
  }, [])
  useEffect(() => { cargar(); cargarLlamadas() }, [cargar, cargarLlamadas])
  const abrir = (f: FilaCierre) => { setAbierta(f); setTexto(f.borrador); setFecha('') }
  const accion = async (cuerpo: Record<string, unknown>) => {
    setTrabajando(true)
    try {
      const r = await fetch('/api/cierre', { method: 'POST', headers: { ...(await getAuthHeaders()), 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
      const j = await r.json()
      if (!r.ok || !j.ok) { toast.error(j.llamar ? `${j.error}: ${telVisible(j.llamar)}` : j.error || 'No se pudo'); return false }
      toast.success(cuerpo.accion === 'enviar' ? 'Enviado. La entrega no se confirma: si no responde en 2 días, vuelve a la lista.' : cuerpo.accion === 'reanudar' ? 'Plantillas reanudadas: lo que esperaba sale en orden en el siguiente pulso' : cuerpo.accion === 'llamada' ? 'Llamada anotada en la ficha' : 'Siguiente paso guardado')
      setAbierta(null); setLlamada(null); setVolver(''); setNotaLlamada(''); await cargar(); if (cuerpo.accion === 'llamada') await cargarLlamadas(); return true
    } finally { setTrabajando(false) }
  }

  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (!d) return <div className="flex justify-center py-12"><Loader2 className="animate-spin text-text-muted" /></div>

  const bloq = d.filas.filter((f) => f.bloqueado).length
  const lecturas: Lectura[] = []
  const pidio = d.filas.filter((f) => f.regla === 'pidio_persona')
  if (pidio.length) lecturas.push({ titulo: `${pidio.length} pidió hablar con una persona y nadie lo llamó`, texto: 'Son los más cerca de comprar y los que más se enfrían por esperar. Llámalos antes que a nadie; el mensaje es solo si no contestan.', fuente: 'Escalamientos del agente y notas «CALIENTE» de los últimos 45 días, sin cita después', tono: 'alerta', para: 'Byron', cruzar: { texto: 'Chatwoot, para ver la conversación' } })
  const sinResultado = d.filas.filter((f) => f.regla === 'resultado_videollamada')
  if (sinResultado.length) lecturas.push({ titulo: `${sinResultado.length} videollamada(s) sin resultado anotado`, texto: 'Sin el resultado no se sabe qué sigue y el seguimiento automático manda mensajes genéricos. Anota en la ficha qué se acordó o reagenda a quien no se conectó.', fuente: 'Citas de los últimos 30 días con el lead todavía en «Videollamada»', tono: 'oportunidad', para: 'Byron', cruzar: { texto: 'Citas', href: '/citas' } })
  if (d.whatsapp.bloqueado) lecturas.unshift({ titulo: 'WhatsApp no está entregando plantillas: a quien no escribió en 24 h hay que llamarlo', texto: `${d.whatsapp.motivo}. Se arregla en Meta Business Suite → WhatsApp Manager → Facturación. Mientras tanto esas filas dicen «llamar» con el teléfono y no se pueden enviar.`, fuente: 'Plantillas rechazadas por Meta en las últimas 24 h', tono: 'alerta', para: 'Byron' })
  if (d.resumen.conValor < d.resumen.leads) lecturas.push({ titulo: `${d.resumen.leads - d.resumen.conValor} lead(s) sin valor conocido`, texto: 'No tienen cotización ni dijeron presupuesto: el total de arriba no los cuenta. Pregúntales con cuánto cuentan antes de invertir tiempo en una cotización.', fuente: 'Cotizaciones, monto de cotización y presupuesto de la ficha', tono: 'dato', para: 'Byron' })

  return (
    <div className="grid gap-5 max-w-6xl">
      <div className="rounded-xl border border-border bg-white p-5">
        <h3 className="font-semibold text-sm inline-flex items-center gap-2">Cierre de hoy <Ayuda termino="cierre_del_dia" /></h3>
        <p className="mt-1 text-2xl font-semibold">{d.resumen.leads} <span className="text-base font-normal text-text-muted">leads para cerrar</span></p>
        <p className="text-sm text-text-muted">{d.resumen.conValor ? <>{usd(d.resumen.total)} en cotizaciones y presupuestos de {d.resumen.conValor} <Ayuda termino="valor_cierre" /></> : 'Ninguno tiene cotización ni presupuesto todavía.'}</p>
        {d.whatsapp.bloqueado && <p className="mt-3 inline-flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"><AlertTriangle size={14} /> WhatsApp bloqueado: {bloq} hay que llamarlos.</p>}
      </div>
      {d.pausa?.pausada && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold text-amber-900 inline-flex items-center gap-2"><PauseCircle size={16} /> Seguimiento pausado: Meta sin pagar · {d.pausa.leadsEsperando} leads esperando <Ayuda termino="pausa_plantillas" /></p>
            <p className="mt-1 text-sm text-amber-800">Las plantillas de las secuencias esperan en su paso y no se pierden; lo que va dentro de las 24 h y el agente siguen normales.{d.pausa.desde ? ` En pausa desde el ${new Date(d.pausa.desde).toLocaleDateString('es-EC', { day: 'numeric', month: 'long' })}.` : ''}</p>
          </div>
          <button disabled={trabajando} onClick={() => { if (confirm('¿Ya pagaste Meta? Lo que espera sale en orden en el siguiente pulso.')) accion({ accion: 'reanudar' }) }} className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"><PlayCircle size={14} /> Ya pagué: reanudar</button>
        </div>
      )}
      {!!d.cobros?.length && (
        <div className="rounded-xl border border-border bg-white p-5">
          <h3 className="font-semibold text-sm inline-flex items-center gap-2">Cobros por vencer <Ayuda termino="cobros_por_vencer" /></h3>
          <p className="mt-1 text-xs text-text-muted">Cuotas pendientes vencidas o que vencen en los próximos 7 días. Suman {usd(d.cobros.reduce((s, c) => s + c.monto, 0))}.</p>
          <ul className="mt-3 grid gap-2 text-sm">
            {d.cobros.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
                <span>{c.leadId ? <Link href={`/leads/${c.leadId}`} className="font-medium hover:underline">{c.nombre}</Link> : c.nombre}<span className="text-text-muted"> · {c.cuota ? `cuota ${c.cuota}` : c.concepto}</span></span>
                <span className={c.vencida ? 'text-red-700' : 'text-text-muted'}>{usd(c.monto)} · {c.vencida ? 'vencida el' : 'vence el'} {c.venceEl.split('-').reverse().slice(0, 2).join('-')}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Lecturas items={lecturas} titulo="¿Qué dice la lista de hoy?" />
      <ListaPro<FilaCierre>
        id="cierre" items={d.filas} clave={(f) => f.leadId} nombrePlural="leads" buscar={(f) => `${f.nombre} ${f.paso}`}
        ordenInicial={{ columna: 'prioridad' }}
        filtros={[{ id: 'paso', titulo: 'Qué hacer', botones: true, valor: (f) => f.paso.split(':')[0].replace(/ \(.*$/, '').replace(/ COT-.*$/, '').replace(/ del .*$/, '') }]}
        columnas={[
          { id: 'prioridad', titulo: '#', ancho: '40px', orden: (f) => f.prioridad, render: (f) => <span className="text-text-muted">{f.prioridad}</span> },
          { id: 'nombre', titulo: 'Lead', orden: (f) => f.nombre, render: (f) => <div><Link href={`/leads/${f.leadId}`} className="font-medium hover:underline">{f.nombre}</Link><p className="text-[11px] text-text-muted">{ETAPA[f.etapa] || f.etapa}</p></div> },
          { id: 'valor', titulo: 'Valor', alinear: 'der', orden: (f) => f.valor ?? -1, render: (f) => <span title={f.valorOrigen} className={f.valor == null ? 'text-text-muted' : 'tabular-nums'}>{f.valor == null ? 'Sin dato' : usd(f.valor)}</span> },
          { id: 'dias', titulo: 'Sin escribir', alinear: 'der', orden: (f) => f.diasSinContacto ?? 999, render: (f) => <span className="tabular-nums">{f.diasSinContacto == null ? '—' : `${f.diasSinContacto} d`}</span> },
          { id: 'paso', titulo: 'Qué hacer hoy', render: (f) => <div><p>{f.paso}</p>{f.bloqueado ? <p className="text-[11px] text-red-700 inline-flex items-center gap-1"><Phone size={11} /> WhatsApp bloqueado: llamar al {telVisible(f.telefono)}</p> : f.ultimoEnvio ? <p className="text-[11px] text-text-muted">{f.ultimoEnvio.estado === 'fallido' ? `El último mensaje no salió: llamar al ${telVisible(f.telefono)}` : `Último mensaje enviado el ${f.ultimoEnvio.at.slice(0, 10)}, sin confirmar entrega`}</p> : null}</div> },
        ]}
        acciones={(f) => <button onClick={() => abrir(f)} className="rounded-lg border border-border px-3 py-1.5 text-xs hover:bg-surface-hover">Ver mensaje</button>}
        vacio="No hay leads para cerrar hoy: todos tienen su siguiente paso con fecha."
      />

      <div className="rounded-xl border border-border bg-white p-5">
        <h3 className="font-semibold text-sm inline-flex items-center gap-2"><Phone size={14} /> Llamadas de reactivación <Ayuda termino="llamadas_reactivacion" /></h3>
        <p className="mt-1 text-xs text-text-muted">Leads de abril a octubre con $30.000 o más, o en cotizado, videollamada o negociación. El guion lleva el precio vigente del catálogo, nunca el que se le dio antes.</p>
        {!llamadas ? <div className="py-6 flex justify-center"><Loader2 className="animate-spin text-text-muted" /></div> : (
          <ListaPro<FilaLlamada>
            id="llamadas-reactivacion" items={llamadas} clave={(f) => f.leadId} nombrePlural="llamadas" buscar={(f) => `${f.nombre} ${f.pidio}`}
            ordenInicial={{ columna: 'valor', desc: true }}
            columnas={[
              { id: 'nombre', titulo: 'Lead', orden: (f) => f.nombre, render: (f) => <div><Link href={`/leads/${f.leadId}`} className="font-medium hover:underline">{f.nombre}</Link><p className="text-[11px] text-text-muted">{telVisible(f.telefono)} · {ETAPA[f.etapa] || f.etapa}</p></div> },
              { id: 'pidio', titulo: 'Qué pidió', render: (f) => <span className="text-xs">{f.pidio}</span>, ocultarMovil: true },
              { id: 'valor', titulo: 'Valor que dio', alinear: 'der', orden: (f) => f.valor ?? -1, render: (f) => <span title={f.valorOrigen} className="tabular-nums">{f.valor == null ? 'Sin dato' : usd(f.valor)}</span> },
              { id: 'ultimo', titulo: 'Último contacto', alinear: 'der', orden: (f) => f.ultimoContacto || '', render: (f) => <span className="text-xs">{f.ultimoContacto ? f.ultimoContacto.slice(0, 10) : '—'}</span>, ocultarMovil: true },
            ]}
            acciones={(f) => <button onClick={() => { setLlamada(f); setVolver(''); setNotaLlamada('') }} className="rounded-lg border border-border px-3 py-1.5 text-xs hover:bg-surface-hover">Guion y resultado</button>}
            vacio="No hay leads grandes pendientes de llamada."
          />
        )}
      </div>

      {llamada && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-6" onClick={() => setLlamada(null)}>
          <div className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <p className="text-xs text-text-muted">{llamada.pidio} · {llamada.valor == null ? 'sin valor conocido' : `${usd(llamada.valor)} (${llamada.valorOrigen})`}</p>
            <h4 className="mt-1 font-semibold">{llamada.nombre} · <a href={`tel:+${(llamada.telefono || '').replace(/\D/g, '')}`} className="text-accent">{telVisible(llamada.telefono)}</a></h4>
            <ol className="mt-3 grid gap-2 text-sm list-decimal pl-5">{llamada.guion.map((g, i) => <li key={i}>{g}</li>)}</ol>
            <p className="mt-2 text-[11px] text-text-muted">Precio: {llamada.precio.texto}.</p>
            <textarea value={notaLlamada} onChange={(e) => setNotaLlamada(e.target.value)} rows={2} placeholder="Nota de la llamada (opcional)" className="mt-4 w-full rounded-lg border border-border p-2 text-sm" />
            <div className="mt-3 grid grid-cols-3 gap-2">
              {([['contesto', 'Contestó'], ['interesado', 'Interesado'], ['no', 'No por ahora']] as const).map(([r, t]) => (
                <button key={r} disabled={trabajando} onClick={() => accion({ accion: 'llamada', lead_id: llamada.leadId, resultado: r, nota: notaLlamada })} className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-surface-hover disabled:opacity-60">{t}</button>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2">
              <input type="date" value={volver} onChange={(e) => setVolver(e.target.value)} className="flex-1 rounded-lg border border-border px-3 py-2 text-sm" />
              <button disabled={trabajando || !volver} onClick={() => accion({ accion: 'llamada', lead_id: llamada.leadId, resultado: 'volver', volver: `${volver}T14:00:00Z`, nota: notaLlamada })} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-sm disabled:opacity-50"><CalendarClock size={14} /> Volver a llamar</button>
            </div>
          </div>
        </div>
      )}

      {abierta && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-6" onClick={() => setAbierta(null)}>
          <div className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <p className="text-xs text-text-muted">{ETAPA[abierta.etapa] || abierta.etapa} · {abierta.valor == null ? 'sin valor conocido' : `${usd(abierta.valor)} (${abierta.valorOrigen})`}</p>
            <h4 className="mt-1 font-semibold">{abierta.nombre}</h4>
            <p className="mt-1 text-sm">{abierta.paso}</p>
            {abierta.bloqueado ? (
              <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                <p className="font-medium inline-flex items-center gap-1"><Phone size={14} /> WhatsApp bloqueado: llamar</p>
                <p className="mt-1">{telVisible(abierta.telefono)}. No escribió en las últimas 24 h y Meta no está entregando plantillas: el mensaje no llegaría.</p>
              </div>
            ) : (
              <>
                <label className="mt-4 block text-xs text-text-muted">Mensaje ({abierta.ventanaAbierta ? 'escribió hace menos de 24 h: sale como texto' : 'sale como plantilla de WhatsApp, con costo'}) <Ayuda termino="ventana_24h" /></label>
                <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={5} className="mt-1 w-full rounded-lg border border-border p-3 text-sm" />
                <button disabled={trabajando} onClick={() => accion({ accion: 'enviar', lead_id: abierta.leadId, texto })} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"><Send size={14} /> Dale: enviar</button>
              </>
            )}
            <div className="mt-4 flex items-center gap-2 border-t border-border pt-4">
              <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="flex-1 rounded-lg border border-border px-3 py-2 text-sm" />
              <button disabled={trabajando || !fecha} onClick={() => accion({ accion: 'posponer', lead_id: abierta.leadId, fecha: `${fecha}T14:00:00Z` })} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-sm disabled:opacity-50"><CalendarClock size={14} /> Siguiente paso</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
