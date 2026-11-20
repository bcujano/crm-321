'use client'

// MARKETING → FÁBRICA DE CARRUSELES (Byron, 2026-10-28: «al mismo nivel de funcionalidad y utilidad que el Estudio de reels»). Pides el
// carrusel con tus palabras; lo hace tu PC (Claude Code, plan Max) en la misma cola que los reels, con láminas dibujadas con código y la
// revisión fija del sistema. Llega «Por aprobar» con vista deslizable; publicar en Instagram es tu clic. Se mide en guardados y envíos.
import { useEffect, useState } from 'react'
import { GalleryHorizontalEnd, Library, Link2, Loader2, Paperclip, X } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { accionContenidoIA } from '@/lib/api'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'
import { Biblioteca, tomarReferenciaPendiente, type Adjunto } from '../animaciones/Biblioteca'
import { EstadoEstudio } from '../animaciones/EstadoEstudio'
import { MarcaDeAgua, type ConfigMarcaAgua } from '../animaciones/MarcaDeAgua'
import SelectorRecurso from '../recursos/SelectorRecurso'
import { EstrategiaReel, ESTRATEGIA_INICIAL, type Estrategia } from '../animaciones/EstrategiaReel'
import { EtiquetasContenido, type CuentaContenido } from '../animaciones/EtiquetasContenido'
import { CarruselesPanel } from './CarruselesPanel'
import { EstilosCarrusel } from './EstilosCarrusel'
import { PrediccionTemprana } from '../viralidad/PrediccionTemprana'

const campo = 'w-full rounded-lg border border-border px-3 py-2 text-sm bg-white'
const IDEAS = ['Plantas con humor: la carrera al baño de una familia con un solo baño', 'La suite que sí funciona: dónde va el inodoro', 'IA para principiantes: pedirle algo útil a la IA',
  'Antes y después de una cocina que nadie quería usar', 'Mito: «una casa pequeña no puede tener dos baños»']

export default function CarruselesPage() {
  const [tema, setTema] = useState('')
  const [estrategia, setEstrategia] = useState<Estrategia>(ESTRATEGIA_INICIAL)
  const [formato, setFormato] = useState<'4:5' | '1:1'>('4:5')
  const [laminas, setLaminas] = useState('5 a 8')
  const [estilo, setEstilo] = useState('')
  const [recursoId, setRecursoId] = useState('')   // catálogo de recursos: la palabra del carrusel sale de aquí
  const [imagenes, setImagenes] = useState('codigo')
  const [marca, setMarca] = useState<ConfigMarcaAgua>({ marca_id: '', modo: 'texto', cada: 5 })
  // Etiqueta (ads / orgánico) y cuenta del contenido (2026-10-30), la misma de los reels: lib/marketing/etiquetas.ts
  const [etiquetas, setEtiquetas] = useState<string[]>([])
  const [cuenta, setCuenta] = useState<{ ig: string; pagina: string }>({ ig: '', pagina: '' })
  const [cuentas, setCuentas] = useState<CuentaContenido[]>([])
  useEffect(() => { acaFetch<{ cuentas: CuentaContenido[] }>('/api/marketing/cuentas-ig').then((d) => setCuentas(d.cuentas)).catch(() => undefined) }, [])
  useEffect(() => {   // referencia que viene de la ficha abierta en Animaciones y Reels: el pedido de carrusel queda armado (2026-11-17)
    const r = tomarReferenciaPendiente()
    if (r) { setReferencia({ ...r.a, tipo: 'referencia' }); setTema(`Recrea la referencia en carrusel: ${r.tema}`); toast.success('Pedido armado con la referencia: revisa y toca «Crear carrusel»') }
  }, [])
  const [adjuntos, setAdjuntos] = useState<Adjunto[]>([])
  const [referencia, setReferencia] = useState<Adjunto | null>(null)
  const [enlace, setEnlace] = useState('')
  const [pestana, setPestana] = useState<'lista' | 'biblioteca'>('lista')
  const [ocupado, setOcupado] = useState('')
  const [refresco, setRefresco] = useState(0)
  const [enviando, setEnviando] = useState<string[]>([])
  const alternar = (a: Adjunto) => setAdjuntos((xs) => xs.some((x) => x.clave === a.clave) ? xs.filter((x) => x.clave !== a.clave) : [...xs, a].slice(0, 30))

  async function traerReferencia() {
    if (!/instagram\.com\//i.test(enlace)) return toast.error('Pega el enlace de un carrusel o reel de Instagram')
    setOcupado('ref')
    try {
      const r = await acaFetch<{ item: { id: string; nombre: string; contenido: { url?: string; urls?: string[]; texto?: string; cuenta?: string } } }>('/api/marketing/estudio', { body: { accion: 'referencia', enlace } })
      const c = r.item.contenido
      // Sus láminas son de otra cuenta: si alguna se usa tal cual, va como referente (2026-11-07)
      setReferencia({ clave: r.item.id, tipo: 'referencia', nombre: r.item.nombre, url: c.url, urls: c.urls, texto: ['REFERENCIA A RECREAR en nuestro estilo y en español.', c.texto ? `Texto del original: ${c.texto}` : ''].filter(Boolean).join('\n'),
        referente: { obra: r.item.nombre, cuenta: c.cuenta ? `@${String(c.cuenta).replace(/^@/, '')}` : null } })
      setEnlace(''); toast.success('Referencia lista: revisa el tema y toca «Crear carrusel»')
    } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }

  async function crear() {
    if (tema.trim().length < 15) return toast.error('Cuenta el tema con un poco más de detalle (qué historia, para quién)')
    if (!marca.marca_id) return toast.error('Elige la marca del carrusel')
    setOcupado('crear'); setEnviando([tema.trim().slice(0, 200)]); setPestana('lista')
    try {
      const r = await accionContenidoIA<{ aviso_render?: string }>('crear_pieza', {
        origen: 'tema', linea: 'marca_personal', tipo: 'carrusel', motor_imagen: 'carrusel', tema: tema.trim(), formato, laminas, estilo: estilo || undefined, imagenes, recurso_id: recursoId || undefined,
        estrategia, adjuntos: [...adjuntos, ...(referencia ? [referencia] : [])].map(({ clave, ...a }) => ({ ...a, clave })), recrear_referencia: referencia ? true : undefined,
        etiquetas: etiquetas.length ? etiquetas : undefined, cuenta_ig: cuenta.ig || undefined, pagina_id: cuenta.pagina || undefined,
        marca_agua: marca.modo !== 'ninguna' ? marca : { ...marca, modo: 'texto' }, sin_marca_agua: marca.modo === 'ninguna' || undefined,
        requiere_aprobacion: true, plataformas: ['instagram'], fecha_programada: new Date().toISOString(),
      })
      toast.success(`Carrusel en cola. ${r?.aviso_render || ''}`); setRefresco((x) => x + 1)
    } catch (e) { toast.error((e as Error).message) }
    setEnviando([]); setOcupado('')
  }

  return (
    <div>
      <PageHeader eyebrow="Marketing IA" title="Fábrica de carruseles" subtitle="Pide el carrusel con tus palabras. Lo hace tu PC con Claude Code, lámina por lámina con código, lo revisa el sistema y te llega para aprobar." />
      <div className="mb-6 grid gap-3 rounded-xl border border-border bg-white p-4">
        <div className="flex flex-wrap gap-1.5">{IDEAS.map((i) => <button key={i} onClick={() => setTema(i)} className="rounded-full border border-border px-2.5 py-1 text-[11px] text-text-muted hover:border-accent hover:text-text">{i}</button>)}</div>
        <EstadoEstudio />
        <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Tema: cuéntalo como se lo contarías a un diseñador <Ayuda termino="carrusel_fabrica" /></span>
          <textarea className={campo} rows={5} value={tema} onChange={(e) => setTema(e.target.value)} maxLength={4000} placeholder="Ej.: Una familia de cuatro con un solo baño a las 7 de la mañana: todos quieren entrar a la vez. Dibuja la planta, la carrera y la solución que lo resuelve." />
          <span className="mt-0.5 block text-right text-[10px] text-text-muted">{tema.length}/4000</span></label>
        <PrediccionTemprana cuenta={cuenta.ig} tipo="carrusel" estilo={estilo} texto={tema} />
        <div className="grid gap-2 rounded-lg border border-border bg-surface/40 p-3">
          <span className="text-xs font-medium text-text-muted">Recrear un carrusel o reel que viste <Ayuda termino="recrear_carrusel" /></span>
          {referencia ? (
            <span className="inline-flex w-fit items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5 text-[11px] text-accent">{referencia.nombre}{referencia.urls?.length ? ` · ${referencia.urls.length} láminas` : ''}<button type="button" onClick={() => setReferencia(null)} aria-label="Quitar"><X size={11} /></button></span>
          ) : (
            <div className="flex gap-2"><input className={campo} value={enlace} onChange={(e) => setEnlace(e.target.value)} placeholder="Enlace de Instagram (cuenta de empresa o creador)" />
              <button type="button" onClick={traerReferencia} disabled={ocupado === 'ref'} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 text-xs">{ocupado === 'ref' ? <Loader2 size={13} className="animate-spin" /> : <Link2 size={13} />} Traer</button></div>
          )}
        </div>
        <EstrategiaReel valor={estrategia} cambiar={setEstrategia} />
        <div className="grid gap-1">
          <span className="text-xs font-medium text-text-muted">Etiqueta y cuenta del contenido</span>
          <EtiquetasContenido etiquetas={etiquetas} cuenta={cuenta.ig} cuentas={cuentas}
            alCambiar={(c) => { if (c.etiquetas) setEtiquetas(c.etiquetas); if (c.cuenta_ig !== undefined) setCuenta({ ig: c.cuenta_ig, pagina: c.pagina_id || '' }) }} />
          {etiquetas.includes('ads') && <p className="text-[11px] text-violet-700">«Ads»: se publica apenas tu PC lo termine y pase la revisión, sin pasar por «por aprobar».</p>}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Formato <Ayuda termino="formato_carrusel" /></span>
            <select className={campo} value={formato} onChange={(e) => setFormato(e.target.value as '4:5' | '1:1')}><option value="4:5">4:5 vertical (1080 × 1350) — ocupa más pantalla</option><option value="1:1">1:1 cuadrado (1080 × 1080)</option></select></label>
          <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Láminas sugeridas <Ayuda termino="laminas_carrusel" /></span>
            <select className={campo} value={laminas} onChange={(e) => setLaminas(e.target.value)}>{['3 a 5', '5 a 8', '8 a 10'].map((x) => <option key={x} value={x}>{x} (el agente usa las que la historia pida)</option>)}</select></label>
          <EstilosCarrusel estilo={estilo} alCambiar={setEstilo} />
          <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Imágenes <Ayuda termino="imagenes_reel" /></span>
            <select className={campo} value={imagenes} onChange={(e) => setImagenes(e.target.value)}><option value="codigo">Solo código — todo dibujado con código (por defecto)</option><option value="codigo_arte">Código + arte generado, por capas (nunca foto con texto encima)</option><option value="libre">Libre — el agente decide</option></select></label>
          <MarcaDeAgua valor={marca} cambiar={setMarca} />
          <SelectorRecurso marcaId={marca.marca_id} valor={recursoId} cambiar={setRecursoId} />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => setPestana('biblioteca')} className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs hover:border-accent"><Paperclip size={12} /> Adjuntar de la Biblioteca</button>
          {adjuntos.map((a) => <span key={a.clave} className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5 text-[11px] text-accent">{a.tipo}: {a.nombre}<button type="button" onClick={() => alternar(a)}><X size={11} /></button></span>)}
          {!adjuntos.length && <span className="text-[11px] text-text-muted">Opcional: fotos reales de obra, plantas, capturas, tu logo.</span>}
        </div>
        <button onClick={crear} disabled={!!ocupado} className="inline-flex w-fit items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50">{ocupado === 'crear' ? <Loader2 size={15} className="animate-spin" /> : <GalleryHorizontalEnd size={15} />} Crear carrusel</button>
        <p className="text-[11px] text-text-muted">Llega «Por aprobar» con sus láminas, el texto de la publicación, los textos alternativos y la palabra clave. Nada sale a Instagram sin tu clic.</p>
      </div>
      <div className="mb-4 flex gap-1 border-b border-border">
        {([['lista', GalleryHorizontalEnd, 'Carruseles'], ['biblioteca', Library, `Biblioteca${adjuntos.length ? ` (${adjuntos.length})` : ''}`]] as const).map(([id, I, t]) => (
          <button key={id} onClick={() => setPestana(id)} className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm ${pestana === id ? 'border-accent font-medium text-accent' : 'border-transparent text-text-muted hover:text-text'}`}><I size={16} /> {t}</button>
        ))}
      </div>
      <div hidden={pestana !== 'lista'}><CarruselesPanel refresco={refresco} enviando={enviando} /></div>
      {pestana === 'biblioteca' && <Biblioteca que="carrusel" adjuntos={adjuntos} alternar={alternar} usarPrompt={(t) => { setTema(t); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
        recrear={(a, t) => { setReferencia({ ...a, tipo: 'referencia' }); setTema(`Recrea la referencia en carrusel: ${t}`); window.scrollTo({ top: 0, behavior: 'smooth' }); toast.success('Pedido armado: revisa y toca «Crear carrusel»') }} />}
    </div>
  )
}
