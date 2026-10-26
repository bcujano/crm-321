'use client'

// Compra suelta (elegir forma de pago) y «Mis compras» de la página personal. Sirve a cualquier tema.
import { useCallback, useEffect, useState } from 'react'
import { Download, Loader2, X } from 'lucide-react'
import type { Idioma } from '@/lib/pagina/tipos'
import { formatoUSD } from '@/lib/pagina/precios'
import type { ColoresRegistro } from './Registro'

const T = {
  es: { titulo: 'Elige cómo pagar', payphone: 'Tarjeta (PayPhone)', paypal: 'PayPal', transferencia: 'Transferencia bancaria', cerrar: 'Cerrar',
    trTexto: 'Transfiere a esta cuenta y envía el comprobante por WhatsApp con tu referencia. Te entregamos apenas lo confirmemos:', referencia: 'Referencia',
    misCompras: 'Mis compras', vacio: 'Todavía no tienes compras.', descargar: 'Descargar', estado: { creado: 'Esperando el pago', pagado: 'Pagado · preparando', por_verificar: 'Verificando el pago', cancelado: 'Cancelado', entregado: 'Entregado', error_entrega: 'Pagado · lo estamos preparando' } as Record<string, string>,
    nombres: { INFORME_LOTE: 'Informe del lote', VISITA_PRESENCIAL: 'Visita presencial' } as Record<string, string> },
  en: { titulo: 'Choose how to pay', payphone: 'Card (PayPhone)', paypal: 'PayPal', transferencia: 'Bank transfer', cerrar: 'Close',
    trTexto: 'Transfer to this account and send the receipt on WhatsApp with your reference. We deliver as soon as we confirm it:', referencia: 'Reference',
    misCompras: 'My purchases', vacio: 'No purchases yet.', descargar: 'Download', estado: { creado: 'Awaiting payment', pagado: 'Paid · preparing', por_verificar: 'Verifying payment', cancelado: 'Cancelled', entregado: 'Delivered', error_entrega: 'Paid · preparing' } as Record<string, string>,
    nombres: { INFORME_LOTE: 'Lot report', VISITA_PRESENCIAL: 'On-site visit' } as Record<string, string> },
}

function Hoja({ titulo, cerrar, colores, children }: { titulo: string; cerrar: () => void; colores: ColoresRegistro; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 sm:items-center" role="dialog" aria-modal="true" aria-label={titulo} onClick={cerrar}>
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl p-6 sm:max-w-md sm:rounded-3xl" style={{ background: colores.fondo, color: colores.texto }} onClick={(e) => e.stopPropagation()}>
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 className="text-2xl" style={{ fontWeight: 460, letterSpacing: '-0.02em' }}>{titulo}</h2>
          <button onClick={cerrar} aria-label="Cerrar" className="p-2" style={{ color: colores.suave }}><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Comprar({ pase, codigo, detalle, idioma, colores, whatsapp, cerrar }: {
  pase: string; codigo: string; detalle: Record<string, unknown>; idioma: Idioma; colores: ColoresRegistro; whatsapp: string; cerrar: () => void
}) {
  const t = T[idioma], c = colores
  const [formas, setFormas] = useState<string[] | null>(null)
  const [cargando, setCargando] = useState('')
  const [error, setError] = useState('')
  const [tr, setTr] = useState<{ texto: string; referencia: string; monto: number } | null>(null)
  useEffect(() => { fetch('/api/publico/pagina/comprar').then((r) => r.json()).then((j) => setFormas(j.formas || [])).catch(() => setFormas(['transferencia'])) }, [])
  const pagar = async (forma: string) => {
    setError(''); setCargando(forma)
    try {
      const r = await fetch('/api/publico/pagina/comprar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pase, codigo, detalle, forma }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error || 'Error')
      if (j.url) { window.location.href = j.url; return }
      if (j.transferencia) setTr({ ...j.transferencia, monto: j.monto })
    } catch (e) { setError(e instanceof Error ? e.message : 'Error') } finally { setCargando('') }
  }
  return (
    <Hoja titulo={t.titulo} cerrar={cerrar} colores={c}>
      {!formas ? <Loader2 className="animate-spin" /> : tr ? (
        <div className="space-y-3 text-sm">
          <p style={{ color: c.suave }}>{t.trTexto}</p>
          <p className="rounded-xl border p-3" style={{ borderColor: c.borde, background: '#fff' }}>{tr.texto}</p>
          <p>{t.referencia}: <b>{tr.referencia}</b> · <b>{formatoUSD(tr.monto, idioma)}</b></p>
          {whatsapp && <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Comprobante de pago · ${tr.referencia}`)}`} target="_blank" rel="noopener" className="flex min-h-[48px] items-center justify-center rounded-xl text-base" style={{ background: c.boton, color: c.botonTexto }}>WhatsApp</a>}
        </div>
      ) : (
        <div className="space-y-2">
          {formas.map((f) => (
            <button key={f} onClick={() => pagar(f)} disabled={!!cargando} className="flex min-h-[52px] w-full items-center justify-between rounded-xl border px-4 text-base disabled:opacity-60" style={{ borderColor: c.borde, background: '#fff' }}>
              {t[f as 'payphone' | 'paypal' | 'transferencia']} {cargando === f && <Loader2 size={16} className="animate-spin" />}
            </button>
          ))}
        </div>
      )}
      {error && <p className="mt-4 text-sm text-red-700" role="alert">{error}</p>}
    </Hoja>
  )
}

interface Compra { id: string; codigo: string; monto: number; forma: string; estado: string; referencia: string; created_at: string; descarga: string | null }

export function MisCompras({ pase, idioma, colores, cerrar }: { pase: string; idioma: Idioma; colores: ColoresRegistro; cerrar: () => void }) {
  const t = T[idioma], c = colores
  const [compras, setCompras] = useState<Compra[] | null>(null)
  const cargar = useCallback(async () => {
    const r = await fetch('/api/publico/pagina/compras', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pase }) })
    const j = await r.json().catch(() => ({}))
    setCompras(j.compras || [])
  }, [pase])
  useEffect(() => { void cargar() }, [cargar])
  // Mientras haya algo pagado sin entregar, se vuelve a mirar cada 8 s (el informe tarda unos segundos en armarse).
  useEffect(() => {
    if (!compras?.some((x) => ['creado', 'pagado', 'por_verificar'].includes(x.estado))) return
    const id = setInterval(() => { void cargar() }, 8000)
    return () => clearInterval(id)
  }, [compras, cargar])
  return (
    <Hoja titulo={t.misCompras} cerrar={cerrar} colores={c}>
      {!compras ? <Loader2 className="animate-spin" /> : !compras.length ? <p className="text-sm" style={{ color: c.suave }}>{t.vacio}</p> : (
        <div className="space-y-3">
          {compras.map((x) => (
            <div key={x.id} className="rounded-xl border p-4" style={{ borderColor: c.borde, background: '#fff' }}>
              <div className="flex items-start justify-between gap-3">
                <div><p style={{ fontWeight: 500 }}>{t.nombres[x.codigo] || x.codigo}</p><p className="text-xs" style={{ color: c.suave }}>{x.referencia} · {formatoUSD(Number(x.monto), idioma)}</p></div>
                <span className="shrink-0 text-xs" style={{ color: c.suave }}>{t.estado[x.estado] || x.estado}</span>
              </div>
              {x.descarga && <a href={x.descarga} target="_blank" rel="noopener" className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm" style={{ background: c.boton, color: c.botonTexto }}><Download size={15} /> {t.descargar}</a>}
            </div>
          ))}
        </div>
      )}
    </Hoja>
  )
}
