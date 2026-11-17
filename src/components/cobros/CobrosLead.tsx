'use client'

// Cobros en la ficha del lead (docs/47 §4): el botón «Cobrar», los cobros creados y lo que se puede hacer con cada uno.
// «Cobrar» arma el enlace y el texto de WhatsApp; nada se le envía al cliente: la persona revisa el texto y lo manda ella.
// La venta (monto, fecha de cierre, etapa y actividad) se registra sola cuando la pasarela confirma el pago.
import { useCallback, useEffect, useState } from 'react'
import { CreditCard, Copy, ExternalLink, Loader2, RefreshCw, X, MessageCircle, CheckCircle2, Undo2, Ban } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { getAuthHeaders } from '@/lib/auth-context'
import { toast } from '@/lib/toast'
import { ESTADOS_COBRO, FORMAS_COBRO, TIPOS_COBRO, usd, type Cobro, type FormaCobro, type Linea, type TipoCobro } from '@/lib/cobros/reglas'
import { lecturasCobros } from '@/lib/lecturas-cobros'
import type { Lead } from '@/types'

type CobroVista = Cobro & { enlace: string }
type Item = { linea: Linea; codigo: string; nombre: string; precio: number }
type Reserva = { monto: number; dias: number; reembolso: string | null; promo?: { nombre: string; tanda?: number; reservas_pagadas?: number | null; cupos_quedan?: number | null } | null } | null
export type PresetCobro = { concepto?: string; monto?: number; cotizacionId?: string; tipo?: TipoCobro }

async function pedir<T>(url: string, cuerpo?: unknown): Promise<T> {
  const r = await fetch(url, { method: cuerpo ? 'POST' : 'GET', headers: { ...(await getAuthHeaders()), 'Content-Type': 'application/json' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || `Error ${r.status}`)
  return j as T
}

const lineaDe = (lead: Lead): Linea => (['agente_ia', 'crm_ia', 'capacitacion'].includes(lead.service_type) ? 'aiuda' : '321')
const telefonoWa = (t: string | null | undefined) => {
  let n = String(t || '').replace(/\D/g, '')
  if (n.startsWith('0') && n.length === 10) n = '593' + n.slice(1)
  return n
}
const COLOR: Record<string, string> = { pendiente: 'bg-amber-100 text-amber-800', pagado: 'bg-emerald-100 text-emerald-800', por_verificar: 'bg-red-100 text-red-800', cancelado: 'bg-gray-100 text-gray-600', reembolsado: 'bg-gray-100 text-gray-600' }

/** Botón suelto (p. ej. en la cotización): abre el mismo formulario con el monto ya puesto. */
export function BotonCobrar({ lead, preset, alCrear, className }: { lead: Lead; preset?: PresetCobro; alCrear?: () => void; className?: string }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <>
      <button onClick={() => setAbierto(true)} className={className || 'inline-flex items-center gap-2 px-3 py-2 text-sm font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-700'}>
        <CreditCard size={14} /> Cobrar
      </button>
      {abierto && <FormularioCobro lead={lead} preset={preset} cerrar={() => setAbierto(false)} alCrear={() => { alCrear?.(); window.dispatchEvent(new Event('cobros:cambio')) }} />}
    </>
  )
}

export function CobrosLead({ lead }: { lead: Lead }) {
  const [datos, setDatos] = useState<{ cobros: CobroVista[]; formas: FormaCobro[]; reserva: Reserva; falta_migracion?: boolean } | null>(null)
  const [ocupado, setOcupado] = useState<string | null>(null)
  const [texto, setTexto] = useState<{ cobro: CobroVista; texto: string } | null>(null)
  const cargar = useCallback(() => pedir<NonNullable<typeof datos>>(`/api/cobros?lead_id=${lead.id}`).then(setDatos).catch(() => setDatos({ cobros: [], formas: [], reserva: null })), [lead.id])
  useEffect(() => {
    void cargar()
    const f = () => void cargar()
    window.addEventListener('cobros:cambio', f)
    return () => window.removeEventListener('cobros:cambio', f)
  }, [cargar])

  const accion = async (c: CobroVista, a: string, extra: Record<string, unknown> = {}) => {
    setOcupado(c.id + a)
    try {
      if (a === 'texto') { const r = await pedir<{ texto: string }>('/api/cobros', { accion: 'texto', id: c.id }); setTexto({ cobro: c, texto: r.texto }); return }
      const r = await pedir<{ cobro: Cobro; pagado?: boolean }>('/api/cobros', { accion: a, id: c.id, ...extra })
      if (a === 'verificar') r.pagado ? toast.success('Pago confirmado: la venta quedó registrada.') : toast.info('PayPhone todavía no registra este pago.')
      else toast.success('Listo')
      await cargar()
      if (r.cobro?.estado === 'pagado') window.dispatchEvent(new Event('lead:recargar'))
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Error') } finally { setOcupado(null) }
  }

  if (!datos) return null
  const { cobros } = datos
  return (
    <div className="bg-white rounded-xl p-6 border border-border">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <CreditCard size={16} className="text-accent" />
        <h3 className="font-semibold">Cobros</h3>
        <Ayuda termino="cobro" />
        <div className="ml-auto"><BotonCobrar lead={lead} alCrear={cargar} /></div>
      </div>
      {datos.falta_migracion && <p className="text-xs text-amber-800 bg-amber-50 rounded-lg p-2 mb-3">Falta pegar la migración 097 en Supabase para guardar cobros.</p>}
      <Lecturas items={lecturasCobros(cobros, lead)} className="rounded-lg border border-border mb-3" />
      {!cobros.length ? (
        <p className="text-sm text-text-muted">Todavía no hay cobros. Con «Cobrar» armas el enlace de pago y el mensaje para enviarlo tú.</p>
      ) : (
        <ul className="divide-y divide-border">
          {cobros.map((c) => (
            <li key={c.id} className="py-3 flex flex-wrap items-center gap-x-3 gap-y-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{c.concepto}{c.cuota_n ? ` · cuota ${c.cuota_n}/${c.cuotas_total}` : ''}</p>
                <p className="text-xs text-text-muted">
                  {TIPOS_COBRO[c.tipo]} · {FORMAS_COBRO[c.forma]} · {new Date(c.created_at).toLocaleDateString('es-EC', { day: 'numeric', month: 'short' })}
                  {c.fuente !== 'crm' ? ` · desde ${c.fuente}` : ''}{c.vence_el ? ` · vence ${new Date(`${c.vence_el}T12:00:00`).toLocaleDateString('es-EC', { day: 'numeric', month: 'short' })}` : ''}
                  {c.motivo_ajuste ? ` · ajuste: ${c.motivo_ajuste}` : ''}{c.motivo_reembolso ? ` · reembolso: ${c.motivo_reembolso}` : ''}
                </p>
              </div>
              <span className="text-sm font-semibold">{usd(c.monto)}</span>
              <span className={`text-[11px] font-semibold rounded-full px-2 py-0.5 ${COLOR[c.estado]}`}>{ESTADOS_COBRO[c.estado]}</span>
              <div className="flex gap-1">
                {['pendiente', 'por_verificar'].includes(c.estado) && <>
                  <Icono titulo="Texto para WhatsApp" onClick={() => accion(c, 'texto')} cargando={ocupado === c.id + 'texto'}><MessageCircle size={14} /></Icono>
                  <a href={c.enlace} target="_blank" title="Abrir el enlace de pago" className="p-1.5 rounded hover:bg-surface-alt text-text-muted"><ExternalLink size={14} /></a>
                  {c.forma === 'payphone'
                    ? <Icono titulo="Verificar pago con PayPhone" onClick={() => accion(c, 'verificar')} cargando={ocupado === c.id + 'verificar'}><RefreshCw size={14} /></Icono>
                    : <Icono titulo="Marcar transferencia recibida" onClick={() => confirm(`¿Ya viste ${usd(c.monto)} en el banco con la referencia ${c.referencia}?`) && accion(c, 'pagado')} cargando={ocupado === c.id + 'pagado'}><CheckCircle2 size={14} /></Icono>}
                  <Icono titulo="Cancelar cobro" onClick={() => confirm('¿Cancelar este cobro? El enlace deja de funcionar.') && accion(c, 'cancelar')} cargando={ocupado === c.id + 'cancelar'}><Ban size={14} /></Icono>
                </>}
                {c.estado === 'pagado' && <Icono titulo="Registrar reembolso (hecho en la pasarela)" onClick={() => { const m = prompt('Motivo del reembolso (ya lo hiciste en PayPhone o el banco):'); if (m?.trim()) void accion(c, 'reembolsar', { motivo: m }) }} cargando={ocupado === c.id + 'reembolsar'}><Undo2 size={14} /></Icono>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {texto && <TextoWhatsApp lead={lead} cobro={texto.cobro} texto={texto.texto} cerrar={() => setTexto(null)} />}
    </div>
  )
}

function Icono({ titulo, onClick, cargando, children }: { titulo: string; onClick: () => unknown; cargando?: boolean; children: React.ReactNode }) {
  return <button title={titulo} aria-label={titulo} onClick={onClick} disabled={cargando} className="p-1.5 rounded hover:bg-surface-alt text-text-muted disabled:opacity-50">{cargando ? <Loader2 size={14} className="animate-spin" /> : children}</button>
}

function FormularioCobro({ lead, preset, cerrar, alCrear }: { lead: Lead; preset?: PresetCobro; cerrar: () => void; alCrear: () => void }) {
  const [items, setItems] = useState<Item[]>([])
  const [formas, setFormas] = useState<FormaCobro[]>([])
  const [reserva, setReserva] = useState<Reserva>(null)
  const [f, setF] = useState({
    linea: lineaDe(lead), tipo: (preset?.tipo || 'pago') as TipoCobro, concepto: preset?.concepto || '', monto: preset?.monto ? String(preset.monto) : '',
    base: preset?.monto ?? null as number | null, codigo: '', motivo: '', forma: 'payphone' as FormaCobro,
  })
  const [enviando, setEnviando] = useState(false)
  const [hecho, setHecho] = useState<{ cobro: CobroVista; texto: string } | null>(null)
  useEffect(() => {
    pedir<{ items: Item[] }>('/api/cobros?catalogo=1').then((r) => setItems(r.items)).catch(() => undefined)
    pedir<{ formas: FormaCobro[]; reserva: Reserva }>(`/api/cobros?lead_id=${lead.id}`).then((r) => { setFormas(r.formas); setReserva(r.reserva); if (r.formas.length && !r.formas.includes('payphone')) setF((x) => ({ ...x, forma: r.formas[0] })) }).catch(() => undefined)
  }, [lead.id])

  const monto = Number(f.monto) || 0
  const ajustado = f.base != null && f.base > 0 && Math.round(f.base * 100) !== Math.round(monto * 100)
  const elegir = (codigo: string) => {
    const it = items.find((x) => `${x.linea}:${x.codigo}` === codigo)
    if (!it) return setF({ ...f, codigo: '', base: null })
    setF({ ...f, codigo, linea: it.linea, concepto: it.nombre, monto: String(it.precio), base: it.precio, motivo: '' })
  }
  const tipo = (t: TipoCobro) => {
    if (t === 'reserva' && reserva) setF({ ...f, tipo: t, linea: '321', concepto: f.concepto || 'Reserva de cargotectura', monto: String(reserva.monto), base: reserva.monto, codigo: '' })
    else setF({ ...f, tipo: t })
  }
  const crear = async () => {
    setEnviando(true)
    try {
      const r = await pedir<{ cobro: CobroVista; texto: string }>('/api/cobros', {
        accion: 'crear', lead_id: lead.id, linea: f.linea, tipo: f.tipo, concepto: f.concepto, monto, monto_base: f.base, motivo_ajuste: f.motivo,
        forma: f.forma, codigo_catalogo: f.codigo.split(':')[1] || null, cotizacion_id: preset?.cotizacionId || null,
      })
      setHecho(r); alCrear()
    } catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo crear el cobro') } finally { setEnviando(false) }
  }

  if (hecho) return <TextoWhatsApp lead={lead} cobro={hecho.cobro} texto={hecho.texto} cerrar={cerrar} nuevo />
  const campo = 'w-full px-3 py-2 text-sm border border-border rounded-lg bg-white'
  return (
    <Modal titulo="Cobrar" cerrar={cerrar}>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-text-muted">Línea
            <select value={f.linea} onChange={(e) => setF({ ...f, linea: e.target.value as Linea })} className={campo}><option value="321">321 (inmobiliaria)</option><option value="aiuda">AiUDA (IA)</option></select>
          </label>
          <label className="text-xs text-text-muted"><span className="inline-flex items-center gap-1">Tipo <Ayuda termino="cobro_tipo" /></span>
            <select value={f.tipo} onChange={(e) => tipo(e.target.value as TipoCobro)} className={campo}>
              <option value="pago">Pago</option>{reserva && <option value="reserva">Reserva de cargotectura ({usd(reserva.monto)})</option>}<option value="anticipo">Anticipo</option>
            </select>
          </label>
        </div>
        {/* Conteo INTERNO de la oferta (solo Byron y su equipo): al público solo se le dice «Cupos limitados». */}
        {f.tipo === 'reserva' && reserva?.promo && (
          <p className="rounded-lg bg-surface-alt px-3 py-2 text-xs text-text-muted">
            {reserva.promo.nombre}: {reserva.promo.reservas_pagadas == null ? 'no se pudieron contar las reservas pagadas' : `${reserva.promo.reservas_pagadas} reservas pagadas · quedan ${reserva.promo.cupos_quedan} en la tanda actual de ${reserva.promo.tanda}`}. Solo lo ves tú.
          </p>
        )}
        {f.tipo !== 'reserva' && (
          <label className="block text-xs text-text-muted">Del catálogo (opcional)
            <select value={f.codigo} onChange={(e) => elegir(e.target.value)} className={campo}>
              <option value="">— Escribir a mano —</option>
              {(['321', 'aiuda'] as const).map((l) => (
                <optgroup key={l} label={l === '321' ? 'Catálogo 321' : 'Catálogo AiUDA'}>
                  {items.filter((x) => x.linea === l).map((x) => <option key={`${l}:${x.codigo}`} value={`${l}:${x.codigo}`}>{x.nombre} · {usd(x.precio)}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
        )}
        <label className="block text-xs text-text-muted">Qué se cobra
          <input value={f.concepto} onChange={(e) => setF({ ...f, concepto: e.target.value })} className={campo} placeholder="Visita técnica al terreno" maxLength={200} />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-text-muted">Monto (USD)
            <input type="number" min="0" step="0.01" value={f.monto} onChange={(e) => setF({ ...f, monto: e.target.value })} className={campo} />
            {f.base != null && f.base > 0 && <span className="text-[11px]">{preset?.cotizacionId && !f.codigo ? 'Cotización' : 'Catálogo'}: {usd(f.base)}</span>}
          </label>
          <label className="text-xs text-text-muted"><span className="inline-flex items-center gap-1">Forma de pago <Ayuda termino="cobro_forma" /></span>
            <select value={f.forma} onChange={(e) => setF({ ...f, forma: e.target.value as FormaCobro })} className={campo}>
              {formas.map((x) => <option key={x} value={x}>{FORMAS_COBRO[x]}</option>)}
            </select>
          </label>
        </div>
        {ajustado && (
          <label className="block text-xs text-text-muted"><span className="inline-flex items-center gap-1">Motivo del ajuste <Ayuda termino="cobro_ajuste" /></span>
            <input value={f.motivo} onChange={(e) => setF({ ...f, motivo: e.target.value })} className={campo} placeholder="Por qué cobras otro monto" maxLength={300} />
          </label>
        )}
        {!formas.length && <p className="text-xs text-red-700">No hay ninguna forma de pago configurada.</p>}
        <button onClick={crear} disabled={enviando || !monto || !f.concepto.trim() || !formas.length || (ajustado && !f.motivo.trim())} className="w-full inline-flex justify-center items-center gap-2 py-2.5 text-sm font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50">
          {enviando ? <Loader2 size={14} className="animate-spin" /> : <CreditCard size={14} />} Crear enlace de {monto ? usd(monto) : 'pago'}
        </button>
        <p className="text-[11px] text-text-muted">No se le envía nada al cliente: te damos el enlace y el texto para que lo revises y lo mandes tú.</p>
      </div>
    </Modal>
  )
}

function TextoWhatsApp({ lead, cobro, texto, cerrar, nuevo }: { lead: Lead; cobro: CobroVista; texto: string; cerrar: () => void; nuevo?: boolean }) {
  const [t, setT] = useState(texto)
  const wa = telefonoWa(lead.telefono)
  const copiar = async () => { await navigator.clipboard.writeText(t).catch(() => undefined); toast.success('Texto copiado') }
  return (
    <Modal titulo={nuevo ? 'Enlace listo' : 'Texto para WhatsApp'} cerrar={cerrar}>
      <p className="text-xs text-text-muted mb-2 inline-flex items-center gap-1">Enlace de pago <Ayuda termino="cobro_enlace" /> · {usd(cobro.monto)}</p>
      <p className="text-xs break-all bg-surface-alt rounded p-2 mb-3"><a href={cobro.enlace} target="_blank" className="text-accent">{cobro.enlace}</a></p>
      <textarea value={t} onChange={(e) => setT(e.target.value)} rows={9} className="w-full text-sm border border-border rounded-lg p-3" />
      <div className="flex flex-wrap gap-2 mt-3">
        <button onClick={copiar} className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium bg-surface-alt rounded-lg hover:bg-border"><Copy size={14} /> Copiar</button>
        {wa && <a href={`https://wa.me/${wa}?text=${encodeURIComponent(t)}`} target="_blank" className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"><MessageCircle size={14} /> Abrir WhatsApp para revisarlo y enviarlo</a>}
      </div>
    </Modal>
  )
}

function Modal({ titulo, cerrar, children }: { titulo: string; cerrar: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={cerrar}>
      <div className="bg-white rounded-xl w-full max-w-md p-5 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center mb-4"><h3 className="font-semibold">{titulo}</h3><button onClick={cerrar} className="ml-auto p-1 rounded hover:bg-surface-alt" aria-label="Cerrar"><X size={16} /></button></div>
        {children}
      </div>
    </div>
  )
}
