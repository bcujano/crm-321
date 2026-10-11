'use client'

// Estudio de ebooks: crear un libro educativo desde cero (o a partir de un curso). La lista de libros es una lista de trabajo (busca, filtra, agrupa, ordena y muestra el avance de cada libro
// sin abrirlo); el editor de cada libro vive en estudio/EditorLibro. Cada paso de IA muestra su costo antes y pide confirmación; las cifras solo entran si tú apruebas el dato (reglas C y F).
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Copy, Loader2, Plus, Trash2 } from 'lucide-react'
import { Kpi } from '@/components/ui'
import ListaPro, { type AgruparPro, type ColumnaPro, type FiltroPro } from '@/components/ListaPro'
import { acaFetch, fechaCorta } from '@/lib/academy/cliente'
import { BRIEF_VACIO, NIVELES_LIBRO, type Brief } from '@/lib/ebook/estudio/tipos'
import EditorLibro from './estudio/EditorLibro'
import { PLANTILLAS_LIBRO } from './estudio/PasosBase'
import { boton, botonSec, campo, miles, usd } from './estudio/ctx'

interface Item {
  id: string; titulo: string; estado: string; updated_at: string; created_at: string; costo_ia_usd: number; paginas: number | null; nivel: number; tema: string; curso_id: string | null
  capitulos: number; redactados: number; palabras: number; minutos: number; paginas_aprox: number; calidad: number; archivos: number; etiquetas: string[]; autor: string
}
const ESTADOS = ['idea', 'esquema', 'datos', 'redaccion', 'listo']
const NOMBRE_ESTADO: Record<string, string> = { idea: 'Idea', esquema: 'Esquema', datos: 'Investigación', redaccion: 'Redacción', listo: 'Listo' }
const COLOR_ESTADO: Record<string, string> = { idea: 'bg-gray-100 text-gray-700', esquema: 'bg-sky-100 text-sky-800', datos: 'bg-violet-100 text-violet-800', redaccion: 'bg-amber-100 text-amber-800', listo: 'bg-emerald-100 text-emerald-800' }
const bandaCalidad = (p: number) => (p >= 85 ? 'alta' : p >= 60 ? 'media' : 'baja')
const colorCalidad = (p: number) => (p >= 85 ? 'text-emerald-600' : p >= 60 ? 'text-amber-600' : 'text-red-600')
const mes = (iso: string) => new Date(iso).toLocaleDateString('es-EC', { month: 'long', year: 'numeric', timeZone: 'America/Guayaquil' })

export default function EstudioEbooks({ libroId, abrir, irNegocio }: { libroId: string | null; abrir: (id: string | null) => void; irNegocio?: () => void }) {
  const [lista, setLista] = useState<Item[] | null>(null)
  const [sinTabla, setSinTabla] = useState(false)
  const [error, setError] = useState('')
  const cargarLista = useCallback(() => acaFetch<{ libros?: Item[]; sin_tabla?: boolean }>('/api/academy/ebooks-estudio').then((r) => { if (r.sin_tabla) setSinTabla(true); else setLista(r.libros || []) }).catch((e) => setError(e.message)), [])
  useEffect(() => { cargarLista() }, [cargarLista, libroId])

  const borrar = async (l: Item) => {
    if (!confirm(`¿Borrar «${l.titulo || 'Libro sin título'}»? Se pierden el texto, los datos y las versiones. No se puede deshacer.`)) return
    try { await acaFetch(`/api/academy/ebooks-estudio/${l.id}`, { method: 'DELETE' }); setLista((p) => (p || []).filter((x) => x.id !== l.id)) } catch (e) { setError((e as Error).message) }
  }
  const duplicar = async (l: Item) => { try { const r = await acaFetch<{ id: string }>('/api/academy/ebooks-estudio', { body: { accion: 'duplicar', id: l.id } }); abrir(r.id) } catch (e) { setError((e as Error).message) } }

  const columnas: ColumnaPro<Item>[] = useMemo(() => [
    { id: 'libro', titulo: 'Libro', orden: (l) => (l.titulo || '').toLowerCase(), render: (l) => (
      <div className="min-w-[230px]"><p className="font-medium leading-snug">{l.titulo || 'Libro sin título'}</p>
        <p className="mt-0.5 line-clamp-1 text-xs text-text-muted">{l.tema}{l.etiquetas.length ? ` · ${l.etiquetas.join(', ')}` : ''}</p></div>) },
    { id: 'estado', titulo: 'Estado', orden: (l) => ESTADOS.indexOf(l.estado), render: (l) => <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${COLOR_ESTADO[l.estado] || COLOR_ESTADO.idea}`}>{NOMBRE_ESTADO[l.estado] || l.estado}</span> },
    { id: 'nivel', titulo: 'Nivel', orden: (l) => l.nivel, ocultarMovil: true, render: (l) => <span className="text-xs">{NIVELES_LIBRO[l.nivel as 2]?.nombre || '—'}</span> },
    { id: 'avance', titulo: 'Capítulos', alinear: 'centro', orden: (l) => (l.capitulos ? l.redactados / l.capitulos : null), render: (l) => (
      <div className="text-center text-xs tabular-nums"><b>{l.capitulos ? `${l.redactados}/${l.capitulos}` : '—'}</b>
        {l.capitulos ? <div className="mx-auto mt-1 h-1.5 w-16 overflow-hidden rounded-full bg-surface-alt"><div className="h-full bg-accent" style={{ width: `${(l.redactados / l.capitulos) * 100}%` }} /></div> : null}</div>) },
    { id: 'palabras', titulo: 'Palabras', alinear: 'der', orden: (l) => l.palabras, ocultarMovil: true, render: (l) => <span className="text-xs tabular-nums">{l.palabras ? miles(l.palabras) : '—'}</span> },
    { id: 'paginas', titulo: 'Páginas', alinear: 'der', orden: (l) => l.paginas ?? l.paginas_aprox, ocultarMovil: true, render: (l) => <span className="text-xs tabular-nums">{l.paginas ?? (l.paginas_aprox ? `≈ ${l.paginas_aprox}` : '—')}</span> },
    { id: 'calidad', titulo: 'Calidad', alinear: 'centro', orden: (l) => l.calidad, render: (l) => <b className={`text-xs tabular-nums ${colorCalidad(l.calidad)}`}>{l.calidad}</b> },
    { id: 'archivos', titulo: 'Archivos', alinear: 'centro', orden: (l) => l.archivos, ocultarMovil: true, render: (l) => <span className="text-xs tabular-nums">{l.archivos || <span className="text-text-muted">—</span>}</span> },
    { id: 'ia', titulo: 'IA gastada', alinear: 'der', orden: (l) => Number(l.costo_ia_usd), ocultarMovil: true, render: (l) => <span className="text-xs tabular-nums">{usd(Number(l.costo_ia_usd))}</span> },
    { id: 'fecha', titulo: 'Actualizado', orden: (l) => l.updated_at, ocultarMovil: true, render: (l) => <span className="whitespace-nowrap text-xs">{fechaCorta(l.updated_at)}</span> },
  ], [])
  const filtros: FiltroPro<Item>[] = useMemo(() => [
    { id: 'estado', titulo: 'Estado', botones: true, valor: (l) => l.estado, etiqueta: (v) => NOMBRE_ESTADO[v] || v, orden: ESTADOS },
    { id: 'nivel', titulo: 'Nivel', valor: (l) => String(l.nivel), etiqueta: (v) => NIVELES_LIBRO[Number(v) as 2]?.nombre || v, orden: ['2', '3', '4'] },
    { id: 'origen', titulo: 'Origen', valor: (l) => (l.curso_id ? 'curso' : 'libre'), etiqueta: (v) => (v === 'curso' ? 'Acompaña a un curso' : 'Independiente') },
    { id: 'archivos', titulo: 'Archivos', valor: (l) => (l.archivos ? 'con' : 'sin'), etiqueta: (v) => (v === 'con' ? 'Con archivos generados' : 'Sin archivos') },
    { id: 'calidad', titulo: 'Calidad', valor: (l) => bandaCalidad(l.calidad), etiqueta: (v) => (v === 'alta' ? 'Alta (85 o más)' : v === 'media' ? 'Media (60 a 84)' : 'Baja (menos de 60)'), orden: ['alta', 'media', 'baja'] },
  ], [])
  const agrupar: AgruparPro<Item>[] = useMemo(() => [
    { id: 'estado', titulo: 'Estado', valor: (l) => l.estado, etiqueta: (v) => NOMBRE_ESTADO[v] || v, orden: ESTADOS },
    { id: 'nivel', titulo: 'Nivel', valor: (l) => String(l.nivel), etiqueta: (v) => NIVELES_LIBRO[Number(v) as 2]?.nombre || v, orden: ['4', '3', '2'] },
    { id: 'origen', titulo: 'Origen', valor: (l) => (l.curso_id ? 'curso' : 'libre'), etiqueta: (v) => (v === 'curso' ? 'Acompañan a un curso' : 'Independientes') },
    { id: 'mes', titulo: 'Mes de actualización', valor: (l) => l.updated_at.slice(0, 7), etiqueta: (v) => mes(`${v}-15`) },
  ], [])

  if (sinTabla) return <div className="max-w-2xl"><div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm">Falta aplicar la migración <b>049</b> en Supabase (el archivo <code>sql/049_ebook_estudio.sql</code> se pega en el SQL Editor).</div></div>
  if (libroId) return <EditorLibro key={libroId} id={libroId} volver={() => abrir(null)} abrir={(id) => abrir(id)} irNegocio={irNegocio} />
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-text-muted">Tu estudio de libros: crea uno desde cero (o a partir de un curso), con datos que tienen fuente, casos, gráficos y ejercicios. Cada libro muestra aquí su avance y su calidad sin que tengas que abrirlo.</p>
        <Nuevo onCreado={(id) => abrir(id)} />
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {!lista ? <div className="flex h-32 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div> : (
        <ListaPro<Item>
          id="academy-ebooks-estudio" items={lista} clave={(l) => l.id} nombrePlural="libros" placeholderBuscar="Buscar libro, tema, autor, etiqueta…"
          buscar={(l) => `${l.titulo} ${l.tema} ${l.autor} ${l.etiquetas.join(' ')} ${NOMBRE_ESTADO[l.estado] || ''} ${NIVELES_LIBRO[l.nivel as 2]?.nombre || ''}`}
          columnas={columnas} filtros={filtros} agrupar={agrupar} agruparInicial="estado" ordenInicial={{ columna: 'fecha', desc: true }}
          href={(l) => `/academy/ebooks?tab=crear&libro=${l.id}`}
          resumen={(v) => (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Kpi label="Libros en la vista" value={v.length} hint={`${v.filter((l) => l.estado === 'listo').length} listos`} />
              <Kpi label="Palabras escritas" value={miles(v.reduce((a, l) => a + l.palabras, 0))} hint={`${v.reduce((a, l) => a + l.redactados, 0)} capítulos redactados`} />
              <Kpi label="IA gastada" value={usd(v.reduce((a, l) => a + Number(l.costo_ia_usd), 0))} hint="En los libros mostrados" />
              <Kpi label="Calidad promedio" value={v.length ? Math.round(v.reduce((a, l) => a + l.calidad, 0) / v.length) : '—'} hint="De 100" />
            </div>)}
          acciones={(l) => (
            <span className="inline-flex gap-0.5">
              <button onClick={() => duplicar(l)} aria-label={`Duplicar ${l.titulo}`} title="Duplicar" className="rounded-lg p-1.5 text-text-muted opacity-50 transition hover:bg-surface-alt hover:opacity-100"><Copy size={15} /></button>
              <button onClick={() => borrar(l)} aria-label={`Borrar ${l.titulo}`} title="Borrar" className="rounded-lg p-1.5 text-text-muted opacity-50 transition hover:bg-red-50 hover:text-red-600 hover:opacity-100"><Trash2 size={15} /></button>
            </span>)}
          tarjeta={(l) => (
            <a href={`/academy/ebooks?tab=crear&libro=${l.id}`} className="block h-full rounded-xl border border-border bg-white p-4 transition hover:border-accent/40">
              <div className="flex items-start justify-between gap-2"><p className="font-medium leading-snug">{l.titulo || 'Libro sin título'}</p><span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${COLOR_ESTADO[l.estado] || COLOR_ESTADO.idea}`}>{NOMBRE_ESTADO[l.estado] || l.estado}</span></div>
              <p className="mt-1 line-clamp-2 text-xs text-text-muted">{l.tema}</p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-alt"><div className="h-full bg-accent" style={{ width: `${l.capitulos ? (l.redactados / l.capitulos) * 100 : 0}%` }} /></div>
              <p className="mt-2 text-xs">{NIVELES_LIBRO[l.nivel as 2]?.nombre} · {l.redactados}/{l.capitulos} capítulos · {miles(l.palabras)} palabras</p>
              <p className="mt-1 text-xs text-text-muted">Calidad <b className={colorCalidad(l.calidad)}>{l.calidad}</b> · {l.archivos} archivos · IA {usd(Number(l.costo_ia_usd))}</p>
            </a>)}
        />
      )}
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
  if (!abierto) return <button className={boton} onClick={() => setAbierto(true)}><Plus size={13} />Nuevo libro</button>
  return (
    <div className="grid w-full gap-3 rounded-xl border border-border bg-white p-5 lg:basis-full">
      <h3 className="text-sm font-semibold">¿De qué trata el libro?</h3>
      <div>
        <p className="mb-1.5 text-xs text-text-muted">Empieza desde un tipo de libro (puedes cambiarlo después)</p>
        <div className="grid gap-2 sm:grid-cols-4">{PLANTILLAS_LIBRO.map((p) => <button key={p.id} type="button" onClick={() => setB({ ...b, ...p.cambios })} className={`rounded-lg border p-2.5 text-left hover:border-accent ${b.nivel === p.cambios.nivel && b.capitulos === p.cambios.capitulos ? 'border-accent ring-2 ring-accent/20' : 'border-border'}`}><b className="text-xs">{p.nombre}</b><span className="mt-0.5 block text-[11px] leading-snug text-text-muted">{p.para}</span></button>)}</div>
      </div>
      <label className="grid gap-1 text-xs text-text-muted">¿Acompaña a un curso? (opcional: usa el contenido real del curso como punto de partida)
        <select className={campo} value={b.curso_id || ''} onChange={(e) => desdeCurso(e.target.value)}><option value="">No, es un libro independiente</option>{cursos.map((c) => <option key={c.id} value={c.id}>{c.titulo}</option>)}</select></label>
      <textarea className={campo} rows={2} placeholder="Ej.: Cómo construir una casa con contenedores en Ecuador sin gastar de más" value={b.tema} onChange={(e) => setB({ ...b, tema: e.target.value })} />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2"><button className={boton} disabled={cargando || b.tema.trim().length < 8} onClick={async () => { setCargando(true); setError(''); try { const r = await acaFetch<{ id: string }>('/api/academy/ebooks-estudio', { body: { brief: b } }); onCreado(r.id) } catch (e) { setError((e as Error).message) } setCargando(false) }}>{cargando ? <Loader2 size={13} className="animate-spin" /> : null}Crear y seguir</button><button className={botonSec} onClick={() => setAbierto(false)}>Cancelar</button></div>
    </div>
  )
}
