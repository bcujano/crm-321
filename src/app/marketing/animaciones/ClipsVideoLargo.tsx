'use client'

// Clips de un video largo (Byron, 2026-11-19). Pegas el enlace de YouTube o dejas el archivo en la carpeta de Drive; tu PC lo transcribe, elige
// los mejores tramos con criterios que tienen fuente (docs/50-clipping-y-yapping.md) y deja cada clip «por aprobar» en Reels.
import { useEffect, useState } from 'react'
import { Loader2, Scissors } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { accionContenidoIA } from '@/lib/api'
import { toast } from '@/lib/toast'
import { CARPETA_CLIPPING, CLIPS_MAX, CLIPS_MIN, CLIPS_POR_DEFECTO, DURACION_CLIP, SIN_PALABRA } from '@/lib/marketing/clipping'

const campo = 'w-full rounded-lg border border-border px-3 py-2 text-sm bg-white'
interface Opcion { cuenta_ig: string; marca: string; palabras: { palabra: string; destino: string }[]; youtube: string[] }

export function ClipsVideoLargo({ creado }: { creado: () => void }) {
  const [opciones, setOpciones] = useState<Opcion[]>([])
  const [cuenta, setCuenta] = useState('')
  const [fuente, setFuente] = useState('')
  const [clips, setClips] = useState(CLIPS_POR_DEFECTO)
  const [palabra, setPalabra] = useState('')
  const [derechos, setDerechos] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => { accionContenidoIA<{ cuentas: Opcion[] }>('clipping_opciones').then((d) => setOpciones(d.cuentas)).catch((e) => toast.error((e as Error).message)) }, [])
  const o = opciones.find((x) => x.cuenta_ig === cuenta)
  useEffect(() => { setPalabra(o?.palabras.length === 1 ? o.palabras[0].palabra : o && !o.palabras.length ? SIN_PALABRA : '') }, [o])
  const esEnlace = /^https?:\/\//i.test(fuente.trim())

  async function pedir() {
    setOcupado(true)
    try {
      const r = await accionContenidoIA<{ aviso?: string }>('crear_clipping', { cuenta_ig: cuenta, fuente: fuente.trim(), clips, palabra, derechos })
      toast.success(`Pedido en cola. ${r.aviso || ''}`.trim())
      setFuente(''); setDerechos(false); creado()
    } catch (e) { toast.error((e as Error).message) }
    setOcupado(false)
  }

  return (
    <div className="grid gap-3">
      <p className="text-xs text-text-muted">Pega el enlace de un video tuyo en YouTube o deja el archivo en la carpeta <b>{CARPETA_CLIPPING}</b> de tu Drive y escribe su nombre. Tu PC lo transcribe, elige los tramos que mejor se sostienen solos (de {DURACION_CLIP.min} a {DURACION_CLIP.max} s), los pasa a vertical con subtítulos y los deja «Por aprobar» en Reels. Cada clip dice por qué se eligió. <Ayuda termino="clipping" /></p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block sm:col-span-2"><span className="mb-1 block text-xs font-medium text-text-muted">Video largo</span>
          <input className={campo} value={fuente} onChange={(e) => setFuente(e.target.value)} maxLength={300} placeholder="https://www.youtube.com/watch?v=…  o  Charla constructores.mp4" />
          <span className="mt-0.5 block text-[11px] text-text-muted">{fuente.trim() ? (esEnlace ? 'Enlace de YouTube: público o «no listado».' : `Archivo dentro de ${CARPETA_CLIPPING}.`) : 'Solo videos tuyos o de la marca.'}</span></label>
        <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Cuenta donde salen los clips</span>
          <select className={campo} value={cuenta} onChange={(e) => setCuenta(e.target.value)}>
            <option value="">Elige la cuenta</option>
            {opciones.map((x) => <option key={x.cuenta_ig} value={x.cuenta_ig}>{x.marca}</option>)}
          </select></label>
        <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Cuántos clips</span>
          <select className={campo} value={clips} onChange={(e) => setClips(Number(e.target.value))}>
            {Array.from({ length: CLIPS_MAX - CLIPS_MIN + 1 }, (_, i) => CLIPS_MIN + i).map((n) => <option key={n} value={n}>{n} {n === 1 ? 'clip' : 'clips'}</option>)}
          </select>
          <span className="mt-0.5 block text-[11px] text-text-muted">Como máximo: si el video no tiene tantos tramos buenos, salen menos.</span></label>
        <label className="block sm:col-span-2"><span className="mb-1 block text-xs font-medium text-text-muted">Palabra clave de cierre <Ayuda termino="palabra_clave_reel" /></span>
          <select className={campo} value={palabra} onChange={(e) => setPalabra(e.target.value)} disabled={!o}>
            <option value="">{o ? 'Elige a dónde lleva el clip' : 'Primero elige la cuenta'}</option>
            {o?.palabras.map((x) => <option key={x.palabra} value={x.palabra}>{x.palabra} → {x.destino}</option>)}
            {o && <option value={SIN_PALABRA}>Sin palabra: el clip sale para Guardar</option>}
          </select>
          {o && !o.palabras.length && <span className="mt-0.5 block text-[11px] text-amber-700">Esta cuenta no tiene ofertas aprobadas en «Líneas y ofertas»: los clips salen sin palabra.</span>}
          {o && <span className="mt-0.5 block text-[11px] text-text-muted">{palabra === SIN_PALABRA ? 'Los clips no piden comentar: no hay regalo que prometer.'
            : `Cada clip cierra con «Comenta ${palabra || '…'}» en pantalla y en el texto de la publicación. Las palabras son las de las ofertas aprobadas.`}</span>}</label>
        <label className="flex items-start gap-2 rounded-lg border border-border bg-surface-alt/40 p-2.5 text-xs sm:col-span-2">
          <input type="checkbox" className="mt-0.5" checked={derechos} onChange={(e) => setDerechos(e.target.checked)} />
          <span><b>El video es mío o de la marca, o tengo permiso por escrito</b> <Ayuda termino="video_propio" /><br />
            <span className="text-text-muted">YouTube, Meta y TikTok quitan la monetización a quien sube clips de videos ajenos. Queda registrado quién lo confirmó.</span></span>
        </label>
      </div>
      <div className="rounded-lg border border-border bg-surface-alt/50 p-3 text-xs">
        <p className="font-medium">Costo por un video de 1 hora: menos de US$ 0,50 <Ayuda termino="costo_clipping" /></p>
        <p className="mt-1 text-text-muted">La transcripción se hace en tu PC (sin costo) y la lectura de cada tramo, por API. El costo real queda en la ficha de cada clip.</p>
      </div>
      <div><button type="button" onClick={pedir} disabled={ocupado || !fuente.trim() || !cuenta || !palabra || !derechos}
        className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50">{ocupado ? <Loader2 size={15} className="animate-spin" /> : <Scissors size={15} />} Pedir clips</button></div>
      <p className="text-[11px] text-text-muted">Nada se publica solo: cada clip queda «Por aprobar» y tú decides.</p>
    </div>
  )
}
