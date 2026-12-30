'use client'

// Compra suelta (elegir forma de pago) y «Mis compras» de la página personal. Sirve a cualquier tema.
import { useCallback, useEffect, useState } from 'react'
import { CalendarClock, Check, Download, Loader2, Upload, X } from 'lucide-react'
import { AGENDABLES } from '@/lib/pagina/agenda'
import { DIAGNOSTICO_IA, PAQUETE, REVISION } from '@/lib/pagina/diagnostico'
import type { Idioma, ItemCatalogo } from '@/lib/pagina/tipos'
import { PRODUCTOS, type Campo } from '@/lib/pagina/pedidos'
import { formatoUSD } from '@/lib/pagina/precios'
import { masImpuestos } from '@/lib/pagina/impuestos'
import type { ColoresRegistro } from './Registro'
import { CompararKit, ElegirKit, etiquetaVersion } from './KitReels'
import { KIT_REELS, type VersionKit } from '@/lib/kit-reels/kit'

const T = {
  es: { titulo: 'Elige cómo pagar', payphone: 'Tarjeta (PayPhone)', paypal: 'PayPal', transferencia: 'Transferencia bancaria', cerrar: 'Cerrar',
    trTexto: 'Transfiere a esta cuenta y envía el comprobante por WhatsApp con tu referencia. Te entregamos apenas lo confirmemos:', referencia: 'Referencia',
    trPasos: 'Transfiere desde tu banco a esta cuenta:', trDescripcion: 'En la descripción o el concepto escribe', trCorreo: 'En «correo del beneficiario» (o «enviar aviso a») escribe',
    trAuto: 'Apenas tu banco nos avisa, tu compra se confirma sola y te llega aquí y por WhatsApp.', trFoto: 'Subir la foto del comprobante', trFotoLista: 'Comprobante recibido',
    trMonto: 'Monto exacto',
    misCompras: 'Mis compras', vacio: 'Todavía no tienes compras.', descargar: 'Descargar', estado: { creado: 'Esperando el pago', pagado: 'Pagado · preparando', por_verificar: 'Verificando el pago', cancelado: 'Cancelado', entregado: 'Entregado', error_entrega: 'Pagado · lo estamos preparando' } as Record<string, string>,
    nombres: { INFORME_LOTE: 'Informe del predio', VISITA_PRESENCIAL: 'Visita presencial' } as Record<string, string> },
  en: { titulo: 'Choose how to pay', payphone: 'Card (PayPhone)', paypal: 'PayPal', transferencia: 'Bank transfer', cerrar: 'Close',
    trTexto: 'Transfer to this account and send the receipt on WhatsApp with your reference. We deliver as soon as we confirm it:', referencia: 'Reference',
    trPasos: 'Transfer from your bank to this account:', trDescripcion: 'In the description or concept, write', trCorreo: 'In «beneficiary email» (or «send notice to»), write',
    trAuto: 'As soon as your bank notifies us, your purchase confirms itself and reaches you here and on WhatsApp.', trFoto: 'Upload the receipt photo', trFotoLista: 'Receipt received',
    trMonto: 'Exact amount',
    misCompras: 'My purchases', vacio: 'No purchases yet.', descargar: 'Download', estado: { creado: 'Awaiting payment', pagado: 'Paid · preparing', por_verificar: 'Verifying payment', cancelado: 'Cancelled', entregado: 'Delivered', error_entrega: 'Paid · preparing' } as Record<string, string>,
    nombres: { INFORME_LOTE: 'Property report', VISITA_PRESENCIAL: 'On-site visit' } as Record<string, string> },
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
  const [tr, setTr] = useState<{ texto: string; referencia: string; correo: string; monto: number; compra: string } | null>(null)
  useEffect(() => { fetch(`/api/publico/pagina/comprar?codigo=${encodeURIComponent(codigo)}`).then((r) => r.json()).then((j) => setFormas(j.formas || [])).catch(() => setFormas(['transferencia'])) }, [])
  // Lo publicado «+ imp.» muestra el total de cada forma de pago (lo calcula el servidor, el mismo que cobra).
  const [totales, setTotales] = useState<Record<string, { total: number }>>({})
  useEffect(() => {
    if (!masImpuestos(codigo)) return
    fetch('/api/publico/pagina/comprar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pase, codigo, detalle, accion: 'revisar' }) })
      .then((r) => r.json()).then((j) => setTotales(j.totales || {})).catch(() => undefined)
  }, [])
  const pagar = async (forma: string) => {
    setError(''); setCargando(forma)
    try {
      const r = await fetch('/api/publico/pagina/comprar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pase, codigo, detalle, forma }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error || 'Error')
      if (j.url) { window.location.href = j.url; return }
      if (j.transferencia) setTr({ ...j.transferencia, monto: j.monto, compra: j.compra })
    } catch (e) { setError(e instanceof Error ? e.message : 'Error') } finally { setCargando('') }
  }
  return (
    <Hoja titulo={t.titulo} cerrar={cerrar} colores={c}>
      {!formas ? <Loader2 className="animate-spin" /> : tr ? (tr.correo ? (
        // Confirmación sola con el aviso del banco (doc 35 §20): el código y el correo son lo que permite reconocer el pago.
        <div className="space-y-3 text-sm">
          <p style={{ color: c.suave }}>{t.trPasos}</p>
          <p className="rounded-xl border p-3" style={{ borderColor: c.borde, background: '#fff' }}>{tr.texto}</p>
          <p>{t.trMonto}: <b className="text-base">{formatoUSD(tr.monto, idioma)}</b></p>
          <p>{t.trDescripcion}: <b className="select-all rounded-md px-2 py-0.5 font-mono text-base tracking-wider" style={{ background: c.boton, color: c.botonTexto }}>{tr.referencia}</b></p>
          <p>{t.trCorreo}: <b className="select-all break-all">{tr.correo}</b></p>
          <p style={{ color: c.suave }}>{t.trAuto}</p>
          <Comprobante pase={pase} compra={tr.compra} t={t} colores={c} />
        </div>
      ) : (
        <div className="space-y-3 text-sm">
          <p style={{ color: c.suave }}>{t.trTexto}</p>
          <p className="rounded-xl border p-3" style={{ borderColor: c.borde, background: '#fff' }}>{tr.texto}</p>
          <p>{t.referencia}: <b>{tr.referencia}</b> · <b>{formatoUSD(tr.monto, idioma)}</b></p>
          {whatsapp && <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Comprobante de pago · ${tr.referencia}`)}`} target="_blank" rel="noopener" className="flex min-h-[48px] items-center justify-center rounded-xl text-base" style={{ background: c.boton, color: c.botonTexto }}>WhatsApp</a>}
        </div>
      )) : (
        <div className="space-y-2">
          {formas.map((f) => (
            <button key={f} onClick={() => pagar(f)} disabled={!!cargando} className="flex min-h-[52px] w-full items-center justify-between rounded-xl border px-4 text-base disabled:opacity-60" style={{ borderColor: c.borde, background: '#fff' }}>
              {t[f as 'payphone' | 'paypal' | 'transferencia']} {cargando === f ? <Loader2 size={16} className="animate-spin" /> : totales[f] && <b>{formatoUSD(totales[f].total, idioma)}</b>}
            </button>
          ))}
        </div>
      )}
      {error && <p className="mt-4 text-sm text-red-700" role="alert">{error}</p>}
    </Hoja>
  )
}

/** Sube la foto del comprobante directo a Storage con una URL firmada por el servidor. */
function Comprobante({ pase, compra, t, colores: c }: { pase: string; compra: string; t: (typeof T)['es']; colores: ColoresRegistro }) {
  const [estado, setEstado] = useState<'' | 'subiendo' | 'listo'>('')
  const [error, setError] = useState('')
  const api = async (cuerpo: Record<string, unknown>) => {
    const r = await fetch('/api/publico/pagina/comprobante', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pase, compra, ...cuerpo }) })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(j.error || 'Error')
    return j
  }
  const subir = async (f: File | undefined) => {
    if (!f) return
    setError(''); setEstado('subiendo')
    try {
      const { url, path } = await api({ accion: 'firmar', mime: f.type })
      // Mismo formato que usa supabase-js (uploadToSignedUrl) para subir un archivo a una URL firmada.
      const cuerpo = new FormData()
      cuerpo.append('cacheControl', '3600')
      cuerpo.append('', f)
      const r = await fetch(url, { method: 'PUT', body: cuerpo, headers: { 'x-upsert': 'false' } })
      if (!r.ok) throw new Error('No se pudo subir la foto.')
      await api({ accion: 'listo', path })
      setEstado('listo')
    } catch (e) { setError(e instanceof Error ? e.message : 'Error'); setEstado('') }
  }
  if (estado === 'listo') return <p className="flex items-center gap-2" style={{ fontWeight: 500 }}><Check size={16} /> {t.trFotoLista}</p>
  return (
    <>
      <label className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl text-base" style={{ background: c.boton, color: c.botonTexto }}>
        {estado === 'subiendo' ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />} {t.trFoto}
        <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" disabled={!!estado} onChange={(e) => void subir(e.target.files?.[0])} />
      </label>
      {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
    </>
  )
}

interface Compra { id: string; codigo: string; nombre_es?: string; nombre_en?: string; monto: number; forma: string; estado: string; referencia: string; created_at: string; descarga: string | null; citas?: string[]; pendientes?: number; version_kit?: VersionKit | null }

export function MisCompras({ pase, idioma, colores, cerrar, enfocar }: { pase: string; idioma: Idioma; colores: ColoresRegistro; cerrar: () => void; enfocar?: string | null }) {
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
                <div><p style={{ fontWeight: 500 }}>{(idioma === 'en' ? x.nombre_en : x.nombre_es) || t.nombres[x.codigo] || x.codigo}</p><p className="text-xs" style={{ color: c.suave }}>{x.referencia} · {formatoUSD(Number(x.monto), idioma)}</p></div>
                <span className="shrink-0 text-xs" style={{ color: c.suave }}>{x.codigo === KIT_REELS && !x.version_kit && ['pagado', 'error_entrega'].includes(x.estado) ? (idioma === 'en' ? 'Paid · choose your version' : 'Pagado · elige tu versión') : t.estado[x.estado] || x.estado}</span>
              </div>
              {AGENDABLES[x.codigo] && ['pagado', 'entregado'].includes(x.estado) && (
                <>
                  {(x.citas || []).map((h, i) => (
                    <p key={h} className="mt-3 flex items-center gap-2 text-sm" style={{ fontWeight: 500 }}><CalendarClock size={15} /> {AGENDABLES[x.codigo].sesiones > 1 ? `${i + 1}. ` : ''}{cuandoLocal(h, idioma)}</p>
                  ))}
                  {!!x.pendientes && <Agendar pase={pase} compra={x.id} idioma={idioma} colores={c} abierta={enfocar === x.id} listo={() => void cargar()}
                    serie={AGENDABLES[x.codigo].sesiones > 1 ? { total: AGENDABLES[x.codigo].sesiones, hechas: (x.citas || []).length, cada: AGENDABLES[x.codigo].cada_dias } : null} />}
                </>
              )}
              {x.codigo === KIT_REELS && x.version_kit && <p className="mt-2 text-xs" style={{ color: c.suave }}>{etiquetaVersion(x.version_kit)}</p>}
              {x.codigo === KIT_REELS && !x.version_kit && ['pagado', 'error_entrega'].includes(x.estado) && <ElegirKit pase={pase} compra={x.id} colores={c} listo={() => void cargar()} />}
              {x.descarga && <a href={x.descarga} target="_blank" rel="noopener" className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm" style={{ background: c.boton, color: c.botonTexto }}><Download size={15} /> {x.codigo === DIAGNOSTICO_IA ? TD[idioma].ver : t.descargar}</a>}
              {x.codigo === DIAGNOSTICO_IA && x.descarga && <a href={`?diagnostico=${x.id}`} className="ml-2 mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-sm" style={{ borderColor: c.borde }}>{TD[idioma].siguiente}</a>}
            </div>
          ))}
        </div>
      )}
    </Hoja>
  )
}

const TP = {
  es: { revisar: 'Revisar mi pedido', revisando: 'Revisando con los datos oficiales…', pagar: 'Continuar al pago', total: 'Total', plazo: 'Entrega', inmediata: 'Inmediata, apenas se confirma el pago', elegir: 'Elige…', si: 'Sí', cambiar: 'Cambiar datos', requerido: 'obligatorio' },
  en: { revisar: 'Review my order', revisando: 'Checking against official data…', pagar: 'Continue to payment', total: 'Total', plazo: 'Delivery', inmediata: 'Immediate, as soon as payment is confirmed', elegir: 'Choose…', si: 'Yes', cambiar: 'Edit details', requerido: 'required' },
}

/** Formulario del pedido: pide lo que el producto necesita, lo revisa contra los datos oficiales y recién ahí lleva al pago. */
export function Pedido({ pase, item, idioma, colores, cerrar, continuar }: {
  pase: string; item: ItemCatalogo; idioma: Idioma; colores: ColoresRegistro; cerrar: () => void; continuar: (detalle: Record<string, unknown>) => void
}) {
  const t = TP[idioma], c = colores
  const producto = PRODUCTOS[item.codigo]
  const [valores, setValores] = useState<Record<string, unknown>>(() => Object.fromEntries((producto?.campos || []).filter((x) => x.defecto !== undefined).map((x) => [x.id, x.defecto])))
  const [parroquias, setParroquias] = useState<string[]>([])
  const [revision, setRevision] = useState<{ precio: number; resumen: string } | null>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!producto?.campos.some((x) => x.tipo === 'parroquia')) return
    fetch('/api/publico/pagina/opciones').then((r) => r.json()).then((j) => setParroquias(j.parroquias || [])).catch(() => setParroquias([]))
  }, [producto])
  if (!producto) return null
  const poner = (id: string, v: unknown) => { setValores((x) => ({ ...x, [id]: v })); setRevision(null) }
  const revisar = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setCargando(true)
    try {
      const r = await fetch('/api/publico/pagina/comprar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pase, codigo: item.codigo, detalle: valores, accion: 'revisar' }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error || 'Error')
      setRevision({ precio: Number(j.precio) || 0, resumen: String(j.resumen || '') })
    } catch (e2) { setError(e2 instanceof Error ? e2.message : 'Error') } finally { setCargando(false) }
  }
  const estilo = { borderColor: c.borde, background: '#fff', color: c.texto }
  const campo = (x: Campo) => {
    const etiqueta = idioma === 'en' ? x.en : x.es
    const ayuda = idioma === 'en' ? x.ayuda_en : x.ayuda_es
    const v = valores[x.id]
    const control = x.tipo === 'si_no'
      ? <label className="flex min-h-[44px] items-center gap-3 text-sm"><input type="checkbox" checked={v === true} onChange={(e) => poner(x.id, e.target.checked)} className="h-5 w-5" /> {etiqueta}</label>
      : x.tipo === 'opciones' || x.tipo === 'parroquia'
        ? <select required={x.requerido} value={String(v ?? '')} onChange={(e) => poner(x.id, e.target.value)} className="mt-1 min-h-[48px] w-full rounded-xl border px-3 text-base" style={estilo}>
            <option value="">{t.elegir}</option>
            {x.tipo === 'parroquia' ? parroquias.map((p) => <option key={p} value={p}>{p}</option>) : x.opciones?.map((o) => <option key={o.v} value={o.v}>{idioma === 'en' ? o.en : o.es}</option>)}
          </select>
        : x.tipo === 'largo'
          ? <textarea required={x.requerido} rows={3} maxLength={1500} value={String(v ?? '')} onChange={(e) => poner(x.id, e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-base" style={estilo} />
          : <input required={x.requerido} type={x.tipo === 'numero' ? 'number' : 'text'} inputMode={x.tipo === 'numero' ? 'decimal' : undefined} step="any" min={x.min} max={x.max} value={String(v ?? '')} onChange={(e) => poner(x.id, e.target.value)} className="mt-1 min-h-[48px] w-full rounded-xl border px-3 text-base" style={estilo} />
    return (
      <div key={x.id}>
        {x.tipo !== 'si_no' && <label className="text-sm" style={{ fontWeight: 500 }}>{etiqueta}{x.requerido && <span className="sr-only"> ({t.requerido})</span>}</label>}
        {control}
        {ayuda && <p className="mt-1 text-xs" style={{ color: c.suave }}>{ayuda}</p>}
      </div>
    )
  }
  const plazo = producto.entrega === 'auto' ? t.inmediata : (idioma === 'en' ? producto.plazo_en : producto.plazo_es) || ''
  return (
    <Hoja titulo={idioma === 'en' ? item.nombre_en || item.nombre_es : item.nombre_es} cerrar={cerrar} colores={c}>
      <p className="-mt-2 mb-4 text-sm" style={{ color: c.suave }}>{idioma === 'en' ? item.descripcion_en || item.descripcion_es : item.descripcion_es}</p>
      {item.codigo === KIT_REELS && <CompararKit colores={c} />}
      {revision ? (
        <div className="space-y-4">
          {revision.resumen && <p className="rounded-xl border p-3 text-sm" style={estilo}>{revision.resumen}</p>}
          <p className="flex items-baseline justify-between text-sm"><span style={{ color: c.suave }}>{t.total}</span><b className="text-2xl">{formatoUSD(revision.precio, idioma)}{masImpuestos(item.codigo) ? (idioma === 'en' ? ' + tax' : ' + imp.') : ''}</b></p>
          <p className="text-xs" style={{ color: c.suave }}>{t.plazo}: {plazo}</p>
          <button onClick={() => continuar(valores)} className="flex min-h-[52px] w-full items-center justify-center rounded-xl text-base" style={{ background: c.boton, color: c.botonTexto, fontWeight: 600 }}>{t.pagar}</button>
          <button onClick={() => setRevision(null)} className="w-full text-sm underline underline-offset-4" style={{ color: c.suave }}>{t.cambiar}</button>
        </div>
      ) : (
        <form onSubmit={revisar} className="space-y-4">
          {producto.campos.map(campo)}
          <p className="text-xs" style={{ color: c.suave }}>{t.plazo}: {plazo}</p>
          <button type="submit" disabled={cargando} className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl text-base disabled:opacity-60" style={{ background: c.boton, color: c.botonTexto, fontWeight: 600 }}>
            {cargando ? <><Loader2 size={16} className="animate-spin" /> {t.revisando}</> : t.revisar}
          </button>
        </form>
      )}
      {error && <p className="mt-4 text-sm text-red-700" role="alert">{error}</p>}
    </Hoja>
  )
}

/* ── Agenda automática (doc 35 §19): la persona elige su horario entre los huecos libres del calendario de Byron. ── */
const TA = {
  es: { elegir: 'Elegir mi horario', cargando: 'Buscando horarios libres…', sinHuecos: 'No hay horarios libres en las próximas semanas. Escríbenos por WhatsApp.', direccion: 'Dirección de la visita', confirmar: 'Confirmar', listo: 'Agendada', zona: 'Hora de Ecuador',
    sesion: (n: number, de: number) => `Elegir mi sesión ${n} de ${de}`,
    serie: (faltan: number, cada: number) => faltan > 1 ? `Elige esta sesión; las ${faltan - 1} siguientes se agendan solas cada ${cada} días, a la misma hora si está libre.` : 'Es tu última sesión.' },
  en: { elegir: 'Choose my time', cargando: 'Looking for open times…', sinHuecos: 'No open times in the coming weeks. Message us on WhatsApp.', direccion: 'Visit address', confirmar: 'Confirm', listo: 'Booked', zona: 'Ecuador time',
    sesion: (n: number, de: number) => `Choose my session ${n} of ${de}`,
    serie: (faltan: number, cada: number) => faltan > 1 ? `Choose this session; the next ${faltan - 1} book themselves every ${cada} days, same time when free.` : 'This is your last session.' },
}
const cuandoLocal = (local: string, idioma: Idioma) => new Date(`${local.slice(0, 19)}-05:00`).toLocaleString(idioma === 'es' ? 'es-EC' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'America/Guayaquil' })

function Agendar({ pase, compra, idioma, colores: c, abierta, listo, serie }: {
  pase: string; compra: string; idioma: Idioma; colores: ColoresRegistro; abierta: boolean; listo: () => void; serie: { total: number; hechas: number; cada: number } | null
}) {
  const t = TA[idioma]
  const [ver, setVer] = useState(abierta)
  const [datos, setDatos] = useState<{ huecos: string[]; tipo: string } | null>(null)
  const [dia, setDia] = useState('')
  const [hora, setHora] = useState('')
  const [direccion, setDireccion] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const api = async (cuerpo: Record<string, unknown>) => {
    const r = await fetch('/api/publico/pagina/agenda', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pase, compra, ...cuerpo }) })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(j.error || 'Error')
    return j
  }
  useEffect(() => {
    if (!ver || datos) return
    api({ accion: 'huecos' }).then((j) => { setDatos(j); setDia(j.huecos[0]?.slice(0, 10) || '') }).catch((e) => setError(e.message))
  }, [ver]) // eslint-disable-line react-hooks/exhaustive-deps
  const dias = [...new Set((datos?.huecos || []).map((h) => h.slice(0, 10)))]
  const confirmar = async () => {
    setError(''); setEnviando(true)
    try { await api({ accion: 'reservar', inicio: hora, direccion }); listo() } catch (e) { setError(e instanceof Error ? e.message : 'Error'); setDatos(null); setHora('') } finally { setEnviando(false) }
  }
  const titulo = serie ? t.sesion(serie.hechas + 1, serie.total) : t.elegir
  if (!ver) return <button onClick={() => setVer(true)} className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm" style={{ background: c.boton, color: c.botonTexto }}><CalendarClock size={15} /> {titulo}</button>
  return (
    <div className="mt-3">
      {serie && <p className="mb-2 text-xs" style={{ color: c.suave }}>{t.serie(serie.total - serie.hechas, serie.cada)}</p>}
      {!datos ? (error ? <p className="text-sm text-red-700">{error}</p> : <p className="flex items-center gap-2 text-sm" style={{ color: c.suave }}><Loader2 size={14} className="animate-spin" /> {t.cargando}</p>)
        : !datos.huecos.length ? <p className="text-sm">{t.sinHuecos}</p> : (
          <>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {dias.map((d) => (
                <button key={d} onClick={() => { setDia(d); setHora('') }} className="shrink-0 rounded-xl border px-3 py-2 text-left text-xs capitalize"
                  style={d === dia ? { background: c.boton, color: c.botonTexto, borderColor: c.boton } : { borderColor: c.borde }}>
                  {new Date(`${d}T12:00:00-05:00`).toLocaleDateString(idioma === 'es' ? 'es-EC' : 'en-US', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'America/Guayaquil' })}
                </button>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {datos.huecos.filter((h) => h.startsWith(dia)).map((h) => (
                <button key={h} onClick={() => setHora(h)} className="min-h-[40px] rounded-lg border px-3 text-sm tabular-nums" style={h === hora ? { background: c.boton, color: c.botonTexto, borderColor: c.boton } : { borderColor: c.borde }}>{h.slice(11, 16)}</button>
              ))}
            </div>
            <p className="mt-1 text-xs" style={{ color: c.suave }}>{t.zona}</p>
            {datos.tipo === 'presencial' && <input value={direccion} onChange={(e) => setDireccion(e.target.value)} placeholder={t.direccion} className="mt-3 min-h-[44px] w-full rounded-xl border px-3 text-sm" style={{ borderColor: c.borde }} />}
            {error && <p className="mt-2 text-sm text-red-700" role="alert">{error}</p>}
            <button disabled={!hora || enviando || (datos.tipo === 'presencial' && direccion.trim().length < 6)} onClick={() => void confirmar()} className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm disabled:opacity-50" style={{ background: c.boton, color: c.botonTexto }}>
              {enviando ? <Loader2 size={14} className="animate-spin" /> : <CalendarClock size={15} />} {t.confirmar}{hora ? ` · ${cuandoLocal(hora, idioma)}` : ''}
            </button>
          </>
        )}
    </div>
  )
}


const TD = {
  es: {
    titulo: 'Tu diagnóstico', ver: 'Ver mi diagnóstico', siguiente: 'Siguiente paso', cargando: 'Cargando tu diagnóstico…',
    enCurso: 'Tu diagnóstico todavía se está armando. Si no terminaste el formulario, continúalo aquí:', continuar: 'Continuar mi formulario',
    error: 'Tu diagnóstico no se pudo terminar solo; ya nos llegó el aviso y te lo enviamos por WhatsApp.', sin: 'Todavía no haces tu diagnóstico gratis.',
    revisar: 'Revísalo conmigo en una sesión 1 a 1', revisarTexto: '60 minutos por videollamada: vemos tus números, resolvemos tus dudas y decidimos por dónde empezar. Eliges tu horario apenas pagas.',
    agendar: 'Agendar mi sesión', contratar: 'O contrata tu solución', contratarTexto: (pct: number) => `Pagas el ${pct} % de la implementación para arrancar; el resto y la mensualidad, según tu propuesta. Después eliges la hora de la reunión de arranque.`,
    recomendado: 'Recomendado', implementacion: 'Implementación', mes: 'al mes', semanas: (n: number) => `${n} semanas`, anticipo: (m: string) => `Pagar anticipo · ${m}`,
  },
  en: {
    titulo: 'Your check-up', ver: 'See my check-up', siguiente: 'Next step', cargando: 'Loading your check-up…',
    enCurso: 'Your check-up is still being built. If you did not finish the form, continue here:', continuar: 'Continue my form',
    error: 'Your check-up could not finish on its own; we got the notice and will send it to you on WhatsApp.', sin: 'You have not done your free check-up yet.',
    revisar: 'Review it with me in a 1-on-1 session', revisarTexto: '60 minutes by video call: we go over your numbers, answer your questions and decide where to start. You pick your time right after paying.',
    agendar: 'Book my session', contratar: 'Or hire your solution', contratarTexto: (pct: number) => `You pay ${pct}% of the implementation to start; the rest and the monthly fee as in your proposal. Then you pick the time of the kickoff meeting.`,
    recomendado: 'Recommended', implementacion: 'Implementation', mes: 'per month', semanas: (n: number) => `${n} weeks`, anticipo: (m: string) => `Pay deposit · ${m}`,
  },
}

type SiguientePaso =
  | { estado: 'sin_diagnostico' }
  | { estado: 'en_curso'; formulario: string | null }
  | { estado: 'error'; formulario: string | null }
  | { estado: 'listo'; propuesta: string; recomendado: string | null; anticipo_pct: number; revision: number | null
      paquetes: { nivel: string; nombre: string; setup_total: number; mensual_total: number; semanas: number; anticipo: number }[] }

/** El siguiente paso después del diagnóstico gratis: la sesión pagada para revisarlo (precio según su perfil) o el anticipo de un paquete. */
export function TuDiagnostico({ pase, idioma, colores: c, cerrar, pedir }: {
  pase: string; idioma: Idioma; colores: ColoresRegistro; cerrar: () => void; pedir: (codigo: string, detalle: Record<string, unknown>) => void
}) {
  const t = TD[idioma]
  const [s, setS] = useState<SiguientePaso | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    fetch('/api/publico/pagina/diagnostico', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accion: 'ver', pase }) })
      .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Error'); setS(j) })
      .catch((e) => setError(e instanceof Error ? e.message : 'Error'))
  }, [pase])
  const boton = 'flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 text-base'
  return (
    <Hoja titulo={t.titulo} cerrar={cerrar} colores={c}>
      {error ? <p className="text-sm text-red-700" role="alert">{error}</p> : !s ? <p className="flex items-center gap-2 text-sm" style={{ color: c.suave }}><Loader2 size={14} className="animate-spin" /> {t.cargando}</p>
        : s.estado === 'sin_diagnostico' ? <p className="text-sm">{t.sin}</p>
        : s.estado === 'error' ? <p className="text-sm">{t.error}</p>
        : s.estado === 'en_curso' ? (
          <div className="space-y-3 text-sm"><p style={{ color: c.suave }}>{t.enCurso}</p>{s.formulario && <a href={s.formulario} className={boton} style={{ background: c.boton, color: c.botonTexto }}>{t.continuar}</a>}</div>
        ) : (
          <div className="space-y-5">
            <a href={s.propuesta} target="_blank" rel="noopener" className={boton} style={{ background: c.boton, color: c.botonTexto }}><Download size={16} /> {t.ver}</a>
            {s.revision != null && (
              <div className="rounded-xl border p-4" style={{ borderColor: c.borde, background: '#fff' }}>
                <p style={{ fontWeight: 500 }}>{t.revisar}</p>
                <p className="mt-1 text-sm" style={{ color: c.suave }}>{t.revisarTexto}</p>
                <button onClick={() => pedir(REVISION, {})} className={`${boton} mt-3`} style={{ background: c.boton, color: c.botonTexto }}><CalendarClock size={16} /> {t.agendar} · {formatoUSD(s.revision, idioma)}</button>
              </div>
            )}
            {!!s.paquetes.length && (
              <div>
                <p style={{ fontWeight: 500 }}>{t.contratar}</p>
                <p className="mt-1 text-sm" style={{ color: c.suave }}>{t.contratarTexto(s.anticipo_pct)}</p>
                <div className="mt-3 space-y-3">
                  {s.paquetes.map((p) => (
                    <div key={p.nivel} className="rounded-xl border p-4" style={{ borderColor: p.nivel === s.recomendado ? c.boton : c.borde, background: '#fff' }}>
                      <p style={{ fontWeight: 500 }}>{p.nombre}{p.nivel === s.recomendado && <span className="ml-2 text-xs" style={{ color: c.suave }}>★ {t.recomendado}</span>}</p>
                      <p className="mt-1 text-sm tabular-nums" style={{ color: c.suave }}>{t.implementacion} {formatoUSD(p.setup_total, idioma)} · {formatoUSD(p.mensual_total, idioma)} {t.mes}{p.semanas ? ` · ${t.semanas(p.semanas)}` : ''}</p>
                      <button onClick={() => pedir(PAQUETE, { nivel: p.nivel })} className={`${boton} mt-3 border`} style={p.nivel === s.recomendado ? { background: c.boton, color: c.botonTexto, borderColor: c.boton } : { borderColor: c.borde }}>{t.anticipo(formatoUSD(p.anticipo, idioma))}</button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
    </Hoja>
  )
}
