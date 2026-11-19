'use client'

// Marketing → Publicidad → Lectura diaria (antes: tarea programada de Claude «anuncios-lectura-diaria»; Byron, 2026-11-19).
// El sistema lee la pauta cada mañana y propone por regla fija. Aquí no se apaga ni se enciende nada: eso se hace en el Administrador.
import { useEffect, useState } from 'react'
import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react'
import { fetchLecturaAnuncios, leerAnunciosAhora } from '@/lib/api'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { toast } from '@/lib/toast'
import { costoPorConversacion, type Lectura, type Metricas } from '@/lib/lectura-anuncios-reglas'
import type { Lectura as LecturaR1 } from '@/lib/hoy-lectura'

const usd = (n: number) => '$' + Number(n || 0).toFixed(2)
const fecha = (f: string) => new Date(`${f}T12:00:00`).toLocaleDateString('es-EC', { weekday: 'short', day: 'numeric', month: 'short' })

function lecturas(l: Lectura): LecturaR1[] {
  const out: LecturaR1[] = []
  if (l.pocos_datos) out.push({
    titulo: 'Todavía son pocas conversaciones para decidir por costo',
    texto: 'Con menos de 10 conversaciones en la semana, una diferencia entre anuncios puede ser suerte. Apaga solo lo que gasta sin traer ninguna.',
    fuente: 'Conversaciones de WhatsApp de los últimos 7 días, sumadas en todas las cuentas.', tono: 'dato', para: 'Quien pauta',
  })
  const leads = l.cuentas.flatMap((c) => c.anuncios).reduce((t, a) => t + a.leads_7d, 0)
  const conv = l.conversaciones_7d
  if (conv >= 5 && leads < conv / 2) out.push({
    titulo: 'Meta cuenta más conversaciones que leads en el CRM',
    texto: 'Parte de quienes escribieron por un anuncio no quedó registrada como lead con su anuncio. Revisa que el agente esté guardando de qué anuncio llegó cada persona.',
    fuente: 'Conversaciones de Meta (7 días) frente a leads del CRM con anuncio (7 días).', tono: 'alerta', para: 'Quien pauta',
    cruzar: { texto: 'Leads', href: '/leads' },
  })
  return out
}

function Fila({ nombre, m, extra }: { nombre: React.ReactNode; m: Metricas; extra?: React.ReactNode }) {
  const cpc = costoPorConversacion(m)
  return (
    <tr className="border-b border-border last:border-0">
      <td className="py-1.5 pr-3 text-sm">{nombre}</td>
      <td className="py-1.5 px-2 text-sm tabular-nums text-right">{usd(m.gasto)}</td>
      <td className="py-1.5 px-2 text-sm tabular-nums text-right">{m.impresiones.toLocaleString('es-EC')}</td>
      <td className="py-1.5 px-2 text-sm tabular-nums text-right">{m.clics}</td>
      <td className="py-1.5 px-2 text-sm tabular-nums text-right">{m.conversaciones}</td>
      <td className="py-1.5 px-2 text-sm tabular-nums text-right">{cpc == null ? '—' : usd(cpc)}</td>
      {extra}
    </tr>
  )
}

export function LecturaAnunciosPanel() {
  const [dias, setDias] = useState<{ fecha: string; datos: Lectura }[] | null>(null)
  const [faltaSql, setFaltaSql] = useState(false)
  const [i, setI] = useState(0)
  const [leyendo, setLeyendo] = useState(false)

  const cargar = () => fetchLecturaAnuncios().then((r) => { setDias(r.dias || []); setFaltaSql(!!r.falta_sql) }).catch((e) => toast.error(e.message))
  useEffect(() => { cargar() }, [])

  async function leer() {
    setLeyendo(true)
    try {
      const r = await leerAnunciosAhora()
      if (r.guardada) await cargar()
      else { setDias([{ fecha: new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' }), datos: r.lectura }]); setI(0) }
    } catch (e: any) { toast.error(e.message) }
    setLeyendo(false)
  }

  if (!dias) return <div className="flex items-center gap-2 text-sm text-text-muted p-6"><Loader2 size={16} className="animate-spin" /> Cargando…</div>
  const l = dias[i]?.datos

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {dias.map((d, k) => (
          <button key={d.fecha} onClick={() => setI(k)} className={`rounded-lg border px-3 py-1.5 text-xs ${k === i ? 'border-accent text-accent' : 'border-border text-text-muted hover:text-text'}`}>{fecha(d.fecha)}</button>
        ))}
        <button onClick={leer} disabled={leyendo} className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm hover:border-accent disabled:opacity-50">
          {leyendo ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />} Leer ahora
        </button>
      </div>
      {faltaSql && <p className="text-xs text-amber-700">Falta pegar la migración 111 en Supabase: la lectura se ve, pero no se guarda el historial.</p>}
      {!l && <p className="text-sm text-text-muted">Todavía no hay lecturas. El sistema lee la pauta cada mañana a las 7:00; puedes leerla ahora con el botón.</p>}

      {l && <>
        <Lecturas items={lecturas(l)} />

        <div className="bg-white rounded-xl border border-border p-5">
          <p className="eyebrow mb-3 flex items-center gap-1">Lo que propone el sistema <Ayuda termino="propuesta_pauta" /></p>
          {l.propuestas.length === 0 && <p className="text-sm text-text-muted">Nada que cambiar: ningún anuncio gasta sin traer conversaciones ni está rechazado.</p>}
          <ul className="space-y-2.5">
            {l.propuestas.map((p, k) => (
              <li key={k} className="flex gap-2">
                <span className={`mt-0.5 shrink-0 text-[10px] font-semibold rounded px-1.5 py-0.5 h-fit ${p.tipo === 'alerta' ? 'bg-red-50 text-red-700' : p.tipo === 'apagar' ? 'bg-amber-50 text-amber-800' : 'bg-surface-alt text-text-muted'}`}>
                  {p.tipo === 'alerta' ? 'Alerta' : p.tipo === 'apagar' ? 'Apagar' : 'Revisar'}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium">{p.texto}{p.cuenta && p.tipo !== 'alerta' ? <span className="text-text-muted font-normal"> · {p.cuenta}</span> : null}</p>
                  <p className="text-xs text-text-muted">{p.razon}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="text-xs text-text-muted mt-3">Nada se apaga solo: si estás de acuerdo, hazlo en el Administrador de anuncios.</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white rounded-xl border border-border p-4"><p className="eyebrow">Gasto de ayer</p>
            <p className="text-[1.5rem] font-semibold tabular-nums mt-1">{usd(l.gasto_ayer)}</p>
            {l.techo_diario != null && <p className={`text-xs mt-1 ${l.gasto_ayer > l.techo_diario ? 'text-red-600' : 'text-text-muted'}`}>Techo aprobado: {usd(l.techo_diario)} al día</p>}</div>
          <div className="bg-white rounded-xl border border-border p-4"><p className="eyebrow">Conversaciones (7 días)</p>
            <p className="text-[1.5rem] font-semibold tabular-nums mt-1">{l.conversaciones_7d}</p></div>
          {Object.entries(l.eventos_meta_7d).map(([ev, x]) => (
            <div key={ev} className="bg-white rounded-xl border border-border p-4"><p className="eyebrow flex items-center gap-1">Avisos a Meta: {ev === 'LeadSubmitted' ? 'lead' : ev === 'QualifiedLead' ? 'calificado' : ev === 'Purchase' ? 'venta' : ev} <Ayuda termino="evento_meta" /></p>
              <p className="text-[1.5rem] font-semibold tabular-nums mt-1">{x.enviados}</p>
              {x.fallidos > 0 && <p className="text-xs text-red-600 mt-1">{x.fallidos} sin llegar</p>}</div>
          ))}
        </div>

        {l.cuentas.map((c) => (
          <div key={c.id} className="bg-white rounded-xl border border-border p-5 overflow-x-auto">
            <p className="eyebrow mb-1 flex items-center gap-1.5">{c.nombre}{c.saldo_pendiente && <span className="inline-flex items-center gap-1 text-red-700"><AlertTriangle size={12} /> saldo pendiente</span>}</p>
            {c.error && <p className="text-xs text-red-600 mb-2">No se pudo leer: {c.error}</p>}
            <table className="w-full min-w-[640px]">
              <thead><tr className="text-[11px] text-text-muted text-right">
                <th className="text-left font-normal pb-1">Últimos 7 días</th><th className="font-normal px-2">Gasto</th><th className="font-normal px-2">Impresiones</th>
                <th className="font-normal px-2">Clics</th><th className="font-normal px-2">Conversaciones</th><th className="font-normal px-2">Costo por conversación</th>
                <th className="font-normal px-2">Leads en el CRM</th><th className="font-normal px-2">Calificados</th></tr></thead>
              <tbody>
                {c.anuncios.map((a) => (
                  <Fila key={a.id} m={a.semana}
                    nombre={<>{a.nombre}<span className="block text-[11px] text-text-muted">{a.estado === 'ACTIVE' ? 'Encendido' : a.estado === 'DISAPPROVED' ? 'Rechazado' : a.estado === 'WITH_ISSUES' ? 'Con problemas' : a.estado === 'PENDING_REVIEW' ? 'En revisión' : 'Apagado'} · ayer {usd(a.ayer.gasto)}</span></>}
                    extra={<><td className="py-1.5 px-2 text-sm tabular-nums text-right">{a.leads_7d}</td><td className="py-1.5 px-2 text-sm tabular-nums text-right">{a.calificados_7d}</td></>} />
                ))}
                <Fila nombre={<b>Total de la cuenta</b>} m={c.semana} extra={<><td /><td /></>} />
              </tbody>
            </table>
          </div>
        ))}
      </>}
    </div>
  )
}
