'use client'

// Biblioteca del Estudio: todo lo que se puede adjuntar a un reel (prompts, estilos, plantillas, elementos, personajes, marca, archivos, voces).
// Nada es obligatorio: el agente solo usa lo adjuntado. Los personajes son referencias opcionales, nunca un límite para los demás reels.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Loader2, Paperclip, Star, Trash2, Upload, Wand2 } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { acaFetch } from '@/lib/academy/cliente'
import { supabase } from '@/lib/supabase'
import { toast } from '@/lib/toast'
import catalogo from '@/lib/motores/hyperframes-catalogo.json'
import { PLANTILLAS_REMOTION, PROMPTS_SISTEMA, type ItemBiblioteca } from '@/lib/motores/biblioteca-semillas'
import { referenteDeArchivo, type Referente } from '@/lib/marketing/referentes'
import { Bento } from './Bento'
import { EstilosBiblioteca, type FilaEstilo } from './EstilosBiblioteca'
import { MaterialPropio } from './MaterialPropio'
import { Muestra } from './Muestra'
import { FichaReferencia, type AnalisisReferencia } from './FichaReferencia'
import { DestinoReferencia } from './DestinoReferencia'
import { PanelEstilo } from './PanelEstilo'
import { MarcasCuentas } from './MarcasCuentas'
import { decidida, destinoDe, marcasDeContenido, type ConfiguracionEstilo, type DestinoReferencia as Destino } from '@/lib/marketing/destino-referencia'

// urls: las láminas de un carrusel · referente: obra de otra empresa (los archivos de «Referencias» lo son salvo los marcados como propios, 2026-11-07)
export interface Adjunto { clave: string; tipo: string; nombre: string; texto?: string; url?: string; urls?: string[]; clip?: string; referente?: Referente | null }
type Seccion = 'prompt' | 'estilo' | 'elemento' | 'personaje' | 'marca' | 'archivo' | 'material' | 'sonido'
const SECCIONES: [Seccion, string][] = [['prompt', 'Prompts'], ['estilo', 'Estilos'], ['elemento', 'Elementos'], ['personaje', 'Personajes'], ['marca', 'Marca'], ['archivo', 'Referencias'], ['material', 'Material propio'], ['sonido', 'Música con licencia']]
interface ItemCatalogo { n: string; t: string; ti: string; d: string; tags: string[]; w?: number; h?: number; img?: string | null; vid?: string | null }
const CAT = catalogo as ItemCatalogo[]
const campo = 'w-full rounded-lg border border-border bg-white px-2 py-1.5 text-xs'

function aAdjunto(it: ItemBiblioteca): Adjunto {
  const c = it.contenido || {}
  const extra = [c.colores?.length ? `Colores: ${c.colores.join(', ')}` : '', c.fuentes?.length ? `Fuentes: ${c.fuentes.join(', ')}` : ''].filter(Boolean).join(' · ')
  const an = c.analisis as AnalisisReferencia | undefined   // con la ficha analizada, el agente recibe también el análisis (2026-11-17)
  const analisis = an?.estado === 'listo' ? ['ANÁLISIS DE LA REFERENCIA:', an.resumen, an.gancho?.por_que && `Gancho: ${an.gancho.por_que}`, an.ritmo?.descripcion && `Ritmo: ${an.ritmo.descripcion}`,
    an.por_que_funciona?.length && `Por qué funciona: ${an.por_que_funciona.join('; ')}`, an.que_tomar?.length && `Tomar: ${an.que_tomar.join('; ')}`, an.que_no_copiar?.length && `No copiar: ${an.que_no_copiar.join('; ')}`].filter(Boolean).join('\n') : ''
  return { clave: it.id, tipo: it.tipo, nombre: it.nombre, texto: [c.texto, it.descripcion, extra, analisis].filter(Boolean).join('\n').slice(0, 6000), url: (c.url as string) || it.preview_url || undefined, ...(Array.isArray(c.urls) ? { urls: c.urls as string[] } : {}),
    referente: referenteDeArchivo(it) }
}

function Imagen({ src, alt, contener }: { src?: string | null; alt: string; contener?: boolean }) {
  const [mal, setMal] = useState(false)
  if (!src || mal) return <div className="flex h-full w-full items-center justify-center bg-surface-alt p-2 text-center text-[10px] text-text-muted">{alt}</div>
  return <img src={src} alt={alt} loading="lazy" onError={() => setMal(true)} className={`h-full w-full ${contener ? 'object-contain' : 'object-cover'}`} />
}

/** Lleva una referencia a la otra página (reel ↔ carrusel) con el pedido armado: se guarda en la pestaña y la otra página la toma al abrir. */
export function pasarReferencia(destino: '/marketing/animaciones' | '/marketing/carruseles', a: Adjunto, tema: string) {
  try { sessionStorage.setItem('referencia.pendiente', JSON.stringify({ a, tema })) } catch { /* sin almacenamiento: se abre igual */ }
  window.location.href = destino
}
/** La referencia que dejó la otra página (una sola vez). */
export function tomarReferenciaPendiente(): { a: Adjunto; tema: string } | null {
  try { const x = sessionStorage.getItem('referencia.pendiente'); sessionStorage.removeItem('referencia.pendiente'); return x ? JSON.parse(x) : null } catch { return null }
}

export function Biblioteca({ adjuntos, alternar, usarPrompt, recrear, que = 'reel' }: {
  adjuntos: Adjunto[]; alternar: (a: Adjunto) => void; usarPrompt: (t: string) => void
  recrear?: (a: Adjunto, tema: string, estilo: string) => void   // originales de un referente: el pedido queda armado con un clic (2026-10-27)
  que?: 'reel' | 'carrusel'   // en la Fábrica de carruseles: «Recrear este carrusel» en originales y referencias (2026-10-28)
}) {
  const [sec, setSec] = useState<Seccion>('prompt')
  const [items, setItems] = useState<ItemBiblioteca[]>([])
  const [faltaSql, setFaltaSql] = useState(false)
  const [busca, setBusca] = useState('')
  const [ocupado, setOcupado] = useState('')
  const [ficha, setFicha] = useState('')   // id de la referencia con la ficha abierta
  const [panel, setPanel] = useState<{ it: ItemBiblioteca; kit: 'reel' | 'carrusel' } | null>(null)   // panel de configuración del estilo (2026-11-19)
  const [filtroRef, setFiltroRef] = useState('todas')   // Referencias: todas · sin decidir · una cuenta
  const [nuevo, setNuevo] = useState({ nombre: '', texto: '', colores: '', fuentes: '' })
  const [musica, setMusica] = useState({ animo: 'alegre', licencia: '' })   // pistas reales con licencia para los reels (2026-10-27)
  const archivoRef = useRef<HTMLInputElement>(null)

  const cargar = useCallback(async () => {
    try {
      const r = await acaFetch<{ items: ItemBiblioteca[]; falta_sql?: boolean }>('/api/marketing/estudio')
      setItems(r.items); setFaltaSql(!!r.falta_sql)
    } catch (e) { toast.error((e as Error).message) }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  const adjunto = (id: string) => adjuntos.some((a) => a.clave === id)
  async function guardar(tipo: string, extra: Record<string, unknown> = {}) {
    if (!nuevo.nombre.trim()) return toast.error('Ponle un nombre')
    setOcupado('guardar')
    try {
      await acaFetch('/api/marketing/estudio', { body: { accion: 'guardar', tipo, nombre: nuevo.nombre, contenido: { texto: nuevo.texto, colores: nuevo.colores ? nuevo.colores.split(',').map((x) => x.trim()) : undefined, fuentes: nuevo.fuentes ? nuevo.fuentes.split(',').map((x) => x.trim()) : undefined }, ...extra } })
      setNuevo({ nombre: '', texto: '', colores: '', fuentes: '' }); toast.success('Guardado en la biblioteca'); cargar()
    } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }
  async function personaje() {
    if (!nuevo.nombre.trim() || nuevo.texto.trim().length < 15) return toast.error('Pon el nombre y describe al personaje (edad, rasgos, ropa, personalidad, estilo de dibujo)')
    setOcupado('personaje')
    try { await acaFetch('/api/marketing/estudio', { body: { accion: 'personaje', nombre: nuevo.nombre, descripcion: nuevo.texto } }); setNuevo({ nombre: '', texto: '', colores: '', fuentes: '' }); toast.success('Personaje creado con su hoja de referencia'); cargar() }
    catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }
  async function subir(files: FileList | null, tipo: 'archivo' | 'marca' | 'sonido') {
    if (tipo === 'sonido' && !musica.licencia.trim()) return toast.error('Escribe de dónde sale la pista y su licencia (por ejemplo: Sound Collection de Meta)')
    for (const f of Array.from(files || [])) {
      setOcupado(f.name)
      try {
        const firma = await acaFetch<{ path: string; token: string; bucket: string; url_publica: string; clase: string }>('/api/marketing/estudio', { body: { accion: 'firmar', nombre: f.name, mime: f.type || 'application/octet-stream', bytes: f.size } })
        const { error } = await supabase.storage.from(firma.bucket).uploadToSignedUrl(firma.path, firma.token, f, { contentType: f.type || 'application/octet-stream' })
        if (error) throw new Error(error.message)
        await acaFetch('/api/marketing/estudio', { body: { accion: 'guardar', tipo, nombre: (tipo === 'marca' && nuevo.nombre) ? `${nuevo.nombre} · ${f.name}` : f.name, contenido: { url: firma.url_publica, clase: firma.clase, ...(tipo === 'sonido' ? { licencia: musica.licencia.trim(), animos: [musica.animo] } : {}) },
          ...(tipo === 'sonido' ? { tags: ['musica-licencia', musica.animo] } : {}), preview_url: firma.clase === 'imagen' && !/heic|heif/i.test(f.type) ? firma.url_publica : undefined } })
        toast.success(`Subido: ${f.name}`)
      } catch (e) { toast.error(`${f.name}: ${(e as Error).message}`) }
    }
    setOcupado(''); if (archivoRef.current) archivoRef.current.value = ''; cargar()
  }
  // Crear un estilo desde una referencia: primero el panel de configuración, donde Byron explica qué quiere tomar y qué no (2026-11-19)
  function crearEstiloDesde(it: ItemBiblioteca, kit: 'reel' | 'carrusel') { setPanel({ it, kit }) }
  async function enviarEstilo(it: ItemBiblioteca, kit: 'reel' | 'carrusel', configuracion: ConfiguracionEstilo) {
    setOcupado(it.id)
    const base = { accion: 'crear_estilo', referencia_id: it.id, configuracion, indicaciones: `Referencia guardada por Byron: ${it.nombre}. ${it.descripcion || ''}`.slice(0, 1400) }
    const body = kit === 'carrusel' ? { ...base, kit: 'carrusel', referencia_urls: it.contenido?.urls } : { ...base, referencia_url: String(it.contenido?.url) }
    try {
      await acaFetch('/api/marketing/estudio', { body })
      toast.success('Tu PC empieza a crear el estilo con tu configuración (alrededor de una hora): lo verás en Estilos como «Por aprobar»')
      setPanel(null); setSec('estilo'); cargar()
    } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }
  const marcas = useMemo(() => marcasDeContenido(items.filter((i) => i.tipo === 'marca') as never), [items])
  const tiposExtra = useMemo(() => [...new Set(items.filter((i) => i.tipo === 'archivo').flatMap((i) => destinoDe(i.contenido)?.tipos || []))], [items])
  const ponerDestino = (id: string, d: Destino | null) => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, contenido: { ...(x.contenido || {}), destino: d || undefined } } : x)))
  async function accion(it: ItemBiblioteca, a: 'favorito' | 'borrar') {
    if (a === 'borrar' && !confirm(`¿Borrar «${it.nombre}» de la biblioteca?`)) return
    try { await acaFetch('/api/marketing/estudio', { body: { accion: a, id: it.id, favorito: !it.favorito } }); cargar() } catch (e) { toast.error((e as Error).message) }
  }

  const propios = items.filter((i) => i.tipo === sec || (sec === 'estilo' && i.tipo === 'plantilla'))
  const sistema: ItemBiblioteca[] = sec === 'prompt' ? PROMPTS_SISTEMA : sec === 'estilo' ? [
    ...CAT.filter((c) => c.t === 'example').map((c) => ({ id: `hf-ej-${c.n}`, tipo: 'estilo' as const, motor: 'hyperframes' as const, nombre: `${c.ti} (HyperFrames)`, descripcion: c.d, contenido: { texto: `Usa como estilo de partida el ejemplo oficial «${c.n}» de HyperFrames (npx hyperframes init <dir> --example ${c.n}).` }, preview_url: c.img, origen: 'sistema' as const })),
    ...PLANTILLAS_REMOTION] : []
  const q = busca.trim().toLowerCase()
  const lista = [...propios, ...sistema].filter((i) => !q || `${i.nombre} ${i.descripcion || ''} ${(i.tags || []).join(' ')}`.toLowerCase().includes(q))
    // Referencias por cuenta o sin decidir (2026-11-19)
    .filter((i) => sec !== 'archivo' || filtroRef === 'todas' || (filtroRef === 'sin' ? !decidida(i.contenido) : !!destinoDe(i.contenido)?.cuentas.includes(filtroRef)))
  const refs = sec === 'archivo' ? propios : []
  const sinDecidir = refs.filter((i) => !decidida(i.contenido)).length

  const Tarjeta = ({ it }: { it: ItemBiblioteca }) => (
    <div className={`flex h-full flex-col overflow-hidden rounded-lg border bg-white ${adjunto(it.id) ? 'border-accent ring-2 ring-accent/30' : 'border-border'}`}>
      {it.tipo === 'archivo' ? (
        // Referencia: la pieza entera (cuadro 1:1 sin recortar) y un clic abre su ficha (Byron, 2026-11-17)
        <button type="button" onClick={() => setFicha(it.id)} className="relative aspect-square min-h-0 w-full flex-none overflow-hidden bg-black" title="Abrir la ficha de la referencia">
          <Imagen src={it.preview_url || (it.contenido?.clase === 'imagen' ? String(it.contenido?.url || '') : '')} alt={it.nombre} contener />
          {(it.contenido?.analisis as AnalisisReferencia | undefined)?.estado === 'listo' && <span className="absolute left-1 top-1 rounded-full bg-green-600 px-1.5 py-0.5 text-[9px] text-white">Analizada</span>}
          {Array.isArray(it.contenido?.urls) && <span className="absolute right-1 top-1 rounded-full bg-black/70 px-1.5 py-0.5 text-[9px] text-white">{(it.contenido.urls as string[]).length} láminas</span>}
          {it.contenido?.clase === 'video' && <span className="absolute right-1 top-1 rounded-full bg-black/70 px-1.5 py-0.5 text-[9px] text-white">Video</span>}
        </button>
      ) : (it.preview_url || it.contenido?.vid || ['personaje', 'marca', 'estilo', 'elemento'].includes(it.tipo)) && <div className="aspect-video min-h-0 flex-none overflow-hidden bg-black">{it.contenido?.vid ? <Muestra vid={String(it.contenido.vid)} img={it.preview_url} titulo={it.nombre} /> : <Imagen src={it.preview_url} alt={it.nombre} />}</div>}
      <div className="flex min-h-0 flex-1 flex-col gap-1 p-2">
        <p className="text-[11px] font-medium leading-tight">{it.tipo === 'archivo' ? <button type="button" onClick={() => setFicha(it.id)} className="text-left hover:text-accent hover:underline">{it.nombre}</button> : it.nombre} {it.origen === 'sistema' && <span className="text-text-muted">· del sistema</span>}</p>
        {(it.descripcion || it.contenido?.texto) && <p className="line-clamp-3 text-[10px] leading-snug text-text-muted">{it.descripcion || it.contenido?.texto}</p>}
        {it.tipo === 'archivo' && it.origen !== 'sistema' && <DestinoReferencia compacto id={it.id} contenido={it.contenido} marcas={marcas} onGuardado={(d) => ponerDestino(it.id, d)} />}
        <div className="mt-auto flex flex-wrap gap-1 pt-1">
          <button type="button" onClick={() => alternar(aAdjunto(it))} className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] ${adjunto(it.id) ? 'border-accent text-accent' : 'border-border'}`}><Paperclip size={11} /> {adjunto(it.id) ? 'Adjuntado' : 'Adjuntar'}</button>
          {/* Cualquier referencia con video crea un estilo de reel, y cualquier carrusel uno de carrusel (Byron, 2026-11-17: «debe poder hacer todo») */}
          {it.tipo === 'archivo' && typeof it.contenido?.url === 'string' && ((it.tags || []).includes('referencia-estilo') || it.contenido?.clase === 'video' || /\.(mp4|mov|webm)(\?|$)/i.test(it.contenido.url)) && (
            <button type="button" disabled={!!ocupado} onClick={() => crearEstiloDesde(it, 'reel')} className="inline-flex items-center gap-1 rounded-md bg-accent px-1.5 py-0.5 text-[10px] text-white"><Wand2 size={11} /> Crear estilo de reel <Ayuda termino="crear_estilo" /></button>)}
          {it.tipo === 'archivo' && it.contenido?.clase === 'carrusel' && Array.isArray(it.contenido?.urls) && it.contenido.urls.length >= 2 && (
            <button type="button" disabled={!!ocupado} onClick={() => crearEstiloDesde(it, 'carrusel')} className="inline-flex items-center gap-1 rounded-md bg-accent px-1.5 py-0.5 text-[10px] text-white"><Wand2 size={11} /> Crear estilo de carrusel <Ayuda termino="crear_estilo_carrusel" /></button>)}
          {it.tipo === 'prompt' && <button type="button" onClick={() => usarPrompt(String(it.contenido?.texto || ''))} className="rounded-md border border-border px-1.5 py-0.5 text-[10px]">Usar como prompt</button>}
          {recrear && que === 'reel' && typeof it.contenido?.estilo === 'string' && (it.tags || []).some((t) => t.startsWith('original-')) && (
            <button type="button" onClick={() => recrear(aAdjunto(it), String(it.contenido?.tema || it.nombre), String(it.contenido?.estilo))}
              className="inline-flex items-center gap-1 rounded-md bg-accent px-1.5 py-0.5 text-[10px] text-white"><Wand2 size={11} /> Recrear este reel <Ayuda termino="recrear_original" /></button>)}
          {recrear && que === 'carrusel' && (it.tags || []).some((t) => t.startsWith('original-') || t === 'referencia') && (
            <button type="button" onClick={() => recrear(aAdjunto(it), String(it.contenido?.tema || it.nombre), '')}
              className="inline-flex items-center gap-1 rounded-md bg-accent px-1.5 py-0.5 text-[10px] text-white"><Wand2 size={11} /> Recrear este carrusel <Ayuda termino="recrear_carrusel" /></button>)}
          {it.origen !== 'sistema' && <>
            <button type="button" onClick={() => accion(it, 'favorito')} className="rounded-md border border-border px-1.5 py-0.5 text-[10px]"><Star size={11} className={it.favorito ? 'fill-amber-400 text-amber-500' : ''} /></button>
            <button type="button" onClick={() => accion(it, 'borrar')} className="rounded-md border border-border px-1.5 py-0.5 text-[10px] text-red-600"><Trash2 size={11} /></button>
          </>}
        </div>
      </div>
    </div>
  )

  return (
    <div className="grid gap-3">
      {faltaSql && <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">Falta pegar el SQL 067 en Supabase para guardar tus cosas en la biblioteca. Lo del sistema sí funciona.</p>}
      <div className="flex flex-wrap items-center gap-1">
        {SECCIONES.map(([id, t]) => <button key={id} type="button" onClick={() => setSec(id)} className={`rounded-full border px-2.5 py-1 text-xs ${sec === id ? 'border-accent text-accent' : 'border-border text-text-muted'}`}>{t}</button>)}
        <Ayuda termino="biblioteca_estudio" />
        <input className="ml-auto w-48 rounded-lg border border-border px-2 py-1 text-xs" placeholder="Buscar…" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </div>

      {sec === 'marca' && <MarcasCuentas items={items} alGuardar={cargar} />}
      {sec === 'material' ? <MaterialPropio adjuntos={adjuntos} alternar={alternar} /> : sec === 'elemento' ? (
        <div className="grid gap-2">
          <p className="text-[11px] text-text-muted">Piezas del catálogo oficial de HyperFrames (456). Adjunta las que quieras que el agente use; también puedes elegirlas en los ajustes de HyperFrames al crear el reel.</p>
          <Bento altoMax={620} info={92} items={CAT.filter((c) => c.t !== 'example' && (!q || `${c.n} ${c.ti} ${c.d} ${c.tags.join(' ')}`.toLowerCase().includes(q))).sort((a, b) => Number(!!b.vid) * 2 + Number(!!b.img) - Number(!!a.vid) * 2 - Number(!!a.img)).slice(0, 160)}
            hijo={(c) => {
              const id = `hf-${c.n}`
              const it: ItemBiblioteca = { id, tipo: 'elemento', motor: 'hyperframes', nombre: c.ti, descripcion: c.d, contenido: { texto: `Pieza del catálogo de HyperFrames: npx hyperframes add ${c.n}`, vid: c.vid || undefined }, preview_url: c.img, origen: 'sistema' }
              return <Tarjeta it={it} />
            }} />
        </div>
      ) : (
        <>
          {sec !== 'estilo' && (
            <div className="grid gap-2 rounded-lg border border-border bg-surface-alt/40 p-2 sm:grid-cols-[1fr_2fr_auto]">
              <input className={campo} placeholder={sec === 'personaje' ? 'Nombre del personaje' : sec === 'marca' ? 'Nombre de la marca o cuenta' : 'Nombre'} value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} />
              {sec === 'marca' ? (
                <div className="grid gap-1 sm:grid-cols-2">
                  <input className={campo} placeholder="Colores (hex, separados por coma)" value={nuevo.colores} onChange={(e) => setNuevo({ ...nuevo, colores: e.target.value })} />
                  <input className={campo} placeholder="Fuentes (separadas por coma)" value={nuevo.fuentes} onChange={(e) => setNuevo({ ...nuevo, fuentes: e.target.value })} />
                </div>
              ) : sec === 'sonido' ? (
                <div className="grid gap-1 sm:grid-cols-2">
                  <select className={campo} value={musica.animo} onChange={(e) => setMusica({ ...musica, animo: e.target.value })}>
                    {[['alegre', 'Alegre'], ['chill', 'Tranquila'], ['energico', 'Enérgica'], ['epico', 'Épica'], ['suspenso', 'Suspenso']].map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                  </select>
                  <input className={campo} placeholder="De dónde sale y su licencia (ej.: Sound Collection de Meta)" value={musica.licencia} onChange={(e) => setMusica({ ...musica, licencia: e.target.value })} />
                </div>
              ) : sec !== 'archivo' && (
                <textarea className={campo} rows={2} placeholder={sec === 'prompt' ? 'Tu receta de prompt (usa [CORCHETES] para lo que cambia)' : 'Describe al personaje: edad, rasgos, ropa, personalidad y estilo de dibujo'} value={nuevo.texto} onChange={(e) => setNuevo({ ...nuevo, texto: e.target.value })} />
              )}
              <div className="flex items-start gap-1">
                {sec === 'prompt' && <button type="button" disabled={!!ocupado} onClick={() => guardar('prompt')} className="rounded-lg bg-primary px-3 py-1.5 text-xs text-white">Guardar</button>}
                {sec === 'personaje' && <button type="button" disabled={!!ocupado} onClick={personaje} className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs text-white">{ocupado === 'personaje' ? <Loader2 size={12} className="animate-spin" /> : <Wand2 size={12} />} Crear con arte</button>}
                {sec === 'marca' && <button type="button" disabled={!!ocupado} onClick={() => guardar('marca')} className="rounded-lg bg-primary px-3 py-1.5 text-xs text-white">Guardar marca</button>}
                {(sec === 'archivo' || sec === 'marca' || sec === 'sonido') && <>
                  <input ref={archivoRef} type="file" multiple className="hidden" accept={sec === 'sonido' ? 'audio/*' : 'image/*,video/*,audio/*,.heic,.heif,.ttf,.otf'} onChange={(e) => subir(e.target.files, sec === 'marca' ? 'marca' : sec === 'sonido' ? 'sonido' : 'archivo')} />
                  <button type="button" disabled={!!ocupado} onClick={() => archivoRef.current?.click()} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs">{ocupado && ocupado !== 'guardar' && ocupado !== 'personaje' ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />} {sec === 'marca' ? 'Subir logo/fuente' : sec === 'sonido' ? 'Subir pistas' : 'Subir archivos'}</button>
                </>}
              </div>
            </div>
          )}
          {sec === 'sonido' && <p className="text-[11px] text-text-muted">Pistas reales con licencia para redes. Cada reel toma una del ánimo que pide su estilo, la recorta con fundido y anota la licencia; si no hay ninguna, usa la música generada. <Ayuda termino="musica_licencia" /></p>}
          {sec === 'personaje' && <p className="text-[11px] text-text-muted">Los personajes son una referencia OPCIONAL: solo aparecen en un reel si los adjuntas. Sin adjuntar, el agente crea los personajes que la historia necesite.</p>}
          {sec === 'archivo' && <p className="text-[11px] text-text-muted">Reels de otras cuentas que guardaste de Instagram y tus propios archivos. Sirven para dos cosas: <b>crear un estilo</b> desde una referencia o <b>adjuntarlos</b> a un reel que vas a pedir. En cada tarjeta eliges a qué cuentas aporta.</p>}
          {sec === 'archivo' && (
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[11px] text-text-muted">Ver:</span>
              {([['todas', `Todas · ${refs.length}`], ['sin', `Sin decidir · ${sinDecidir}`], ...marcas.map((m) => [m.id, `${m.nombre} · ${refs.filter((i) => destinoDe(i.contenido)?.cuentas.includes(m.id)).length}`])] as [string, string][]).map(([id, t]) => (
                <button key={id} type="button" onClick={() => setFiltroRef(id)} className={`rounded-full border px-2.5 py-0.5 text-[11px] ${filtroRef === id ? 'border-accent text-accent' : 'border-border text-text-muted'}`}>{t}</button>))}
              <Ayuda termino="destino_referencia" />
            </div>)}
          {sec === 'estilo' ? (
            <>
              <EstilosBiblioteca items={items as unknown as FilaEstilo[]} busca={busca} recargar={cargar} />
              {lista.length > 0 && (
                <details className="rounded-lg border border-border p-3"><summary className="cursor-pointer text-xs font-semibold">Plantillas del sistema (HyperFrames y Remotion) · {lista.length}</summary>
                  <div className="mt-2"><Bento altoMax={620} info={92} items={lista.filter((x) => x.tipo !== 'estilo' || x.origen === 'sistema').map((x) => ({ ...x, w: 16, h: x.preview_url ? 15 : 7 }))} hijo={(x) => <Tarjeta it={x} />} /></div></details>)}
            </>
          ) : lista.length ? <Bento altoMax={sec === 'archivo' ? 900 : 620} info={sec === 'archivo' ? 150 : 92} items={lista.map((x) => ({ ...x, w: 16, h: x.tipo === 'archivo' ? 16 : x.preview_url || ['personaje', 'marca', 'estilo'].includes(x.tipo) ? 15 : 7 }))} hijo={(x) => <Tarjeta it={x} />} />
            : <p className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-text-muted">Aún no hay nada aquí.</p>}
        </>
      )}
      {(() => {
        const f = ficha ? items.find((i) => i.id === ficha) : undefined
        if (!f) return null
        const a = aAdjunto(f)
        const reel = (t: string) => { setFicha(''); if (que === 'reel' && recrear) recrear(a, t, '') ; else pasarReferencia('/marketing/animaciones', a, t) }
        const carrusel = (t: string) => { setFicha(''); if (que === 'carrusel' && recrear) recrear(a, t, ''); else pasarReferencia('/marketing/carruseles', a, t) }
        return <FichaReferencia it={f} onCerrar={() => { setFicha(''); cargar() }} adjuntado={adjunto(f.id)} alternar={() => alternar(a)} ocupado={!!ocupado}
          recrearReel={reel} recrearCarrusel={carrusel} crearEstilo={(k) => { setFicha(''); crearEstiloDesde(f, k) }}
          destino={<DestinoReferencia id={f.id} contenido={f.contenido} marcas={marcas} tiposExtra={tiposExtra} creador={typeof f.contenido?.cuenta === 'string' ? f.contenido.cuenta.replace(/^@/, '') : undefined}
            onGuardado={(d) => { ponerDestino(f.id, d); cargar() }} />} />
      })()}
      {panel && (() => {
        const d = destinoDe(panel.it.contenido)
        return <PanelEstilo kit={panel.kit} titulo={`Crear estilo de ${panel.kit} desde «${panel.it.nombre.slice(0, 70)}»`} marcas={marcas} referencia={panel.it.nombre}
          analisis={panel.it.contenido?.analisis as AnalisisReferencia | undefined} cuentasRef={d?.cuentas} tiposRef={d?.tipos}
          onCerrar={() => setPanel(null)} onEnviar={(cfg) => enviarEstilo(panel.it, panel.kit, cfg)} textoBoton="Crear el estilo con esta configuración" />
      })()}
    </div>
  )
}
