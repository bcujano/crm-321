'use client'

// Configuración de Academy: marca, WhatsApp, textos de seguimiento y estado de las conexiones (PayPhone, Pixel).
import { useEffect, useState } from 'react'
import { Loader2, CheckCircle2, XCircle, Copy } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { acaFetch } from '@/lib/academy/cliente'
import type { Marca } from '@/lib/academy/tipos'
import { toast } from '@/lib/toast'
import ProbarPayphone from '@/components/academy/ProbarPayphone'
import SubirImagen from '@/components/academy/SubirImagen'

interface Seq { tipo: string; evento: string; desfase_minutos: number; mensaje: string; activa: boolean }
interface Transf { banco: string; tipo_cuenta: string; numero: string; titular: string; identificacion: string }
interface Plant { nombre: string; titulo: string; texto: string; texto_meta?: string }
interface Conf { marca: Marca; es_super?: boolean; secuencias: Seq[]; info_publica: string; transferencia: Transf | null; plantillas: Plant[]; plantillas_meta: { activas: boolean; estados: Record<string, string> | null }; estado: { payphone_auto: boolean; payphone_secreto: boolean; pixel: string | null; dominio: string } }
const ESTADO_META: Record<string, [string, string]> = { APPROVED: ['Aprobada en Meta', 'bg-emerald-50 text-emerald-700'], PENDING: ['En revisión de Meta', 'bg-amber-50 text-amber-700'], REJECTED: ['Rechazada por Meta', 'bg-red-50 text-red-700'], PAUSED: ['Pausada por Meta', 'bg-amber-50 text-amber-700'], DISABLED: ['Desactivada por Meta', 'bg-red-50 text-red-700'] }
const aMeta = (t: string) => { let i = 0; return t.replace(/\{(\w+)\}/g, () => `{{${++i}}}`) }
const entrada = 'w-full px-3 py-2 text-sm border border-border rounded-lg bg-white'
const NOMBRES: Record<string, string> = { bienvenida: 'Bienvenida al inscribirse', recordatorio_pago: 'Recordatorio de pago', empuje_cierre: 'Empuje de cierre (no confirma)', pago_confirmado: 'Pago confirmado', recordatorio_curso: 'Recordatorio antes del curso', post_curso: 'Después del curso (consultoría)' }
const cuando = (m: number, e: string) => { const d = Math.abs(m); const t = d >= 1440 ? `${Math.round(d / 1440)} día(s)` : d >= 60 ? `${Math.round(d / 60)} hora(s)` : `${d} min`; const ev = { inscripcion: 'de inscribirse', pago: 'de pagar', inicio_curso: 'del inicio del curso', fin_curso: 'del fin del curso' }[e] || ''; return m < 0 ? `${t} antes ${ev}` : `${t} después ${ev}` }

export default function ConfigAcademy() {
  const [c, setC] = useState<Conf | null>(null)
  const [guardando, setGuardando] = useState(false)
  useEffect(() => { acaFetch<Conf>('/api/academy/config').then(setC).catch((e) => toast.error(e.message)) }, [])
  if (!c) return <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>
  const m = c.marca
  const setM = (p: Partial<Marca>) => setC({ ...c, marca: { ...m, ...p } })
  const guardar = async () => {
    setGuardando(true)
    try { await acaFetch('/api/academy/config', { method: 'PUT', body: { marca: m, secuencias: c.secuencias, transferencia: c.transferencia, plantillas: c.plantillas, info_publica: c.info_publica } }); toast.success('Guardado') } catch (e) { toast.error(e instanceof Error ? e.message : 'Error') } finally { setGuardando(false) }
  }
  const Estado = ({ ok, texto }: { ok: boolean; texto: string }) => <p className="text-sm flex items-center gap-2">{ok ? <CheckCircle2 size={16} className="text-emerald-600" /> : <XCircle size={16} className="text-amber-600" />}{texto}</p>
  return (
    <div className="max-w-3xl grid gap-5">
      <PageHeader eyebrow="Academy" title="Configuración" subtitle="La marca y los mensajes viven en la base: se cambian aquí, sin tocar código."
        actions={<button onClick={guardar} disabled={guardando} className="px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium disabled:opacity-50">{guardando ? 'Guardando…' : 'Guardar'}</button>} />
      <div className="bg-white rounded-xl border border-border p-5 grid gap-3">
        <h2 className="font-semibold">Conexiones</h2>
        <Estado ok={c.estado.payphone_auto && c.estado.payphone_secreto} texto={c.estado.payphone_auto ? (c.estado.payphone_secreto ? 'PayPhone automático activo: el pago se confirma solo.' : 'PayPhone tiene token, pero falta el secreto de notificación: los pagos no se confirmarán solos.') : 'PayPhone automático sin configurar: se usan los links fijos y el pago se marca a mano.'} />
        <Estado ok={!!c.estado.pixel} texto={c.estado.pixel ? `Pixel de Meta activo (${c.estado.pixel}).` : 'Pixel de Meta sin configurar: las landings no reportan inscripciones ni compras.'} />
        <ProbarPayphone />
        <p className="text-xs text-text-muted">Dominio público: {c.estado.dominio} <Ayuda termino="payphone_auto" /> <Ayuda termino="pixel_meta" /></p>
      </div>
      <div className="bg-white rounded-xl border border-border p-5 grid gap-3 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">Marca</h2>
        <label className="text-xs text-text-muted">Nombre<input className={`${entrada} mt-1`} value={m.nombre} onChange={(e) => setM({ nombre: e.target.value })} /></label>
        <label className="text-xs text-text-muted">WhatsApp del agente (con código de país)<input className={`${entrada} mt-1`} value={m.whatsapp} onChange={(e) => setM({ whatsapp: e.target.value })} /></label>
        <div className="sm:col-span-2 grid gap-4 sm:grid-cols-2 rounded-xl bg-surface-alt/60 p-4">
          <SubirImagen etiqueta="Logo para fondos claros (landings claras, certificados, ebooks claros)" valor={m.logo_url} fondo="claro" bloqueado={!c.es_super} onChange={(u) => c.es_super && setM({ logo_url: u || '' })} />
          <SubirImagen etiqueta="Logo para fondos oscuros (blanco)" valor={m.logo_blanco_url} fondo="oscuro" bloqueado={!c.es_super} onChange={(u) => c.es_super && setM({ logo_blanco_url: u || '' })} />
          <p className="sm:col-span-2 text-xs text-text-muted">{c.es_super ? 'Como superadmin puedes cambiar los logos de la academia: se usan en las landings, los certificados, los anuncios y los ebooks. Sube el archivo y guarda arriba.' : 'Los logos los asigna el superadmin: aquí se muestran los que están en uso y no se pueden cambiar.'}</p>
        </div>
        <label className="text-xs text-text-muted">Correo de contacto<input className={`${entrada} mt-1`} value={m.correo} onChange={(e) => setM({ correo: e.target.value })} /></label>
        <label className="text-xs text-text-muted">Color principal<input type="color" className="h-10 w-full rounded-lg border border-border mt-1" value={m.color_primario} onChange={(e) => setM({ color_primario: e.target.value })} /></label>
        <label className="text-xs text-text-muted">Color de acento<input type="color" className="h-10 w-full rounded-lg border border-border mt-1" value={m.color_acento} onChange={(e) => setM({ color_acento: e.target.value })} /></label>
        <label className="text-xs text-text-muted">Política de privacidad (enlace o ruta)<input className={`${entrada} mt-1`} value={m.privacidad_url} onChange={(e) => setM({ privacidad_url: e.target.value })} placeholder="/academy/legal/privacidad.pdf" /></label>
        <label className="text-xs text-text-muted">Términos y condiciones<input className={`${entrada} mt-1`} value={m.terminos_url} onChange={(e) => setM({ terminos_url: e.target.value })} placeholder="/academy/legal/terminos.pdf" /></label>
      </div>
      <div className="bg-white rounded-xl border border-border p-5 grid gap-2">
        <h2 className="font-semibold">Información pública de la academia <Ayuda termino="info_publica_academia" /></h2>
        <p className="text-xs text-text-muted">Lo que el agente de WhatsApp puede contar de la academia cuando alguien pregunta en general: quiénes son, qué enseñan, dónde están, horarios de atención, redes. Los cursos, precios y fechas los toma solo de cada curso publicado.</p>
        <textarea rows={6} className={entrada} value={c.info_publica || ''} onChange={(e) => setC({ ...c, info_publica: e.target.value })} placeholder="Ej.: Somos una academia de inteligencia artificial para negocios en Quito. Atendemos de lunes a viernes de 9:00 a 18:00…" />
      </div>
      {c.transferencia && (() => {
        const tr = c.transferencia
        const setT = (p: Partial<Transf>) => setC({ ...c, transferencia: { ...tr, ...p } })
        return (
          <div className="bg-white rounded-xl border border-border p-5 grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2"><h2 className="font-semibold">Pago por transferencia <Ayuda termino="pago_transferencia" /></h2><p className="text-xs text-text-muted mt-1">El agente de WhatsApp entrega estos datos tal cual cuando la persona elige transferencia, y le pide la foto del comprobante. Si falta el banco, el número o el titular, el agente pasa la conversación a una persona.</p></div>
            <label className="text-xs text-text-muted">Banco<input className={`${entrada} mt-1`} value={tr.banco} onChange={(e) => setT({ banco: e.target.value })} placeholder="Produbanco" /></label>
            <label className="text-xs text-text-muted">Tipo de cuenta<select className={`${entrada} mt-1`} value={tr.tipo_cuenta} onChange={(e) => setT({ tipo_cuenta: e.target.value })}><option value="">Elige…</option><option>Corriente</option><option>Ahorros</option></select></label>
            <label className="text-xs text-text-muted">Número de cuenta<input className={`${entrada} mt-1`} value={tr.numero} onChange={(e) => setT({ numero: e.target.value })} /></label>
            <label className="text-xs text-text-muted">RUC o cédula del titular<input className={`${entrada} mt-1`} value={tr.identificacion} onChange={(e) => setT({ identificacion: e.target.value })} /></label>
            <label className="text-xs text-text-muted sm:col-span-2">Titular (como está registrado en el banco)<input className={`${entrada} mt-1`} value={tr.titular} onChange={(e) => setT({ titular: e.target.value })} /></label>
          </div>
        )
      })()}
      <div className="bg-white rounded-xl border border-border p-5 grid gap-4">
        <div>
          <h2 className="font-semibold">Plantillas de WhatsApp <Ayuda termino="plantilla_whatsapp" /></h2>
          <p className="text-xs text-text-muted mt-1">Sirven para escribirle a una persona que no nos ha escrito en las últimas 24 horas (Meta cobra cada envío). {c.plantillas_meta.activas ? 'La fase de plantillas está encendida.' : 'La fase de plantillas está apagada: no se envía ninguna hasta encenderla.'} Para registrarlas: WhatsApp Manager de la cuenta de Academy → Plantillas de mensajes → Crear → categoría Utilidad, idioma Español, con el nombre y el texto «para Meta» de cada una.</p>
          {!c.plantillas_meta.estados && <p className="text-xs text-amber-700 mt-1">No se pudo leer el estado de las plantillas en Meta (falta conectar la cuenta de WhatsApp de Academy).</p>}
        </div>
        {c.plantillas.map((p, i) => {
          const est = c.plantillas_meta.estados ? (c.plantillas_meta.estados[p.nombre] || 'NO_REGISTRADA') : null
          const [txtEst, clsEst] = est ? (ESTADO_META[est] || ['No registrada en Meta', 'bg-slate-100 text-slate-600']) : ['Estado desconocido', 'bg-slate-100 text-slate-600']
          const setP = (x: Partial<Plant>) => setC({ ...c, plantillas: c.plantillas.map((y, j) => (j === i ? { ...y, ...x } : y)) })
          return (
            <div key={i} className="rounded-lg border border-border p-3 grid gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-sm">{p.titulo || p.nombre}</b><span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${clsEst}`}>{txtEst}</span></div>
              <label className="text-xs text-text-muted">Nombre en Meta (minúsculas y guiones bajos)<input className={`${entrada} mt-1 font-mono`} value={p.nombre} onChange={(e) => setP({ nombre: e.target.value })} /></label>
              <label className="text-xs text-text-muted">Texto con variables<textarea rows={2} className={`${entrada} mt-1`} value={p.texto} onChange={(e) => setP({ texto: e.target.value })} /></label>
              <div className="rounded-lg bg-surface-alt p-2.5 text-xs"><div className="flex items-center justify-between gap-2"><span className="text-text-muted">Texto para pegar en Meta</span><button type="button" onClick={() => { navigator.clipboard.writeText(aMeta(p.texto)); toast.success('Copiado') }} className="inline-flex items-center gap-1 text-accent"><Copy size={12} /> Copiar</button></div><p className="mt-1 font-mono">{aMeta(p.texto)}</p></div>
            </div>
          )
        })}
      </div>
      <div className="bg-white rounded-xl border border-border p-5 grid gap-4">
        <div><h2 className="font-semibold">Mensajes automáticos de WhatsApp</h2><p className="text-xs text-text-muted mt-1">Puedes usar: {'{nombre} {curso} {marca} {etapa} {link_pago} {lugar} {hora} {fecha} {precio}'}</p></div>
        {c.secuencias.map((s, i) => (
          <div key={s.tipo} className="rounded-lg border border-border p-3 grid gap-2">
            <div className="flex items-center justify-between gap-3"><b className="text-sm">{NOMBRES[s.tipo] || s.tipo}</b><label className="text-xs flex items-center gap-1.5"><input type="checkbox" checked={s.activa} onChange={(e) => setC({ ...c, secuencias: c.secuencias.map((x, j) => (j === i ? { ...x, activa: e.target.checked } : x)) })} /> Activo</label></div>
            <p className="text-xs text-text-muted">Se envía {cuando(s.desfase_minutos, s.evento)}</p>
            <textarea rows={3} className={entrada} value={s.mensaje} onChange={(e) => setC({ ...c, secuencias: c.secuencias.map((x, j) => (j === i ? { ...x, mensaje: e.target.value } : x)) })} />
          </div>
        ))}
      </div>
    </div>
  )
}
