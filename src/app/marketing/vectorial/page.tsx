'use client'

// MARKETING → DISEÑO VECTORIAL. Arma piezas de anuncio (SVG editable + PNG para Meta) con plantillas, la marca y los datos.
// Academy la usa pasando ?curso=<id>: título, precio vigente, fechas y marca salen de la base. La IA solo propone textos.
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Download, Loader2, Sparkles, Wand2 } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { acaFetch } from '@/lib/academy/cliente'
import { lecturasPieza } from '@/lib/lecturas-vectorial'
import { toast } from '@/lib/toast'
import { FORMATOS, PLANTILLAS, type DatosAnuncio, type FormatoId, type MarcaVec, type PlantillaId } from '@/lib/vectorial/tipos'
import { useLandingsAcademy } from '@/app/marketing-ia/LandingsAcademyPanel'

interface Propuesta { titular: string; subtitulo?: string; etiqueta?: string; cta?: string; puntos?: string[] }
interface BaseCurso { marca: MarcaVec; datos: DatosAnuncio; cuenta: { cifra: string; texto: string; fuente: string } | null; curso: { titulo: string } }

const MARCA_INICIAL: MarcaVec = { nombre: '', fondo: '#0f172a', texto: '#ffffff', acento: '#e8501c', tipografia: 'inter' }
const TIPOGRAFIAS: Record<string, string> = { inter: 'Moderna (Inter)', fraunces: 'Editorial (Fraunces)', grotesk: 'Tecnológica (Space Grotesk)' }
const usd = (n: number) => (n < 0.01 ? `$${n.toFixed(4).replace('.', ',')}` : `$${n.toFixed(3).replace('.', ',')}`)

const campo = 'w-full rounded-lg border border-border px-3 py-2 text-sm bg-white'
const etiqueta = 'block text-xs font-medium text-text-muted mb-1'

function Campo({ nombre, valor, onChange, max, ayuda, area }: { nombre: string; valor?: string; onChange: (v: string) => void; max?: number; ayuda?: string; area?: boolean }) {
  return (
    <label className="block">
      <span className={etiqueta}>{nombre} {ayuda && <Ayuda termino={ayuda} />}{max ? <span className="font-normal opacity-60"> · {(valor || '').length}/{max}</span> : null}</span>
      {area
        ? <textarea className={campo} rows={2} value={valor || ''} maxLength={max} onChange={(e) => onChange(e.target.value)} />
        : <input className={campo} value={valor || ''} maxLength={max} onChange={(e) => onChange(e.target.value)} />}
    </label>
  )
}

function Vectorial() {
  const params = useSearchParams()
  const landings = useLandingsAcademy()
  const [cursoId, setCursoId] = useState(params.get('curso') || '')
  const [base, setBase] = useState<BaseCurso | null>(null)
  const [plantilla, setPlantilla] = useState<PlantillaId>('oferta')
  const [formato, setFormato] = useState<FormatoId>('cuadrado')
  const [marca, setMarca] = useState<MarcaVec>(MARCA_INICIAL)
  const [datos, setDatos] = useState<DatosAnuncio>({ titular: '', cta: 'Escríbenos por WhatsApp' })
  const [vista, setVista] = useState<{ svg: string; avisos: string[] } | null>(null)
  const [dibujando, setDibujando] = useState(false)
  const [error, setError] = useState('')
  const [propuestas, setPropuestas] = useState<Propuesta[]>([])
  const [idea, setIdea] = useState('')
  const [pensando, setPensando] = useState(false)
  const [costo, setCosto] = useState(0.001)
  const [bajando, setBajando] = useState(false)
  const turno = useRef(0)

  const set = (p: Partial<DatosAnuncio>) => setDatos((d) => ({ ...d, ...p }))

  useEffect(() => { acaFetch<{ costo_propuesta_usd: { tipico: number } }>('/api/marketing/vectorial?info=1').then((r) => setCosto(r.costo_propuesta_usd.tipico)).catch(() => undefined) }, [])

  // Al elegir un curso de Academy se cargan marca y datos desde la base.
  useEffect(() => {
    if (!cursoId) { setBase(null); return }
    acaFetch<BaseCurso>(`/api/marketing/vectorial?curso=${cursoId}`).then((b) => { setBase(b); setMarca(b.marca); setDatos(b.datos); setPropuestas([]) }).catch((e) => toast.error(e.message))
  }, [cursoId])

  // Vista previa: se vuelve a dibujar medio segundo después del último cambio.
  const pedido = useMemo(() => ({ accion: 'componer', plantilla, formato, marca, datos }), [plantilla, formato, marca, datos])
  useEffect(() => {
    const mio = ++turno.current
    if (plantilla !== 'cifra' && !datos.titular.trim()) { setVista(null); setError('Escribe el titular para ver la pieza'); setDibujando(false); return }
    setDibujando(true)
    const t = setTimeout(() => {
      acaFetch<{ svg: string; avisos: string[] }>('/api/marketing/vectorial', { body: pedido })
        .then((r) => { if (mio === turno.current) { setVista(r); setError('') } })
        .catch((e) => { if (mio === turno.current) { setError(e.message); setVista(null) } })
        .finally(() => { if (mio === turno.current) setDibujando(false) })
    }, 500)
    return () => clearTimeout(t)
  }, [pedido]) // eslint-disable-line react-hooks/exhaustive-deps

  const lecturas = useMemo(() => lecturasPieza({ plantilla, formato, marca, datos, avisos: vista?.avisos || [] }), [plantilla, formato, marca, datos, vista])

  const bajar = (nombre: string, blob: Blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000) }
  const archivo = (f: FormatoId, ext: string) => `${(marca.nombre || 'pieza').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${plantilla}-${f}.${ext}`
  const bajarPng = useCallback(async (f: FormatoId) => {
    const r = await acaFetch<{ png_base64: string }>('/api/marketing/vectorial', { body: { ...pedido, formato: f, png: true } })
    const bin = atob(r.png_base64); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i)
    bajar(archivo(f, 'png'), new Blob([u8], { type: 'image/png' }))
  }, [pedido]) // eslint-disable-line react-hooks/exhaustive-deps
  const bajarTodos = async () => { setBajando(true); try { for (const f of Object.keys(FORMATOS) as FormatoId[]) { await bajarPng(f); await new Promise((r) => setTimeout(r, 300)) } } catch (e) { toast.error((e as Error).message) } setBajando(false) }

  async function proponer() {
    setPensando(true)
    try {
      const r = await acaFetch<{ propuestas: Propuesta[]; avisos: string[]; costo_usd: number }>('/api/marketing/vectorial', { body: { accion: 'proponer', plantilla, curso_id: cursoId || undefined, contexto: [datos.titular, datos.subtitulo, idea].filter(Boolean).join('. '), marca_nombre: marca.nombre, idea } })
      setPropuestas(r.propuestas); r.avisos.forEach((a) => toast.error(a))
      toast.success(`Propuestas listas · costó ${usd(r.costo_usd)}`)
    } catch (e) { toast.error((e as Error).message) }
    setPensando(false)
  }
  const aplicar = (p: Propuesta) => set({ titular: p.titular, subtitulo: p.subtitulo ?? datos.subtitulo, etiqueta: p.etiqueta ?? datos.etiqueta, cta: p.cta ?? datos.cta, puntos: p.puntos?.length ? p.puntos : datos.puntos })
  const usarCuenta = () => { if (base?.cuenta) { setPlantilla('cifra'); set({ cifra: base.cuenta.cifra, cifra_texto: base.cuenta.texto, fuente_dato: base.cuenta.fuente }) } }

  const f = FORMATOS[formato]
  const imgSrc = vista ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(vista.svg)}` : ''

  return (
    <div className="p-4 sm:p-6 max-w-[1400px] mx-auto">
      <PageHeader
        eyebrow="Marketing"
        title={<>Diseño vectorial <Ayuda termino="pieza_vectorial" /></>}
        subtitle="Piezas de anuncio listas para Meta: eliges la plantilla, cargas tu marca y los datos, y descargas el PNG (para subir) y el SVG (para editar). Sin diseñador y sin gastar IA en el dibujo."
      />
      <Lecturas items={lecturas} titulo="¿Qué mejorar en esta pieza?" />

      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] gap-6 items-start">
        <div className="space-y-4">
          <section className="bg-white rounded-xl border border-border p-4 space-y-3">
            <label className="block">
              <span className={etiqueta}>¿Para qué curso de Academy? <span className="font-normal opacity-60">· trae marca, precio vigente y fechas desde la base</span></span>
              <select className={campo} value={cursoId} onChange={(e) => setCursoId(e.target.value)}>
                <option value="">Ninguno: lo escribo yo</option>
                {(landings || []).map((l) => <option key={l.id} value={l.id}>{l.titulo}</option>)}
              </select>
            </label>
            {base?.cuenta && (
              <button onClick={usarCuenta} className="text-xs rounded-lg border border-border px-3 py-1.5 hover:border-accent">
                Hacer una pieza de cuenta regresiva: «{base.cuenta.cifra} {base.cuenta.texto}»
              </button>
            )}
          </section>

          <section className="bg-white rounded-xl border border-border p-4">
            <p className={etiqueta}>Plantilla</p>
            <div className="grid sm:grid-cols-2 gap-2">
              {(Object.keys(PLANTILLAS) as PlantillaId[]).map((id) => (
                <button key={id} onClick={() => setPlantilla(id)} className={`text-left rounded-lg border p-3 transition ${plantilla === id ? 'border-accent bg-accent/5' : 'border-border hover:border-accent/50'}`}>
                  <span className="text-sm font-medium">{PLANTILLAS[id].nombre}</span>
                  <span className="block text-xs text-text-muted mt-0.5">{PLANTILLAS[id].para}</span>
                </button>
              ))}
            </div>
            <p className={`${etiqueta} mt-4`}>Formato <Ayuda termino="zona_segura" /></p>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(FORMATOS) as FormatoId[]).map((id) => (
                <button key={id} onClick={() => setFormato(id)} className={`rounded-lg border px-3 py-1.5 text-xs ${formato === id ? 'border-accent bg-accent/5 font-medium' : 'border-border hover:border-accent/50'}`} title={FORMATOS[id].uso}>{FORMATOS[id].nombre}</button>
              ))}
            </div>
          </section>

          <section className="bg-white rounded-xl border border-border p-4 space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <p className="text-sm font-medium">Textos y datos</p>
              <span className="inline-flex items-center gap-1.5">
                <button onClick={proponer} disabled={pensando} className="px-3 py-1.5 text-xs font-medium rounded-lg bg-accent text-white hover:opacity-90 disabled:opacity-50 inline-flex items-center gap-1.5">
                  {pensando ? <Loader2 size={13} className="animate-spin" /> : <Wand2 size={13} />} Proponer textos con IA · ≈ {usd(costo)}
                </button>
                <Ayuda termino="propuesta_ia" lado="izquierda" />
              </span>
            </div>
            {!cursoId && <Campo nombre="Idea para la IA (opcional)" valor={idea} onChange={setIdea} max={300} area />}
            {propuestas.length > 0 && (
              <div className="grid gap-2">
                {propuestas.map((p, i) => (
                  <button key={i} onClick={() => aplicar(p)} className="text-left rounded-lg border border-border p-3 hover:border-accent">
                    <span className="text-sm font-medium">{p.titular}</span>
                    {p.subtitulo && <span className="block text-xs text-text-muted mt-0.5">{p.subtitulo}</span>}
                    <span className="block text-[11px] text-accent mt-1">Usar esta propuesta</span>
                  </button>
                ))}
              </div>
            )}
            <Campo nombre="Titular" valor={datos.titular} onChange={(v) => set({ titular: v })} max={120} />
            {(plantilla === 'oferta' || plantilla === 'titular') && <Campo nombre="Subtítulo" valor={datos.subtitulo} onChange={(v) => set({ subtitulo: v })} max={160} />}
            <div className="grid sm:grid-cols-2 gap-3">
              <Campo nombre="Etiqueta (ej. Preventa)" valor={datos.etiqueta} onChange={(v) => set({ etiqueta: v })} max={28} />
              <Campo nombre="Texto del botón" valor={datos.cta} onChange={(v) => set({ cta: v })} max={40} />
            </div>
            {plantilla !== 'cifra' && (
              <div className="grid sm:grid-cols-3 gap-3">
                <Campo nombre="Precio" valor={datos.precio} onChange={(v) => set({ precio: v })} max={16} />
                <Campo nombre="Precio anterior" valor={datos.precio_antes} onChange={(v) => set({ precio_antes: v })} max={16} />
                <Campo nombre="Nota del precio" valor={datos.nota_precio} onChange={(v) => set({ nota_precio: v })} max={80} />
              </div>
            )}
            {plantilla === 'oferta' && (
              <>
                <div className="grid sm:grid-cols-2 gap-3">
                  <Campo nombre="Fecha y hora" valor={datos.fecha} onChange={(v) => set({ fecha: v })} max={60} />
                  <Campo nombre="Lugar" valor={datos.lugar} onChange={(v) => set({ lugar: v })} max={40} />
                </div>
                <Campo nombre="Enlace de la foto (https, sin letras encima)" valor={datos.foto_url} onChange={(v) => set({ foto_url: v })} max={800} />
              </>
            )}
            {plantilla === 'cifra' && (
              <>
                <div className="grid sm:grid-cols-[140px_1fr] gap-3">
                  <Campo nombre="Cifra" valor={datos.cifra} onChange={(v) => set({ cifra: v })} max={14} />
                  <Campo nombre="Qué significa" valor={datos.cifra_texto} onChange={(v) => set({ cifra_texto: v })} max={170} />
                </div>
                <Campo nombre="Fuente de la cifra" ayuda="fuente_cifra" valor={datos.fuente_dato} onChange={(v) => set({ fuente_dato: v })} max={140} />
              </>
            )}
            {plantilla === 'lista' && (
              <Campo nombre="Puntos (uno por línea, máximo 4)" valor={(datos.puntos || []).join('\n')} onChange={(v) => set({ puntos: v.split('\n').slice(0, 4) })} area />
            )}
          </section>

          <section className="bg-white rounded-xl border border-border p-4 space-y-3">
            <p className="text-sm font-medium">Marca {base && <span className="text-xs font-normal text-text-muted">· tomada de Academy</span>}</p>
            <div className="grid sm:grid-cols-2 gap-3">
              <Campo nombre="Nombre" valor={marca.nombre} onChange={(v) => setMarca({ ...marca, nombre: v })} max={60} />
              <label className="block"><span className={etiqueta}>Tipografía</span>
                <select className={campo} value={marca.tipografia} onChange={(e) => setMarca({ ...marca, tipografia: e.target.value as MarcaVec['tipografia'] })}>
                  {Object.entries(TIPOGRAFIAS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {([['fondo', 'Fondo'], ['texto', 'Texto'], ['acento', 'Acento']] as const).map(([k, n]) => (
                <label key={k} className="block"><span className={etiqueta}>{n} {k === 'texto' && <Ayuda termino="contraste_texto" />}</span>
                  <input type="color" value={marca[k]} onChange={(e) => setMarca({ ...marca, [k]: e.target.value })} className="w-full h-10 rounded-lg border border-border bg-white" />
                </label>
              ))}
            </div>
            <Campo nombre="Enlace del logo (opcional)" valor={marca.logo_url} onChange={(v) => setMarca({ ...marca, logo_url: v || undefined })} max={500} />
          </section>
        </div>

        <aside className="lg:sticky lg:top-4 space-y-3">
          <div className="bg-white rounded-xl border border-border p-3">
            <div className="relative rounded-lg overflow-hidden bg-gray-100 mx-auto" style={{ aspectRatio: `${f.w} / ${f.h}`, maxHeight: '72vh' }}>
              {imgSrc && /* eslint-disable-next-line @next/next/no-img-element */ <img src={imgSrc} alt="Vista previa de la pieza" className="w-full h-full object-contain" />}
              {dibujando && <div className="absolute top-2 right-2 bg-white/90 rounded-full p-1.5"><Loader2 size={14} className="animate-spin text-accent" /></div>}
              {error && !vista && <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-amber-800 bg-amber-50">{error}</div>}
            </div>
            <p className="text-[11px] text-text-muted text-center mt-2">{f.nombre} · {f.uso}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button disabled={!vista || bajando} onClick={() => bajarPng(formato).catch((e) => toast.error(e.message))} className="px-3 py-2 text-xs font-medium rounded-lg bg-accent text-white hover:opacity-90 disabled:opacity-50 inline-flex items-center gap-1.5"><Download size={14} /> PNG para Meta</button>
            <button disabled={!vista} onClick={() => vista && bajar(archivo(formato, 'svg'), new Blob([vista.svg], { type: 'image/svg+xml' }))} className="px-3 py-2 text-xs font-medium rounded-lg border border-border hover:border-accent disabled:opacity-50 inline-flex items-center gap-1.5"><Download size={14} /> SVG editable</button>
            <button disabled={!vista || bajando} onClick={bajarTodos} className="px-3 py-2 text-xs font-medium rounded-lg border border-border hover:border-accent disabled:opacity-50 inline-flex items-center gap-1.5">{bajando ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />} Descargar los 3 formatos</button>
          </div>
        </aside>
      </div>
    </div>
  )
}

export default function VectorialPage() {
  return <Suspense fallback={<div className="flex justify-center py-20"><Loader2 className="animate-spin text-text-muted" /></div>}><Vectorial /></Suspense>
}
