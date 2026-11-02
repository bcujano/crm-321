'use client'

// La cotización formal en la ficha del lead: la última versión, sus opciones con totales, lo que falta confirmar
// y los botones para abrirla o bajar el PDF. Todo sale de la tabla `cotizaciones` (ver lib/cotizacion.ts).
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { FileText, Download, Star, AlertTriangle, CheckCircle2 } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { fetchCotizaciones } from '@/lib/api'
import { ESTADOS_COTIZACION, opcionRecomendada, pendientesDe, totalesOpcion, usd, type Cotizacion } from '@/lib/cotizacion'
import { descargarCotizacionPDF } from '@/lib/cotizacion-pdf'
import { BotonCobrar } from '@/components/cobros/CobrosLead'
import type { Lead } from '@/types'

export function CotizacionFicha({ lead }: { lead: Lead }) {
  const [lista, setLista] = useState<Cotizacion[] | null>(null)
  useEffect(() => { fetchCotizaciones(lead.id).then((r) => setLista(r.cotizaciones)).catch(() => setLista([])) }, [lead.id])
  if (!lista?.length) return null

  const c = lista[0]
  const pendientes = pendientesDe(c)
  // «Cobrar» propone el total de la opción recomendada, o el primer hito si se paga por hitos; se ajusta con motivo.
  const rec = opcionRecomendada(c)
  const tRec = rec ? totalesOpcion(rec, c) : null
  const hito = tRec?.hitos[0]
  const fecha = new Date(`${c.fecha}T12:00:00`).toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <div className="bg-white rounded-xl p-6 border border-border">
      <div className="flex flex-wrap items-center gap-2 mb-1">
        <FileText size={16} className="text-accent" />
        <h3 className="font-semibold">Cotización {c.numero}</h3>
        <span className={`text-[11px] font-semibold rounded-full px-2 py-0.5 ${c.estado === 'borrador' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>{ESTADOS_COTIZACION[c.estado]}</span>
        <Ayuda termino="cotizacion_estado" />
        {lista.length > 1 && <span className="text-xs text-text-muted">· {lista.length} versiones</span>}
      </div>
      <p className="text-xs text-text-muted mb-4">{c.titulo ? `${c.titulo} · ` : ''}{fecha} · vigencia {c.validez_dias} días</p>

      <div className="grid sm:grid-cols-2 gap-3 mb-4">
        {c.opciones.map((o, n) => {
          const t = totalesOpcion(o, c)
          return (
            <div key={o.id} className={`rounded-lg border p-3 ${o.recomendada ? 'border-accent/40 bg-accent/5' : 'border-border'}`}>
              <p className="text-sm font-medium">{c.opciones.length > 1 ? `${String.fromCharCode(65 + n)} · ` : ''}{o.nombre}{o.recomendada && <Star size={11} className="inline ml-1 -mt-0.5 text-accent fill-current" />}</p>
              <p className="text-lg font-bold">{usd(t.total)}</p>
              <p className="text-[11px] text-text-muted">{t.tarjeta != null ? `Con tarjeta ${usd(t.tarjeta)} · ` : ''}IVA {c.iva_modo === 'incluido' ? 'incluido' : 'adicional'}</p>
              {o.resumen && <p className="text-xs text-text-muted mt-1 line-clamp-3">{o.resumen}</p>}
            </div>
          )
        })}
      </div>

      {c.estado === 'borrador' && (
        pendientes.length ? (
          <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 mb-4">
            <p className="text-xs font-semibold text-amber-900 flex items-center gap-1 mb-1"><AlertTriangle size={13} /> {pendientes.length} por confirmar antes de enviarla <Ayuda termino="cotizacion_pendientes" /></p>
            <ul className="text-xs text-amber-900 space-y-0.5 list-disc pl-4">
              {pendientes.slice(0, 6).map((p, i) => <li key={i}>{p.texto}</li>)}
              {pendientes.length > 6 && <li>y {pendientes.length - 6} más (ábrela para verlos todos).</li>}
            </ul>
          </div>
        ) : (
          <p className="text-xs text-emerald-700 flex items-center gap-1 mb-4"><CheckCircle2 size={13} /> Lista para enviar. Al mandarla, márcala como enviada: ahí el lead pasa a «Cotizado».</p>
        )
      )}

      <div className="flex flex-wrap gap-2">
        <Link href={`/cotizacion/${lead.id}?c=${c.id}`} className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium bg-accent text-white rounded-lg hover:bg-accent/90">
          <FileText size={14} /> {c.estado === 'borrador' ? 'Abrir y revisar' : 'Ver cotización'}
        </Link>
        <button onClick={() => descargarCotizacionPDF(c, lead)} className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium bg-surface-alt text-text rounded-lg hover:bg-border">
          <Download size={14} /> PDF
        </button>
        {c.estado !== 'borrador' && tRec && tRec.total > 0 && (
          <BotonCobrar lead={lead} preset={hito && hito.monto > 0 && hito.monto < tRec.total
            ? { concepto: `${hito.nombre} · cotización ${c.numero}`, monto: hito.monto, cotizacionId: c.id, tipo: 'anticipo' }
            : { concepto: `Cotización ${c.numero}${rec?.nombre ? ` · ${rec.nombre}` : ''}`, monto: tRec.total, cotizacionId: c.id }} />
        )}
      </div>
    </div>
  )
}
