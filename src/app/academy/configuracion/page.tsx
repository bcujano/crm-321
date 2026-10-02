'use client'

// Configuración de Academy: marca, WhatsApp, textos de seguimiento y estado de las conexiones (PayPhone, Pixel).
import { useEffect, useState } from 'react'
import { Loader2, CheckCircle2, XCircle } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { acaFetch } from '@/lib/academy/cliente'
import type { Marca } from '@/lib/academy/tipos'
import { toast } from '@/lib/toast'

interface Seq { tipo: string; evento: string; desfase_minutos: number; mensaje: string; activa: boolean }
interface Conf { marca: Marca; secuencias: Seq[]; estado: { payphone_auto: boolean; payphone_secreto: boolean; pixel: string | null; dominio: string } }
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
    try { await acaFetch('/api/academy/config', { method: 'PUT', body: { marca: m, secuencias: c.secuencias } }); toast.success('Guardado') } catch (e) { toast.error(e instanceof Error ? e.message : 'Error') } finally { setGuardando(false) }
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
        <p className="text-xs text-text-muted">Dominio público: {c.estado.dominio} <Ayuda termino="payphone_auto" /> <Ayuda termino="pixel_meta" /></p>
      </div>
      <div className="bg-white rounded-xl border border-border p-5 grid gap-3 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">Marca</h2>
        <label className="text-xs text-text-muted">Nombre<input className={`${entrada} mt-1`} value={m.nombre} onChange={(e) => setM({ nombre: e.target.value })} /></label>
        <label className="text-xs text-text-muted">WhatsApp del agente (con código de país)<input className={`${entrada} mt-1`} value={m.whatsapp} onChange={(e) => setM({ whatsapp: e.target.value })} /></label>
        <label className="text-xs text-text-muted">Logo para fondos claros (ruta en /public/academy/marca/)<input className={`${entrada} mt-1`} value={m.logo_url} onChange={(e) => setM({ logo_url: e.target.value })} /></label>
        <label className="text-xs text-text-muted">Logo para fondos oscuros<input className={`${entrada} mt-1`} value={m.logo_blanco_url || ''} onChange={(e) => setM({ logo_blanco_url: e.target.value })} /></label>
        <label className="text-xs text-text-muted">Correo de contacto<input className={`${entrada} mt-1`} value={m.correo} onChange={(e) => setM({ correo: e.target.value })} /></label>
        <label className="text-xs text-text-muted">Color principal<input type="color" className="h-10 w-full rounded-lg border border-border mt-1" value={m.color_primario} onChange={(e) => setM({ color_primario: e.target.value })} /></label>
        <label className="text-xs text-text-muted">Color de acento<input type="color" className="h-10 w-full rounded-lg border border-border mt-1" value={m.color_acento} onChange={(e) => setM({ color_acento: e.target.value })} /></label>
        <label className="text-xs text-text-muted">Política de privacidad (enlace o ruta)<input className={`${entrada} mt-1`} value={m.privacidad_url} onChange={(e) => setM({ privacidad_url: e.target.value })} placeholder="/academy/legal/privacidad.pdf" /></label>
        <label className="text-xs text-text-muted">Términos y condiciones<input className={`${entrada} mt-1`} value={m.terminos_url} onChange={(e) => setM({ terminos_url: e.target.value })} placeholder="/academy/legal/terminos.pdf" /></label>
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
