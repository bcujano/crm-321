'use client'

// Kit Reels Inmo IA (lib/kit-reels): antes de pagar explica cuál versión le conviene a cada quien; después de pagar pide la elección,
// la confirma («Elegiste A. No se puede cambiar.») y recién ahí se entrega esa versión. Byron, 19-nov: «una sola vez, no puede tener las dos».
import { useState } from 'react'
import { Check, Loader2 } from 'lucide-react'
import { VERSIONES_KIT, type VersionKit } from '@/lib/kit-reels/kit'
import type { ColoresRegistro } from './Registro'

function Tarjeta({ v, colores: c, elegida, onClick }: { v: VersionKit; colores: ColoresRegistro; elegida?: boolean; onClick?: () => void }) {
  const x = VERSIONES_KIT[v]
  const cuerpo = (
    <>
      <p className="text-xs" style={{ color: c.suave, fontWeight: 600 }}>VERSIÓN {x.letra}</p>
      <p className="mt-0.5" style={{ fontWeight: 600 }}>{x.nombre}</p>
      <p className="mt-2 text-sm">{x.para}</p>
      <p className="mt-2 text-xs" style={{ fontWeight: 600 }}>Necesitas</p>
      <ul className="mt-1 space-y-0.5 text-xs" style={{ color: c.suave }}>{x.necesitas.map((n) => <li key={n}>· {n}</li>)}</ul>
      <p className="mt-2 text-xs" style={{ fontWeight: 600 }}>Qué sale</p>
      <p className="mt-0.5 text-xs" style={{ color: c.suave }}>{x.sale}</p>
      <p className="mt-2 text-xs" style={{ fontWeight: 600 }}>Límites</p>
      <p className="mt-0.5 text-xs" style={{ color: c.suave }}>{x.limites}</p>
    </>
  )
  const estilo = { borderColor: elegida ? c.boton : c.borde, background: '#fff', boxShadow: elegida ? `0 0 0 2px ${c.boton}` : undefined }
  return onClick
    ? <button type="button" onClick={onClick} aria-pressed={elegida} className="flex w-full flex-col items-start justify-start rounded-xl border p-4 text-left" style={estilo}><span className="block w-full">{cuerpo}</span></button>
    : <div className="rounded-xl border p-4" style={estilo}>{cuerpo}</div>
}

/** Antes de pagar: las dos versiones lado a lado y la regla de la elección única. */
export function CompararKit({ colores: c }: { colores: ColoresRegistro }) {
  return (
    <div className="mb-4 space-y-3">
      <p className="text-sm" style={{ fontWeight: 600 }}>¿Cuál te conviene?</p>
      <div className="grid gap-3 sm:grid-cols-2"><Tarjeta v="a" colores={c} /><Tarjeta v="b" colores={c} /></div>
      <p className="rounded-xl border p-3 text-xs" style={{ borderColor: c.borde, background: '#fff' }}>
        <b>Eliges una sola versión, después del pago, y no se cambia.</b> Cada compra da una versión, no las dos. Las cuentas de IA (ChatGPT,
        Claude, voces) son tuyas y las pagas tú: el kit no trae ninguna. Licencia de uso personal, sin reventa.
      </p>
    </div>
  )
}

/** Después de pagar: elegir A o B, confirmar y recibir el archivo. */
export function ElegirKit({ pase, compra, colores: c, listo }: { pase: string; compra: string; colores: ColoresRegistro; listo: () => void }) {
  const [v, setV] = useState<VersionKit | null>(null)
  const [confirmando, setConfirmando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const enviar = async () => {
    if (!v) return
    setEnviando(true); setError('')
    try {
      const r = await fetch('/api/publico/pagina/kit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pase, compra, version: v, confirmo: true }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error || 'No se pudo guardar tu elección.')
      listo()
    } catch (e) { setError(e instanceof Error ? e.message : 'Error'); setConfirmando(false) } finally { setEnviando(false) }
  }
  return (
    <div className="mt-3 space-y-3">
      <p className="text-sm" style={{ fontWeight: 600 }}>Elige tu versión. Es una sola vez: no se puede cambiar ni recibir las dos.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Tarjeta v="a" colores={c} elegida={v === 'a'} onClick={() => { setV('a'); setConfirmando(false) }} />
        <Tarjeta v="b" colores={c} elegida={v === 'b'} onClick={() => { setV('b'); setConfirmando(false) }} />
      </div>
      {v && !confirmando && (
        <button onClick={() => setConfirmando(true)} className="flex min-h-[48px] w-full items-center justify-center rounded-xl text-base" style={{ background: c.boton, color: c.botonTexto, fontWeight: 600 }}>
          Quiero la versión {VERSIONES_KIT[v].letra}
        </button>
      )}
      {v && confirmando && (
        <div className="rounded-xl border p-3" style={{ borderColor: c.boton, background: '#fff' }} role="alertdialog" aria-label="Confirmar versión">
          <p className="text-sm">Elegiste la versión <b>{VERSIONES_KIT[v].letra} · {VERSIONES_KIT[v].nombre}</b>. <b>No se puede cambiar.</b> ¿Confirmas?</p>
          <div className="mt-3 flex gap-2">
            <button onClick={enviar} disabled={enviando} className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl text-sm disabled:opacity-60" style={{ background: c.boton, color: c.botonTexto, fontWeight: 600 }}>
              {enviando ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} Sí, confirmo la {VERSIONES_KIT[v].letra}
            </button>
            <button onClick={() => setConfirmando(false)} disabled={enviando} className="min-h-[44px] rounded-xl border px-4 text-sm" style={{ borderColor: c.borde }}>Volver</button>
          </div>
        </div>
      )}
      {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
    </div>
  )
}

export const etiquetaVersion = (v: VersionKit) => `Versión ${VERSIONES_KIT[v].letra} · ${VERSIONES_KIT[v].nombre} (definitiva)`
