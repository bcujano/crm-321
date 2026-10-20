'use client'

// Detalle de un predio: cuánto vale (avalúo, valor referencial, $/m²), quién es el dueño (con finalidad registrada si es persona natural),
// notas del equipo, estado de tratamiento y los siguientes pasos (consulta de predio, factibilidad, avalúo, lead).
import { useState } from 'react'
import Link from 'next/link'
import { Eye, Loader2, MapPin, Star, X } from 'lucide-react'
import { accionPredioMarcado } from '@/lib/api'
import { getAuthHeaders } from '@/lib/auth-context'
import { toast } from '@/lib/toast'
import Ayuda from '@/components/Ayuda'
import { MapaUbicable } from '@/components/MapaUbicable'
import { ESTADOS_PREDIO, FINALIDADES_PREDIO, type PredioMarcado } from '@/lib/municipio-marcados'

const usd = (n: unknown) => (n || n === 0 ? '$' + Number(n).toLocaleString('es-EC', { maximumFractionDigits: 0 }) : '—')
const m2 = (n: unknown) => (n || n === 0 ? Number(n).toLocaleString('es-EC', { maximumFractionDigits: 0 }) + ' m²' : '—')
const campo = 'w-full rounded-lg border border-border bg-white px-3 py-2 text-sm'

export default function PanelPredio({ predio, origen, marcado, alCambiar, cerrar, verEmpresa }: {
  verEmpresa?: (ruc: string) => void; predio: any; origen: 'catastro' | 'reciclaje'; marcado?: PredioMarcado; alCambiar: () => void; cerrar: () => void
}) {
  const clave = String(predio.clave_catastral || '')
  const [nota, setNota] = useState('')
  const [ocupado, setOcupado] = useState('')
  const [dueno, setDueno] = useState<{ propietario: string; tipo_propietario: string; aviso: string } | null>(null)
  const [pidiendo, setPidiendo] = useState(false)
  const [fin, setFin] = useState('captacion_terreno')
  const [detalle, setDetalle] = useState('')
  const [lead, setLead] = useState(false)
  const [contacto, setContacto] = useState({ nombre: '', telefono: '' })
  const [etiqueta, setEtiqueta] = useState('')
  const [reg, setReg] = useState({ tipo: 'Registro de la Propiedad · gravámenes', texto: '' })

  async function ir(accion: string, extra: Record<string, unknown> = {}, ok?: string) {
    setOcupado(accion)
    try { const d = await accionPredioMarcado({ accion, ...extra }); if (ok) toast.success(ok); alCambiar(); return d } catch (e: any) { toast.error(e.message) } finally { setOcupado('') }
  }
  const marcar = () => ir('marcar', { clave, origen, datos: predio }, 'Predio guardado en «Mis predios marcados»')
  const revelar = async () => {
    const d = await ir('revelar', { clave, finalidad: fin, detalle })
    if (d?.ok) { setDueno(d); setPidiendo(false) }
  }
  const dato = (k: string, v: React.ReactNode, ayuda?: string) => (
    <div className="rounded-lg border border-border bg-surface/50 px-3 py-2"><p className="text-[11px] text-text-muted inline-flex items-center gap-1">{k}{ayuda && <Ayuda termino={ayuda} />}</p><p className="text-sm font-semibold tabular-nums">{v}</p></div>
  )
  const esPN = !!predio.propietario_oculto

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={cerrar}>
      <aside className="h-full w-full max-w-xl overflow-y-auto bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="eyebrow inline-flex items-center gap-1"><MapPin size={13} /> Predio {clave}</p>
            <h2 className="mt-0.5 text-lg font-semibold">{predio.parroquia || 'Quito'}{predio.direccion ? ` · ${predio.direccion}` : ''}</h2>
          </div>
          <button onClick={cerrar} aria-label="Cerrar" className="text-text-muted hover:text-text"><X size={18} /></button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          {dato('Terreno', m2(predio.area_terreno_m2))}
          {dato('Construcción', m2(predio.area_construccion_m2))}
          {dato('Avalúo municipal', usd(predio.avaluo_total), 'avaluo_municipal')}
          {dato('Valor referencial del suelo', usd(predio.valor_referencial_aiva), 'valor_referencial_suelo')}
          {dato('$/m² aplicado al predio', usd(predio.valor_m2_terreno_municipal))}
          {dato('$/m² del sector (AIVA)', usd(predio.valor_m2_aiva))}
        </div>
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Esto es <b>valor oficial del Municipio</b>, no precio de mercado. Para saber cuánto vale de verdad hace falta un avalúo con comparables.
          {' '}<Link href={`/mercado/avaluo?clave=${clave}`} className="font-medium underline">Hacer avalúo de mercado</Link>
        </p>

        {predio.propiedad_horizontal && <p className="mt-2 rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-900">Es propiedad horizontal: el catastro registra una unidad dentro de un lote compartido. El avalúo es de la unidad, pero el área del terreno es la del lote entero, así que el valor referencial sale inflado. No lo uses solo.</p>}
        <div className="mt-4 grid gap-1.5 text-sm">
          <p><span className="text-text-muted">Destino:</span> {predio.destino || predio.tipo || '—'}{predio.derechos_y_acciones ? ' · derechos y acciones' : ''}{predio.propiedad_horizontal ? ' · propiedad horizontal' : ''}</p>
          {(predio.frente_m || predio.fondo_m) && <p><span className="text-text-muted">Frente × fondo:</span> {predio.frente_m ?? '—'} × {predio.fondo_m ?? '—'} m</p>}
          {predio.aiva && <p><span className="text-text-muted">Zona AIVA:</span> {predio.aiva}</p>}
        </div>

        <div className="mt-4 rounded-xl border border-border p-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-text-muted inline-flex items-center gap-1">Propietario {esPN && <Ayuda termino="ver_propietario" />}</p>
          {!esPN && <p className="mt-1 text-sm">{predio.propietario || '—'} {predio.ruc && <span className="text-xs text-text-muted">· RUC {predio.ruc}</span>} {predio.ruc && verEmpresa && <button onClick={() => { verEmpresa(predio.ruc); cerrar() }} className="text-xs text-accent underline">ver ficha del SRI</button>}</p>}
          {esPN && !dueno && !pidiendo && (
            <div className="mt-1 flex items-center justify-between gap-2"><p className="text-sm text-text-muted">Persona natural · el nombre está oculto.</p>
              <button onClick={() => setPidiendo(true)} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent"><Eye size={13} /> Ver propietario</button></div>
          )}
          {esPN && pidiendo && !dueno && (
            <div className="mt-2 grid gap-2">
              <label className="grid gap-1 text-xs text-text-muted">¿Para qué lo necesitas?<select className={campo} value={fin} onChange={(e) => setFin(e.target.value)}>{FINALIDADES_PREDIO.map((f) => <option key={f.id} value={f.id}>{f.nombre}</option>)}</select></label>
              <input className={campo} placeholder="Detalle (opcional)" value={detalle} onChange={(e) => setDetalle(e.target.value)} maxLength={300} />
              <p className="text-[11px] text-text-muted">Queda registrado quién lo vio, cuándo y para qué.</p>
              <div className="flex gap-2"><button onClick={revelar} disabled={!!ocupado} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50">{ocupado === 'revelar' ? 'Consultando…' : 'Mostrar nombre'}</button><button onClick={() => setPidiendo(false)} className="text-xs text-text-muted">Cancelar</button></div>
            </div>
          )}
          {dueno && <><p className="mt-1 text-sm font-medium">{dueno.propietario}</p><p className="mt-1 text-[11px] text-text-muted">{dueno.aviso}</p></>}
          <p className="mt-2 text-[11px] text-text-muted">El teléfono o correo del dueño el catastro no los publica: se consiguen preguntando en la zona, con el vecino, el corredor o la parroquia.</p>
        </div>

        <div className="mt-4 rounded-xl border border-border p-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">Datos que se piden a la fuente oficial</p>
          <ul className="mt-2 grid gap-2 text-xs">
            <li><b>Registro de la Propiedad de Quito</b> · <a className="text-accent underline" href="https://registrodelapropiedadquito.gob.ec" target="_blank" rel="noreferrer">abrir el portal</a>
              <span className="block text-text-muted">Gravámenes (hipotecas, embargos, prohibiciones) y dueño inscrito: «Certificado de propiedad / gravámenes» con la cédula o el RUC del dueño y la fecha de inscripción. Qué más tiene esa persona: «Certificado de bienes raíces» (solo el nombre). Cadena de dueños: «Historial de dominio». Cuestan alrededor de $4 cada uno; confirma la tarifa vigente en el portal.</span></li>
            {predio.ruc && <li><b>Superintendencia de Compañías</b> (RUC {predio.ruc}) · <a className="text-accent underline" href="https://appscvsconsultas.supercias.gob.ec/consultaCompanias/societario/busquedaCompanias.jsf" target="_blank" rel="noreferrer">abrir la consulta</a>
              <span className="block text-text-muted">Accionistas, administradores y balances de la empresa dueña.</span></li>}
          </ul>
          {marcado ? (
            <form className="mt-2 grid gap-1.5" onSubmit={async (e) => { e.preventDefault(); if (reg.texto.trim()) { await ir('nota', { id: marcado.id, texto: `[${reg.tipo}] ${reg.texto.trim()}` }); setReg({ ...reg, texto: '' }) } }}>
              <div className="flex gap-1.5"><select className={campo} value={reg.tipo} onChange={(e) => setReg({ ...reg, tipo: e.target.value })}>{['Registro de la Propiedad · gravámenes', 'Registro de la Propiedad · bienes raíces', 'Registro de la Propiedad · historial de dominio', 'Superintendencia de Compañías'].map((t) => <option key={t}>{t}</option>)}</select></div>
              <textarea className={campo} rows={2} placeholder="Qué dijo el certificado (dueño inscrito, gravámenes, fecha…)" value={reg.texto} onChange={(e) => setReg({ ...reg, texto: e.target.value })} maxLength={1500} />
              <button disabled={!reg.texto.trim() || !!ocupado} className="justify-self-end rounded-lg border border-border px-3 py-1.5 text-xs disabled:opacity-50">Guardar lo que dijo</button>
              <label className="mt-1 block text-[11px] text-text-muted">O sube el PDF del certificado y la IA lo lee (solo lo que está escrito; verifícalo con el enlace)
                <input type="file" accept="application/pdf" disabled={!!ocupado} className="mt-1 block w-full text-xs" onChange={async (e) => {
                  const f = e.target.files?.[0]; e.target.value = ''; if (!f) return
                  setOcupado('certificado')
                  try {
                    const fd = new FormData(); fd.append('id', marcado.id); fd.append('tipo', reg.tipo); fd.append('archivo', f)
                    const res = await fetch('/api/municipio/certificado', { method: 'POST', headers: await getAuthHeaders(), body: fd }); const j = await res.json().catch(() => ({}))
                    if (!res.ok) throw new Error(j.error || `Error ${res.status}`)
                    toast.success(j.leido ? 'Certificado leído y guardado en las notas' : 'PDF guardado; no se pudo leer solo, ábrelo para revisarlo'); alCambiar()
                  } catch (er: any) { toast.error(er.message) } finally { setOcupado('') }
                }} />
                {ocupado === 'certificado' && <span className="mt-1 inline-flex items-center gap-1 text-accent"><Loader2 size={11} className="animate-spin" /> Leyendo el certificado…</span>}
              </label>
            </form>
          ) : <p className="mt-2 text-[11px] text-text-muted">Marca el predio para guardar aquí lo que digan estos certificados.</p>}
        </div>

        <div className="mt-4 rounded-xl border border-border p-3">
          <div className="flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-wider text-text-muted inline-flex items-center gap-1">Seguimiento <Ayuda termino="predio_marcado" /></p>
            {!marcado && <button onClick={marcar} disabled={!!ocupado} className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"><Star size={13} /> Marcar este predio</button>}</div>
          {!marcado && <p className="mt-2 text-xs text-text-muted">Márcalo para ponerle estado y notas. Queda en «Mis predios marcados», compartido con el equipo.</p>}
          {marcado && (
            <div className="mt-2 grid gap-3">
              <label className="grid gap-1 text-xs text-text-muted">Estado
                <select className={campo} value={marcado.estado} disabled={marcado.estado === 'lead'} onChange={(e) => ir('estado', { id: marcado.id, estado: e.target.value })}>{ESTADOS_PREDIO.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}</select></label>
              <div>
                <div className="flex flex-wrap gap-1">{(marcado.etiquetas || []).map((t) => <span key={t} className="inline-flex items-center gap-1 rounded-full bg-surface-alt px-2 py-0.5 text-[11px]">{t}<button aria-label={`Quitar ${t}`} onClick={() => ir('etiquetas', { id: marcado.id, etiquetas: marcado.etiquetas.filter((x) => x !== t) })}><X size={10} /></button></span>)}</div>
                <form className="mt-1.5 flex gap-1.5" onSubmit={(e) => { e.preventDefault(); if (etiqueta.trim()) { ir('etiquetas', { id: marcado.id, etiquetas: [...(marcado.etiquetas || []), etiqueta.trim()] }); setEtiqueta('') } }}>
                  <input className={campo} placeholder="Etiqueta (ej. esquinero, urgente)" value={etiqueta} onChange={(e) => setEtiqueta(e.target.value)} maxLength={30} /><button className="rounded-lg border border-border px-3 text-xs">Añadir</button></form>
              </div>
              <form className="grid gap-1.5" onSubmit={async (e) => { e.preventDefault(); if (nota.trim()) { await ir('nota', { id: marcado.id, texto: nota }); setNota('') } }}>
                <textarea className={campo} rows={2} placeholder="Escribe una nota: qué viste, con quién hablaste, qué sigue…" value={nota} onChange={(e) => setNota(e.target.value)} maxLength={1500} />
                <button disabled={!nota.trim() || !!ocupado} className="justify-self-end rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50">{ocupado === 'nota' ? 'Guardando…' : 'Guardar nota'}</button>
              </form>
              {!!marcado.notas?.length && <ul className="grid gap-2">{marcado.notas.map((n, i) => <li key={i} className="rounded-lg bg-surface/60 px-3 py-2 text-sm"><p className="whitespace-pre-wrap">{n.texto}</p><p className="mt-1 text-[11px] text-text-muted">{n.autor} · {new Date(n.fecha).toLocaleString('es-EC', { dateStyle: 'medium', timeStyle: 'short' })}</p></li>)}</ul>}
            </div>
          )}
        </div>

        <div className="mt-4 grid gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">Qué hago con este predio</p>
          <div className="flex flex-wrap gap-2">
            <Link href={`/municipio/predio?clave=${clave}`} className="rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent">Qué se puede construir</Link>
            <Link href={`/municipio/factibilidad?clave=${clave}`} className="rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent">Estudio de factibilidad</Link>
            <Link href={`/mercado/avaluo?clave=${clave}`} className="rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent">Avalúo de mercado</Link>
            {marcado && !marcado.lead_id && <button onClick={() => setLead((v) => !v)} className="rounded-lg border border-emerald-500 px-3 py-1.5 text-xs text-emerald-700">Pasar a lead</button>}
            {marcado?.lead_id && <Link href={`/leads/${marcado.lead_id}`} className="rounded-lg border border-emerald-500 px-3 py-1.5 text-xs text-emerald-700">Ver el lead</Link>}
            {marcado && <button onClick={async () => { if (confirm('¿Quitar este predio de tus marcados? Se pierden sus notas.')) { await ir('quitar', { id: marcado.id }); cerrar() } }} className="ml-auto text-xs text-red-600">Quitar de marcados</button>}
          </div>
          {lead && marcado && (
            <form className="grid gap-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3" onSubmit={async (e) => { e.preventDefault(); const d = await ir('a_lead', { id: marcado.id, ...contacto }, 'Lead creado'); if (d?.ok) setLead(false) }}>
              <p className="text-xs text-text-muted">Pon a la persona de contacto que <b>tú</b> conseguiste (el dueño, su familiar o el corredor). El catastro no da teléfonos.</p>
              <input className={campo} placeholder="Nombre" value={contacto.nombre} onChange={(e) => setContacto({ ...contacto, nombre: e.target.value })} required />
              <input className={campo} placeholder="WhatsApp (ej. 0991234567)" value={contacto.telefono} onChange={(e) => setContacto({ ...contacto, telefono: e.target.value })} required />
              <button disabled={!!ocupado} className="justify-self-end rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50">{ocupado === 'a_lead' ? <Loader2 size={13} className="animate-spin" /> : 'Crear lead'}</button>
            </form>
          )}
        </div>

        <div className="mt-4"><MapaUbicable auto clave={clave} alto={240} ayuda="El contorno rojo es el lindero que publica el catastro." /></div>
      </aside>
    </div>
  )
}
