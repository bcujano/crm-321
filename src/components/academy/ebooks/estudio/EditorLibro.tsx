'use client'

// Estudio de ebooks PRO · el editor de un libro. Siete pestañas (Idea · Esquema · Investigación · Escribir · Diseño · Calidad · Publicar), números del libro siempre a la vista
// y guardado automático. Cada paso de IA muestra su costo antes y pide confirmación; las cifras solo entran si tú apruebas el dato (reglas C y F).
import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, Loader2 } from 'lucide-react'
import { PageHeader, Pills } from '@/components/ui'
import { acaFetch } from '@/lib/academy/cliente'
import { NIVELES_LIBRO, type CapituloLibro, type Esquema, type Hecho, type LibroFila } from '@/lib/ebook/estudio/tipos'
import { numerosDe, puntajeCalidad, revisarCalidad, type PestanaLibro } from '@/lib/ebook/estudio/calidad'
import { botonSec, miles, usd, type Ctx, type Estimaciones, type Seccion } from './ctx'
import { PasoDatos, PasoEsquema, PasoIdea } from './PasosBase'
import Escribir from './Escribir'
import Diseno from './Diseno'
import Regalos from './Regalos'
import Calidad from './Calidad'
import Publicar from './Publicar'

const NOMBRE_ESTADO: Record<string, string> = { idea: 'Idea', esquema: 'Esquema', datos: 'Investigación', redaccion: 'Redacción', listo: 'Listo' }

export default function EditorLibro({ id, volver, abrir, irNegocio }: { id: string; volver: () => void; abrir: (id: string) => void; irNegocio?: () => void }) {
  const [libro, setLibro] = useState<LibroFila | null>(null)
  const [est, setEst] = useState<Estimaciones | null>(null)
  const [tab, setTab] = useState<PestanaLibro>('idea')
  const [seccion, setSeccion] = useState<Seccion | null>(null)
  const [ocupado, setOcupado] = useState('')
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [guardado, setGuardado] = useState<Ctx['guardado']>('ok')
  const ref = useRef<LibroFila | null>(null)
  const tabInicial = useRef(true)
  const pend = useRef<Record<string, unknown>>({})
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const url = `/api/academy/ebooks-estudio/${id}`

  const poner = (l: LibroFila) => { ref.current = l; setLibro(l) }
  const cargar = useCallback(async () => {
    const r = await acaFetch<{ libro: LibroFila; estimaciones: Estimaciones }>(url)
    poner(r.libro); setEst(r.estimaciones)
    if (r.libro.esquema && r.libro.capitulos.length && tabInicial.current) { tabInicial.current = false; setTab(r.libro.estado === 'listo' ? 'publicar' : r.libro.capitulos.some((c) => c.redactado) ? 'escribir' : 'esquema') }
  }, [url])
  useEffect(() => { cargar().catch((e) => setError(e.message)) }, [cargar])

  const vaciar = useCallback(async () => {
    clearTimeout(timer.current)
    const c = pend.current
    if (!Object.keys(c).length) return
    pend.current = {}; setGuardado('guardando')
    try { await acaFetch(url, { method: 'PATCH', body: c }); setGuardado(Object.keys(pend.current).length ? 'pendiente' : 'ok') }
    catch (e) { pend.current = { ...c, ...pend.current }; setGuardado('error'); setError(`No se pudo guardar: ${(e as Error).message}`) }
  }, [url])
  // Al salir de la pantalla se guarda lo pendiente.
  useEffect(() => () => { vaciar() }, [vaciar])

  const editar: Ctx['editar'] = (c) => {
    const l = ref.current; if (!l) return
    const extras = { ...l.extras, ...(c.extras || {}), ...(c.pro ? { pro: { ...(l.extras?.pro || {}), ...c.pro } } : {}) }
    poner({ ...l, ...(c.brief ? { brief: c.brief } : {}), ...(c.esquema ? { esquema: c.esquema, titulo: c.esquema.titulo } : {}), ...(c.capitulos ? { capitulos: c.capitulos } : {}), ...(c.hechos ? { hechos: c.hechos } : {}), extras })
    const p = pend.current
    if (c.brief) p.brief = c.brief
    if (c.esquema) p.esquema = c.esquema
    if (c.capitulos) p.capitulos = c.capitulos
    if (c.hechos) p.hechos = c.hechos
    if (c.extras) { const { introduccion, cierre, contraportada, glosario } = c.extras; p.extras = { ...(p.extras as object), introduccion, cierre, contraportada, glosario } }
    if (c.pro) p.pro = { ...(p.pro as object), ...c.pro }
    setGuardado('pendiente'); clearTimeout(timer.current); timer.current = setTimeout(() => { vaciar() }, 900)
  }

  const post: Ctx['post'] = async (cuerpo, etiqueta, costo, sinConfirmar = false) => {
    if (costo && !sinConfirmar && !confirm(`${etiqueta}\nCosto típico ${usd(costo.tipico_usd)} (máximo ${usd(costo.maximo_usd)}). ¿Seguir?`)) return null
    await vaciar()
    setOcupado(etiqueta); setError(''); setAviso('')
    try { const r = await acaFetch<Record<string, unknown>>(url, { body: { ...cuerpo, ...(costo ? { max_usd: costo.maximo_usd } : {}) } }); await cargar(); return r } catch (e) { setError((e as Error).message); return null } finally { setOcupado('') }
  }

  const estructura: Ctx['estructura'] = {
    mover: (i, d) => {
      const l = ref.current; if (!l?.esquema) return
      const j = i + d; if (j < 0 || j >= l.esquema.capitulos.length) return
      const sw = <T,>(a: T[]) => { const n = [...a]; [n[i], n[j]] = [n[j], n[i]]; return n }
      const rg = l.extras?.pro?.regalos
      editar({ esquema: { ...l.esquema, capitulos: sw(l.esquema.capitulos) }, capitulos: sw(l.capitulos), hechos: (l.hechos || []).map((h) => (h.capitulo === i ? { ...h, capitulo: j } : h.capitulo === j ? { ...h, capitulo: i } : h)), ...(rg?.length ? { pro: { regalos: rg.map((r) => (r.capitulo === i ? { ...r, capitulo: j } : r.capitulo === j ? { ...r, capitulo: i } : r)) } } : {}) })
    },
    agregar: () => {
      const l = ref.current; if (!l?.esquema) return
      const e: Esquema = { ...l.esquema, capitulos: [...l.esquema.capitulos, { titulo: 'Capítulo nuevo', objetivo: '', pregunta: '', dato_a_buscar: '', caso: '' }] }
      editar({ esquema: e, capitulos: [...l.capitulos, { titulo: 'Capítulo nuevo', bajada: '', bloques: [], redactado: false } as CapituloLibro] })
    },
    quitar: (i) => {
      const l = ref.current; if (!l?.esquema) return
      const rg = l.extras?.pro?.regalos
      editar({ ...(rg?.length ? { pro: { regalos: rg.map((r) => (r.capitulo === null ? r : r.capitulo === i ? { ...r, capitulo: null } : r.capitulo > i ? { ...r, capitulo: r.capitulo - 1 } : r)) } } : {}), esquema: { ...l.esquema, capitulos: l.esquema.capitulos.filter((_, j) => j !== i) }, capitulos: l.capitulos.filter((_, j) => j !== i), hechos: (l.hechos || []).filter((h) => h.capitulo !== i).map((h): Hecho => (h.capitulo > i ? { ...h, capitulo: h.capitulo - 1 } : h)) })
    },
  }

  const ir: Ctx['ir'] = (p, s) => { vaciar(); setSeccion(s ?? null); setTab(p) }

  if (!libro || !est) return error ? <p className="text-sm text-red-600">{error}</p> : <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>
  const ctx: Ctx = { libro, est, ocupado, guardado, post, editar, vaciar, recargar: cargar, ir, seccionInicial: seccion, avisar: setAviso, fallar: setError, estructura }
  const esq = libro.esquema, nivel = NIVELES_LIBRO[libro.brief.nivel], n = numerosDe(libro)
  const pts = esq ? puntajeCalidad(revisarCalidad(libro)) : null
  const pestanas: { id: PestanaLibro; label: string; ok: boolean }[] = [
    { id: 'idea', label: '1 · Idea', ok: true }, { id: 'esquema', label: '2 · Esquema', ok: !!esq }, { id: 'datos', label: '3 · Investigación', ok: !!esq }, { id: 'escribir', label: '4 · Escribir', ok: !!esq },
    { id: 'diseno', label: '5 · Diseño', ok: !!esq }, { id: 'regalos', label: '6 · Regalos', ok: !!esq }, { id: 'calidad', label: '7 · Calidad', ok: !!esq }, { id: 'publicar', label: '8 · Publicar', ok: !!esq },
  ]
  const duplicar = async () => { try { const r = await acaFetch<{ id: string }>('/api/academy/ebooks-estudio', { body: { accion: 'duplicar', id } }); abrir(r.id) } catch (e) { setError((e as Error).message) } }
  const borrar = async () => { if (!confirm(`¿Borrar «${esq?.titulo || libro.titulo}»? Se pierden el texto, los datos y las versiones guardadas. Los archivos ya generados quedan en la Biblioteca de medios. No se puede deshacer.`)) return; try { await acaFetch(url, { method: 'DELETE' }); volver() } catch (e) { setError((e as Error).message) } }
  const Estado = () => (
    <span className="inline-flex items-center gap-1 text-xs text-text-muted" aria-live="polite">
      {guardado === 'guardando' || guardado === 'pendiente' ? <><Loader2 size={12} className="animate-spin" />Guardando…</> : guardado === 'error' ? <button className="text-red-600 underline" onClick={() => vaciar()}>No se guardó. Reintentar</button> : <><Check size={12} className="text-emerald-600" />Guardado</>}
    </span>
  )

  return (
    <div className="grid max-w-6xl gap-5">
      <div className="flex items-center justify-between gap-3"><button className={botonSec} onClick={async () => { await vaciar(); volver() }}><ArrowLeft size={13} />Mis libros</button><Estado /></div>
      <PageHeader eyebrow={`${nivel.nombre} · ${NOMBRE_ESTADO[libro.estado] || libro.estado} · IA gastada ${usd(Number(libro.costo_ia_usd))}`} title={esq?.titulo || libro.titulo || 'Libro nuevo'} subtitle={esq?.subtitulo || nivel.resumen} />
      {esq && (
        <div className="-mt-3 flex flex-wrap gap-2 text-xs">
          {[{ k: 'Capítulos', v: `${n.redactados}/${n.capitulos}`, t: 'escribir' as const }, { k: 'Palabras', v: miles(n.palabras), t: 'calidad' as const }, { k: 'Lectura', v: `${n.minutos} min`, t: 'calidad' as const }, { k: 'Páginas', v: `≈ ${n.paginas_aprox}`, t: 'calidad' as const }, { k: 'Datos aprobados', v: `${n.datos_aprobados}`, t: 'datos' as const }, { k: 'Calidad', v: `${pts}/100`, t: 'calidad' as const }].map((x) => (
            <button key={x.k} onClick={() => ir(x.t)} className="rounded-full border border-border bg-white px-3 py-1 hover:border-accent"><span className="text-text-muted">{x.k}</span> <b className="tabular-nums">{x.v}</b></button>))}
        </div>
      )}
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {aviso && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{aviso}</p>}
      {ocupado && <p className="inline-flex items-center gap-2 rounded-lg bg-surface px-3 py-2 text-sm"><Loader2 size={14} className="animate-spin" />{ocupado}…</p>}
      <div className="overflow-x-auto"><Pills<PestanaLibro> value={tab} onChange={(p) => { if (pestanas.find((x) => x.id === p)?.ok) ir(p) }} items={pestanas.map((p) => ({ id: p.id, label: p.label }))} /></div>

      {tab === 'idea' && <PasoIdea ctx={ctx} armar={async () => { const r = await post({ accion: 'planificar' }, 'Armando el esquema', est.plan); if (r) ir('esquema') }} />}
      {tab === 'esquema' && esq && <PasoEsquema ctx={ctx} />}
      {tab === 'datos' && esq && <PasoDatos ctx={ctx} />}
      {tab === 'escribir' && esq && <Escribir key={`e-${String(seccion)}`} ctx={ctx} />}
      {tab === 'diseno' && esq && <Diseno ctx={ctx} />}
      {tab === 'regalos' && esq && <Regalos ctx={ctx} />}
      {tab === 'calidad' && esq && <Calidad ctx={ctx} />}
      {tab === 'publicar' && esq && <Publicar ctx={ctx} irNegocio={irNegocio} duplicar={duplicar} borrar={borrar} />}
    </div>
  )
}
