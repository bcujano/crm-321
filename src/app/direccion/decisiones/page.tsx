'use client'

// DIRECCIÓN → DECISIONES (Byron, 2026-11-22: «necesito hablar solo contigo»; regla 12). Todo lo que Byron tiene que decidir o hacer, en una
// lista corta y visual: tres tarjetas con el conteo, y cada decisión con su título, una línea de contexto, la recomendación y tres botones
// grandes. Lo resuelto se tacha y baja; lo nuevo entra arriba. Se actualiza sola cada 20 s (el servidor lee la base, nunca el navegador).
import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Clock, Loader2, RotateCcw, X } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import ListaPro from '@/components/ListaPro'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'
import { lecturasDecisiones } from '@/lib/lecturas-decisiones'
import { NOMBRE_URGENCIA, resuelta, URGENCIAS, type Decision, type EstadoDecision, type Urgencia } from '@/lib/direccion/decisiones'

interface Datos { decisiones: Decision[]; conteo: Record<Urgencia, number>; error: string | null; puedeResponder: boolean; leido: string }
const COLOR: Record<Urgencia, { tarjeta: string; chip: string; punto: string }> = {
  hoy: { tarjeta: 'border-red-200 bg-red-50 text-red-800', chip: 'bg-red-100 text-red-700', punto: 'bg-red-500' },
  decidir: { tarjeta: 'border-amber-200 bg-amber-50 text-amber-800', chip: 'bg-amber-100 text-amber-800', punto: 'bg-amber-500' },
  sin_apuro: { tarjeta: 'border-emerald-200 bg-emerald-50 text-emerald-800', chip: 'bg-emerald-100 text-emerald-700', punto: 'bg-emerald-500' },
}
const CADA_MS = 20000

export default function DecisionesPage() {
  const [d, setD] = useState<Datos | null>(null)
  const [notas, setNotas] = useState<Record<number, string>>({})
  const [ocupado, setOcupado] = useState<number | null>(null)
  const [filtro, setFiltro] = useState<Urgencia | ''>('')
  const vivo = useRef(true)

  const cargar = useCallback(async () => {
    try { const r = await acaFetch<Datos>('/api/direccion/decisiones'); if (vivo.current) setD(r) } catch (e) { if (vivo.current && !d) toast.error((e as Error).message) }
  }, [d])
  // Se actualiza sola: cada 20 s mientras la pestaña está a la vista, y al volver a ella
  useEffect(() => {
    vivo.current = true
    cargar()
    const t = setInterval(() => { if (document.visibilityState === 'visible') cargar() }, CADA_MS)
    const alVolver = () => { if (document.visibilityState === 'visible') cargar() }
    document.addEventListener('visibilitychange', alVolver)
    return () => { vivo.current = false; clearInterval(t); document.removeEventListener('visibilitychange', alVolver) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const responder = async (x: Decision, estado: EstadoDecision) => {
    setOcupado(x.numero)
    // Se ve al instante; si el servidor falla, se vuelve a leer
    setD((v) => v && { ...v, decisiones: v.decisiones.map((y) => (y.numero === x.numero ? { ...y, estado, nota: notas[x.numero] ?? y.nota } : y)) })
    try { await acaFetch('/api/direccion/decisiones', { body: { numero: x.numero, estado, nota: notas[x.numero] } }); await cargar() }
    catch (e) { toast.error((e as Error).message); await cargar() } finally { setOcupado(null) }
  }

  if (!d) return <div className="p-6 text-sm text-text-muted"><Loader2 className="mr-2 inline animate-spin" size={16} />Cargando decisiones…</div>
  const items = d.decisiones.filter((x) => !filtro || (x.urgencia === filtro && !resuelta(x)))
  const grupoDe = (x: Decision) => (resuelta(x) ? 'Resueltas' : x.estado === 'despues' ? 'Para después' : 'Por decidir')

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6">
      <PageHeader eyebrow="Dirección" title={<>Decisiones <Ayuda termino="decision_direccion" /></>} subtitle="Lo que te toca decidir o hacer. Toca Sí, No o Después." />

      {d.error && <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">No pude leer las decisiones ahora mismo. Se vuelve a intentar sola en unos segundos.</div>}

      <div className="mb-4 grid grid-cols-3 gap-2 sm:gap-3">
        {URGENCIAS.map((u) => (
          <button key={u} onClick={() => setFiltro(filtro === u ? '' : u)} aria-pressed={filtro === u}
            className={`rounded-2xl border p-3 text-left transition sm:p-4 ${COLOR[u].tarjeta} ${filtro === u ? 'ring-2 ring-offset-1 ring-current' : ''}`}>
            <span className="flex items-center gap-1.5 text-xs font-medium sm:text-sm"><span className={`h-2 w-2 rounded-full ${COLOR[u].punto}`} />{NOMBRE_URGENCIA[u]}</span>
            <span className="mt-1 block font-display text-3xl leading-none sm:text-4xl">{d.conteo[u]}</span>
          </button>
        ))}
      </div>

      <Lecturas items={lecturasDecisiones(d.decisiones)} />

      <ListaPro<Decision> id="direccion-decisiones" items={items} clave={(x) => String(x.numero)} nombrePlural="decisiones" vistaInicial="tarjetas"
        buscar={(x) => `${x.numero} ${x.titulo} ${x.contexto || ''} ${x.recomendacion || ''} ${x.sesion || ''}`}
        agrupar={[{ id: 'estado', titulo: 'Estado', valor: grupoDe, orden: ['Por decidir', 'Para después', 'Resueltas'] }]} agruparInicial="estado"
        vacio={filtro ? `Nada pendiente en «${NOMBRE_URGENCIA[filtro]}».` : 'Nada por decidir.'}
        columnas={[
          { id: 'numero', titulo: '#', render: (x) => <b>{x.numero}</b>, ancho: '50px' },
          { id: 'titulo', titulo: 'Decisión', render: (x) => <span className={resuelta(x) ? 'text-text-muted line-through' : ''}><b>{x.titulo}</b>{x.contexto && <span className="block text-xs text-text-muted">{x.contexto}</span>}</span> },
          { id: 'rec', titulo: <>Recomiendo <Ayuda termino="recomendacion_direccion" /></>, render: (x) => (x.recomendacion ? <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">{x.recomendacion}</span> : '—'), ancho: '160px', ocultarMovil: true },
          { id: 'estado', titulo: 'Respuesta', render: (x) => x.respuesta || '—', ancho: '100px' },
        ]}
        acciones={(x) => d.puedeResponder ? <Botones x={x} ocupado={ocupado === x.numero} responder={responder} chico /> : null}
        tarjeta={(x) => (
          <div className={`flex h-full flex-col gap-3 rounded-2xl border bg-white p-4 shadow-sm ${resuelta(x) ? 'opacity-60' : ''}`}>
            <div className="flex items-start gap-3">
              <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${COLOR[x.urgencia].chip}`}>{x.numero}</span>
              <div className="min-w-0">
                <p className={`font-semibold leading-snug ${resuelta(x) ? 'line-through' : ''}`}>{x.titulo}</p>
                {x.contexto && <p className="mt-0.5 text-sm text-text-muted">{x.contexto}</p>}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {x.recomendacion && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-primary">Recomiendo: {x.recomendacion}</span>}
              <span className={`rounded-full px-2 py-0.5 ${COLOR[x.urgencia].chip}`}>{NOMBRE_URGENCIA[x.urgencia]}</span>
              {x.respuesta && <span className="rounded-full bg-surface-alt px-2 py-0.5 text-text-muted">Tu respuesta: {x.respuesta}</span>}
            </div>
            {d.puedeResponder && !resuelta(x) && <input value={notas[x.numero] ?? x.nota ?? ''} onChange={(e) => setNotas({ ...notas, [x.numero]: e.target.value })} maxLength={200}
              placeholder="Nota (opcional)" className="w-full rounded-lg border border-border px-3 py-2 text-sm" />}
            {resuelta(x) && x.nota && <p className="text-xs text-text-muted">Nota: {x.nota}</p>}
            {d.puedeResponder && <div className="mt-auto"><Botones x={x} ocupado={ocupado === x.numero} responder={responder} /></div>}
          </div>
        )} />
      <p className="mt-3 text-center text-xs text-text-muted">Se actualiza sola · última lectura {new Date(d.leido).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })}</p>
    </div>
  )
}

function Botones({ x, ocupado, responder, chico }: { x: Decision; ocupado: boolean; responder: (x: Decision, e: EstadoDecision) => void; chico?: boolean }) {
  if (resuelta(x)) return <button disabled={ocupado} onClick={() => responder(x, 'pendiente')} className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text"><RotateCcw size={13} />Deshacer</button>
  const b = chico ? 'px-2.5 py-1.5 text-xs' : 'min-h-[48px] flex-1 text-base'
  return (
    <div className={`flex gap-2 ${chico ? '' : 'w-full'}`}>
      <button disabled={ocupado} onClick={() => responder(x, 'si')} className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 font-semibold text-white disabled:opacity-50 ${b}`}><Check size={chico ? 13 : 18} />Sí</button>
      <button disabled={ocupado} onClick={() => responder(x, 'no')} className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 font-semibold text-white disabled:opacity-50 ${b}`}><X size={chico ? 13 : 18} />No</button>
      <button disabled={ocupado || x.estado === 'despues'} onClick={() => responder(x, 'despues')} className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-white font-semibold disabled:opacity-50 ${b}`}><Clock size={chico ? 13 : 18} />Después</button>
    </div>
  )
}
