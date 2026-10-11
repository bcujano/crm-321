'use client'

// Estudio de ebooks: crear un libro educativo desde cero. Idea → esquema → datos con fuente → capítulos → archivos.
// Cada paso de IA muestra su costo antes y pide confirmación; las cifras solo entran si tú apruebas el dato (regla C y F).
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ExternalLink, Loader2, Plus, Sparkles, Trash2 } from 'lucide-react'
import { PageHeader, Pills } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { acaFetch } from '@/lib/academy/cliente'
import { dinero } from '@/lib/academy/precios'
import { BRIEF_VACIO, NIVELES_LIBRO, type Bloque, type Brief, type CapituloLibro, type Esquema, type Hecho, type LibroFila } from '@/lib/ebook/estudio/tipos'
import { ESTILOS_LANDING } from '@/lib/academy/tipos'

interface Item { id: string; titulo: string; estado: string; updated_at: string; costo_ia_usd: number; paginas: number | null; nivel: number }
interface Est { tipico_usd: number; maximo_usd: number; detalle: string }
interface Estimaciones { plan: Est; investigar_uno: Est; capitulo: Est; extras: Est; imagen_usd: number; completo: Est }
type Paso = 'idea' | 'esquema' | 'datos' | 'capitulos' | 'generar'

const campo = 'w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm'
const boton = 'inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50'
const botonSec = 'inline-flex items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-50'
const usd = (x: number) => `$${x < 0.01 ? x.toFixed(4) : x.toFixed(2)}`.replace('.', ',')

export default function EstudioEbooks({ abrirLibro }: { abrirLibro?: string | null }) {
  const [lista, setLista] = useState<Item[] | null>(null)
  const [sinTabla, setSinTabla] = useState(false)
  const [id, setId] = useState<string | null>(abrirLibro || null)
  const [error, setError] = useState('')
  const cargarLista = useCallback(() => acaFetch<{ libros?: Item[]; sin_tabla?: boolean }>('/api/academy/ebooks-estudio').then((r) => { if (r.sin_tabla) setSinTabla(true); else setLista(r.libros || []) }).catch((e) => setError(e.message)), [])
  useEffect(() => { cargarLista() }, [cargarLista])
  if (sinTabla) return <div className="max-w-2xl"><div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm">Falta aplicar la migración <b>049</b> en Supabase (el archivo <code>sql/049_ebook_estudio.sql</code> se pega en el SQL Editor).</div></div>
  if (id) return <Editor id={id} volver={() => { setId(null); cargarLista() }} />
  return (
    <div className="max-w-5xl grid gap-5">
      <p className="max-w-2xl text-sm text-text-muted">Crea un libro educativo desde cero (o a partir de un curso): enseña algo valioso, con datos que tienen fuente, casos, gráficos y ejercicios. Tú decides cada paso y ves el costo antes de gastar.</p>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <Nuevo onCreado={(nid) => setId(nid)} />
      <div className="grid gap-3">
        {!lista ? <Loader2 className="animate-spin text-accent" /> : lista.length === 0 ? <p className="text-sm text-text-muted">Todavía no has creado ningún libro.</p> : lista.map((l) => (
          <button key={l.id} onClick={() => setId(l.id)} className="rounded-xl border border-border bg-white p-4 text-left hover:border-accent">
            <div className="flex items-center justify-between gap-3"><span className="font-semibold text-sm">{l.titulo || 'Sin título'}</span><span className="rounded-full bg-surface px-2 py-0.5 text-[11px] text-text-muted">{l.estado === 'listo' ? 'Listo' : l.estado}</span></div>
            <p className="mt-1 text-xs text-text-muted">{NIVELES_LIBRO[l.nivel as 2]?.nombre || ''} · {l.paginas ? `${l.paginas} páginas · ` : ''}IA gastada {usd(Number(l.costo_ia_usd))}</p>
          </button>))}
      </div>
    </div>
  )
}

function Nuevo({ onCreado }: { onCreado: (id: string) => void }) {
  const [b, setB] = useState<Brief>({ ...BRIEF_VACIO })
  const [abierto, setAbierto] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [cursos, setCursos] = useState<{ id: string; titulo: string }[]>([])
  useEffect(() => { if (abierto) acaFetch<{ cursos: { id: string; titulo: string }[] }>('/api/academy/cursos').then((r) => setCursos(r.cursos || [])).catch(() => undefined) }, [abierto])
  // Un libro puede acompañar a un curso: se pre-llenan el tema, el público, la promesa y «lo que enseña el curso» (su malla real) como datos propios.
  const desdeCurso = async (id: string) => {
    if (!id) { setB({ ...b, curso_id: null }); return }
    try {
      const r = await acaFetch<{ curso: { titulo: string; tema?: string | null; perfil_asistente?: string | null; landing?: { promesa?: string }; malla?: { titulo: string; objetivos?: string[]; temas?: string[] }[] } }>(`/api/academy/cursos/${id}`)
      const c = r.curso
      const malla = (Array.isArray(c.malla) ? c.malla : []).map((m, i) => `Módulo ${i + 1}: ${m.titulo}. Objetivos: ${(m.objetivos || []).join('; ')}. Temas: ${(m.temas || []).join('; ')}.`).join('\n')
      setB({ ...b, curso_id: id, tema: b.tema.trim().length >= 8 ? b.tema : `${c.titulo}${c.tema ? `: ${c.tema}` : ''}`.slice(0, 300), publico: b.publico || (c.perfil_asistente || '').slice(0, 300), promesa: b.promesa || (c.landing?.promesa || '').slice(0, 300), datos_propios: b.datos_propios || `Lo que enseña el curso «${c.titulo}» (contenido real del curso):\n${malla}`.slice(0, 6000) })
    } catch { /* sin pre-llenado */ }
  }
  if (!abierto) return <div><button className={boton} onClick={() => setAbierto(true)}><Plus size={13} />Nuevo libro</button></div>
  return (
    <div className="rounded-xl border border-border bg-white p-5 grid gap-3">
      <h3 className="text-sm font-semibold">¿De qué trata el libro?</h3>
      <label className="grid gap-1 text-xs text-text-muted">¿Acompaña a un curso? (opcional: usa el contenido real del curso como punto de partida)
        <select className={campo} value={b.curso_id || ''} onChange={(e) => desdeCurso(e.target.value)}><option value="">No, es un libro independiente</option>{cursos.map((c) => <option key={c.id} value={c.id}>{c.titulo}</option>)}</select></label>
      <textarea className={campo} rows={2} placeholder="Ej.: Cómo construir una casa con contenedores en Ecuador sin gastar de más" value={b.tema} onChange={(e) => setB({ ...b, tema: e.target.value })} />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2"><button className={boton} disabled={cargando || b.tema.trim().length < 8} onClick={async () => { setCargando(true); setError(''); try { const r = await acaFetch<{ id: string }>('/api/academy/ebooks-estudio', { body: { brief: b } }); onCreado(r.id) } catch (e) { setError((e as Error).message) } setCargando(false) }}>{cargando ? <Loader2 size={13} className="animate-spin" /> : null}Crear y seguir</button><button className={botonSec} onClick={() => setAbierto(false)}>Cancelar</button></div>
    </div>
  )
}

function Editor({ id, volver }: { id: string; volver: () => void }) {
  const [libro, setLibro] = useState<LibroFila | null>(null)
  const [est, setEst] = useState<Estimaciones | null>(null)
  const [paso, setPaso] = useState<Paso>('idea')
  const [ocupado, setOcupado] = useState('')
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [pdfUrl, setPdfUrl] = useState('')

  const cargar = useCallback(async () => {
    const r = await acaFetch<{ libro: LibroFila; estimaciones: Estimaciones }>(`/api/academy/ebooks-estudio/${id}`)
    setLibro(r.libro); setEst(r.estimaciones)
    return r.libro
  }, [id])
  useEffect(() => { cargar().catch((e) => setError(e.message)) }, [cargar])

  const post = async (cuerpo: Record<string, unknown>, etiqueta: string, costo?: Est, sinConfirmar = false) => {
    if (costo && !sinConfirmar && !confirm(`${etiqueta}\nCosto típico ${usd(costo.tipico_usd)} (máximo ${usd(costo.maximo_usd)}). ¿Seguir?`)) return null
    setOcupado(etiqueta); setError(''); setAviso('')
    try { const r = await acaFetch<Record<string, unknown>>(`/api/academy/ebooks-estudio/${id}`, { body: { ...cuerpo, ...(costo ? { max_usd: costo.maximo_usd } : {}) } }); await cargar(); return r } catch (e) { setError((e as Error).message); return null } finally { setOcupado('') }
  }
  const patch = async (cambios: Record<string, unknown>) => { try { await acaFetch(`/api/academy/ebooks-estudio/${id}`, { method: 'PATCH', body: cambios }); await cargar() } catch (e) { setError((e as Error).message) } }

  if (!libro || !est) return error ? <p className="text-sm text-red-600">{error}</p> : <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>
  const b = libro.brief, esq = libro.esquema
  const nivel = NIVELES_LIBRO[b.nivel]
  const pasos: { id: Paso; label: string; ok: boolean }[] = [{ id: 'idea', label: '1 · Idea', ok: true }, { id: 'esquema', label: '2 · Esquema', ok: !!esq }, { id: 'datos', label: '3 · Datos', ok: !!esq }, { id: 'capitulos', label: '4 · Capítulos', ok: !!esq }, { id: 'generar', label: '5 · Libro', ok: !!esq && libro.capitulos.length > 0 }]

  return (
    <div className="max-w-5xl grid gap-5">
      <div><button className={botonSec} onClick={volver}><ArrowLeft size={13} />Mis libros</button></div>
      <PageHeader eyebrow={`${nivel.nombre} · IA gastada ${usd(Number(libro.costo_ia_usd))}`} title={esq?.titulo || libro.titulo || 'Libro nuevo'} subtitle={esq?.subtitulo || nivel.resumen} />
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {aviso && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{aviso}</p>}
      {ocupado && <p className="inline-flex items-center gap-2 rounded-lg bg-surface px-3 py-2 text-sm"><Loader2 size={14} className="animate-spin" />{ocupado}…</p>}
      <Pills<Paso> value={paso} onChange={(p) => { if (pasos.find((x) => x.id === p)?.ok) setPaso(p) }} items={pasos.map((p) => ({ id: p.id, label: p.label }))} />

      {paso === 'idea' && <PasoIdea b={b} nivel={nivel.nombre} est={est} guardar={(nb) => patch({ brief: nb })} armar={async (nb) => { await patch({ brief: nb }); const r = await post({ accion: 'planificar' }, 'Armando el esquema', est.plan); if (r) setPaso('esquema') }} tieneEsquema={!!esq} />}
      {paso === 'esquema' && esq && <PasoEsquema esq={esq} guardar={(e) => patch({ esquema: e, capitulos: e.capitulos.map((c, i) => libro.capitulos[i] && libro.capitulos[i].titulo === c.titulo ? libro.capitulos[i] : { titulo: c.titulo, bajada: '', bloques: [], redactado: false }) })} siguiente={() => setPaso('datos')} />}
      {paso === 'datos' && esq && <PasoDatos esq={esq} hechos={libro.hechos || []} est={est} buscar={(i) => post({ accion: 'investigar', capitulo: i }, `Buscando datos para el capítulo ${i + 1}`, est.investigar_uno).then((r) => { if (r) setAviso(`Se encontraron ${(r as { encontrados?: number }).encontrados ?? 0} datos. Revísalos y aprueba los que quieras usar.`) })} guardar={(h) => patch({ hechos: h })} siguiente={() => setPaso('capitulos')} />}
      {paso === 'capitulos' && esq && <PasoCapitulos libro={libro} est={est} redactar={(i, sin) => post({ accion: 'redactar', capitulo: i }, `Redactando el capítulo ${i + 1}`, est.capitulo, !!sin)} ilustrar={(i) => post({ accion: 'ilustrar', capitulo: i }, `Creando la ilustración del capítulo ${i + 1}`, { tipico_usd: est.imagen_usd, maximo_usd: est.imagen_usd, detalle: 'ilustración' })} guardar={(c) => patch({ capitulos: c })} siguiente={() => setPaso('generar')} ocupado={!!ocupado} />}
      {paso === 'generar' && esq && (
        <div className="grid gap-4">
          <div className="rounded-xl border border-border bg-white p-5">
            <h3 className="text-sm font-semibold">Bienvenida, cierre, glosario y contraportada</h3>
            <p className="mt-1 text-xs text-text-muted">{libro.extras?.introduccion ? 'Ya están redactados. Puedes volver a pedirlos.' : 'La IA los escribe con lo que ya dicen tus capítulos (sin cifras).'}</p>
            <button className={`${boton} mt-3`} disabled={!!ocupado || libro.capitulos.some((c) => !c.redactado)} onClick={() => post({ accion: 'extras' }, 'Redactando bienvenida y cierre', est.extras)}><Sparkles size={13} />{libro.extras?.introduccion ? 'Rehacer' : 'Redactar'} ({usd(est.extras.tipico_usd)})</button>
            {libro.capitulos.some((c) => !c.redactado) && <p className="mt-2 text-xs text-amber-700">Faltan capítulos por redactar (paso 4).</p>}
          </div>
          <div className="rounded-xl border border-border bg-white p-5">
            <h3 className="text-sm font-semibold">Vista previa y archivos</h3>
            <p className="mt-1 text-xs text-text-muted">La vista previa y los archivos no gastan IA. {b.nivel >= 4 ? 'Premium genera además el PDF 6×9 in para Amazon KDP, la cubierta, la portada 2:3 y el mockup para anuncios.' : 'Estándar y Pro generan el PDF de lectura.'}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button className={botonSec} disabled={!!ocupado} onClick={async () => { const r = await post({ accion: 'vista_previa' }, 'Armando la vista previa'); if (r && (r as { pdf_base64?: string }).pdf_base64) { const bin = atob((r as { pdf_base64: string }).pdf_base64); const arr = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) arr[k] = bin.charCodeAt(k); setPdfUrl(URL.createObjectURL(new Blob([arr], { type: 'application/pdf' }))); setAviso(`Vista previa de ${(r as { paginas?: number }).paginas} páginas.`) } }}>Ver vista previa</button>
              <button className={boton} disabled={!!ocupado || libro.capitulos.some((c) => !c.redactado)} onClick={async () => { const r = await post({ accion: 'generar' }, 'Generando los archivos'); if (r) setAviso('Archivos listos y guardados en la Biblioteca.') }}>Generar archivos definitivos</button>
            </div>
            {pdfUrl && <iframe src={pdfUrl} className="mt-4 h-[640px] w-full rounded-lg border border-border" title="Vista previa del libro" />}
            {libro.archivos?.length > 0 && (
              <ul className="mt-4 grid gap-1.5 text-sm">{libro.archivos.map((a) => <li key={a.clave}><a href={a.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent underline">{a.nombre}<ExternalLink size={11} /></a> <span className="text-xs text-text-muted">{Math.round(a.bytes / 1024)} KB</span></li>)}</ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function PasoIdea({ b, nivel, est, guardar, armar, tieneEsquema }: { b: Brief; nivel: string; est: Estimaciones; guardar: (b: Brief) => void; armar: (b: Brief) => Promise<void>; tieneEsquema: boolean }) {
  const [f, setF] = useState<Brief>(b)
  const set = <K extends keyof Brief>(k: K, v: Brief[K]) => setF({ ...f, [k]: v })
  const L = (t: string, hijo: React.ReactNode, ayuda?: string) => <label className="grid gap-1 text-xs text-text-muted"><span className="inline-flex items-center gap-1">{t} {ayuda ? <Ayuda termino={ayuda} /> : null}</span>{hijo}</label>
  return (
    <div className="rounded-xl border border-border bg-white p-5 grid gap-3">
      {L('Tema del libro', <textarea className={campo} rows={2} value={f.tema} onChange={(e) => set('tema', e.target.value)} />)}
      <div className="grid gap-3 sm:grid-cols-2">
        {L('¿Para quién es?', <input className={campo} value={f.publico} onChange={(e) => set('publico', e.target.value)} placeholder="Ej.: familias que quieren construir su casa" />)}
        {L('¿Qué logra el lector al terminar?', <input className={campo} value={f.promesa} onChange={(e) => set('promesa', e.target.value)} placeholder="Ej.: sabrá qué presupuestar y qué errores evitar" />)}
      </div>
      {L('Tu experiencia y datos propios', <textarea className={campo} rows={6} value={f.datos_propios} onChange={(e) => set('datos_propios', e.target.value)} placeholder="Casos reales de tus proyectos, cifras que tú conoces, errores que has visto, tu método. Esto es lo que hace único el libro; sin esto la IA solo puede explicar ideas generales." />, 'ebook_datos_propios')}
      <div className="grid gap-3 sm:grid-cols-4">
        {L('Nivel', <select className={campo} value={f.nivel} onChange={(e) => set('nivel', Number(e.target.value) as 2)}>{([2, 3, 4] as const).map((n) => <option key={n} value={n}>{NIVELES_LIBRO[n].nombre}</option>)}</select>)}
        {L('Capítulos', <input className={campo} type="number" min={4} max={12} value={f.capitulos} onChange={(e) => set('capitulos', Number(e.target.value))} />)}
        {L('Tono', <select className={campo} value={f.tono} onChange={(e) => set('tono', e.target.value as Brief['tono'])}><option value="cercano">Cercano</option><option value="profesional">Profesional</option><option value="inspirador">Inspirador</option></select>)}
        {L('Estilo visual', <select className={campo} value={f.estilo} onChange={(e) => set('estilo', e.target.value)}>{ESTILOS_LANDING.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}</select>)}
      </div>
      <p className="text-xs text-text-muted">{NIVELES_LIBRO[f.nivel].resumen}</p>
      <div className="grid gap-3 sm:grid-cols-3">
        {L('Autor', <input className={campo} value={f.autor_nombre} onChange={(e) => set('autor_nombre', e.target.value)} />)}
        {L('Cargo del autor', <input className={campo} value={f.autor_titulo} onChange={(e) => set('autor_titulo', e.target.value)} />)}
        {L('Texto del botón final', <input className={campo} value={f.cta_texto} onChange={(e) => set('cta_texto', e.target.value)} placeholder="Ej.: Cotiza tu proyecto" />)}
      </div>
      {L('Biografía corta del autor', <textarea className={campo} rows={2} value={f.autor_bio} onChange={(e) => set('autor_bio', e.target.value)} />)}
      {L('Enlace del botón final (opcional; si no, WhatsApp)', <input className={campo} value={f.cta_url} onChange={(e) => set('cta_url', e.target.value)} placeholder="https://" />)}
      <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={f.imagenes} onChange={(e) => set('imagenes', e.target.checked)} />Ilustración de apertura en cada capítulo (IA, {dinero(est.imagen_usd)} cada una)</label>
      <p className="text-xs text-text-muted">Costo estimado del libro completo ({nivel}): entre <b>{usd(est.completo.tipico_usd)}</b> y <b>{usd(est.completo.maximo_usd)}</b>, contando esquema, búsqueda de datos, capítulos y textos finales. Cada paso te muestra su costo antes de hacerlo.</p>
      <div className="flex flex-wrap gap-2">
        <button className={botonSec} onClick={() => guardar(f)}>Guardar</button>
        <button className={boton} disabled={f.tema.trim().length < 8} onClick={() => armar(f)}><Sparkles size={13} />{tieneEsquema ? 'Rehacer el esquema' : 'Armar el esquema'} ({usd(est.plan.tipico_usd)})</button>
      </div>
      {tieneEsquema && <p className="text-xs text-amber-700">Rehacer el esquema borra los capítulos y datos ya generados.</p>}
    </div>
  )
}

function PasoEsquema({ esq, guardar, siguiente }: { esq: Esquema; guardar: (e: Esquema) => void; siguiente: () => void }) {
  const [e, setE] = useState<Esquema>(esq)
  useEffect(() => setE(esq), [esq])
  const cap = (i: number, k: keyof Esquema['capitulos'][number], v: string) => setE({ ...e, capitulos: e.capitulos.map((c, j) => (j === i ? { ...c, [k]: v } : c)) })
  return (
    <div className="grid gap-3">
      <div className="rounded-xl border border-border bg-white p-5 grid gap-2">
        <input className={`${campo} font-semibold`} value={e.titulo} onChange={(x) => setE({ ...e, titulo: x.target.value })} />
        <input className={campo} value={e.subtitulo} onChange={(x) => setE({ ...e, subtitulo: x.target.value })} />
      </div>
      {e.capitulos.map((c, i) => (
        <div key={i} className="rounded-xl border border-border bg-white p-4 grid gap-2">
          <div className="flex items-center gap-2"><span className="text-xs font-semibold text-accent">{String(i + 1).padStart(2, '0')}</span><input className={`${campo} font-medium`} value={c.titulo} onChange={(x) => cap(i, 'titulo', x.target.value)} />
            {e.capitulos.length > 4 && <button title="Quitar capítulo" className="text-text-muted hover:text-red-600" onClick={() => setE({ ...e, capitulos: e.capitulos.filter((_, j) => j !== i) })}><Trash2 size={14} /></button>}</div>
          <label className="grid gap-0.5 text-[11px] text-text-muted">Qué logra el lector<input className={campo} value={c.objetivo} onChange={(x) => cap(i, 'objetivo', x.target.value)} /></label>
          <label className="grid gap-0.5 text-[11px] text-text-muted"><span className="inline-flex items-center gap-1">Dato público que lo respaldaría (se busca en el paso 3) <Ayuda termino="ebook_dato_verificado" /></span><input className={campo} value={c.dato_a_buscar} onChange={(x) => cap(i, 'dato_a_buscar', x.target.value)} placeholder="Déjalo vacío si no hace falta" /></label>
          <label className="grid gap-0.5 text-[11px] text-text-muted"><span className="inline-flex items-center gap-1">Idea de caso <Ayuda termino="ebook_caso_ilustrativo" /></span><input className={campo} value={c.caso} onChange={(x) => cap(i, 'caso', x.target.value)} /></label>
        </div>
      ))}
      <div className="flex gap-2"><button className={botonSec} onClick={() => guardar(e)}>Guardar cambios</button><button className={boton} onClick={() => { guardar(e); siguiente() }}>Seguir a los datos</button></div>
    </div>
  )
}

function PasoDatos({ esq, hechos, est, buscar, guardar, siguiente }: { esq: Esquema; hechos: Hecho[]; est: Estimaciones; buscar: (i: number) => Promise<unknown>; guardar: (h: Hecho[]) => void; siguiente: () => void }) {
  const [nuevo, setNuevo] = useState({ capitulo: 0, dato: '', valor: '', unidad: '', anio: '', fuente: '', url: '' })
  return (
    <div className="grid gap-4">
      <p className="rounded-lg bg-surface px-3 py-2 text-xs text-text-muted">Aquí se buscan cifras reales con su fuente. <b>Solo lo que apruebes</b> podrá aparecer como cifra o gráfico; cualquier número que la IA escriba por su cuenta se borra del texto. Si no hay datos, el libro se escribe sin estadísticas: es mejor que inventarlas.</p>
      {esq.capitulos.map((c, i) => {
        const mios = hechos.filter((h) => h.capitulo === i)
        return (
          <div key={i} className="rounded-xl border border-border bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><span className="text-xs font-semibold text-accent">{String(i + 1).padStart(2, '0')}</span> <span className="text-sm font-medium">{c.titulo}</span>{c.dato_a_buscar && <p className="text-xs text-text-muted">Busca: {c.dato_a_buscar}</p>}</div>
              {c.dato_a_buscar && <button className={botonSec} onClick={() => buscar(i)}><Sparkles size={13} />Buscar datos ({usd(est.investigar_uno.tipico_usd)})</button>}
            </div>
            {mios.map((h) => (
              <label key={h.id} className="mt-2 flex items-start gap-2 rounded-lg border border-border p-2.5 text-xs">
                <input type="checkbox" className="mt-0.5" checked={h.aprobado} onChange={(e) => guardar(hechos.map((x) => (x.id === h.id ? { ...x, aprobado: e.target.checked } : x)))} />
                <span className="flex-1"><b>{h.valor}{h.unidad ? ` ${h.unidad}` : ''}</b> — {h.dato} ({h.anio || 's/f'})<br /><span className="text-text-muted">{h.fuente}</span> <a href={h.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-accent underline">ver fuente<ExternalLink size={10} /></a>
                  <span className={`ml-2 rounded-full px-1.5 py-0.5 text-[10px] ${h.verificado === true ? 'bg-emerald-50 text-emerald-700' : h.verificado === false ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>{h.verificado === true ? 'Verificado en la página' : h.verificado === false ? 'No aparece en la página' : 'Sin comprobar: míralo tú'}</span></span>
                <button type="button" title="Quitar" className="text-text-muted hover:text-red-600" onClick={(ev) => { ev.preventDefault(); guardar(hechos.filter((x) => x.id !== h.id)) }}><Trash2 size={12} /></button>
              </label>
            ))}
          </div>
        )
      })}
      <div className="rounded-xl border border-border bg-white p-4">
        <h4 className="text-sm font-semibold">Agregar un dato que tú conoces</h4>
        <div className="mt-2 grid gap-2 sm:grid-cols-4">
          <select className={campo} value={nuevo.capitulo} onChange={(e) => setNuevo({ ...nuevo, capitulo: Number(e.target.value) })}>{esq.capitulos.map((c, i) => <option key={i} value={i}>{String(i + 1).padStart(2, '0')} {c.titulo.slice(0, 30)}</option>)}</select>
          <input className={`${campo} sm:col-span-3`} placeholder="Qué mide" value={nuevo.dato} onChange={(e) => setNuevo({ ...nuevo, dato: e.target.value })} />
          <input className={campo} placeholder="Valor (ej. 37 %)" value={nuevo.valor} onChange={(e) => setNuevo({ ...nuevo, valor: e.target.value })} />
          <input className={campo} placeholder="Año" value={nuevo.anio} onChange={(e) => setNuevo({ ...nuevo, anio: e.target.value })} />
          <input className={campo} placeholder="Fuente (nombre)" value={nuevo.fuente} onChange={(e) => setNuevo({ ...nuevo, fuente: e.target.value })} />
          <input className={campo} placeholder="Enlace https://" value={nuevo.url} onChange={(e) => setNuevo({ ...nuevo, url: e.target.value })} />
        </div>
        <button className={`${boton} mt-2`} disabled={!nuevo.dato || !nuevo.valor || !nuevo.fuente || !/^https:\/\//.test(nuevo.url)} onClick={() => { guardar([...hechos, { ...nuevo, id: `m-${Date.now().toString(36)}`, unidad: '', aprobado: true, verificado: null }]); setNuevo({ ...nuevo, dato: '', valor: '', anio: '', fuente: '', url: '' }) }}><Plus size={12} />Agregar</button>
      </div>
      <div><button className={boton} onClick={siguiente}>Seguir a los capítulos</button></div>
    </div>
  )
}

function Parrafo({ b, onChange }: { b: Extract<Bloque, { t: 'p' | 'h' }>; onChange: (t: string) => void }) {
  return <textarea className={`${campo} ${b.t === 'h' ? 'font-semibold' : ''}`} rows={b.t === 'h' ? 1 : Math.min(8, Math.ceil(b.texto.length / 95) + 1)} value={b.texto} onChange={(e) => onChange(e.target.value)} />
}

function PasoCapitulos({ libro, est, redactar, ilustrar, guardar, siguiente, ocupado }: { libro: LibroFila; est: Estimaciones; redactar: (i: number, sinConfirmar?: boolean) => Promise<unknown>; ilustrar: (i: number) => Promise<unknown>; guardar: (c: CapituloLibro[]) => void; siguiente: () => void; ocupado: boolean }) {
  const [abierto, setAbierto] = useState<number | null>(null)
  const [edit, setEdit] = useState<CapituloLibro[]>(libro.capitulos)
  useEffect(() => setEdit(libro.capitulos), [libro.capitulos])
  const pendientes = useMemo(() => libro.capitulos.map((c, i) => (c.redactado ? -1 : i)).filter((i) => i >= 0), [libro.capitulos])
  const [lote, setLote] = useState(false)
  const todos = async () => { if (!confirm(`Redactar ${pendientes.length} capítulos.\nCosto típico ${usd(est.capitulo.tipico_usd * pendientes.length)} (máximo ${usd(est.capitulo.maximo_usd * pendientes.length)}). ¿Seguir?`)) return; setLote(true); for (const i of pendientes) { const r = await redactar(i, true); if (!r) break }; setLote(false) }
  const guardarCap = (i: number, c: CapituloLibro) => { const n = edit.map((x, j) => (j === i ? c : x)); setEdit(n); guardar(n) }
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-white p-4">
        <p className="text-sm">{pendientes.length ? `${pendientes.length} capítulos por redactar.` : 'Todos los capítulos están redactados.'} Cada capítulo cuesta unos {usd(est.capitulo.tipico_usd)}.</p>
        <div className="flex gap-2">
          {pendientes.length > 0 && <button className={boton} disabled={ocupado || lote} onClick={todos}>{lote ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}Redactar los {pendientes.length} pendientes</button>}
          <button className={boton} disabled={pendientes.length > 0} onClick={siguiente}>Seguir al libro</button>
        </div>
      </div>
      {edit.map((c, i) => (
        <div key={i} className="rounded-xl border border-border bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><span className="text-xs font-semibold text-accent">{String(i + 1).padStart(2, '0')}</span> <span className="text-sm font-medium">{c.titulo}</span>
              <p className="text-xs text-text-muted">{c.redactado ? `${c.bloques.length} bloques: ${Object.entries(c.bloques.reduce<Record<string, number>>((a, b) => ({ ...a, [b.t]: (a[b.t] || 0) + 1 }), {})).map(([k, n]) => `${n} ${k}`).join(', ')}` : 'Sin redactar'}</p></div>
            <div className="flex gap-2">
              {libro.brief.imagenes && <button className={botonSec} disabled={ocupado} onClick={() => ilustrar(i)}>{c.imagen_url ? 'Rehacer ilustración' : `Ilustrar (${dinero(est.imagen_usd)})`}</button>}
              <button className={botonSec} disabled={ocupado || lote} onClick={() => redactar(i)}><Sparkles size={13} />{c.redactado ? 'Rehacer' : 'Redactar'} ({usd(est.capitulo.tipico_usd)})</button>
              {c.redactado && <button className={botonSec} onClick={() => setAbierto(abierto === i ? null : i)}>{abierto === i ? 'Cerrar' : 'Revisar y editar'}</button>}
            </div>
          </div>
          {c.imagen_url && <img src={c.imagen_url} alt="" className="mt-3 h-28 rounded-lg object-cover" />}
          {abierto === i && (
            <div className="mt-3 grid gap-2">
              <input className={campo} value={c.bajada} onChange={(e) => guardarCap(i, { ...c, bajada: e.target.value })} />
              {c.bloques.map((b, k) => (
                <div key={k} className="flex items-start gap-2">
                  <div className="flex-1">{b.t === 'p' || b.t === 'h' ? <Parrafo b={b} onChange={(t) => guardarCap(i, { ...c, bloques: c.bloques.map((x, j) => (j === k ? { ...x, texto: t } as Bloque : x)) })} /> : <div className="rounded-lg bg-surface px-2.5 py-1.5 text-xs text-text-muted"><b>{b.t}</b>{'titulo' in b && b.titulo ? ` · ${b.titulo}` : ''}{b.t === 'caso' ? ` · ${b.tipo}` : ''}{b.t === 'grafico' ? ` · ${b.datos.length} puntos · ${b.fuente}` : ''}</div>}</div>
                  <button title="Quitar bloque" className="mt-1.5 text-text-muted hover:text-red-600" onClick={() => guardarCap(i, { ...c, bloques: c.bloques.filter((_, j) => j !== k) })}><Trash2 size={12} /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
