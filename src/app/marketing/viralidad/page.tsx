'use client'

// MARKETING → VIRALIDAD (Byron, 2026-11-19: «pegar un URL y analizarlo todo, la viralidad… debe estar en todo»).
// Pegas un reel o post (Instagram, TikTok o YouTube, propio o ajeno) o subes un video; eliges en qué cuenta lo publicarías; tu PC lo baja,
// lo transcribe y mide los criterios con cita; el CRM le suma la predicción del modelo propio y lo que conviene cambiar. Los de Instagram
// quedan además como referencia en la Biblioteca. Una sola función para todo: lib/marketing/viralidad.ts.
import { useEffect, useState } from 'react'
import { Flame, Loader2, Upload } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { accionContenidoIA } from '@/lib/api'
import { acaFetch } from '@/lib/academy/cliente'
import { supabase } from '@/lib/supabase'
import { toast } from '@/lib/toast'
import type { Analisis, MedicionVideo } from '@/lib/marketing/viralidad'
import { EstadoEstudio } from '../animaciones/EstadoEstudio'
import { AnalisisViral } from './AnalisisViral'
import { PrediccionTemprana } from './PrediccionTemprana'

const campo = 'w-full rounded-lg border border-border px-3 py-2 text-sm bg-white'
interface Pedido { clave: string; estado: string; titulo: string; updated_at: string; error?: string; cuenta_ig: string; entrada: { tipo: string; enlace?: string } }
interface Visto { pedido: { estado: string; error?: string; cuenta_ig: string; resultado?: MedicionVideo; entrada: { enlace?: string } }; analisis: Analisis | null }

export default function ViralidadPage() {
  const [cuentas, setCuentas] = useState<{ cuenta_ig: string; marca: string }[]>([])
  const [cuenta, setCuenta] = useState('')
  const [enlace, setEnlace] = useState('')
  const [autor, setAutor] = useState('')
  const [faltaAutor, setFaltaAutor] = useState(false)
  const [gancho, setGancho] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [pedidos, setPedidos] = useState<Pedido[]>([])
  const [abierto, setAbierto] = useState('')
  const [visto, setVisto] = useState<Visto | null>(null)
  const listar = () => accionContenidoIA<{ pedidos: Pedido[] }>('viralidad_lista').then((d) => setPedidos(d.pedidos)).catch(() => undefined)
  useEffect(() => { accionContenidoIA<{ cuentas: { cuenta_ig: string; marca: string }[] }>('clipping_opciones').then((d) => setCuentas(d.cuentas)).catch(() => undefined); listar() }, [])
  const ver = (clave: string) => accionContenidoIA<Visto>('viralidad_ver', { clave }).then(setVisto).catch((e) => toast.error((e as Error).message))
  useEffect(() => { if (abierto) { setVisto(null); ver(abierto) } }, [abierto])
  const enCurso = visto && ['por_analizar', 'analizando'].includes(visto.pedido.estado)
  useEffect(() => { if (!enCurso) return; const t = setInterval(() => { ver(abierto); listar() }, 10000); return () => clearInterval(t) }, [enCurso, abierto])   // eslint-disable-line react-hooks/exhaustive-deps

  async function pedir(cuerpo: Record<string, unknown>) {
    const r = await accionContenidoIA<{ clave: string; aviso: string }>('viralidad_pedir', { ...cuerpo, cuenta_ig: cuenta })
    toast.success(r.aviso); setAbierto(r.clave); listar()
  }
  async function analizarEnlace() {
    setOcupado(true)
    try {
      if (/instagram\.com/i.test(enlace)) {   // Instagram: entra como referencia (vía oficial de Meta) y se analiza esa referencia
        const r = await acaFetch<{ item?: { id: string }; error?: string; falta_cuenta?: boolean }>('/api/marketing/estudio', { body: { accion: 'referencia', enlace: enlace.trim(), cuenta: autor || undefined } })
        if (!r.item) throw new Error(r.error || 'No se pudo traer el video')
        await pedir({ biblioteca_id: r.item.id }); setFaltaAutor(false)
      } else await pedir({ enlace: enlace.trim() })
      setEnlace(''); setAutor('')
    } catch (e) {
      const m = (e as Error).message
      if (/escribe la @cuenta/i.test(m)) setFaltaAutor(true)
      toast.error(m)
    }
    setOcupado(false)
  }
  async function subir(f: File | undefined) {
    if (!f) return
    setOcupado(true)
    try {
      const firma = await acaFetch<{ path: string; token: string; bucket: string; url_publica: string; clase: string }>('/api/marketing/estudio', { body: { accion: 'firmar', nombre: f.name, mime: f.type || 'video/mp4', bytes: f.size } })
      const { error } = await supabase.storage.from(firma.bucket).uploadToSignedUrl(firma.path, firma.token, f, { contentType: f.type || 'video/mp4' })
      if (error) throw new Error(error.message)
      const r = await acaFetch<{ item: { id: string } }>('/api/marketing/estudio', { body: { accion: 'guardar', tipo: 'archivo', nombre: `Referencia · ${f.name}`, tags: ['referencia'], contenido: { url: firma.url_publica, clase: firma.clase } } })
      await pedir({ biblioteca_id: r.item.id })
    } catch (e) { toast.error((e as Error).message) }
    setOcupado(false)
  }

  return (
    <div>
      <PageHeader eyebrow="Marketing IA" title="Viralidad" subtitle="Pega un reel o post (tuyo o ajeno) o sube un video: qué se espera en tu cuenta, cada criterio con su cita y su fuente, qué cambiar y cuánto confiar en la predicción." />
      <div className="mb-6 grid gap-3 rounded-xl border border-border bg-white p-4">
        <EstadoEstudio />
        <div className="grid gap-3 sm:grid-cols-[1fr_16rem]">
          <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Enlace de Instagram, TikTok o YouTube <Ayuda termino="modelo_viral" /></span>
            <input className={campo} value={enlace} onChange={(e) => setEnlace(e.target.value)} placeholder="https://www.instagram.com/reel/…" /></label>
          <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">¿En qué cuenta lo publicarías?</span>
            <select className={campo} value={cuenta} onChange={(e) => setCuenta(e.target.value)}>
              <option value="">Elige la cuenta</option>{cuentas.map((c) => <option key={c.cuenta_ig} value={c.cuenta_ig}>{c.marca}</option>)}
            </select></label>
          {faltaAutor && <label className="block sm:col-span-2"><span className="mb-1 block text-xs font-medium text-text-muted">No pude leer de qué cuenta es: escribe la @cuenta</span>
            <input className={`${campo} max-w-xs`} value={autor} onChange={(e) => setAutor(e.target.value)} placeholder="@cuenta" /></label>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={analizarEnlace} disabled={ocupado || !cuenta || !enlace.trim()} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50">
            {ocupado ? <Loader2 size={15} className="animate-spin" /> : <Flame size={15} />} Analizar</button>
          <label className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs hover:border-accent ${!cuenta || ocupado ? 'pointer-events-none opacity-50' : ''}`}>
            <Upload size={13} /> o sube el video (MP4)
            <input type="file" accept="video/mp4,video/quicktime,video/webm" className="hidden" onChange={(e) => subir(e.target.files?.[0])} /></label>
          <span className="text-[11px] text-text-muted">Los de Instagram quedan además como referencia en la Biblioteca.</span>
        </div>
        <details className="rounded-lg border border-border p-2.5">
          <summary className="cursor-pointer text-xs font-medium">Antes de grabar o pedir: escribe el gancho o el tema y mira qué se espera</summary>
          <div className="mt-2 grid gap-2">
            <textarea className={campo} rows={2} value={gancho} onChange={(e) => setGancho(e.target.value)} placeholder="Ej.: Me pagaron la obra con un cheque sin fondos" />
            <PrediccionTemprana cuenta={cuenta} tipo="reel" texto={gancho} />
          </div>
        </details>
      </div>

      {abierto && (
        <div className="mb-6 rounded-xl border border-border bg-white p-4">
          {!visto && <p className="text-xs text-text-muted"><Loader2 size={12} className="mr-1 inline animate-spin" />Cargando…</p>}
          {visto && <>
            <p className="mb-2 text-xs text-text-muted">{visto.pedido.entrada.enlace ? <a href={visto.pedido.entrada.enlace} target="_blank" rel="noreferrer" className="text-accent underline">{visto.pedido.entrada.enlace}</a> : 'Video subido'} · cuenta {cuentas.find((c) => c.cuenta_ig === visto.pedido.cuenta_ig)?.marca || visto.pedido.cuenta_ig}</p>
            {enCurso && <p className="text-xs text-text-muted"><Loader2 size={12} className="mr-1 inline animate-spin" />Tu PC lo está bajando, transcribiendo y midiendo (1 a 3 minutos). Esta página se actualiza sola.</p>}
            {visto.pedido.estado === 'error' && <p className="text-xs text-red-700">No se pudo analizar: {visto.pedido.error}</p>}
            {visto.analisis && <AnalisisViral a={visto.analisis} medicion={visto.pedido.resultado} />}
          </>}
        </div>
      )}

      <h2 className="mb-2 text-sm font-semibold">Análisis hechos</h2>
      {!pedidos.length && <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-text-muted">Aún no analizaste nada. Pega un enlace arriba.</p>}
      <ul className="grid gap-1.5">
        {pedidos.map((p) => (
          <li key={p.clave}><button type="button" onClick={() => setAbierto(p.clave)} className={`w-full rounded-lg border px-3 py-2 text-left text-xs ${abierto === p.clave ? 'border-accent' : 'border-border hover:border-accent'}`}>
            <span className="font-medium">{p.titulo || p.entrada.enlace || (p.entrada.tipo === 'pieza' ? 'Pieza propia' : 'Video')}</span>
            <span className="text-text-muted"> · {({ por_analizar: 'en cola', analizando: 'midiendo', listo: 'listo', error: 'falló' } as Record<string, string>)[p.estado] || p.estado} · {new Date(p.updated_at).toLocaleString('es-EC', { timeZone: 'America/Guayaquil', dateStyle: 'short', timeStyle: 'short' })}</span>
          </button></li>
        ))}
      </ul>
    </div>
  )
}
