'use client'

// Seguimientos → Control: todo lo que está vencido, en pausa, dado de baja o fallido, con la causa y el botón para resolverlo ahí mismo.
// Cada número es una cuenta sobre la cola real (regla C). Los botones solo los usa un administrador.
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, CalendarClock, Clock, Loader2, Pause, Rocket, Send, UserX, X } from 'lucide-react'
import ListaPro from '@/components/ListaPro'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { acaFetch } from '@/lib/academy/cliente'
import { useVivo } from '@/lib/useVivo'
import { toast } from '@/lib/toast'
import type { Lectura } from '@/lib/hoy-lectura'

type Causa = 'baja' | 'pausa' | 'horario' | 'atrasado' | 'en_cola'
interface Venc { id: string; lead_id: string; nombre: string; telefono: string; etapa: string; programado: string; minutos: number; paso: number; secuencia: string | null; causa: Causa }
interface Pausa { lead_id: string; nombre: string; telefono: string; etapa: string; hasta: string }
interface Baja { lead_id: string; nombre: string; telefono: string; etapa: string; cuando: string | null; motivo: string | null }
interface Fallo { clave: string; tipo: 'envio' | 'fila'; id: string; lead_id: string; nombre: string; telefono: string; plantilla: string; cuando: string; en_pausa: boolean; codigo: string; que: string; hacer: string; reintentar: boolean }
interface Estado {
  ahora: string; ventana: { abierta: boolean; desde: number; hasta: number }; oleada: { proxima: string; elegibles: number }
  por_enviar: number; por_causa: Record<Causa, number>; vencidos: Venc[]; pausas: Pausa[]; bajas: Baja[]; fallidos: Fallo[]
}

const CAUSA: Record<Causa, { texto: string; clase: string; ayuda: string }> = {
  horario: { texto: 'Espera el horario de envío', clase: 'bg-sky-100 text-sky-800', ayuda: 'Salen solos cuando abre el horario de envío.' },
  en_cola: { texto: 'Sale en el próximo ciclo', clase: 'bg-emerald-100 text-emerald-800', ayuda: 'Venció hace pocos minutos: el sistema revisa cada 10.' },
  atrasado: { texto: 'Atrasado: revisar', clase: 'bg-red-100 text-red-800', ayuda: 'Debió salir y no salió. Envíalo ahora o revisa el flujo de envío.' },
  pausa: { texto: 'Lead en pausa', clase: 'bg-amber-100 text-amber-800', ayuda: 'El lead pidió esperar. No se le escribe hasta que termine la pausa.' },
  baja: { texto: 'Lead dado de baja', clase: 'bg-slate-200 text-slate-700', ayuda: 'Pidió no ser contactado. Conviene cancelar este mensaje.' },
}
const fh = (iso: string) => new Date(iso).toLocaleString('es-EC', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Guayaquil' })
const fd = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('es-EC', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Guayaquil' }) : '—')
const boton = 'inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs hover:border-accent disabled:opacity-50'

export default function ControlSeguimiento({ esAdmin }: { esAdmin: boolean }) {
  const [d, setD] = useState<Estado | null>(null)
  const [ocupado, setOcupado] = useState('')
  const [vista, setVista] = useState<'vencidos' | 'pausas' | 'bajas' | 'fallidos'>('vencidos')
  const cargar = useCallback(() => acaFetch<Estado>('/api/seguimiento/control').then(setD), [])
  useVivo(cargar, 30000)
  useEffect(() => { cargar().catch((e) => toast.error((e as Error).message)) }, [cargar])

  const actuar = async (cuerpo: Record<string, unknown>, clave: string, ok: (r: any) => string, confirmar?: string) => {
    if (confirmar && !window.confirm(confirmar)) return
    setOcupado(clave)
    try { const r = await acaFetch<any>('/api/seguimiento/control', { body: cuerpo }); toast.success(ok(r)); await cargar() } catch (e) { toast.error((e as Error).message) } finally { setOcupado('') }
  }
  if (!d) return <p className="flex items-center gap-2 text-sm text-text-muted"><Loader2 size={14} className="animate-spin" /> Cargando…</p>

  const c = d.por_causa
  const total = Object.values(c).reduce((a, b) => a + b, 0)
  const enviables = d.vencidos.filter((v) => v.causa === 'atrasado' || v.causa === 'en_cola').map((v) => v.id)
  const mañana9 = () => { const x = new Date(); x.setUTCHours(14, 0, 0, 0); if (x <= new Date()) x.setUTCDate(x.getUTCDate() + 1); return x.toISOString() }
  const lecturas: Lectura[] = []
  if (c.atrasado) lecturas.push({ titulo: `${c.atrasado} seguimiento(s) atrasados dentro del horario`, texto: 'Debieron salir hace más de 20 minutos y no salieron. Pulsa «Enviar los atrasados ahora»; si vuelven a quedarse, el flujo de envío de n8n puede estar detenido.', fuente: 'Cola de seguimientos pendientes con fecha anterior a ahora', tono: 'alerta', para: 'Gerencia comercial', cruzar: { texto: 'Seguimientos → Aprendizaje, para ver el informe de la mañana', href: '/follow-ups' } })
  if (c.horario) lecturas.push({ titulo: `${c.horario} mensaje(s) esperan que abra el horario`, texto: `El envío corre de ${d.ventana.desde}:00 a ${d.ventana.hasta}:00. Nada que hacer: salen solos al abrir.`, fuente: 'Cola de seguimientos y horario de envío', tono: 'dato', para: 'Operación' })
  if (c.baja) lecturas.push({ titulo: `${c.baja} mensaje(s) programados a leads dados de baja`, texto: 'Cancélalos para que la cola quede limpia; no saldrían de todos modos.', fuente: 'Cola de seguimientos y estado de baja del lead', tono: 'alerta', para: 'Operación' })
  if (d.fallidos.length) lecturas.push({ titulo: `${d.fallidos.length} envío(s) fallaron en los últimos 3 días`, texto: 'Un envío fallido es un cliente que no recibió nada. En la pestaña «Fallidos» cada uno trae el motivo de WhatsApp y qué hacer: reintentar casi nunca sirve cuando WhatsApp decide no entregar a alguien que lleva meses sin responder.', fuente: 'Seguimientos con estado fallido', tono: 'alerta', para: 'Operación' })

  const Kpi = ({ icono, etiqueta, valor, nota, tono = '' }: { icono: React.ReactNode; etiqueta: string; valor: React.ReactNode; nota?: string; tono?: string }) => (
    <div className="rounded-xl border border-border bg-white p-3"><p className="flex items-center gap-1.5 text-[11px] text-text-muted">{icono}{etiqueta}</p><p className={`mt-1 text-2xl font-semibold tabular-nums ${tono}`}>{valor}</p>{nota && <p className="text-[11px] text-text-muted">{nota}</p>}</div>
  )

  return (
    <div className="grid gap-4">
      <div className="rounded-xl border border-border bg-white p-4 text-xs text-text-muted">
        <b className="text-text">Control del seguimiento.</b> Aquí ves qué está vencido y <b className="text-text">por qué</b>, quién está en pausa o dio de baja y qué falló, con el botón para resolverlo. El envío corre de {d.ventana.desde}:00 a {d.ventana.hasta}:00 (hora de Ecuador) y ahora mismo está{' '}
        <b className={d.ventana.abierta ? 'text-emerald-700' : 'text-sky-700'}>{d.ventana.abierta ? 'abierto' : 'cerrado'}</b>. Se actualiza solo cada 30 segundos.
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi icono={<AlertTriangle size={12} />} etiqueta="Vencidos" valor={total} nota="hora pasada, aún sin salir" tono={c.atrasado ? 'text-red-600' : ''} />
        <Kpi icono={<Clock size={12} />} etiqueta="Atrasados (revisar)" valor={c.atrasado} nota="más de 20 min dentro del horario" tono={c.atrasado ? 'text-red-600' : ''} />
        <Kpi icono={<Pause size={12} />} etiqueta="Leads en pausa" valor={d.pausas.length} nota="vuelven solos al terminar" />
        <Kpi icono={<UserX size={12} />} etiqueta="Bajas definitivas" valor={d.bajas.length} />
        <Kpi icono={<CalendarClock size={12} />} etiqueta="Por enviar" valor={d.por_enviar} nota="programados a futuro" />
      </div>

      <Lecturas items={lecturas} titulo="¿Qué hay que resolver en la cola?" />

      <div className="rounded-xl border border-border bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="inline-flex items-center gap-2 text-sm font-semibold"><Rocket size={14} /> Oleada de inscripción <Ayuda termino="oleada" /></p>
          <p className="text-xs text-text-muted">Próxima automática: <b className="text-text">{fh(d.oleada.proxima)}</b> · {d.oleada.elegibles} leads esperando turno</p>
        </div>
        {esAdmin && <div className="mt-3 flex flex-wrap gap-2">
          {[35, 70].map((n) => <button key={n} disabled={!!ocupado || !d.oleada.elegibles} onClick={() => actuar({ accion: 'lanzar_oleada', cantidad: n }, `o${n}`, (r) => `${r.inscritos} leads inscritos${r.fuera_de_horario ? ' (saldrán al abrir el horario)' : ''}`, `¿Inscribir ahora hasta ${n} leads en el seguimiento? Saldrán con un minuto de diferencia.`)} className={boton}>{ocupado === `o${n}` ? <Loader2 size={11} className="animate-spin" /> : <Rocket size={11} />} Lanzar oleada de {n} ahora</button>)}
        </div>}
      </div>

      <div className="flex flex-wrap gap-2">
        {([['vencidos', `Vencidos (${total})`], ['pausas', `En pausa (${d.pausas.length})`], ['bajas', `Bajas (${d.bajas.length})`], ['fallidos', `Fallidos (${d.fallidos.length})`]] as const).map(([id, n]) => (
          <button key={id} onClick={() => setVista(id)} className={`rounded-lg px-3 py-1.5 text-sm font-medium ${vista === id ? 'bg-accent text-white' : 'bg-surface-alt text-text-muted hover:text-text'}`}>{n}</button>
        ))}
      </div>

      {vista === 'vencidos' && (
        <div className="grid gap-3">
          <p className="text-xs text-text-muted"><Ayuda termino="seguimiento_vencido" /> Cada fila dice la causa. Solo «Atrasado» pide acción.</p>
          {esAdmin && <div className="flex flex-wrap gap-2">
            <button disabled={!!ocupado || !enviables.length} onClick={() => actuar({ accion: 'enviar_ahora', ids: enviables }, 'ea', (r) => `${r.adelantados} adelantado(s)${r.fuera_de_horario ? ': el horario está cerrado, saldrán al abrir' : ''}`, `¿Enviar ahora ${enviables.length} seguimiento(s)? Salen con un minuto de diferencia.`)} className={boton}>{ocupado === 'ea' ? <Loader2 size={11} className="animate-spin" /> : <Send size={11} />} Enviar los atrasados ahora ({enviables.length})</button>
            <button disabled={!!ocupado || !c.baja} onClick={() => actuar({ accion: 'cancelar', ids: d.vencidos.filter((v) => v.causa === 'baja').map((v) => v.id) }, 'cb', (r) => `${r.cancelados} cancelado(s)`, '¿Cancelar los mensajes de leads dados de baja?')} className={boton}><X size={11} /> Cancelar los de bajas ({c.baja})</button>
          </div>}
          <ListaPro<Venc> id="seguimiento-control-vencidos" items={d.vencidos} clave={(v) => v.id} nombrePlural="seguimientos vencidos" buscar={(v) => `${v.nombre} ${v.telefono} ${v.secuencia}`} placeholderBuscar="Buscar lead o secuencia…" ordenInicial={{ columna: 'prog', desc: false }}
            filtros={[{ id: 'causa', titulo: 'Causa', botones: true, valor: (v) => v.causa, etiqueta: (x) => CAUSA[x as Causa]?.texto || x }]}
            columnas={[
              { id: 'lead', titulo: 'Lead', render: (v) => <Link href={`/leads/${v.lead_id}`} className="font-medium underline-offset-2 hover:underline">{v.nombre}</Link>, orden: (v) => v.nombre },
              { id: 'paso', titulo: 'Paso', ocultarMovil: true, render: (v) => <span className="text-xs text-text-muted">{v.secuencia || 'manual'} · {v.paso}</span> },
              { id: 'prog', titulo: 'Debía salir', render: (v) => <span className="text-xs tabular-nums">{fh(v.programado)}</span>, orden: (v) => v.programado },
              { id: 'causa', titulo: 'Causa', render: (v) => <span title={CAUSA[v.causa].ayuda} className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${CAUSA[v.causa].clase}`}>{CAUSA[v.causa].texto}</span> },
            ]}
            acciones={esAdmin ? (v) => (
              <div className="flex flex-wrap justify-end gap-1.5">
                {v.causa !== 'baja' && <button disabled={!!ocupado} onClick={() => actuar({ accion: 'enviar_ahora', id: v.id }, v.id, (r) => (r.adelantados ? 'Adelantado' : 'No se puede: el lead está en pausa o baja'))} className={boton}><Send size={11} /> Ahora</button>}
                <button disabled={!!ocupado} onClick={() => actuar({ accion: 'reprogramar', id: v.id, fecha: mañana9() }, v.id, () => 'Reprogramado para las 9:00')} className={boton}><CalendarClock size={11} /> Mañana 9:00</button>
                <button disabled={!!ocupado} onClick={() => actuar({ accion: 'cancelar', id: v.id }, v.id, () => 'Cancelado')} className={boton}><X size={11} /> Cancelar</button>
              </div>) : undefined}
            vacio="Nada vencido: todo al día." />
        </div>
      )}

      {vista === 'pausas' && (
        <div className="grid gap-2">
          <p className="text-xs text-text-muted"><Ayuda termino="lead_en_pausa" /> La pausa termina sola en la fecha indicada.</p>
          <ListaPro<Pausa> id="seguimiento-control-pausas" items={d.pausas} clave={(p) => p.lead_id} nombrePlural="leads en pausa" buscar={(p) => `${p.nombre} ${p.telefono}`} ordenInicial={{ columna: 'hasta' }}
            columnas={[
              { id: 'lead', titulo: 'Lead', render: (p) => <Link href={`/leads/${p.lead_id}`} className="font-medium underline-offset-2 hover:underline">{p.nombre}</Link>, orden: (p) => p.nombre },
              { id: 'etapa', titulo: 'Etapa', ocultarMovil: true, render: (p) => <span className="text-xs text-text-muted">{p.etapa}</span> },
              { id: 'hasta', titulo: 'Termina', render: (p) => <span className="text-xs tabular-nums">{fd(p.hasta)}</span>, orden: (p) => p.hasta },
            ]}
            acciones={esAdmin ? (p) => <button disabled={!!ocupado} onClick={() => actuar({ accion: 'reanudar', lead_id: p.lead_id }, p.lead_id, () => 'Pausa terminada: su seguimiento sigue ahora', `¿Terminar la pausa de ${p.nombre} ahora?`)} className={boton}>Reanudar ahora</button> : undefined}
            vacio="Ningún lead en pausa." />
        </div>
      )}

      {vista === 'bajas' && (
        <div className="grid gap-2">
          <p className="text-xs text-text-muted"><Ayuda termino="baja_lead" /> Son bajas definitivas: pidieron no ser contactados por segunda vez, o dirección lo ordenó.</p>
          <ListaPro<Baja> id="seguimiento-control-bajas" items={d.bajas} clave={(b) => b.lead_id} nombrePlural="bajas" buscar={(b) => `${b.nombre} ${b.telefono} ${b.motivo}`} ordenInicial={{ columna: 'cuando', desc: true }}
            columnas={[
              { id: 'lead', titulo: 'Lead', render: (b) => <Link href={`/leads/${b.lead_id}`} className="font-medium underline-offset-2 hover:underline">{b.nombre}</Link>, orden: (b) => b.nombre },
              { id: 'cuando', titulo: 'Desde', render: (b) => <span className="text-xs tabular-nums">{fd(b.cuando)}</span>, orden: (b) => b.cuando || '' },
              { id: 'motivo', titulo: 'Qué escribió', ocultarMovil: true, render: (b) => <span className="line-clamp-2 max-w-md text-xs text-text-muted">{b.motivo || '—'}</span> },
            ]}
            acciones={esAdmin ? (b) => <button disabled={!!ocupado} onClick={() => actuar({ accion: 'reactivar_baja', lead_id: b.lead_id }, b.lead_id, () => 'Lead reactivado en el seguimiento', `¿Reactivar a ${b.nombre}? Pidió no ser contactado: hazlo solo si volvió a escribir o hay un acuerdo con esa persona.`)} className={boton}>Reactivar</button> : undefined}
            vacio="Ninguna baja definitiva." />
        </div>
      )}

      {vista === 'fallidos' && (
        <div className="grid gap-2">
          <p className="text-xs text-text-muted">Mensajes que WhatsApp <b>no entregó</b>, con el motivo y qué hacer. Se revisan cada pocos minutos.</p>
          <ListaPro<Fallo> id="seguimiento-control-fallidos" items={d.fallidos} clave={(f) => f.clave} nombrePlural="envíos fallidos" buscar={(f) => `${f.nombre} ${f.telefono} ${f.plantilla} ${f.codigo}`} ordenInicial={{ columna: 'cuando', desc: true }}
            filtros={[{ id: 'codigo', titulo: 'Motivo', botones: true, valor: (f) => f.codigo || 'otro', etiqueta: (v) => (v === 'otro' ? 'Otro' : `Código ${v}`) }]}
            columnas={[
              { id: 'lead', titulo: 'Lead', render: (f) => <Link href={`/leads/${f.lead_id}`} className="font-medium underline-offset-2 hover:underline">{f.nombre}</Link>, orden: (f) => f.nombre },
              { id: 'plantilla', titulo: 'Mensaje', ocultarMovil: true, render: (f) => <span className="text-xs text-text-muted">{f.plantilla}</span> },
              { id: 'cuando', titulo: 'Cuándo', render: (f) => <span className="text-xs tabular-nums">{fh(f.cuando)}</span>, orden: (f) => f.cuando },
              { id: 'motivo', titulo: 'Qué pasó y qué hacer', render: (f) => <div className="max-w-xl text-xs"><p>{f.que}</p><p className="mt-0.5 font-medium text-text">{f.hacer}</p></div> },
            ]}
            acciones={esAdmin ? (f) => (
              <div className="flex flex-wrap justify-end gap-1.5">
                {f.tipo === 'fila' && <button disabled={!!ocupado} onClick={() => actuar({ accion: 'reintentar', id: f.id }, f.clave, () => 'Reintento programado')} className={boton}>Reintentar</button>}
                {f.tipo === 'envio' && !f.en_pausa && <button disabled={!!ocupado} onClick={() => actuar({ accion: 'pausar', lead_id: f.lead_id, dias: 30, motivo: `WhatsApp no entregó (${f.codigo || 'error'})` }, f.clave, () => 'Lead en pausa 30 días', `¿Dejar descansar a ${f.nombre} 30 días? Su seguimiento sigue después.`)} className={boton}><Pause size={11} /> Pausar 30 días</button>}
                {f.en_pausa && <span className="text-[11px] text-amber-700">ya en pausa</span>}
              </div>) : undefined}
            vacio="Ningún envío falló en los últimos 3 días." />
        </div>
      )}
    </div>
  )
}
