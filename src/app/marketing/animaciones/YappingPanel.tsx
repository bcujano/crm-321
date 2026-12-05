'use client'

// Yapping: hablar a cámara con puntos, no con guion (docs/50-clipping-y-yapping.md §3 y §5.3). Tema escrito o nota de voz → 3 ganchos y
// 3–5 puntos → teleprompter en el celular → la toma en Drive «Material 321/Yapping» → tu PC corta silencios y muletillas y la deja por aprobar.
import { useEffect, useRef, useState } from 'react'
import { Loader2, Mic, MonitorPlay, Square, Wand2, X } from 'lucide-react'
import { SubirDesdeDispositivo } from '@/components/marketing/SubirDesdeDispositivo'
import { pesoLegible, type ArchivoSubido } from '@/lib/marketing/subir-archivo'
import Ayuda from '@/components/Ayuda'
import { accionContenidoIA } from '@/lib/api'
import { toast } from '@/lib/toast'
import { CARPETA_YAPPING } from '@/lib/marketing/yapping'
import { PrediccionTemprana } from '../viralidad/PrediccionTemprana'

const campo = 'w-full rounded-lg border border-border px-3 py-2 text-sm bg-white'
interface Opcion { cuenta_ig: string; marca: string; palabras: { palabra: string; destino: string }[] }
interface Guion { id: string; nombre: string; created_at: string; contenido: { marca: string; tema: string; transcripcion?: string; situacion: string; ganchos: string[]; puntos: string[]; cierre: string; palabra: string; avisos?: string[]; costo_usd?: number } }
const MAX_SEG = 180   // nota de voz de hasta 3 minutos (cabe en un pedido al servidor)

export function YappingPanel({ creado }: { creado: () => void }) {
  const [opciones, setOpciones] = useState<Opcion[]>([])
  const [cuenta, setCuenta] = useState('')
  const [palabra, setPalabra] = useState('')
  const [tema, setTema] = useState('')
  const [audio, setAudio] = useState<{ base64: string; tipo: string; seg: number } | null>(null)
  const [grabando, setGrabando] = useState(0)
  const rec = useRef<MediaRecorder | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [guiones, setGuiones] = useState<Guion[]>([])
  const [abierto, setAbierto] = useState('')
  const [archivo, setArchivo] = useState('')
  const [subido, setSubido] = useState<ArchivoSubido | null>(null)
  const [gancho, setGancho] = useState('')
  const cargar = () => accionContenidoIA<{ guiones: Guion[] }>('yapping_lista').then((d) => setGuiones(d.guiones)).catch(() => undefined)
  useEffect(() => { accionContenidoIA<{ cuentas: Opcion[] }>('clipping_opciones').then((d) => setOpciones(d.cuentas)).catch((e) => toast.error((e as Error).message)); cargar() }, [])
  const o = opciones.find((x) => x.cuenta_ig === cuenta)
  useEffect(() => { setPalabra(o?.palabras.length === 1 ? o.palabras[0].palabra : '') }, [o])
  useEffect(() => { if (!grabando) return; const t = setInterval(() => setGrabando((s) => { if (s >= MAX_SEG) { rec.current?.stop(); return 0 } return s + 1 }), 1000); return () => clearInterval(t) }, [grabando > 0])   // eslint-disable-line react-hooks/exhaustive-deps

  async function grabar() {
    if (rec.current?.state === 'recording') { rec.current.stop(); return }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true })
      const tipo = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg'].find((t) => MediaRecorder.isTypeSupported(t)) || ''
      const r = new MediaRecorder(s, { ...(tipo ? { mimeType: tipo } : {}), audioBitsPerSecond: 32000 })
      const trozos: Blob[] = []
      const inicio = Date.now()
      r.ondataavailable = (e) => trozos.push(e.data)
      r.onstop = async () => {
        s.getTracks().forEach((t) => t.stop()); setGrabando(0)
        const b = new Blob(trozos, { type: r.mimeType })
        const base64 = btoa(new Uint8Array(await b.arrayBuffer()).reduce((a, x) => a + String.fromCharCode(x), ''))
        setAudio({ base64, tipo: r.mimeType.split(';')[0], seg: Math.round((Date.now() - inicio) / 1000) })
      }
      rec.current = r; r.start(); setGrabando(1)
    } catch { toast.error('No se pudo usar el micrófono: dale permiso en el navegador') }
  }

  async function armar() {
    setOcupado(true)
    try {
      const r = await accionContenidoIA<{ guion: Guion }>('yapping_puntos', { cuenta_ig: cuenta, palabra, tema, audio: audio ? { base64: audio.base64, tipo: audio.tipo } : undefined })
      setGuiones((g) => [r.guion, ...g]); setAbierto(r.guion.id); setGancho(r.guion.contenido.ganchos[0] || ''); setTema(''); setAudio(null)
    } catch (e) { toast.error((e as Error).message) }
    setOcupado(false)
  }
  async function editar(g: Guion) {
    setOcupado(true)
    try {
      const r = await accionContenidoIA<{ aviso: string }>('yapping_editar', { id: g.id, archivo: subido ? { tipo: 'subido', url: subido.url, archivo: subido.nombre } : archivo.trim(), gancho: gancho || g.contenido.ganchos[0] })
      toast.success(`Toma en cola. ${r.aviso}`); setArchivo(''); setSubido(null); creado()
    } catch (e) { toast.error((e as Error).message) }
    setOcupado(false)
  }

  return (
    <div className="grid gap-3">
      <p className="text-xs text-text-muted">Hablas a cámara con tus palabras. Escribe el tema o graba una nota de voz contando lo que quieres decir: salen 3 ganchos y 3 a 5 puntos para acordarte (no un guion para leer). Los ves grandes en el teleprompter del celular, grabas, dejas la toma en <b>{CARPETA_YAPPING}</b> y tu PC corta silencios y muletillas, pone subtítulos y la deja «Por aprobar». <Ayuda termino="yapping" /></p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Cuenta</span>
          <select className={campo} value={cuenta} onChange={(e) => setCuenta(e.target.value)}>
            <option value="">Elige la cuenta</option>{opciones.map((x) => <option key={x.cuenta_ig} value={x.cuenta_ig}>{x.marca}</option>)}
          </select></label>
        <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Palabra clave de cierre <Ayuda termino="palabra_clave_reel" /></span>
          <select className={campo} value={palabra} onChange={(e) => setPalabra(e.target.value)} disabled={!o}>
            <option value="">{o ? 'Elige a dónde lleva' : 'Primero elige la cuenta'}</option>
            {o?.palabras.map((x) => <option key={x.palabra} value={x.palabra}>{x.palabra} → {x.destino}</option>)}
          </select></label>
        <label className="block sm:col-span-2"><span className="mb-1 block text-xs font-medium text-text-muted">Tema (o graba una nota de voz)</span>
          <textarea className={campo} rows={3} value={tema} onChange={(e) => setTema(e.target.value)} maxLength={2000} placeholder="Ej.: el día que un cliente me pagó la obra con un cheque sin fondos y lo que cambié desde entonces" /></label>
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <button type="button" onClick={grabar} className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs ${grabando ? 'border-red-400 text-red-700' : 'border-border hover:border-accent'}`}>
            {grabando ? <><Square size={13} /> Detener ({grabando} s)</> : <><Mic size={13} /> {audio ? 'Grabar otra nota' : 'Grabar nota de voz'}</>}</button>
          {audio && !grabando && <span className="text-[11px] text-text-muted">Nota de {audio.seg} s lista · <button type="button" className="underline" onClick={() => setAudio(null)}>quitar</button></span>}
          <span className="text-[11px] text-text-muted">Hasta {MAX_SEG / 60} minutos.</span>
        </div>
      </div>
      <div><button type="button" onClick={armar} disabled={ocupado || !cuenta || !palabra || (!tema.trim() && !audio) || grabando > 0}
        className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50">{ocupado ? <Loader2 size={15} className="animate-spin" /> : <Wand2 size={15} />} Armar los puntos</button></div>

      {guiones.length > 0 && <div className="grid gap-2">
        <p className="text-xs font-medium text-text-muted">Tus puntos para grabar</p>
        {guiones.map((g) => {
          const c = g.contenido, ab = abierto === g.id
          return (
            <div key={g.id} className="rounded-lg border border-border p-3 text-xs">
              <button type="button" className="w-full text-left font-medium" onClick={() => { setAbierto(ab ? '' : g.id); setGancho(c.ganchos[0] || '') }}>{g.nombre.replace(/^Yapping · /, '')} <span className="font-normal text-text-muted">· {c.marca} · {c.palabra}</span></button>
              {ab && <div className="mt-2 grid gap-2">
                {c.situacion && <p className="text-text-muted">Situación: {c.situacion}</p>}
                <div><p className="font-medium">Elige cómo abrir:</p>{c.ganchos.map((x) => <label key={x} className="mt-1 flex items-start gap-1.5"><input type="radio" checked={gancho === x} onChange={() => setGancho(x)} /> {x}</label>)}</div>
                <div><p className="font-medium">Puntos:</p><ol className="list-decimal pl-5">{c.puntos.map((x) => <li key={x}>{x}</li>)}</ol></div>
                <p><b>Cierre:</b> {c.cierre}</p>
                {(c as { cuenta_ig?: string }).cuenta_ig && <PrediccionTemprana cuenta={(c as { cuenta_ig?: string }).cuenta_ig!} tipo="reel" motor="yapping" texto={gancho || c.ganchos[0] || ''} />}
                {(c.avisos || []).length > 0 && <ul className="rounded bg-amber-50 p-2 text-amber-800">{c.avisos!.map((a) => <li key={a}>{a}</li>)}</ul>}
                <div className="flex flex-wrap gap-2">
                  <a href={`/marketing/yapping/${g.id}?gancho=${encodeURIComponent(gancho)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-accent px-3 py-1.5 text-accent"><MonitorPlay size={13} /> Abrir el teleprompter</a>
                </div>
                <div className="grid gap-1 rounded-lg bg-surface-alt/60 p-2">
                  <span className="font-medium">¿Ya lo grabaste? Sube la toma desde este dispositivo o escribe el nombre del archivo que dejaste en {CARPETA_YAPPING}:</span>
                  <div className="flex flex-wrap items-center gap-2">
                    {subido ? <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5"><b className="truncate">{subido.nombre}</b><span className="text-text-muted">· {pesoLegible(subido.bytes)}</span><button type="button" onClick={() => setSubido(null)} aria-label="Quitar la toma"><X size={13} /></button></span>
                      : <><SubirDesdeDispositivo alSubir={setSubido} /><input className={`${campo} max-w-xs`} value={archivo} onChange={(e) => setArchivo(e.target.value)} placeholder="IMG_1234.MOV" aria-label="Nombre del archivo en Drive" /></>}
                    <button type="button" disabled={ocupado || (!archivo.trim() && !subido)} onClick={() => editar(g)} className="rounded-lg bg-primary px-3 py-2 text-white disabled:opacity-50">Editar la toma</button></div>
                </div>
              </div>}
            </div>
          )
        })}
      </div>}
    </div>
  )
}
